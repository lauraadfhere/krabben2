import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { accountSignInPath } from "@/lib/account-redirect";
import { routing } from "@/i18n/routing";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function AdminAccessPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  redirect(accountSignInPath(locale, `/${locale}/admin`));
}