import Link from 'next/link';
import {getTranslations} from 'next-intl/server';
import {countryLabel, languageLabel, valueLabel} from '@/components/catalog/labels';
import {ProductGrid} from '@/components/catalog/product-card';
import {ProviderLinks, type ProviderGroup} from '@/components/catalog/provider-links';
import {ReadSampleButton} from '@/components/sample-reader';
import type {PublicEdition, PublicProduct} from '@/lib/catalog/types';

function editionDetail(t: Awaited<ReturnType<typeof getTranslations>>, locale: string, edition: PublicEdition) {
  const parts: string[] = [];
  if (edition.pageCount) parts.push(t('pagesValue', {count: edition.pageCount}));
  if (edition.trimWidth && edition.trimHeight) {
    parts.push(`${edition.trimWidth} × ${edition.trimHeight} ${edition.dimensionUnit ?? ''}`.trim());
  }
  if (edition.interiorType) parts.push(valueLabel(t, edition.interiorType));
  if (edition.binding && edition.binding !== 'digital') parts.push(valueLabel(t, edition.binding));
  if (edition.audioDurationMinutes) {
    parts.push(t('durationValue', {hours: Math.floor(edition.audioDurationMinutes / 60), minutes: edition.audioDurationMinutes % 60}));
  }
  if (edition.language) parts.push(languageLabel(locale, edition.language));
  return parts.join(' · ');
}

function providerAction(t: Awaited<ReturnType<typeof getTranslations>>, format: string, provider: string) {
  if (format === 'audiobook') return t('listenOn', {provider});
  if (format === 'ebook') return t('readOn', {provider});
  if (format) return t('viewFormatOn', {format: valueLabel(t, format).toLocaleLowerCase(), provider});
  return t('viewOn', {provider});
}

/** Builds provider groups per edition (format-specific destinations), then product-level links. */
export async function buildProviderGroups(product: PublicProduct, locale: string): Promise<ProviderGroup[]> {
  const t = await getTranslations('Discovery');
  const groups: ProviderGroup[] = [];
  for (const edition of product.editions) {
    const links = product.links.filter((link) => link.editionId === edition.id);
    if (links.length === 0) continue;
    groups.push({
      key: edition.id,
      heading: edition.editionTitle || valueLabel(t, edition.format),
      detail: editionDetail(t, locale, edition),
      links: links.map((link) => ({
        ...link,
        label: providerAction(t, edition.format, link.providerName),
        territory: countryLabel(locale, link.territoryCode)
      }))
    });
  }
  const general = product.links.filter((link) => !link.editionId);
  if (general.length > 0) {
    groups.push({
      key: 'product',
      heading: valueLabel(t, product.productType),
      detail: '',
      links: general.map((link) => ({
        ...link,
        label: link.legacy ? t('buyAt', {provider: link.providerName}) : providerAction(t, product.format === 'ebook' ? 'ebook' : '', link.providerName),
        territory: countryLabel(locale, link.territoryCode)
      }))
    });
  }
  return groups;
}

/** Under the cover: read sample + provider purchase box. */
export async function ProductSidebar({product, locale}: {product: PublicProduct; locale: string}) {
  const t = await getTranslations('Discovery');
  const groups = await buildProviderGroups(product, locale);
  return (
    <>
      {product.hasSample && <ReadSampleButton bookId={product.id} title={product.title} />}
      {(groups.length > 0 || !product.localPurchase) && (
        <ProviderLinks
          groups={groups}
          productTitle={product.title}
          labels={{
            allOptions: t('allBuyingOptions', {count: groups.reduce((total, group) => total + group.links.length, 0)}),
            title: t('whereToBuy'),
            leaving: t('leavingNotice'),
            affiliate: t('affiliateShort'),
            affiliateLink: t('affiliateDisclosure'),
            disclosureHref: `/${locale}/affiliate-disclosure`,
            none: t('noProviders')
          }}
        />
      )}
    </>
  );
}

/** After the description: identity, formats, specifications and taxonomy links. */
export async function ProductDetails({product, locale}: {product: PublicProduct; locale: string}) {
  const t = await getTranslations('Discovery');
  const facts: Array<[string, React.ReactNode]> = [];
  if (product.subtitle) facts.push([t('subtitle'), product.subtitle]);
  if (product.authors.length > 0) {
    facts.push([t('authors'), product.authors.map((author, index) => (
      <span key={author.id}>{index > 0 && ', '}<Link href={`/${locale}/authors/${author.slug}`}>{author.name}</Link></span>
    ))]);
  }
  if (product.publisher) {
    facts.push([t('publisher'), <Link key="publisher" href={`/${locale}/publishers/${product.publisher.slug}`}>{product.publisher.name}</Link>]);
  }
  facts.push([t('productType'), valueLabel(t, product.productType)]);
  if (product.language) facts.push([t('language'), languageLabel(locale, product.language)]);
  if (product.learningLanguage) facts.push([t('learningLanguage'), languageLabel(locale, product.learningLanguage)]);
  if (product.audience) facts.push([t('audience'), product.audience]);
  if (product.ageMin !== null || product.ageMax !== null) {
    facts.push([t('ageRange'), product.ageMax !== null
      ? t('ageRangeValue', {min: product.ageMin ?? 0, max: product.ageMax})
      : t('agePlus', {min: product.ageMin ?? 0})]);
  }
  if (product.readingLevel) facts.push([t('readingLevel'), valueLabel(t, product.readingLevel)]);
  if (product.series) {
    facts.push([t('series'), product.seriesNumber ? t('seriesValue', {series: product.series, number: product.seriesNumber}) : product.series]);
  }
  if (product.publicationDate) {
    facts.push([t('publicationDate'), new Intl.DateTimeFormat(locale, {dateStyle: 'long'}).format(new Date(product.publicationDate))]);
  }

  return (
    <>
      {product.keyFeatures.length > 0 && (
        <section className="book-preview-section" aria-labelledby="key-features-title">
          <h2 id="key-features-title">{t('keyFeatures')}</h2>
          <ul className="product-feature-list">
            {product.keyFeatures.map((feature) => <li key={feature}>{feature}</li>)}
          </ul>
        </section>
      )}

      <section className="book-preview-section" aria-labelledby="product-info-title">
        <h2 id="product-info-title">{t('productInformation')}</h2>
        <dl className="book-preview-facts">
          {facts.map(([term, value]) => (
            <div key={term}><dt>{term}</dt><dd>{value}</dd></div>
          ))}
        </dl>
      </section>

      {product.editions.length > 0 && (
        <section className="book-preview-section" aria-labelledby="editions-title">
          <h2 id="editions-title">{t('formatsAndEditions')}</h2>
          <div className="edition-table-wrap">
            <table className="edition-table">
              <thead>
                <tr>
                  <th scope="col">{t('format')}</th>
                  <th scope="col">{t('details')}</th>
                  <th scope="col">{t('identifier')}</th>
                  <th scope="col">{t('availableFrom')}</th>
                </tr>
              </thead>
              <tbody>
                {product.editions.map((edition) => {
                  const providers = product.links.filter((link) => link.editionId === edition.id);
                  return (
                    <tr key={edition.id}>
                      <th scope="row">{edition.editionTitle || valueLabel(t, edition.format)}</th>
                      <td>{editionDetail(t, locale, edition) || '—'}</td>
                      <td>{edition.isbn ? `ISBN ${edition.isbn}` : edition.externalId || '—'}</td>
                      <td>{providers.length ? [...new Set(providers.map((link) => link.providerName))].join(', ') : t('notListed')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {(product.categories.length > 0 || product.tags.length > 0) && (
        <section className="book-preview-section" aria-labelledby="explore-more-title">
          <h2 id="explore-more-title">{t('exploreMore')}</h2>
          <ul className="product-taxonomy-links">
            {product.categories.map((category) => (
              <li key={category.id}><Link href={`/${locale}/categories/${category.slug}`}>{category.name}</Link></li>
            ))}
            {product.tags.map((tag) => (
              <li key={tag}><Link href={`/${locale}/catalog?q=${encodeURIComponent(tag)}`}>#{tag}</Link></li>
            ))}
          </ul>
        </section>
      )}

      <aside className="purchase-notice" aria-label={t('howBuyingWorks')}>
        <h2>{t('howBuyingWorks')}</h2>
        <p>{t('howBuyingWorksBody')}</p>
      </aside>
    </>
  );
}

export async function RelatedProducts({products, locale}: {products: PublicProduct[]; locale: string}) {
  if (products.length === 0) return null;
  const t = await getTranslations('Discovery');
  return (
    <section className="page-width related-products" aria-labelledby="related-products-title">
      <h2 id="related-products-title">{t('relatedProducts')}</h2>
      <ProductGrid layout="rail" products={products} locale={locale} />
    </section>
  );
}

/** Book/Product structured data restricted to visible facts: no prices, offers or ratings are invented. */
export function productJsonLd(product: PublicProduct, url: string, siteUrl: string) {
  const isBook = ['ebook', 'audiobook', 'printed-book', 'workbook', 'activity-book', 'coloring-book', 'educational-resource']
    .includes(product.productType);
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {'@type': 'ListItem', position: 1, name: 'Krabben Books', item: siteUrl},
      {'@type': 'ListItem', position: 2, name: 'Catalog', item: `${url.split('/books/')[0]}/catalog`},
      {'@type': 'ListItem', position: 3, name: product.title, item: url}
    ]
  };
  const base: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': isBook ? 'Book' : 'Product',
    name: product.title,
    url,
    description: product.shortDescription || product.description.slice(0, 300),
    ...(product.coverUrl ? {image: product.coverUrl} : {}),
    ...(product.language ? {inLanguage: product.language} : {})
  };
  if (isBook) {
    base.author = (product.authors.length ? product.authors.map((author) => author.name) : [product.authorName])
      .filter(Boolean)
      .map((name) => ({'@type': 'Person', name}));
    if (product.publisher) base.publisher = {'@type': 'Organization', name: product.publisher.name};
    if (product.isbn) base.isbn = product.isbn;
    if (product.pageCount) base.numberOfPages = product.pageCount;
    if (product.publicationDate) base.datePublished = product.publicationDate.slice(0, 10);
    if (product.editions.length > 0) {
      base.workExample = product.editions.map((edition) => ({
        '@type': 'Book',
        name: edition.editionTitle || product.title,
        bookFormat: edition.format === 'ebook' ? 'https://schema.org/EBook'
          : edition.format === 'audiobook' ? 'https://schema.org/AudiobookFormat'
            : edition.format === 'hardcover' ? 'https://schema.org/Hardcover'
              : 'https://schema.org/Paperback',
        ...(edition.isbn ? {isbn: edition.isbn} : {}),
        ...(edition.pageCount ? {numberOfPages: edition.pageCount} : {})
      }));
    }
  } else if (product.publisher) {
    base.brand = {'@type': 'Brand', name: product.publisher.name};
  }
  return [base, breadcrumb];
}
