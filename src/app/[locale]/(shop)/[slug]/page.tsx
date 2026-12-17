import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";

import { isStoreContentSlug, SiteSlugPage } from "@/components/store/site-slug-page";
import { routing } from "@/i18n/routing";
import { getPolicyContent, policySlugs, type PolicySlug } from "@/lib/policy-content";
import { createPageMetadata } from "@/lib/seo";

export const instant = false;

type Props = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ topic?: string; page?: string; status?: string }>;
};

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    policySlugs.map((slug) => ({ locale, slug })),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isStoreContentSlug(slug)) {
    return { title: "Not found" };
  }
  const content = await getPolicyContent(locale, slug as PolicySlug).catch(() => null);
  const title = content?.title ?? slug;
  const description = content?.intro ?? title;
  return createPageMetadata({
    locale,
    path: `/${slug}`,
    title,
    description,
    keywords: [title, "Krabben Books"],
  });
}

export default async function StoreContentRoute({ params, searchParams }: Props) {
  const [{ locale, slug }, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);

  if (!isStoreContentSlug(slug)) {
    notFound();
  }

  return <SiteSlugPage locale={locale} slug={slug} searchParams={query} />;
}