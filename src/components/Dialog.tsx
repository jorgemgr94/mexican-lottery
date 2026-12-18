"use client";

import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { Button } from "./Controls";
import styles from "./Dialog.module.css";

type DialogProps = {
  title: string;
  description?: string;
  variant?: "drawer" | "confirmation" | "result";
  children?: ReactNode;
  actions?: ReactNode;
  onDismiss: () => void;
};

const tabStops = "button:not(:disabled), select:not(:disabled), input:not(:disabled), a[href], [tabindex='0']";

export function Dialog({
  title, description, variant = "drawer", children, actions, onDismiss,
}: DialogProps) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const dismiss = useRef(onDismiss);
  useLayoutEffect(() => { dismiss.current = onDismiss; }, [onDismiss]);

  useLayoutEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    if (!dialog) return;
    const previous = [...document.querySelectorAll("dialog[open]")];
    const hidden = previous.map((element) => [element, element.getAttribute("aria-hidden")] as const);
    previous.forEach((element) => element.setAttribute("aria-hidden", "true"));
    const layer = previous.length;
    dialog.style.zIndex = String(80 + layer * 2);
    if (scrim.current) scrim.current.style.zIndex = String(79 + layer * 2);
    dialog.show();
    dialog.querySelector<HTMLElement>("[data-initial-focus]")?.focus({ preventScroll: true });

    function handleKey(event: globalThis.KeyboardEvent) {
      const dialogs = [...document.querySelectorAll("dialog[open]")];
      if (dialogs.at(-1) !== dialog) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        dismiss.current();
      }
      if (event.key !== "Tab") return;
      // Keep the one language control available alongside the open drawer.
      const stops = [
        ...document.querySelectorAll<HTMLElement>("[data-language-control] select, [data-language-control] button"),
        ...dialog!.querySelectorAll<HTMLElement>(tabStops),
      ].filter((element) => element.getClientRects().length > 0);
      if (!stops.length) return;
      event.preventDefault();
      const index = stops.indexOf(document.activeElement as HTMLElement);
      const next = index < 0 ? 0 : (index + (event.shiftKey ? -1 : 1) + stops.length) % stops.length;
      stops[next]?.focus();

    }
    document.addEventListener("keydown", handleKey, true);
    return () => {
      document.removeEventListener("keydown", handleKey, true);
      dialog.close();
      hidden.forEach(([element, value]) => {
        if (value === null) element.removeAttribute("aria-hidden");
        else element.setAttribute("aria-hidden", value);
      });
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  return (
    <>
    <div ref={scrim} className={styles.scrim} aria-hidden="true" />
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-scope` : undefined}
      className={styles[variant]}
      onCancel={(event) => { event.preventDefault(); onDismiss(); }}
    >
      <header className={styles.header}>
        <h2 id={`${id}-title`}>{title}</h2>
        {variant !== "confirmation" && <Button label="close" data-initial-focus onClick={onDismiss} />}
      </header>
      {description && <p id={`${id}-scope`}>{description}</p>}
      {children}
      {actions && <footer className={styles.actions}>{actions}</footer>}
    </dialog>
    </>
  );
}
