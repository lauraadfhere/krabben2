import { StoreHeader } from "@/components/store-header";
import { HomeMergedHeader } from "@/components/store/HomeMergedHeader";
import { SiteFooter } from "@/components/store/SiteFooter";
import { StoreFrameChrome } from "@/components/store/StoreFrameChrome";
import { StoreScrollControls } from "@/components/store/StoreScrollControls";

export async function StoreFrame({
  locale,
  mergedHeader = false,
  interiorHeader = false,
  children,
}: {
  locale: string;
  mergedHeader?: boolean;
  interiorHeader?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`store-shell${mergedHeader ? " store-shell--home" : ""}${
        interiorHeader ? " store-shell--interior" : ""
      }`}
    >
      {interiorHeader ? (
        <>
          <StoreHeader locale={locale} />
          <main className="flex-1">{children}</main>
          <StoreScrollControls />
        </>
      ) : (
        <>
          {mergedHeader && <HomeMergedHeader locale={locale} />}
          <StoreFrameChrome locale={locale} mergedHeader={mergedHeader}>
            {children}
          </StoreFrameChrome>
        </>
      )}
      <SiteFooter locale={locale} variant={mergedHeader ? "home" : "default"} />
    </div>
  );
}