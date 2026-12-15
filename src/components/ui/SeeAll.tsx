"use client";

import { useT } from "@/lib/i18n";

export function SeeAll() {
  const { t } = useT();
  return <>{t("common.seeAll")}</>;
}
