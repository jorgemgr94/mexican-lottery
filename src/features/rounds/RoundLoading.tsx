"use client";

import { Button, Status } from "@/components/Controls";
import { useLanguage } from "@/i18n/LanguageProvider";

export function RoundLoading({ error, retry }: { error: boolean; retry: () => void }) {
  const { t } = useLanguage();
  return error ? (
    <div>
      <Status error>{t("roundsLoadFailed")}</Status>
      <Button label="retry" onClick={retry} />
    </div>
  ) : <Status>{t("roundsLoading")}</Status>;
}
