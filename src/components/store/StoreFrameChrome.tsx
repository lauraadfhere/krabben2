import { SiteHeader } from "@/components/store/SiteHeader";
import { StoreScrollControls } from "@/components/store/StoreScrollControls";
import { StoreTopBar } from "@/components/store/StoreTopBar";

/** Client-safe store chrome (no server-only footer / branding). */
export function StoreFrameChrome({
  locale,
  mergedHeader = false,
  children,
}: {
  locale: string;
  mergedHeader?: boolean;
  children: React.ReactNode;
}) {
  if (mergedHeader) {
    return (
      <>
        <main className="flex-1">{children}</main>
        <StoreScrollControls />
      </>
    );
  }

  return (
    <>
      <StoreTopBar />
      <SiteHeader locale={locale} merged={false} />
      <main className="flex-1">{children}</main>
      <StoreScrollControls />
    </>
  );
}