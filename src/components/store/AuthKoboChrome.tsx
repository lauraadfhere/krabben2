import Image from "next/image";
import { Link } from "@/i18n/navigation";
import type { ReactNode } from "react";

export function AuthKoboChrome({
  locale,
  backLabel,
  children,
}: {
  locale: string;
  backLabel: string;
  children: ReactNode;
}) {
  void locale;

  return (
    <main className="auth-kobo-page">
      <div className="auth-kobo-top">
        <Link href="/" className="auth-kobo-logo" aria-label={backLabel}>
          <Image
            src="/brand-logo.png"
            alt="Krabben Books"
            width={280}
            height={90}
            className="auth-kobo-logo-img"
            priority
          />
        </Link>
        <Link href="/" className="auth-kobo-back">
          {backLabel}
        </Link>
      </div>
      <div className="auth-kobo-center">{children}</div>
    </main>
  );
}