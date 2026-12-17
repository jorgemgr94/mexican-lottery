"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";
import { CardFace } from "@/components/CardFace";
import { useDraftGuard } from "@/components/CollectionNavigation";
import { Button, Status, TextInput } from "@/components/Controls";
import { Dialog } from "@/components/Dialog";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLocalDatabase } from "@/components/StorageBoundary";
import { isCardName } from "@/domain/collection";
import { useLanguage } from "@/i18n/LanguageProvider";
import type { MessageKey } from "@/i18n/messages";
import { CardPictureError, updateCard } from "@/storage/cards";
import type { CardRecord } from "@/storage/schema";
import { isQuotaError, usePictureUrls } from "../collectionState";
import styles from "../collection.module.css";

export function CardEditor({ card, onSave, onClose }: {
  card: CardRecord;
  onSave: (card: CardRecord) => void;
  onClose: () => void;
}) {
  const { t } = useLanguage();
  const database = useLocalDatabase();
  const pictureId = useId();
  const [name, setName] = useState(card.name ?? "");
  const [file, setFile] = useState<File>();
  const [confirm, setConfirm] = useState<{ leave: () => void }>();
  const [message, setMessage] = useState<MessageKey>();
  const [pending, setPending] = useState(false);
  const writing = useRef(false);
  const nameInput = useRef<HTMLInputElement>(null);
  const pictureInput = useRef<HTMLInputElement>(null);
  const picture = file ?? card.picture;
  const pictures = useMemo(() => picture ? [picture] : [], [picture]);
  const urls = usePictureUrls(pictures);
  const nameEdited = name !== (card.name ?? "");
  const dirty = nameEdited || file !== undefined;

  const askToLeave = useCallback((leave: () => void) => {
    if (!writing.current) setConfirm({ leave: () => { onClose(); leave(); } });
  }, [onClose]);
  useDraftGuard(dirty, askToLeave);

  function dismiss() {
    if (writing.current) return;
    if (dirty) setConfirm({ leave: onClose });
    else onClose();
  }

  async function save() {
    if (writing.current || !dirty) return;
    if (nameEdited && !isCardName(name)) {
      setMessage("cardNameRequired");
      nameInput.current?.focus();
      return;
    }
    if (!database) {
      setMessage("collectionSaveFailed");
      return;
    }
    writing.current = true;
    setPending(true);
    setMessage(undefined);
    try {
      const updated = await updateCard(database, card.number, {
        name: nameEdited ? name : undefined,
        picture: file,
      });
      if (!updated) {
        setMessage("cardMissing");
        return;
      }
      onSave(updated);
      setName(updated.name ?? "");
      setFile(undefined);
      if (pictureInput.current) pictureInput.current.value = "";
      setMessage("cardSaved");
    } catch (cause) {
      const problem = cause instanceof CardPictureError ? "cardPictureInvalid"
        : isQuotaError(cause) ? "collectionQuota" : "collectionSaveFailed";
      setMessage(problem);
      if (problem === "cardPictureInvalid") pictureInput.current?.focus();
    } finally {
      writing.current = false;
      setPending(false);
    }
  }

  const displayedName = card.name ?? t("card", { number: card.number });

  return (
    <>
      <Dialog title={t("editCard", { card: displayedName })} languageSelector={<LanguageSwitcher />} onDismiss={dismiss}>
        <div className={styles.cardPreview}>
          <CardFace number={card.number} name={isCardName(name) ? name : undefined} picture={picture && urls.get(picture)} />
        </div>
        <form className={styles.fields} onSubmit={(event) => { event.preventDefault(); void save(); }}>
          <TextInput
            inputRef={nameInput}
            label="cardNameLabel"
            value={name}
            readOnly={pending}
            error={message === "cardNameRequired" ? message : undefined}
            onChange={(event) => { setName(event.target.value); setMessage(undefined); }}
          />
          <div className={styles.fields}>
            <label htmlFor={pictureId}>{t("cardPictureLabel")}</label>
            <input
              id={pictureId}
              ref={pictureInput}
              className={styles.file}
              type="file"
              accept="image/*"
              disabled={pending}
              aria-describedby={`${pictureId}-hint`}
              aria-invalid={message === "cardPictureInvalid" || undefined}
              onChange={(event) => {
                const selected = event.target.files?.[0];
                if (selected) {
                  setFile(selected);
                  setMessage(undefined);
                }
              }}
            />
            <p id={`${pictureId}-hint`} className={styles.secondaryText}>{t("pictureLocal")}</p>
          </div>
          {message && message !== "cardNameRequired" && <Status error={message !== "cardSaved"}>{t(message)}</Status>}
          <div className={styles.actions}>
            <Button type="submit" variant="primary" label="saveCard" disabled={!dirty} pending={pending ? "savingCard" : undefined} />
          </div>
        </form>
      </Dialog>
      {confirm && (
        <Dialog variant="confirmation" title={t("discardChanges")} description={t("discardCardScope")}
          languageSelector={<LanguageSwitcher />} onDismiss={() => setConfirm(undefined)}
          actions={<>
            <Button data-initial-focus label="keepEditing" onClick={() => setConfirm(undefined)} />
            <Button variant="danger" label="discardChanges" onClick={() => { setConfirm(undefined); confirm.leave(); }} />
          </>}
        />
      )}
    </>
  );
}
