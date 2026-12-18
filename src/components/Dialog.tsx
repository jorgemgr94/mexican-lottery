"use client";

import { useId, useLayoutEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { Button } from "./Controls";
import styles from "./Dialog.module.css";

type DialogProps = {
  title: string;
  description?: string;
  variant?: "drawer" | "confirmation" | "result";
  languageSelector?: ReactNode;
  children?: ReactNode;
  actions?: ReactNode;
  onDismiss: () => void;
};

const tabStops = "button:not(:disabled), select:not(:disabled), input:not(:disabled), a[href], [tabindex='0']";

export function Dialog({
  title, description, variant = "drawer", languageSelector, children, actions, onDismiss,
}: DialogProps) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    if (!dialog) return;
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-initial-focus]")?.focus({ preventScroll: true });
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  function containTab(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab") return;
    const stops = [...event.currentTarget.querySelectorAll<HTMLElement>(tabStops)]
      .filter((element) => element.getClientRects().length > 0);
    const first = stops[0];
    const last = stops.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-scope` : undefined}
      className={styles[variant]}
      onKeyDown={containTab}
      onCancel={(event) => { event.preventDefault(); onDismiss(); }}
    >
      <header className={styles.header}>
        <h2 id={`${id}-title`}>{title}</h2>
        {variant !== "confirmation" && <Button label="close" data-initial-focus onClick={onDismiss} />}
      </header>
      {languageSelector && <div className={styles.language}>{languageSelector}</div>}
      {description && <p id={`${id}-scope`}>{description}</p>}
      {children}
      {actions && <footer className={styles.actions}>{actions}</footer>}
    </dialog>
  );
}
