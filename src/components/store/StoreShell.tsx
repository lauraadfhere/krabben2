import { Suspense } from "react";

import { SiteFooter } from "@/components/store/SiteFooter";
import { StoreChrome } from "@/components/store/StoreChrome";
import { StoreFrame } from "@/components/store/StoreFrame";
import { StoreFrameChrome } from "@/components/store/StoreFrameChrome";

export function StoreShell({
  children,
  locale,
  /** When set, skips client pathname logic (safe for static/prerendered routes). */
  headerMerged,
  /** Sticky yellow header with logo, menu, search, and utilities (book/catalog). */
  interiorHeader,
}: {
  children: React.ReactNode;
  locale: string;
  headerMerged?: boolean;
  interiorHeader?: boolean;
}) {
  if (interiorHeader) {
    return (
      <StoreFrame locale={locale} interiorHeader>
        {children}
      </StoreFrame>
    );
  }

  if (headerMerged !== undefined) {
    return (
      <StoreFrame locale={locale} mergedHeader={headerMerged}>
        {children}
      </StoreFrame>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="store-shell">
          <StoreFrameChrome locale={locale} mergedHeader={false}>
            {children}
          </StoreFrameChrome>
          <SiteFooter locale={locale} />
        </div>
      }
    >
      <StoreChrome locale={locale} footer={<SiteFooter locale={locale} />}>
        {children}
      </StoreChrome>
    </Suspense>
  );
}