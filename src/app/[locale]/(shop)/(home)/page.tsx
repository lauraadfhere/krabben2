import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { JsonLd } from "@/components/catalog/json-ld";
import { createPageMetadata, siteOrganizationJsonLd, siteWebSiteJsonLd } from "@/lib/seo";
import { routing } from "@/i18n/routing";

import { HeroSearch } from "@/components/store/HeroSearch";
import { HomeProductShelf } from "@/components/store/HomeProductShelf";
import { Link } from "@/i18n/navigation";
import { getStorefrontShelves } from "@/lib/storefront";

type Props = { params: Promise<{ locale: string }> };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "HomePage" });
  return createPageMetadata({
    locale,
    path: "",
    title: t("discoveryTitle"),
    description: t("heroDescription"),
    keywords: [
      "Krabben Books",
      "ebooks",
      "paperbacks",
      "notebooks",
      "UK bookstore",
      "krabben.co.uk",
    ],
  });
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("HomePage");
  const { all, ebooks, notebooks, paperbacks, featured } =
    await getStorefrontShelves();
  const heroFeatured = (
    featured.length > 0 ? featured : all
  ).slice(0, 8);

  return (
    <>
      <JsonLd data={[siteOrganizationJsonLd(), siteWebSiteJsonLd(locale)]} />
      <section className="store-hero store-hero--home">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <Image
            src="/brand-logo.png"
            alt="Krabben Books"
            width={280}
            height={90}
            className="store-hero-logo"
            priority
          />
          <h1 className="store-hero-title store-hero-title--home">
            {t("heroTitle")}
          </h1>
          <p className="store-hero-lead store-hero-lead--home mx-auto max-w-lg">
            Ebooks, notebooks &amp; paperbacks — read online or download.
          </p>
          <HeroSearch />
          {all.length > 0 && (
            <p className="store-hero-stats">
              {ebooks.length} ebooks · {notebooks.length} notebooks ·{" "}
              {paperbacks.length} paperbacks
            </p>
          )}
        </div>
        <div id="home-hero-scroll-sentinel" className="home-hero-scroll-sentinel" aria-hidden />
      </section>

      {all.length === 0 ? (
        <section className="store-shelf-section mx-auto max-w-6xl px-4 sm:px-6">
          <p className="store-empty-panel px-6 py-10 text-center text-sm leading-relaxed">
            Connect <code>.env.local</code> and run{" "}
            <code>yarn appwrite:setup</code>, then add books in{" "}
            <Link href="/admin">Admin</Link>.
          </p>
        </section>
      ) : (
        <>
          <HomeProductShelf
            id="featured"
            eyebrow="From Appwrite"
            title="Featured &amp; new"
            books={heroFeatured}
            catalogFilter="all"
          />
          <HomeProductShelf
            eyebrow="Digital"
            title="Ebooks"
            books={ebooks}
            catalogFilter="ebook"
          />
          <HomeProductShelf
            eyebrow="Write &amp; plan"
            title="Notebooks"
            books={notebooks}
            catalogFilter="notebook"
          />
          <HomeProductShelf
            eyebrow="Print"
            title="Paperbacks"
            books={paperbacks}
            catalogFilter="paperback"
          />
        </>
      )}
    </>
  );
}