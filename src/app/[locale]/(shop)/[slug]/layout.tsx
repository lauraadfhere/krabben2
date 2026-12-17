import { StoreShell } from "@/components/store/StoreShell";
import { setRequestLocale } from "next-intl/server";

export default async function StoreContentLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <StoreShell locale={locale} interiorHeader>
      {children}
    </StoreShell>
  );
}