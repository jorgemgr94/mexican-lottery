"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Button, Status } from "@/components/Controls";
import { Dialog } from "@/components/Dialog";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { photoErrorResponse, photoSuggestion, type PhotoErrorCode, type PhotoSuggestion } from "@/domain/prefill";
import { useLanguage } from "@/i18n/LanguageProvider";
import type { MessageKey } from "@/i18n/messages";
import styles from "../collection.module.css";
import { PhotoTooLarge, prepareCapture, preparePhoto } from "./preparePhoto";

const errors = {
  INVALID_INPUT: "photoInvalidInput",
  ORIGIN_DENIED: "photoOriginDenied",
  TOO_LARGE: "photoTooLarge",
  UNSUPPORTED_IMAGE: "photoUnsupported",
  NO_GRID: "photoNoGrid",
  RATE_LIMITED: "photoRateLimited",
  INVALID_RESPONSE: "photoInvalidResponse",
  UNAVAILABLE: "photoUnavailable",
  TIMEOUT: "photoTimeout",
} satisfies Record<PhotoErrorCode, MessageKey>;

type Preview = { jpeg: Blob; url: string };

export function PhotoPrefill({ hasDraft, onApply, onManual }: {
  hasDraft: boolean;
  onApply: (cells: PhotoSuggestion["cells"], photo?: Blob) => void;
  onManual: () => void;
}) {
  const { t } = useLanguage();
  const title = useId();
  const upload = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const resources = useRef<{ revision: number; request?: AbortController; stream?: MediaStream; url?: string }>({ revision: 0 });
  const [stream, setStream] = useState<MediaStream>();
  const [cameraReady, setCameraReady] = useState(false);
  const [preview, setPreview] = useState<Preview>();
  const [busy, setBusy] = useState<"photoPreparing" | "photoAnalyzing" | "photoCameraStarting">();
  const [error, setError] = useState<MessageKey>();
  const [analysisFailed, setAnalysisFailed] = useState(false);
  const [retryAt, setRetryAt] = useState<number>();
  const [suggestion, setSuggestion] = useState<PhotoSuggestion>();

  useLayoutEffect(() => {
    heading.current?.focus();
    const current = resources.current;
    return () => {
      current.revision++;
      current.request?.abort();
      current.stream?.getTracks().forEach((track) => track.stop());
      if (current.url) URL.revokeObjectURL(current.url);
    };
  }, []);

  useEffect(() => {
    const element = video.current;
    if (!stream || !element) return;
    element.srcObject = stream;
    return () => { element.srcObject = null; };
  }, [stream]);

  useEffect(() => {
    if (retryAt === undefined) return;
    let timer: ReturnType<typeof setTimeout>;
    function release(at: number) {
      const remaining = at - Date.now();
      if (remaining <= 0) setRetryAt(undefined);
      else timer = setTimeout(() => release(at), Math.min(remaining, 2_147_483_647));
    }
    timer = setTimeout(() => release(retryAt), 0);
    return () => clearTimeout(timer);
  }, [retryAt]);

  function resetOperation() {
    const current = resources.current;
    const revision = ++current.revision;
    current.request?.abort();
    current.request = undefined;
    current.stream?.getTracks().forEach((track) => track.stop());
    current.stream = undefined;
    setStream(undefined);
    setCameraReady(false);
    setError(undefined);
    setAnalysisFailed(false);
    return revision;
  }

  function clearPreview() {
    const current = resources.current;
    if (current.url) URL.revokeObjectURL(current.url);
    current.url = undefined;
    setPreview(undefined);
  }

  async function normalize(conversion: () => Promise<Blob>) {
    // Capture draws its frame synchronously, before resetOperation stops the camera.
    const jpegPromise = conversion();
    const revision = resetOperation();
    clearPreview();
    setBusy("photoPreparing");
    try {
      const jpeg = await jpegPromise;
      if (resources.current.revision !== revision) return;
      const url = URL.createObjectURL(jpeg);
      resources.current.url = url;
      setPreview({ jpeg, url });
    } catch (cause) {
      if (resources.current.revision === revision) {
        setError(cause instanceof PhotoTooLarge ? "photoTooLarge" : "photoDecodeFailed");
      }
    } finally {
      if (resources.current.revision === revision) setBusy(undefined);
    }
  }

  async function openCamera() {
    const revision = resetOperation();
    setBusy("photoCameraStarting");
    try {
      const camera = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" } } });
      if (resources.current.revision !== revision) {
        camera.getTracks().forEach((track) => track.stop());
        return;
      }
      clearPreview();
      resources.current.stream = camera;
      setStream(camera);
    } catch {
      if (resources.current.revision === revision) setError("photoCameraDenied");
    } finally {
      if (resources.current.revision === revision) setBusy(undefined);
    }
  }

  async function analyze() {
    const current = resources.current;
    if (!preview || current.request || busy || retryAt !== undefined) return;
    const revision = resetOperation();
    const controller = new AbortController();
    current.request = controller;
    setBusy("photoAnalyzing");
    const form = new FormData();
    form.append("photo", preview.jpeg, "table.jpg");
    try {
      const response = await fetch("/api/tables/prefill", { method: "POST", body: form, signal: controller.signal });
      const payload: unknown = await response.json().catch(() => undefined);
      if (current.revision !== revision) return;
      if (!response.ok) {
        const parsed = photoErrorResponse.safeParse(payload);
        setError(parsed.success ? errors[parsed.data.error.code] : "photoGenericError");
        setAnalysisFailed(true);
        const retryAfter = response.headers.get("retry-after");
        if (response.status === 429 && retryAfter) {
          const until = /^\d+$/.test(retryAfter) ? Date.now() + Number(retryAfter) * 1000 : Date.parse(retryAfter);
          if (Number.isFinite(until) && until > Date.now()) setRetryAt(until);
        }
        return;
      }
      const parsed = photoSuggestion.safeParse(payload);
      if (!parsed.success) {
        setError("photoGenericError");
        setAnalysisFailed(true);
      } else if (hasDraft) {
        setSuggestion(parsed.data);
      } else {
        onApply(parsed.data.cells, preview.jpeg);
      }
    } catch {
      if (current.revision === revision) {
        setError("photoGenericError");
        setAnalysisFailed(true);
      }
    } finally {
      if (current.revision === revision) {
        current.request = undefined;
        setBusy(undefined);
      }
    }
  }

  return (
    <section className={`${styles.panel} ${styles.photoPanel}`} aria-labelledby={title}>
      <h2 id={title} ref={heading} tabIndex={-1}>{t("photoTitle")}</h2>
      <div className={styles.actions}>
        <Button label="photoUpload" onClick={() => upload.current?.click()} />
        {!stream && <Button label="photoCamera" disabled={busy !== undefined} onClick={() => void openCamera()} />}
        <input ref={upload} hidden aria-label={t("photoUpload")} type="file" accept="image/*" onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void normalize(() => preparePhoto(file));
        }} />
      </div>
      {stream && (
        <>
          <video ref={video} autoPlay muted playsInline className={styles.photoPreview}
            aria-label={t("photoCameraPreview")} onLoadedData={() => setCameraReady(true)} />
          <div className={styles.actions}>
            <Button label="photoCapture" disabled={!cameraReady} onClick={() => {
              const element = video.current;
              if (element) void normalize(() => prepareCapture(element));
            }} />
          </div>
        </>
      )}
      {preview && (
        <>
          {/* The preview is local, with a short-lived object URL. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.photoPreview} src={preview.url} alt={t("photoPreview")} />
          <p>{t("photoDisclosure")}</p>
          <a className={styles.textLink} href="https://developers.openai.com/api/docs/guides/your-data"
            target="_blank" rel="noreferrer">{t("photoDataPolicy")}</a>
        </>
      )}
      {busy && <Status>{t(busy)}</Status>}
      {error && <Status error>{t(error)}</Status>}
      {retryAt !== undefined && <Status>{t("photoRetryWait")}</Status>}
      <div className={styles.actions}>
        {preview && <Button label={analysisFailed ? "photoRetry" : "photoAnalyze"} variant="primary"
          disabled={busy !== undefined || retryAt !== undefined} onClick={() => void analyze()} />}
        <Button label="photoManual" variant="text" onClick={onManual} />
      </div>
      {suggestion && (
        <Dialog variant="confirmation" title={t("photoReplaceTitle")} description={t("photoReplaceScope")}
          languageSelector={<LanguageSwitcher />} onDismiss={() => setSuggestion(undefined)}
          actions={<>
            <Button label="photoKeepDraft" data-initial-focus onClick={() => setSuggestion(undefined)} />
            <Button label="photoReplace" variant="primary" onClick={() => onApply(suggestion.cells, preview?.jpeg)} />
          </>} />
      )}
    </section>
  );
}
