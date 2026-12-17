import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/checkout-form";
import { getCurrentUser } from "@/lib/appwrite/server";
import { accountSignInPath } from "@/lib/account-redirect";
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
  const t = await getTranslations({ locale, namespace: "Checkout" });
  return createPageMetadata({
    locale,
    path: "/checkout",
    title: t("title"),
    description: t("pendingPayment"),
    keywords: ["checkout", "Krabben Books"],
    index: false,
  });
}

export default async function CheckoutRoutePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) {
    redirect(accountSignInPath(locale, `/${locale}/checkout`));
  }

  const [t, accountT] = await Promise.all([
    getTranslations({ locale, namespace: "Checkout" }),
    getTranslations({ locale, namespace: "Account" }),
  ]);

  return (
    <CheckoutForm
      locale={locale}
      customerName={user.name || ""}
      customerEmail={user.email}
      emailVerified={user.emailVerification}
      verifyBannerMessages={
        user.emailVerification
          ? undefined
          : {
              verifyBannerTitle: accountT("verifyBannerTitle"),
              verifyBannerBody: accountT("verifyBannerBody", { email: "{email}" }),
              resendVerification: accountT("resendVerification"),
              resendingVerification: accountT("resendingVerification"),
              verificationResent: accountT("verificationResent"),
              verificationCooldown: accountT("verificationCooldown", { seconds: "{seconds}" }),
              verificationUnavailable: accountT("verificationUnavailable"),
            }
      }
      labels={{
        title: t("title"),
        loading: t("loading"),
        unavailable: t("unavailable"),
        empty: t("empty"),
        shippingTitle: t("shippingTitle"),
        fullName: t("fullName"),
        address: t("address"),
        city: t("city"),
        postalCode: t("postalCode"),
        country: t("country"),
        summary: t("summary"),
        subtotal: t("subtotal"),
        currencyNotice: t("currencyNotice"),
        placeOrder: t("placeOrder"),
        submitting: t("submitting"),
        pendingPayment: t("pendingPayment"),
        success: t("success"),
        backToCart: t("backToCart"),
        browse: t("browse"),
        error: t("error"),
        viewAccount: t("viewAccount"),
        verifyEmailRequired: t("verifyEmailRequired"),
      }}
    />
  );
}