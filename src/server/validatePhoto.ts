import "server-only";
import sharp from "sharp";
import { photoMaxBodyBytes, photoMaxBytes, photoMaxEdge } from "@/domain/prefill";
import { PhotoError } from "./PhotoError";

async function readPhotoPart(request: Request): Promise<File> {
  const contentType = request.headers.get("content-type");
  if (!contentType || !/^multipart\/form-data\s*;/i.test(contentType) || !request.body) {
    throw new PhotoError("INVALID_INPUT");
  }
  if (Number(request.headers.get("content-length")) > photoMaxBodyBytes) {
    await request.body.cancel().catch(() => {});
    throw new PhotoError("TOO_LARGE");
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > photoMaxBodyBytes) {
        await reader.cancel().catch(() => {});
        throw new PhotoError("TOO_LARGE");
      }
      chunks.push(value);
    }
  } catch (error) {
    throw error instanceof PhotoError ? error : new PhotoError("INVALID_INPUT");
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const form = await new Response(bytes, { headers: { "content-type": contentType } }).formData()
    .catch(() => { throw new PhotoError("INVALID_INPUT"); });
  const fields = [...form.entries()];
  const photo = form.get("photo");
  if (fields.length !== 1 || !(photo instanceof File) || photo.size === 0) {
    throw new PhotoError("INVALID_INPUT");
  }
  if (photo.size > photoMaxBytes) throw new PhotoError("TOO_LARGE");
  if (photo.type !== "image/jpeg") throw new PhotoError("UNSUPPORTED_IMAGE");
  return photo;
}

export async function validatePhoto(request: Request) {
  const target = new URL(request.url);
  // Next can construct the request URL with its internal listener hostname.
  const host = request.headers.get("host");
  const expectedOrigin = host ? `${target.protocol}//${host.toLowerCase()}` : target.origin;
  if (request.headers.get("origin") !== expectedOrigin) {
    throw new PhotoError("ORIGIN_DENIED");
  }
  const photo = await readPhotoPart(request);
  const bytes = Buffer.from(await photo.arrayBuffer());
  try {
    // Read dimensions from the header before any pixel decode.
    const { format, width, height } = await sharp(bytes, { limitInputPixels: false }).metadata();
    if (format !== "jpeg" || !width || !height) throw new PhotoError("UNSUPPORTED_IMAGE");
    if (width > photoMaxEdge || height > photoMaxEdge) throw new PhotoError("TOO_LARGE");
    return await sharp(bytes, { limitInputPixels: photoMaxEdge ** 2, failOn: "warning" })
      .rotate().jpeg({ quality: 88 }).toBuffer();
  } catch (error) {
    throw error instanceof PhotoError ? error : new PhotoError("UNSUPPORTED_IMAGE");
  }
}
