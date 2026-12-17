"use client";

import { usePathname } from "@/i18n/navigation";

import { StoreFrameChrome } from "@/components/store/StoreFrameChrome";

export function StoreChrome({
  locale,
  children,
  footer,
}: {
  locale: string;
  children: React.ReactNode;
  /** Server-rendered footer (pass from a Server Component). */
  footer: React.ReactNode;
}) {
  const pathname = usePathname();
  const isHome = pathname === "/";

  return (
    <div
      className={`store-shell${isHome ? " store-shell--home" : ""}`}
    >
      <StoreFrameChrome locale={locale} mergedHeader={isHome}>
        {children}
      </StoreFrameChrome>
      {footer}
    </div>
  );
}