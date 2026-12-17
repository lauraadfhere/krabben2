import Link from 'next/link';
import {getTranslations} from 'next-intl/server';
import {valueLabel} from '@/components/catalog/labels';
import {RatingStars} from '@/components/rating-stars';
import {SaveForLaterButton} from '@/components/save-for-later-button';
import type {PublicProduct} from '@/lib/catalog/types';

export function productHref(locale: string, product: Pick<PublicProduct, 'id'>) {
  return `/${locale}/books/${encodeURIComponent(product.id)}`;
}

function CardCover({product, eager}: {product: PublicProduct; eager?: boolean}) {
  return product.coverUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- covers come from Cloudinary/Appwrite and are already sized
    <img
      src={product.coverUrl}
      alt={product.coverAlt}
      width={300}
      height={400}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
    />
  ) : (
    <span className="catalog-card-fallback">
      <strong>{product.title}</strong>
      <span>{product.authorName}</span>
    </span>
  );
}

/**
 * Card used across catalog, category, publisher, collection and guide pages.
 * The action opens the product page; provider choices are only shown there,
 * so the destination is always clear before leaving the site.
 */
export async function ProductCard({
  product,
  locale,
  layout = 'grid',
  eager = false
}: {
  product: PublicProduct;
  locale: string;
  layout?: 'grid' | 'list' | 'rail';
  eager?: boolean;
}) {
  const [t, bookT, communityT] = await Promise.all([
    getTranslations('Discovery'),
    getTranslations('BookPreview'),
    getTranslations('Community')
  ]);
  const href = productHref(locale, product);
  const providers = [...new Set(product.links.map((link) => link.providerName))];
  return (
    <li className={`catalog-card catalog-card--${layout}`}>
      <Link className="catalog-card-cover" href={href} tabIndex={-1} aria-hidden="true">
        <CardCover product={product} eager={eager} />
        {product.editorialBadge && (
          <span className={`catalog-badge catalog-badge--${product.editorialBadge}`}>
            {valueLabel(t, product.editorialBadge)}
          </span>
        )}
      </Link>
      <div className="catalog-card-body">
        <p className="catalog-card-type">
          {valueLabel(t, product.productType)}
          {product.formats.length > 1 && <span> · {t('formatCount', {count: product.formats.length})}</span>}
          {product.sponsored && <span className="catalog-sponsored">{t('sponsored')}</span>}
        </p>
        <h3><Link href={href}>{product.title}</Link></h3>
        {product.subtitle && <p className="catalog-card-subtitle">{product.subtitle}</p>}
        <p className="catalog-card-author">{product.authorName}</p>
        {(layout === 'list' || product.shortDescription) && (
          <p className="catalog-card-summary">{product.shortDescription || product.description}</p>
        )}
        {layout === 'list' && providers.length > 0 && (
          <p className="catalog-card-providers">{t('availableAt', {providers: providers.slice(0, 3).join(', ')})}</p>
        )}
        <div className="card-meta-row">
          <RatingStars
            average={product.rating?.average}
            count={product.rating?.count}
            label={communityT('averageLabel', {value: String(product.rating?.average ?? '')})}
            countLabel={communityT('ratingCount', {count: product.rating?.count ?? 0})}
          />
          {!product.isDemo && (
            <SaveForLaterButton
              iconOnly
              bookId={product.id}
              title={product.title}
              author={product.authorName}
              labels={{save: bookT('saveForLater'), remove: bookT('removeFromSaved')}}
            />
          )}
        </div>
        <Link className="catalog-card-action" href={href}>
          {product.productType === 'ebook' || product.productType === 'audiobook' || product.productType === 'printed-book'
            ? t('viewBook')
            : t('viewProduct')}
        </Link>
      </div>
    </li>
  );
}

export async function ProductGrid({
  products,
  locale,
  layout = 'grid',
  label
}: {
  products: PublicProduct[];
  locale: string;
  layout?: 'grid' | 'list' | 'rail';
  label?: string;
}) {
  return (
    <ul className={`catalog-grid catalog-grid--${layout}`} aria-label={label}>
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} locale={locale} layout={layout} eager={index < 4} />
      ))}
    </ul>
  );
}
