"use client";

import Image from "next/image";
import { useState } from "react";
import { useTranslations } from "next-intl";

import { CartLink } from "@/components/cart-context";
import { LocaleLinks } from "@/components/locale-links";
import { SavedBooksLink } from "@/components/saved-books-context";
import { SocialLinks } from "@/components/social-links";
import { Link } from "@/i18n/navigation";

const navLinks = [
  { href: "/" as const, labelKey: "navHome" as const },
  { href: { pathname: "/catalog", query: { type: "ebook" } }, labelKey: "ebooks" as const },
  { href: { pathname: "/catalog", query: { type: "notebook" } }, labelKey: "notebooks" as const },
  { href: "/catalog" as const, labelKey: "catalogLink" as const },
];

export function SiteHeader({
  locale,
  merged = false,
  logoUrl = "/brand-logo.png",
}: {
  locale: string;
  merged?: boolean;
  logoUrl?: string;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const t = useTranslations("HomePage");
  const localeNames = {en: t("english"), fr: t("french"), ar: t("arabic")} as const;

  const menuButton = (
    <button
      type="button"
      className="store-header__menu-btn"
      aria-expanded={menuOpen}
      aria-controls="store-primary-nav"
      onClick={() => setMenuOpen((open) => !open)}
    >
      <span className="visually-hidden">{menuOpen ? t("closeMenu") : t("openMenu")}</span>
      <svg aria-hidden viewBox="0 0 24 24" width="24" height="24">
        {menuOpen ? (
          <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" />
        ) : (
          <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" />
        )}
      </svg>
    </button>
  );

  return (
    <header
      className={
        merged
          ? "store-header store-header--merged store-header--home-band store-header--home-one"
          : "store-header sticky store-header--inner"
      }
    >
      <div
        className={
          merged
            ? "store-header__inner store-header__inner--compact store-header__inner--home-one page-width"
            : "store-header__inner page-width"
        }
      >
        {merged && (
          <Link className="store-header__home-brand" href="/" aria-label="Krabben Books">
            <Image
              src={logoUrl}
              alt=""
              width={190}
              height={48}
              className="store-header__home-brand-img"
              priority
              unoptimized={logoUrl.startsWith("http")}
            />
          </Link>
        )}

        {merged ? (
          <div className="store-header__home-toolbar">
            <div className="store-header__home-toolbar-desktop">
              <SocialLinks />
            </div>
            <Link className="utility-icon account-icon" href="/account/access" aria-label={t("accountLink")}>
              <svg aria-hidden viewBox="0 0 24 24">
                <circle cx="12" cy="8" r="3.3" />
                <path d="M5 20c.5-3.5 3.2-5.8 7-5.8s6.5 2.3 7 5.8" />
              </svg>
            </Link>
            <SavedBooksLink locale={locale} label={t("savedLink")} />
            <CartLink locale={locale} label={t("cartLink")} />
            <nav className="language-switcher" aria-label={t("languageLabel")}>
              <LocaleLinks locale={locale} names={localeNames} />
            </nav>
            {menuButton}
          </div>
        ) : (
          menuButton
        )}

        <nav
          id="store-primary-nav"
          className={`store-header__nav${menuOpen ? " is-open" : ""}`}
          aria-label="Primary"
        >
          {navLinks.map((link) => (
            <Link
              key={link.labelKey}
              href={link.href}
              className="store-nav-link"
              onClick={() => setMenuOpen(false)}
            >
              {t(link.labelKey)}
            </Link>
          ))}
          {merged && menuOpen && (
            <div className="store-header__nav-social">
              <SocialLinks />
            </div>
          )}
        </nav>

        <div className={`store-header__aside${menuOpen ? " is-open" : ""}`}>
          {!merged && <SocialLinks />}
          <Link
            href="/account/access"
            className="store-nav-link store-nav-link--emphasis"
            onClick={() => setMenuOpen(false)}
          >
            {t("signIn")}
          </Link>
          <Link className="store-nav-link" href="/account/signup" onClick={() => setMenuOpen(false)}>
            {t("join")}
          </Link>
        </div>
      </div>
    </header>
  );
}