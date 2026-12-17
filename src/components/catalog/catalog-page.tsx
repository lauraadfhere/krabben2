import type {Metadata} from 'next';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Breadcrumbs} from '@/components/catalog/breadcrumbs';
import {CatalogBrowser} from '@/components/catalog/catalog-browser';
import {RecentlyViewed} from '@/components/catalog/recently-viewed';
import {StoreHeader} from '@/components/store-header';
import {getCatalogSnapshot} from '@/lib/catalog/repository';
import {parseCatalogQuery} from '@/lib/catalog/search';
import type {CatalogQuery} from '@/lib/catalog/types';
import {createPageMetadata} from '@/lib/seo';

export type CatalogLanding = {
  path: string;
  key: 'catalog' | 'ebooks' | 'audiobooks' | 'journals' | 'workbooks';
  preset?: Partial<CatalogQuery>;
};

type PageProps = {
  params: Promise<{locale: string}>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function catalogLandingMetadata(landing: CatalogLanding, {params, searchParams}: PageProps): Promise<Metadata> {
  const [{locale}, raw] = await Promise.all([params, searchParams]);
  const t = await getTranslations({locale, namespace: 'Discovery'});
  const query = parseCatalogQuery(raw);
  // Filtered, sorted and paginated variants are not indexed; the canonical is the clean landing URL.
  const filtered = Object.entries(query).some(([key, value]) => value !== undefined && !(key === 'page' && value === 1));
  return createPageMetadata({
    locale,
    path: landing.path,
    title: t(`landing_${landing.key}_title`),
    description: t(`landing_${landing.key}_description`),
    keywords: [t(`landing_${landing.key}_title`), 'Krabben Books'],
    index: !filtered
  });
}

export async function CatalogLandingPage({landing, params, searchParams}: PageProps & {landing: CatalogLanding}) {
  const [{locale}, raw] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const [t, snapshot] = await Promise.all([getTranslations('Discovery'), getCatalogSnapshot()]);
  const query = parseCatalogQuery(raw);
  const view = raw.view === 'list' ? 'list' : 'grid';
  const title = t(`landing_${landing.key}_title`);

  return (
    <>
      <StoreHeader locale={locale} />
      <main className="page-width discovery-page">
        <Breadcrumbs
          label={t('breadcrumb')}
          items={[
            {label: t('home'), href: `/${locale}`},
            ...(landing.key === 'catalog' ? [] : [{label: t('landing_catalog_title'), href: `/${locale}/catalog`}]),
            {label: title}
          ]}
        />
        <header className="discovery-heading">
          <h1>{title}</h1>
          <p>{t(`landing_${landing.key}_description`)}</p>
        </header>
        <CatalogBrowser
          snapshot={snapshot}
          locale={locale}
          basePath={`/${locale}${landing.path}`}
          query={query}
          preset={landing.preset}
          view={view}
          title={title}
        />
      </main>
      <RecentlyViewed title={t('recentlyViewed')} clearLabel={t('clearHistory')} />
    </>
  );
}
