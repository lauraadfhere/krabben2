import Link from 'next/link';
import {getTranslations} from 'next-intl/server';
import {languageLabel, valueLabel} from '@/components/catalog/labels';
import {ProductGrid} from '@/components/catalog/product-card';
import {SearchTracker} from '@/components/catalog/search-tracker';
import {queryCatalog} from '@/lib/catalog/search';
import type {CatalogQuery, CatalogSnapshot, Facet} from '@/lib/catalog/types';

type FacetKey = 'type' | 'format' | 'category' | 'language' | 'publisher' | 'interior' | 'binding' | 'level';
const facetOrder: FacetKey[] = ['type', 'format', 'category', 'language', 'publisher', 'level', 'interior', 'binding'];
const sorts = ['featured', 'relevance', 'newest', 'updated', 'title'] as const;

export function catalogHref(basePath: string, query: CatalogQuery & {view?: string}, overrides: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  const merged: Record<string, unknown> = {...query, ...overrides};
  for (const key of ['q', 'type', 'format', 'category', 'language', 'publisher', 'author', 'level', 'interior', 'binding', 'age', 'sort', 'view', 'page']) {
    const value = merged[key];
    if (value === undefined || value === '' || value === null) continue;
    if (key === 'page' && Number(value) <= 1) continue;
    params.set(key, String(value));
  }
  const search = params.toString();
  return search ? `${basePath}?${search}` : basePath;
}

/**
 * Server-rendered catalog listing. Filters are plain links and GET forms, so
 * search, filtering, sorting and pagination work without JavaScript and every
 * state has a shareable, crawlable URL. Preset filters (e.g. product type on
 * /ebooks) are fixed and hidden from the sidebar.
 */
export async function CatalogBrowser({
  snapshot,
  locale,
  basePath,
  query,
  preset = {},
  view = 'grid',
  title,
  showSearch = true
}: {
  snapshot: CatalogSnapshot;
  locale: string;
  basePath: string;
  query: CatalogQuery;
  preset?: Partial<CatalogQuery>;
  view?: 'grid' | 'list';
  title?: string;
  showSearch?: boolean;
}) {
  const t = await getTranslations('Discovery');
  const effective: CatalogQuery = {...query, ...preset};
  const result = queryCatalog(snapshot, effective);
  const linkQuery = {...query, view: view === 'list' ? 'list' : undefined};
  const facetLabel = (key: FacetKey, facet: Facet) =>
    key === 'language' ? languageLabel(locale, facet.value)
      : key === 'category' || key === 'publisher' ? facet.label
        : valueLabel(t, facet.value);
  const activeFilters = facetOrder.filter((key) => query[key] && !preset[key]);
  const sortValue = query.sort ?? (query.q ? 'relevance' : 'featured');

  return (
    <div className="catalog-browser">
      {query.q && <SearchTracker query={query.q} resultCount={result.total} />}
      <details className="catalog-filters" open>
        <summary>{t('filters')}{activeFilters.length > 0 && ` (${activeFilters.length})`}</summary>
        <div className="catalog-filters-body">
          {showSearch && (
            <form className="catalog-filter-search" action={basePath} method="get" role="search">
              <label htmlFor="catalog-q">{t('searchWithin')}</label>
              <div>
                <input id="catalog-q" name="q" type="search" maxLength={100} defaultValue={query.q ?? ''} />
                {facetOrder.filter((key) => query[key] && !preset[key]).map((key) => (
                  <input key={key} type="hidden" name={key} value={String(query[key])} />
                ))}
                <button type="submit">{t('go')}</button>
              </div>
            </form>
          )}
          {facetOrder.map((key) => {
            if (preset[key]) return null;
            const facets = result.facets[key];
            if (facets.length === 0) return null;
            return (
              <fieldset className="catalog-facet" key={key}>
                <legend>{t(`facet_${key}`)}</legend>
                <ul>
                  {facets.slice(0, 12).map((facet) => {
                    const active = query[key] === facet.value;
                    return (
                      <li key={facet.value}>
                        <Link
                          href={catalogHref(basePath, linkQuery, {[key]: active ? undefined : facet.value, page: undefined})}
                          aria-current={active ? 'true' : undefined}
                          className={active ? 'is-active' : undefined}
                          rel="nofollow"
                        >
                          <span className="catalog-facet-check" aria-hidden="true" />
                          <span>{facetLabel(key, facet)}</span>
                          <small>{facet.count}</small>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </fieldset>
            );
          })}
          {activeFilters.length > 0 && (
            <Link className="catalog-clear" href={catalogHref(basePath, {q: query.q, view: linkQuery.view}, {})}>
              {t('clearFilters')}
            </Link>
          )}
        </div>
      </details>

      <div className="catalog-results">
        <div className="catalog-toolbar">
          <p className="catalog-count" aria-live="polite">
            {query.q
              ? t('resultsFor', {count: result.total, query: query.q})
              : t('resultCount', {count: result.total})}
            {title && <span className="visually-hidden"> – {title}</span>}
          </p>
          <form className="catalog-sort" action={basePath} method="get">
            {Object.entries({...query, sort: undefined, page: undefined, view: linkQuery.view})
              .filter(([, value]) => value !== undefined && value !== '')
              .map(([key, value]) => <input key={key} type="hidden" name={key} value={String(value)} />)}
            <label htmlFor="catalog-sort">{t('sortBy')}</label>
            <select id="catalog-sort" name="sort" defaultValue={sortValue}>
              {sorts.filter((sort) => sort !== 'relevance' || query.q).map((sort) => (
                <option key={sort} value={sort}>{t(`sort_${sort}`)}</option>
              ))}
            </select>
            <button type="submit">{t('apply')}</button>
          </form>
          <nav className="catalog-view-toggle" aria-label={t('layout')}>
            <Link href={catalogHref(basePath, {...query}, {view: undefined})} aria-current={view === 'grid' ? 'true' : undefined} rel="nofollow">
              {t('gridView')}
            </Link>
            <Link href={catalogHref(basePath, {...query}, {view: 'list'})} aria-current={view === 'list' ? 'true' : undefined} rel="nofollow">
              {t('listView')}
            </Link>
          </nav>
        </div>

        {activeFilters.length > 0 && (
          <ul className="catalog-chips" aria-label={t('activeFilters')}>
            {activeFilters.map((key) => {
              const facet = result.facets[key].find((item) => item.value === query[key]);
              return (
                <li key={key}>
                  <Link href={catalogHref(basePath, linkQuery, {[key]: undefined, page: undefined})} rel="nofollow">
                    {t(`facet_${key}`)}: {facet ? facetLabel(key, facet) : String(query[key])}
                    <span aria-label={t('removeFilter')}> ×</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        {snapshot.status === 'unavailable' ? (
          <p className="catalog-empty" role="alert">{t('catalogUnavailable')}</p>
        ) : result.total === 0 ? (
          <div className="catalog-empty">
            <h2>{query.q ? t('noResultsFor', {query: query.q}) : t('noResults')}</h2>
            <p>{t('noResultsHint')}</p>
            {result.suggestions.length > 0 && (
              <ul className="product-taxonomy-links">
                {result.suggestions.map((slug) => {
                  const category = snapshot.categories.find((item) => item.slug === slug);
                  return category ? (
                    <li key={slug}><Link href={`/${locale}/categories/${slug}`}>{category.name}</Link></li>
                  ) : null;
                })}
              </ul>
            )}
            <Link className="portal-primary-button" href={`/${locale}/catalog`}>{t('browseAll')}</Link>
          </div>
        ) : (
          <ProductGrid products={result.items} locale={locale} layout={view} label={title} />
        )}

        {result.pageCount > 1 && (
          <nav className="catalog-pagination" aria-label={t('pagination')}>
            {result.page > 1 && (
              <Link href={catalogHref(basePath, linkQuery, {page: result.page - 1})} rel="prev">{t('previous')}</Link>
            )}
            {Array.from({length: result.pageCount}, (_, index) => index + 1)
              .filter((page) => page === 1 || page === result.pageCount || Math.abs(page - result.page) <= 2)
              .map((page, index, pages) => (
                <span key={page}>
                  {index > 0 && pages[index - 1] !== page - 1 && <span aria-hidden="true">…</span>}
                  <Link
                    href={catalogHref(basePath, linkQuery, {page})}
                    aria-current={page === result.page ? 'page' : undefined}
                  >
                    {page}
                  </Link>
                </span>
              ))}
            {result.page < result.pageCount && (
              <Link href={catalogHref(basePath, linkQuery, {page: result.page + 1})} rel="next">{t('next')}</Link>
            )}
          </nav>
        )}
      </div>
    </div>
  );
}
