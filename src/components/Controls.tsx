"use client";

import { useId, type ComponentPropsWithoutRef, type ReactNode, type Ref } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";
import type { MessageKey } from "@/i18n/messages";
import styles from "./Controls.module.css";

type ButtonProps = Omit<ComponentPropsWithoutRef<"button">, "children"> & {
  children?: ReactNode;
  label?: MessageKey;
  pending?: MessageKey;
  variant?: "primary" | "secondary" | "danger" | "text";
  disabledReason?: MessageKey;
};

export function Button({
  children, label, pending, variant = "secondary", disabled, disabledReason,
  className, type = "button", onClick, ...props
}: ButtonProps) {
  const reasonId = useId();
  const { t } = useLanguage();
  const reason = disabled && disabledReason;
  const descriptions = [props["aria-describedby"], reason && reasonId].filter(Boolean).join(" ");

  return (
    <>
      <button
        {...props}
        className={[styles.button, styles[variant], className].filter(Boolean).join(" ")}
        type={type}
        disabled={disabled}
        aria-disabled={pending ? true : props["aria-disabled"]}
        onClick={(event) => {
          if (pending) event.preventDefault();
          else onClick?.(event);
        }}
        aria-busy={pending ? true : undefined}
        aria-describedby={descriptions || undefined}
      >
        {pending ? t(pending) : label ? t(label) : children}
      </button>
      {reason && <span id={reasonId} className={styles.hint}>{t(reason)}</span>}
    </>
  );
}

type TextInputProps = Omit<ComponentPropsWithoutRef<"input">, "id"> & {
  label: MessageKey;
  error?: MessageKey;
  inputRef?: Ref<HTMLInputElement>;
};

export function TextInput({ label, error, inputRef, ...props }: TextInputProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const { t } = useLanguage();
  const descriptions = [props["aria-describedby"], error && errorId].filter(Boolean).join(" ");

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{t(label)}</label>
      <input
        {...props}
        id={id}
        ref={inputRef}
        className={styles.input}
        aria-invalid={error ? true : undefined}
        aria-describedby={descriptions || undefined}
      />
      {error && <p id={errorId} className={styles.error}>{t(error)}</p>}
    </div>
  );
}

export function Status({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <p className={error ? styles.error : styles.hint} role={error ? "alert" : "status"}>{children}</p>;
}
