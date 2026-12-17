import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { CartProvider } from "@/components/cart-context";
import { CookieConsent } from "@/components/cookie-consent";
import { CurrencyProvider } from "@/components/currency-context";
import { SavedBooksProvider } from "@/components/saved-books-context";
import { routing } from "@/i18n/routing";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <CurrencyProvider>
        <CartProvider>
          <SavedBooksProvider>{children}</SavedBooksProvider>
        </CartProvider>
      </CurrencyProvider>
    </NextIntlClientProvider>
  );
}