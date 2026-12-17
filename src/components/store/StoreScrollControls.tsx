"use client";

import { useTranslations } from "next-intl";

import { ScrollControls } from "@/components/scroll-controls";

export function StoreScrollControls() {
  const t = useTranslations("Footer");

  return (
    <ScrollControls
      labels={{
        navigation: t("navigation"),
        toTop: t("scrollToTop"),
        toBottom: t("scrollToBottom"),
      }}
    />
  );
}