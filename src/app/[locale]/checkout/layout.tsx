import { StoreShell } from "@/components/store/StoreShell";
import { setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";

export const instant = false;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function CheckoutLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return <StoreShell locale={locale} interiorHeader>{children}</StoreShell>;
}