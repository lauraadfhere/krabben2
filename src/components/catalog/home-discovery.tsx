import Link from 'next/link';
import {getTranslations} from 'next-intl/server';
import {Directory} from '@/components/catalog/directory';
import {NewsletterSignup} from '@/components/catalog/forms';
import {ProductGrid} from '@/components/catalog/product-card';
import {RecentlyViewed} from '@/components/catalog/recently-viewed';
import {getCatalogSnapshot} from '@/lib/catalog/repository';
import type {PublicProduct} from '@/lib/catalog/types';

function Shelf({id, title, href, linkLabel, products, locale}: {
  id: string;
  title: string;
  href: string;
  linkLabel: string;
  products: PublicProduct[];
  locale: string;
}) {
  if (products.length === 0) return null;
  return (
    <section className="home-shelf page-width" aria-labelledby={id}>
      <div className="home-shelf-heading">
        <h2 id={id}>{title}</h2>
        <Link href={href}>{linkLabel}</Link>
      </div>
      <ProductGrid products={products} locale={locale} label={title} />
    </section>
  );
}

/**
 * Admin-driven homepage discovery sections. Nothing is hard-coded: every
 * shelf comes from published collections, editorial badges, categories,
 * publishers and guides, and is hidden when empty.
 */
export async function HomeDiscovery({locale}: {locale: string}) {
  const [t, snapshot] = await Promise.all([getTranslations('Discovery'), getCatalogSnapshot()]);
  if (snapshot.status === 'demo' || snapshot.status === 'unavailable') {
    return (
      <section className="home-shelf page-width">
        <NewsletterBlock locale={locale} t={t} />
      </section>
    );
  }
  const byId = new Map(snapshot.products.map((product) => [product.id, product]));
  const featuredCollections = snapshot.collections.filter((collection) => collection.featured).slice(0, 3);
  const editorsPicks = snapshot.products
    .filter((product) => product.editorialBadge === 'editors-pick' || product.featured)
    .slice(0, 6);
  const newest = [...snapshot.products].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)).slice(0, 6);
  const topCategories = snapshot.categories.filter((category) => !category.parentId).slice(0, 8);
  const publishers = snapshot.publishers
    .map((publisher) => ({publisher, count: snapshot.products.filter((product) => product.publisher?.id === publisher.id).length}))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => Number(b.publisher.verified) - Number(a.publisher.verified) || b.count - a.count)
    .slice(0, 6);
  const guides = snapshot.guides.filter((guide) => guide.locale === locale).slice(0, 3);
  const guideList = guides.length > 0 ? guides : snapshot.guides.slice(0, 3);

  return (
    <div className="home-discovery">
      {topCategories.length > 0 && (
        <section className="home-shelf page-width" aria-labelledby="home-categories">
          <div className="home-shelf-heading">
            <h2 id="home-categories">{t('shopByCategory')}</h2>
            <Link href={`/${locale}/categories`}>{t('allCategories')}</Link>
          </div>
          <Directory
            label={t('shopByCategory')}
            items={topCategories.map((category) => ({
              id: category.id,
              href: `/${locale}/categories/${category.slug}`,
              name: category.name,
              imageUrl: category.imageUrl
            }))}
          />
        </section>
      )}

      <Shelf id="home-picks" title={t('editorsPicks')} href={`/${locale}/catalog?sort=featured`} linkLabel={t('seeAll')}
        products={editorsPicks} locale={locale} />

      {featuredCollections.map((collection) => (
        <Shelf
          key={collection.id}
          id={`home-collection-${collection.id}`}
          title={collection.sponsored ? `${collection.title} · ${t('sponsored')}` : collection.title}
          href={`/${locale}/collections/${collection.slug}`}
          linkLabel={t('viewCollection')}
          products={collection.productIds.map((id) => byId.get(id)).filter((product): product is PublicProduct => Boolean(product)).slice(0, 6)}
          locale={locale}
        />
      ))}

      <Shelf id="home-new" title={t('newAndRecent')} href={`/${locale}/catalog?sort=newest`} linkLabel={t('seeAll')}
        products={newest} locale={locale} />

      {publishers.length > 0 && (
        <section className="home-shelf page-width" aria-labelledby="home-publishers">
          <div className="home-shelf-heading">
            <h2 id="home-publishers">{t('featuredPublishers')}</h2>
            <Link href={`/${locale}/publishers`}>{t('allPublishers')}</Link>
          </div>
          <Directory
            label={t('featuredPublishers')}
            items={publishers.map(({publisher, count}) => ({
              id: publisher.id,
              href: `/${locale}/publishers/${publisher.slug}`,
              name: publisher.name,
              imageUrl: publisher.logoUrl,
              badge: publisher.verified ? t('verifiedPublisher') : undefined,
              meta: t('productCount', {count})
            }))}
          />
        </section>
      )}

      {guideList.length > 0 && (
        <section className="home-shelf page-width" aria-labelledby="home-guides">
          <div className="home-shelf-heading">
            <h2 id="home-guides">{t('latestGuides')}</h2>
            <Link href={`/${locale}/guides`}>{t('allGuides')}</Link>
          </div>
          <ul className="guide-list guide-list--compact">
            {guideList.map((guide) => (
              <li key={guide.id}>
                <article>
                  <div>
                    <h3><Link href={`/${locale}/guides/${guide.slug}`}>{guide.title}</Link></h3>
                    {guide.excerpt && <p>{guide.excerpt}</p>}
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </section>
      )}

      <RecentlyViewed title={t('recentlyViewed')} clearLabel={t('clearHistory')} />

      <section className="home-shelf page-width">
        <NewsletterBlock locale={locale} t={t} />
      </section>
    </div>
  );
}

function NewsletterBlock({locale, t}: {locale: string; t: Awaited<ReturnType<typeof getTranslations>>}) {
  return (
    <div className="newsletter-block">
      <div>
        <h2>{t('newsletterTitle')}</h2>
        <p>{t('newsletterBody')}</p>
      </div>
      <NewsletterSignup locale={locale} source="home" />
    </div>
  );
}
