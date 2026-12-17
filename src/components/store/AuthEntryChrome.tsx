import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  locale: string;
  backLabel: string;
  children: ReactNode;
  variant?: "account" | "admin";
};

export function AuthEntryChrome({
  locale,
  backLabel,
  children,
  variant = "account",
}: Props) {
  return (
    <main className={`portal-page auth-entry-page auth-entry-page--${variant}`}>
      <header className="portal-header auth-entry-header">
        <Link className="portal-brand-logo" href={`/${locale}`} aria-label={backLabel}>
          <Image
            src="/brand-logo.png"
            alt="Krabben Books"
            width={280}
            height={90}
            className="h-auto w-full"
            priority
          />
        </Link>
        <Link className="portal-back-link" href={`/${locale}`}>
          {backLabel}
        </Link>
      </header>

      <div className="auth-entry-split">
        <aside className="auth-entry-promo" aria-label="Platform features">
          <p className="auth-entry-promo-eyebrow">Read · Manage · Publish</p>
          <h2 className="auth-entry-promo-title">
            EPUB &amp; PDF reading, notebooks, and full book admin — one account.
          </h2>
          <ul className="auth-entry-promo-list">
            <li>Amazon-style reader with themes, font size, and progress</li>
            <li>Upload ebooks, notebooks, and paperbacks from Admin</li>
            <li>Same Appwrite backend — stronger storefront on top</li>
          </ul>
        </aside>
        <div className="auth-entry-layout">{children}</div>
      </div>
    </main>
  );
}