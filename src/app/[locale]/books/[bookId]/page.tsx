import type {Metadata} from 'next';
import {AppwriteException} from 'node-appwrite';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {BookPreview} from '@/components/book-preview';
import {JsonLd} from '@/components/catalog/json-ld';
import {productHref} from '@/components/catalog/product-card';
import {ProductDetails, ProductSidebar, RelatedProducts, productJsonLd} from '@/components/catalog/product-discovery';
import {ProductViewTracker, RecentlyViewed} from '@/components/catalog/recently-viewed';
import {ExperienceRating, ProductCommunity} from '@/components/product-community';
import {getCatalogSnapshot} from '@/lib/catalog/repository';
import {relatedProducts} from '@/lib/catalog/search';
import {
  AppwriteConfigurationError,
  appwriteConfig,
  createAdminDatabases
} from '@/lib/appwrite/server';
import {demoBooks} from '@/lib/store/demo-books';
import type {BookDocument, CatalogBook} from '@/lib/store/types';
import type {PublicProduct} from '@/lib/catalog/types';
import {getCatalogBook} from '@/lib/catalog/public-book';
import {createPageMetadata, SITE_URL} from '@/lib/seo';

type BookPageProps = {
  params: Promise<{locale: string; bookId: string}>;
};

/** Just enough of a product for the recommendation shelves under the product page. */
function toShelfBook(product: PublicProduct): CatalogBook {
  return {
    $id: product.id,
    title: product.title,
    author: product.authorName,
    format: product.format as CatalogBook['format'],
    description: '',
    richDescriptionHtml: '',
    aPlusHtml: '',
    coverFileId: '',
    coverUrl: product.coverUrl,
    priceMinor: product.priceMinor,
    currency: product.currency,
    stockQuantity: 0,
    categories: product.legacyCategories
  };
}

export async function generateMetadata({params}: BookPageProps): Promise<Metadata> {
  const {locale, bookId} = await params;
  const t = await getTranslations({locale, namespace: 'BookPreview'});
  const product = (await getCatalogSnapshot()).products.find((item) => item.id === bookId);
  if (product && !product.isDemo) {
    const description = product.seoDescription || product.shortDescription || product.description;
    const metadata = createPageMetadata({
      locale,
      path: `/books/${encodeURIComponent(bookId)}`,
      title: product.seoTitle || `${product.title}${product.authorName ? ` – ${product.authorName}` : ''}`,
      description: `${description.slice(0, 155)}${description.length > 155 ? '…' : ''}`,
      keywords: [product.title, product.authorName, product.publisher?.name ?? '', ...product.tags].filter(Boolean)
    });
    if (product.coverUrl) {
      metadata.openGraph = {...metadata.openGraph, images: [{url: product.coverUrl, alt: product.coverAlt}]};
      metadata.twitter = {...metadata.twitter, images: [product.coverUrl]};
    }
    return metadata;
  }
  let book: Pick<BookDocument, 'title' | 'author' | 'description'> | null = null;
  let isDemo = false;

  try {
    const result = await createAdminDatabases().getDocument<BookDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.booksCollectionId,
      bookId
    );
    if (result.status === 'published') {
      book = {title: result.title, author: result.author, description: result.description};
    }
  } catch (error) {
    if (error instanceof AppwriteConfigurationError) {
      if (process.env.NODE_ENV === 'development') {
        const demoBook = demoBooks.find((item) => item.$id === bookId);
        if (demoBook) {
          book = {title: demoBook.title, author: demoBook.author, description: demoBook.description};
          isDemo = true;
        }
      } else {
        console.error('Book metadata is unavailable because Appwrite is not configured.', error);
      }
    } else if (error instanceof AppwriteException) {
      if (error.code !== 404) {
        console.error('Book metadata could not be loaded from Appwrite.', error);
      }
    } else {
      throw error;
    }
  }

  const title = book?.title ?? t('notFound');
  const description = book
    ? `${book.description.slice(0, 130)}${book.description.length > 130 ? '…' : ''}`
    : t('notFound');

  return createPageMetadata({
    locale,
    path: `/books/${encodeURIComponent(bookId)}`,
    title,
    description,
    keywords: book ? [book.title, book.author, 'Krabben Books'] : ['Krabben Books'],
    index: book !== null && !isDemo
  });
}

export default async function BookPage({params}: BookPageProps) {
  const {locale, bookId} = await params;
  setRequestLocale(locale);
  const [t, discoveryT, snapshot, book] = await Promise.all([
    getTranslations('BookPreview'),
    getTranslations('Discovery'),
    getCatalogSnapshot(),
    getCatalogBook(bookId)
  ]);
  const product = snapshot.products.find((item) => item.id === bookId) ?? null;
  const others = snapshot.products.filter((item) => item.id !== bookId);
  const sharedCategories = (item: PublicProduct) =>
    item.legacyCategories.filter((category) => book?.categories.includes(category)).length;
  const similarBooks = book
    ? others
      .filter((item) => item.format === book.format || sharedCategories(item) > 0)
      .sort((left, right) => sharedCategories(right) - sharedCategories(left))
      .slice(0, 4)
      .map(toShelfBook)
    : [];
  const notebookBooks = others
    .filter((item) => item.legacyCategories.includes('notebook'))
    .slice(0, 4)
    .map(toShelfBook);
  const url = `${SITE_URL}/${locale}/books/${encodeURIComponent(bookId)}`;

  return (
    <>
      {product && !product.isDemo && <JsonLd data={productJsonLd(product, url, SITE_URL)} />}
      {product && (
        <ProductViewTracker
          product={{
            id: product.id,
            title: product.title,
            author: product.authorName,
            coverUrl: product.coverUrl,
            href: productHref(locale, product)
          }}
        />
      )}
      <BookPreview
        key={bookId}
        bookId={bookId}
        locale={locale}
        book={book}
        similarBooks={similarBooks}
        notebookBooks={notebookBooks}
        sidebarSlot={product ? <ProductSidebar product={product} locale={locale} /> : undefined}
        contentSlot={product ? <ProductDetails product={product} locale={locale} /> : undefined}
        communitySlot={<ProductCommunity bookId={bookId} locale={locale} isDemo={product?.isDemo === true || bookId.startsWith('demo-')} />}
        appwrite={{
          endpoint: appwriteConfig.endpoint,
          projectId: appwriteConfig.projectId,
          bookCoversBucketId: appwriteConfig.bookCoversBucketId
        }}
        labels={{
          loading: t('loading'),
          unavailable: t('unavailable'),
          notFound: t('notFound'),
          breadcrumb: t('breadcrumb'),
          home: t('home'),
          browse: t('browse'),
          bookDetails: t('bookDetails'),
          about: t('about'),
          fromThePublisher: t('fromThePublisher'),
          author: t('author'),
          isbn: t('isbn'),
          pageCount: t('pageCount'),
          pageCountValue: t('pageCountValue', {count: '__COUNT__'}),
          format: t('format'),
          categories: t('categories'),
          price: t('price'),
          stock: t('stock'),
          ebook: t('ebook'),
          paperback: t('paperback'),
          addToCart: t('addToCart'),
          addedToCart: t('addedToCart'),
          saveForLater: t('saveForLater'),
          removeFromSaved: t('removeFromSaved'),
          previewOnly: t('previewOnly'),
          demoPreview: t('demoPreview'),
          pricePending: t('pricePending'),
          coverImage: t('coverImage'),
          galleryImage: t('galleryImage'),
          openImage: t('openImage'),
          closeImageViewer: t('closeImageViewer'),
          previousImage: t('previousImage'),
          nextImage: t('nextImage'),
          imageCount: t('imageCount', {current: '__CURRENT__', total: '__TOTAL__'}),
          buyFrom: t('buyFrom'),
          buyAt: t('buyAt'),
          retailerPriceVaries: t('retailerPriceVaries'),
          reviewTab: t('reviewTab'),
          reviews: t('reviews'),
          reviewCount: t('reviewCount', {count: '__COUNT__'}),
          rating: t('rating'),
          noReviews: t('noReviews'),
          reviewsUnavailable: t('reviewsUnavailable'),
          reviewTitle: t('reviewTitle'),
          reviewName: t('reviewName'),
          reviewBody: t('reviewBody'),
          submitReview: t('submitReview'),
          submittingReview: t('submittingReview'),
          reviewPending: t('reviewPending'),
          reviewTextHint: t('reviewTextHint'),
          reviewDemo: t('reviewDemo'),
          reviewError: t('reviewError'),
          reviewDuplicate: t('reviewDuplicate'),
          reviewValidation: t('reviewValidation'),
          bookGroups: t('bookGroups'),
          bundle: t('bundle'),
          visitBundle: t('visitBundle'),
          series: t('series'),
          groupsUnavailable: t('groupsUnavailable'),
          similarBooks: t('similarBooks'),
          notebooks: t('notebooks'),
          bookVideo: t('bookVideo'),
          backToTop: t('backToTop'),
          similarTab: t('similarTab'),
          questionsTab: t('questionsTab'),
          sectionNav: t('sectionNav')
        }}
      />
      {product && <RelatedProducts products={relatedProducts(snapshot, product)} locale={locale} />}
      <RecentlyViewed title={discoveryT('recentlyViewed')} clearLabel={discoveryT('clearHistory')} excludeId={bookId} />
      <div className="page-width"><ExperienceRating /></div>
    </>
  );
}
