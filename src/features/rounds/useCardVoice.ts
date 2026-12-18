"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};
function available() {
  try {
    return (
      typeof window !== "undefined" &&
      Boolean(window.speechSynthesis) &&
      typeof window.SpeechSynthesisUtterance === "function"
    );
  } catch {
    return false;
  }
}

export function useCardVoice() {
  const supported = useSyncExternalStore(subscribe, available, () => false);
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState<"idle" | "speaking" | "failed">("idle");
  const on = useRef(false);
  const current = useRef<{ utterance: SpeechSynthesisUtterance; timer: number } | null>(null);

  const stop = useCallback(() => {
    if (!current.current) return;
    window.clearTimeout(current.current.timer);
    current.current = null;
    try {
      window.speechSynthesis.cancel();
    } catch {
      /* Drawing remains available. */
    }
  }, []);
  useEffect(
    () => () => {
      on.current = false;
      stop();
    },
    [stop],
  );

  function toggle() {
    if (!supported) return;
    on.current = !on.current;
    setEnabled(on.current);
    setStatus("idle");
    if (on.current) {
      // iOS WebKit requires the first speech request inside a user gesture.
      // Prime the speech engine silently before asynchronous draw commits.
      speak("Lotería", "es-MX", 0);
    } else stop();
  }

  function fail() {
    stop();
    on.current = false;
    setEnabled(false);
    setStatus("failed");
  }

  function speak(name: string, language: string, volume = 1) {
    if (!on.current || current.current || !available()) return;
    try {
      const utterance = new SpeechSynthesisUtterance(name);
      utterance.lang = language;
      utterance.volume = volume;
      const voices = window.speechSynthesis.getVoices();
      utterance.voice =
        voices.find((voice) => voice.lang === language && voice.localService) ??
        voices.find((voice) => voice.lang === language) ??
        voices.find((voice) => voice.lang.split("-")[0] === language.split("-")[0]) ??
        null;
      utterance.onend = () => {
        if (current.current?.utterance !== utterance) return;
        window.clearTimeout(current.current.timer);
        current.current = null;
        setStatus("idle");
      };
      const playbackFailed = () => {
        if (current.current?.utterance === utterance) fail();
      };
      utterance.onerror = playbackFailed;
      // Recover if the browser never reports completion. Allow extra time for custom names.
      const timer = window.setTimeout(playbackFailed, Math.max(8000, name.length * 150));
      current.current = { utterance, timer };
      setStatus("speaking");
      window.speechSynthesis.speak(utterance);
    } catch {
      fail();
    }
  }
  return { supported, enabled, failed: status === "failed", speaking: status === "speaking", toggle, speak };
}
