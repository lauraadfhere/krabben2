import Image from "next/image";
import { getTranslations } from "next-intl/server";

import { CopyrightYear } from "@/components/store/CopyrightYear";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { Link } from "@/i18n/navigation";
import { getStoreLogoUrl } from "@/lib/site-branding";

export async function SiteFooter({
  locale,
  variant = "default",
}: {
  locale: string;
  variant?: "default" | "home";
}) {
  const [t, home, logoUrl] = await Promise.all([
    getTranslations("Footer"),
    getTranslations("HomePage"),
    getStoreLogoUrl(),
  ]);

  const legalItems = [
    { href: "/privacy" as const, label: t("privacy") },
    { href: "/terms" as const, label: t("terms") },
    { href: "/shipping-returns" as const, label: t("shippingReturns") },
    { href: "/affiliate-disclosure" as const, label: t("affiliateDisclosure") },
    { href: { pathname: "/contact" as const, query: { topic: "takedown" } }, label: t("copyrightPolicy") },
    { href: "/contact" as const, label: t("contact") },
  ];

  return (
    <footer
      className={`store-footer store-footer--enhanced${
        variant === "home" ? " store-footer--home" : ""
      }`}
    >
      <div className="store-footer__meta">
        <div className="store-footer__meta-inner page-width">
          <LocaleSwitcher locale={locale} />
          <nav className="store-footer__meta-links" aria-label={t("legalLinks")}>
            {legalItems.map((item, index) => (
              <span key={item.label} className="store-footer__meta-item">
                {index > 0 ? <span className="store-footer__sep" aria-hidden="true">|</span> : null}
                <Link href={item.href}>{item.label}</Link>
              </span>
            ))}
          </nav>
        </div>
      </div>

      <div className="store-footer__main page-width">
        <div className="store-footer__brand-block">
          <Link href="/" className="store-footer__brand" aria-label={t("home")}>
            <Image
              src={logoUrl}
              alt="Krabben Books"
              width={7880}
              height={1865}
              sizes="(max-width: 640px) 140px, 180px"
              unoptimized
              className="store-footer__logo"
            />
          </Link>
          <p className="store-footer__tagline">{t("description")}</p>
          <p className="store-footer__rights">
            © <CopyrightYear /> Krabben Books. All rights reserved.
          </p>
        </div>

        <nav className="store-footer__col" aria-label={t("explore")}>
          <h2 className="store-footer__col-title">{t("explore")}</h2>
          <Link href="/catalog">{t("browse")}</Link>
          <Link href={{ pathname: "/catalog", query: { type: "ebook" } }}>
            {home("ebooks")}
          </Link>
          <Link href={{ pathname: "/catalog", query: { type: "notebook" } }}>
            {home("notebooks")}
          </Link>
          <Link href="/about">{home("aboutLink")}</Link>
        </nav>

        <nav className="store-footer__col" aria-label={t("account")}>
          <h2 className="store-footer__col-title">{t("account")}</h2>
          <Link href="/account/access">{t("customerAccount")}</Link>
          <Link href="/contact">{t("contact")}</Link>
          <Link href="/newsletter">{t("newsletter")}</Link>
        </nav>
      </div>

      <div className="store-footer__bottom">
        <div className="store-footer__bottom-inner page-width">
          <p>{t("paymentNote")}</p>
          <p>{t("externalPurchaseNote")}</p>
        </div>
      </div>
    </footer>
  );
}