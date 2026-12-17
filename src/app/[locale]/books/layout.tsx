import { CookieConsent } from "@/components/cookie-consent";
import { StoreShell } from "@/components/store/StoreShell";
import { getTranslations, setRequestLocale } from "next-intl/server";

export const instant = false;

export default async function BookDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const cookies = await getTranslations({ locale, namespace: "CookieConsent" });

  return (
    <StoreShell locale={locale} interiorHeader>
      {children}
      <CookieConsent
        privacyHref={`/${locale}/privacy`}
        termsHref={`/${locale}/terms`}
        shippingReturnsHref={`/${locale}/shipping-returns`}
        labels={{
          continueWithout: cookies("continueWithout"),
          title: cookies("title"),
          description: cookies("description"),
          dataPromise: cookies("dataPromise"),
          learnMore: cookies("learnMore"),
          confirm: cookies("confirm"),
          close: cookies("close"),
          privacyPolicy: cookies("privacyPolicy"),
          terms: cookies("terms"),
          shippingReturns: cookies("shippingReturns"),
          policyLinks: cookies("policyLinks"),
          customize: cookies("customize"),
          acceptAll: cookies("acceptAll"),
          preferencesTitle: cookies("preferencesTitle"),
          preferencesDescription: cookies("preferencesDescription"),
          essential: cookies("essential"),
          alwaysOn: cookies("alwaysOn"),
          analytics: cookies("analytics"),
          personalization: cookies("personalization"),
          marketing: cookies("marketing"),
          rejectOptional: cookies("rejectOptional"),
          saveChoices: cookies("saveChoices"),
          back: cookies("back"),
          storageError: cookies("storageError"),
        }}
      />
    </StoreShell>
  );
}