import { getTranslations, setRequestLocale } from "next-intl/server";
import Link from "next/link";

import { AuthForm } from "@/components/auth-form";
import { AuthKoboChrome } from "@/components/store/AuthKoboChrome";
import { buildAuthMessages } from "@/lib/auth-messages";
import { isSafeAccountReturnPath } from "@/lib/account-redirect";
import { routing } from "@/i18n/routing";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function AccountAccessPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const t = await getTranslations("Auth");
  const footerT = await getTranslations("Footer");
  const messages = buildAuthMessages(t);

  return (
    <AuthKoboChrome locale={locale} backLabel={t("backToStore")}>
      <AuthForm
        audience="account"
        locale={locale}
        messages={messages}
        variant="kobo"
        returnTo={
          isSafeAccountReturnPath(locale, query.next) ? query.next : undefined
        }
      />
      <footer className="auth-kobo-footer">
        <Link href={`/${locale}/privacy`}>{footerT("privacy")}</Link>
        <span aria-hidden="true">·</span>
        <Link href={`/${locale}/terms`}>{footerT("terms")}</Link>
      </footer>
    </AuthKoboChrome>
  );
}