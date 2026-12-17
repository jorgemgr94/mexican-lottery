"use client";

import { Button, Status } from "@/components/Controls";
import { useLanguage } from "@/i18n/LanguageProvider";

export function CollectionFeedback({ error, retry }: { error?: boolean; retry: () => void }) {
  const { t } = useLanguage();

  return error ? (
    <div>
      <Status error>{t("collectionLoadFailed")}</Status>
      <Button variant="text" label="retry" onClick={retry} />
    </div>
  ) : <Status>{t("collectionLoading")}</Status>;
}
