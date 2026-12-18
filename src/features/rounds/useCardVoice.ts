"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};
function available() {
  try { return typeof window !== "undefined" && Boolean(window.speechSynthesis) && typeof window.SpeechSynthesisUtterance === "function"; }
  catch { return false; }
}

export function useCardVoice() {
  const supported = useSyncExternalStore(subscribe, available, () => false);
  const [enabled, setEnabled] = useState(false);
  const [failed, setFailed] = useState(false);
  const on = useRef(false);
  const current = useRef<SpeechSynthesisUtterance | null>(null);

  const stop = useCallback(() => {
    if (!current.current) return;
    current.current = null;
    try { window.speechSynthesis.cancel(); } catch { /* Drawing remains available. */ }
  }, []);
  useEffect(() => stop, [stop]);

  function toggle() {
    if (!supported) return;
    on.current = !on.current;
    setEnabled(on.current);
    setFailed(false);
    if (!on.current) stop();
  }

  function speak(name: string, language: string) {
    if (!on.current || !available()) return;
    stop();
    try {
      const utterance = new SpeechSynthesisUtterance(name);
      utterance.lang = language;
      const voices = window.speechSynthesis.getVoices();
      utterance.voice = voices.find((voice) => voice.lang === language && voice.localService)
        ?? voices.find((voice) => voice.lang === language)
        ?? voices.find((voice) => voice.lang.split("-")[0] === language.split("-")[0])
        ?? null;
      utterance.onend = () => { if (current.current === utterance) current.current = null; };
      utterance.onerror = () => {
        if (current.current !== utterance) return;
        current.current = null;
        setFailed(true);
      };
      current.current = utterance;
      window.speechSynthesis.speak(utterance);
    } catch {
      current.current = null;
      setFailed(true);
    }
  }
  return { supported, enabled, failed, toggle, speak };
}
