import { photoMaxBytes, photoMaxEdge } from "@/domain/prefill";

export class PhotoTooLarge extends Error {}

async function stripJpegMetadata(blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error("Invalid JPEG");
  const segments: BlobPart[] = [bytes.subarray(0, 2)];

  // Canvas encoders can add their own EXIF, including orientation or density.
  // Remove JPEG application and comment segments before the scan data.
  let offset = 2;
  while (offset + 3 < bytes.length) {
    const start = offset;
    if (bytes[offset++] !== 0xff) break;
    while (bytes[offset] === 0xff) offset++;
    const marker = bytes[offset++];
    if (marker === 0xda) {
      segments.push(bytes.subarray(start));
      return new Blob(segments, { type: "image/jpeg" });
    }
    const length = bytes[offset] * 256 + bytes[offset + 1];
    if (length < 2 || offset + length > bytes.length) break;
    offset += length;
    if ((marker < 0xe0 || marker > 0xef) && marker !== 0xfe) {
      segments.push(bytes.subarray(start, offset));
    }
  }
  throw new Error("Invalid JPEG segments");
}

async function toJpeg(source: CanvasImageSource, width: number, height: number) {
  if (!width || !height) throw new Error("Missing image dimensions");

  const scale = Math.min(1, photoMaxEdge / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("Image conversion is unavailable");

  try {
    context.fillStyle = "white";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(source, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.88, 0.72, 0.55]) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
      if (!blob?.size || blob.type !== "image/jpeg") throw new Error("JPEG conversion failed");
      const jpeg = await stripJpegMetadata(blob);
      if (jpeg.size <= photoMaxBytes) return jpeg;
    }
    throw new PhotoTooLarge();
  } finally {
    canvas.width = canvas.height = 1;
  }
}

export async function preparePhoto(file: File) {
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = url;
    // The browser decodes JPEGs with their EXIF orientation. The canvas
    // preserves that orientation and writes new pixels without source metadata.
    await image.decode();
    return await toJpeg(image, image.naturalWidth, image.naturalHeight);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function prepareCapture(video: HTMLVideoElement) {
  return toJpeg(video, video.videoWidth, video.videoHeight);
}
