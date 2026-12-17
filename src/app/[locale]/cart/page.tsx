import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { CartPage } from "@/components/cart-page";
import { appwriteConfig } from "@/lib/appwrite/server";
import { createPageMetadata } from "@/lib/seo";
import { routing } from "@/i18n/routing";

export const instant = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Cart" });
  return createPageMetadata({
    locale,
    path: "/cart",
    title: t("title"),
    description: t("title"),
    keywords: ["cart", "Krabben Books"],
    index: false,
  });
}

export default async function CartRoutePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "Cart" });

  return (
    <CartPage
      locale={locale}
      appwrite={{
        endpoint: appwriteConfig.endpoint,
        projectId: appwriteConfig.projectId,
        bookCoversBucketId: appwriteConfig.bookCoversBucketId,
      }}
      labels={{
        title: t("title"),
        loading: t("loading"),
        unavailable: t("unavailable"),
        empty: t("empty"),
        continueShopping: t("continueShopping"),
        checkout: t("checkout"),
        quantity: t("quantity"),
        remove: t("remove"),
        subtotal: t("subtotal"),
        stockWarning: t("stockWarning"),
        missingBook: t("missingBook"),
        add: t("add"),
        subtract: t("subtract"),
      }}
    />
  );
}