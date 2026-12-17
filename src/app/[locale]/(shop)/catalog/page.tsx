import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { createPageMetadata } from "@/lib/seo";
import { routing } from "@/i18n/routing";

import { Breadcrumbs } from "@/components/catalog/breadcrumbs";
import { BookCard } from "@/components/store/BookCard";
import { CatalogFilters } from "@/components/store/CatalogFilters";
import { getStorefrontBooks, type StorefrontFilter } from "@/lib/storefront";

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string; type?: string }>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
  searchParams,
}: Props): Promise<Metadata> {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  const t = await getTranslations({ locale, namespace: "Discovery" });
  const filtered = Boolean(query.q?.trim() || query.type);
  return createPageMetadata({
    locale,
    path: "/catalog",
    title: t("landing_catalog_title"),
    description: t("landing_catalog_description"),
    keywords: [t("landing_catalog_title"), "Krabben Books", "catalog"],
    index: !filtered,
  });
}

function parseFilter(type: string | undefined): StorefrontFilter {
  if (type === "ebook" || type === "notebook" || type === "paperback") return type;
  return "all";
}

export default async function CatalogPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { q, type } = await searchParams;
  setRequestLocale(locale);

  const filter = parseFilter(type);
  const query = q?.trim().toLowerCase() ?? "";
  const t = await getTranslations("Discovery");
  const home = await getTranslations("HomePage");
  const books = await getTranslations("Books");
  let catalogBooks = await getStorefrontBooks(filter);
  if (query) {
    catalogBooks = catalogBooks.filter(
      (book) =>
        book.title.toLowerCase().includes(query) ||
        book.author.toLowerCase().includes(query),
    );
  }

  const filterLabels = {
    all: books("allFormats"),
    ebook: home("ebooks"),
    notebook: home("notebooks"),
    paperback: home("paperbacks"),
  };

  return (
    <main className="page-width discovery-page catalog-store-page">
      <Breadcrumbs
        label={t("breadcrumb")}
        items={[
          { label: t("home"), href: `/${locale}` },
          { label: t("landing_catalog_title") },
        ]}
      />
      <header className="discovery-heading">
        {q?.trim() ? (
          <p className="store-shelf-eyebrow">{t("noResultsFor", { query: q.trim() })}</p>
        ) : null}
        <h1>{t("landing_catalog_title")}</h1>
        <p>{t("landing_catalog_description")}</p>
      </header>
      <CatalogFilters
        active={filter}
        query={q ?? ""}
        labels={filterLabels}
      />
      {catalogBooks.length === 0 ? (
        <div className="catalog-empty" role="status">
          <p>{query ? t("noResultsFor", { query: q ?? "" }) : t("noResults")}</p>
          <p className="catalog-empty-hint">{t("noResultsHint")}</p>
        </div>
      ) : (
        <ul className="catalog-grid catalog-store-grid">
          {catalogBooks.map((book) => (
            <li key={book.$id}>
              <BookCard book={book} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}