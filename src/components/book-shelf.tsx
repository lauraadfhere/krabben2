'use client';

import Image from 'next/image';
import Link from 'next/link';
import {useEffect, useState} from 'react';
import type {CatalogBook} from '@/lib/store/types';
import {coverImageUrl} from '@/lib/store/types';
import {AddToCartButton} from '@/components/add-to-cart-button';
import {useCurrency} from '@/components/currency-context';
import {Loader} from '@/components/loader';
import {useTranslations} from 'next-intl';
import {RatingStars} from '@/components/rating-stars';
import {SaveForLaterButton} from '@/components/save-for-later-button';

type BookShelfProps = {
  locale: string;
  searchable?: boolean;
  homeSections?: Array<{
    category: string;
    title: string;
    viewAll: string;
  }>;
  initialQuery?: string;
  formatFilter?: 'ebook' | 'paperback' | '';
  categoryFilter?: string;
  /** Server-loaded books; when present the client fetch is skipped. */
  initialBooks?: CatalogBook[];
  appwrite: {
    endpoint: string;
    projectId: string;
    bookCoversBucketId: string;
  };
  labels: {
    title: string;
    loading: string;
    unavailable: string;
    empty: string;
    ebook: string;
    paperback: string;
    notebook: string;
    stock: string;
    searchPlaceholder: string;
    searchSubmit: string;
    allFormats: string;
    allCategories: string;
    notebookCategory: string;
    coloringCategory: string;
    booksCategory: string;
    practicalCategory: string;
    activitiesCategory: string;
    noResults: string;
    addToCart: string;
    addedToCart: string;
    demoPreview: string;
    previewOnly: string;
    pricePending: string;
    retailerOptions: string;
  };
};

type BookCardProps = {
  book: CatalogBook;
  locale: string;
  appwrite: BookShelfProps['appwrite'];
  labels: BookShelfProps['labels'];
  compact?: boolean;
};

function coverStyle(book: CatalogBook) {
  if (book.categories.some((category) => ['notebook', 'notebooks'].includes(category))) return 'notebook';
  if (book.categories.some((category) => ['coloring', 'coloring-books'].includes(category))) return 'coloring';
  if (book.categories.some((category) => ['practical', 'practical-books'].includes(category))) return 'practical';
  if (book.categories.some((category) => ['activities', 'activity-books'].includes(category))) return 'activities';
  return book.format;
}

function matchesHomeSection(book: CatalogBook, category: string) {
  if (category === 'featured') return book.featured === true;
  if (category === 'ebooks') return book.format === 'ebook';
  if (category === 'books') {
    return book.format === 'paperback' && book.categories.includes('books');
  }
  if (category === 'notebook' || category === 'notebooks') {
    return book.categories.some((item) => ['notebook', 'notebooks'].includes(item));
  }
  if (category === 'coloring' || category === 'coloring-books') {
    return book.categories.some((item) => ['coloring', 'coloring-books'].includes(item));
  }
  if (category === 'practical-books') {
    return book.categories.some((item) => ['practical', 'practical-books'].includes(item));
  }
  if (category === 'activity-books') {
    return book.categories.some((item) => ['activities', 'activity-books'].includes(item));
  }
  return false;
}

function BookCard({book, locale, appwrite, labels, compact = false}: BookCardProps) {
  const {formatPrice} = useCurrency();
  const bookT = useTranslations('BookPreview');
  const communityT = useTranslations('Community');
  const coverUrl = book.coverUrl || (book.coverFileId
    ? coverImageUrl(
      book.coverFileId,
      appwrite.endpoint,
      appwrite.projectId,
      appwrite.bookCoversBucketId
    )
    : null);

  return (
    <li className={`book-card${compact ? ' book-card--shelf' : ''}`}>
      <div className="book-cover">
        {coverUrl ? (
          <Link href={`/${locale}/books/${book.$id}`} aria-label={book.title}>
            <Image
              src={coverUrl}
              alt={`Cover of ${book.title}`}
              width={240}
              height={320}
              unoptimized
            />
          </Link>
        ) : (
          <Link
            className={`book-cover-fallback book-cover-fallback--${coverStyle(book)}`}
            href={`/${locale}/books/${book.$id}`}
            aria-label={book.title}
          >
            <span>{book.title}</span>
            <small>{book.author}</small>
          </Link>
        )}
      </div>
      <div className={`book-details${compact ? ' book-details--shelf' : ''}`}>
        {!compact && (
          <>
            <span className="book-format">
              {book.categories?.includes('notebook')
                ? labels.notebook
                : book.format === 'ebook' ? labels.ebook : labels.paperback}
            </span>
            {book.isDemo && <span className="book-demo-badge">{labels.demoPreview}</span>}
          </>
        )}
        {compact && book.isDemo && <span className="book-demo-badge">{labels.demoPreview}</span>}
        <h3><Link href={`/${locale}/books/${book.$id}`}>{book.title}</Link></h3>
        <p className="book-author">{book.author}</p>
        <div className="card-meta-row">
          <RatingStars
            average={book.ratingAverage}
            count={book.ratingCount}
            label={communityT('averageLabel', {value: String(book.ratingAverage ?? '')})}
            countLabel={communityT('ratingCount', {count: book.ratingCount ?? 0})}
          />
          {!book.isDemo && (
            <SaveForLaterButton
              iconOnly
              bookId={book.$id}
              title={book.title}
              author={book.author}
              labels={{save: bookT('saveForLater'), remove: bookT('removeFromSaved')}}
            />
          )}
        </div>
        {!compact && (
          <>
            {book.categories.some((category) => ['notebook', 'notebooks'].includes(category)) &&
            book.richDescriptionHtml ? (
              <div
                className="book-rich-description book-card-rich-description"
                dangerouslySetInnerHTML={{__html: book.richDescriptionHtml}}
              />
            ) : (
              <p className="book-description">{book.description}</p>
            )}
            {book.categories?.length > 0 && (
              <ul className="book-category-list">
                {book.categories.slice(0, 3).map((category) => (
                  <li key={category}>{category}</li>
                ))}
              </ul>
            )}
          </>
        )}
        <div className="book-card-footer">
          <span className="book-price">
            {book.retailerLinks && book.retailerLinks.length > 0
              ? labels.retailerOptions
              : book.pricePending
                ? labels.pricePending
                : formatPrice(locale, book.currency, book.priceMinor)}
          </span>
          {!compact && book.format === 'paperback' && (!book.retailerLinks || book.retailerLinks.length === 0) && (
            <span className="book-stock">{labels.stock}: {book.stockQuantity}</span>
          )}
        </div>
        {!compact && book.retailerLinks && book.retailerLinks.length > 0 && (
          <Link className="book-retailer-card-link" href={`/${locale}/books/${book.$id}`}>
            {labels.retailerOptions}
          </Link>
        )}
        {!compact && !book.pricePending && (!book.retailerLinks || book.retailerLinks.length === 0) && (
          <AddToCartButton
            bookId={book.$id}
            format={book.format}
            stockQuantity={book.stockQuantity}
            label={labels.addToCart}
            addedLabel={labels.addedToCart}
            isDemo={book.isDemo === true}
            previewLabel={labels.previewOnly}
          />
        )}
      </div>
    </li>
  );
}

function normalizeSearchText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase();
}

export function BookShelf({
  locale,
  searchable = false,
  homeSections,
  initialQuery = '',
  formatFilter = '',
  categoryFilter = '',
  initialBooks,
  appwrite,
  labels
}: BookShelfProps) {
  const [books, setBooks] = useState<CatalogBook[]>(initialBooks ?? []);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>(initialBooks ? 'ready' : 'loading');

  useEffect(() => {
    if (initialBooks) return;
    let active = true;
    fetch('/api/books')
      .then(async (response) => {
        if (!response.ok) throw new Error('Book list is unavailable.');
        return response.json() as Promise<{books: CatalogBook[]}>;
      })
      .then(({books: publishedBooks}) => {
        if (!active) return;
        setBooks(publishedBooks);
        setState('ready');
      })
      .catch(() => {
        if (active) setState('error');
      });

    return () => {
      active = false;
    };
  }, [initialBooks]);

  const normalizedQuery = normalizeSearchText(initialQuery.trim());
  const filteredBooks = books.filter((book) => {
    if (formatFilter && book.format !== formatFilter) return false;
    if (categoryFilter && !matchesHomeSection(book, categoryFilter)) return false;
    if (!normalizedQuery) return true;

    return normalizeSearchText([
      book.title,
      book.author,
      book.description,
      ...(book.categories ?? [])
    ].join(' ')).includes(normalizedQuery);
  });
  const visibleHomeSections = homeSections?.map((section) => ({
    ...section,
    books: filteredBooks.filter((book) => matchesHomeSection(book, section.category)).slice(0, 7)
  })).filter((section) => section.books.length > 0) ?? [];

  return (
    <section className={`book-shelf${homeSections ? ' book-shelf--home' : ''}`} aria-labelledby="book-shelf-heading">
      <div className="shelf-heading">
        <h2 id="book-shelf-heading">{labels.title}</h2>
      </div>
      {searchable && (
        <form className="book-search-form" action={`/${locale}/catalog`} method="get">
          <label className="visually-hidden" htmlFor="book-search">{labels.searchPlaceholder}</label>
          <input
            id="book-search"
            autoComplete="off"
            defaultValue={initialQuery}
            maxLength={100}
            name="q"
            placeholder={labels.searchPlaceholder}
            type="search"
          />
          <label className="visually-hidden" htmlFor="book-format-filter">{labels.allFormats}</label>
          <select id="book-format-filter" name="format" defaultValue={formatFilter}>
            <option value="">{labels.allFormats}</option>
            <option value="ebook">{labels.ebook}</option>
            <option value="paperback">{labels.paperback}</option>
          </select>
          <label className="visually-hidden" htmlFor="book-category-filter">{labels.allCategories}</label>
          <select id="book-category-filter" name="category" defaultValue={categoryFilter}>
            <option value="">{labels.allCategories}</option>
            <option value="books">{labels.booksCategory}</option>
            <option value="ebooks">{labels.ebook}</option>
            <option value="notebooks">{labels.notebookCategory}</option>
            <option value="coloring-books">{labels.coloringCategory}</option>
            <option value="practical-books">{labels.practicalCategory}</option>
            <option value="activity-books">{labels.activitiesCategory}</option>
          </select>
          <button type="submit">{labels.searchSubmit}</button>
        </form>
      )}
      {state === 'loading' && (
        <div className="shelf-loading">
          <Loader label={labels.loading} />
          <p className="shelf-message">{labels.loading}</p>
        </div>
      )}
      {state === 'error' && <p className="shelf-message shelf-message-error">{labels.unavailable}</p>}
      {state === 'ready' && books.length === 0 && (
        <p className="shelf-message">{labels.empty}</p>
      )}
      {state === 'ready' && books.length > 0 && filteredBooks.length === 0 && (
        <p className="shelf-message">{labels.noResults}</p>
      )}
      {state === 'ready' && homeSections && visibleHomeSections.length > 0 && (
        <div className="home-book-sections">
          {visibleHomeSections.map((section) => (
            <section className="book-shelf-category" key={section.category} aria-label={section.title}>
              <div className="shelf-heading">
                <h3>{section.title}</h3>
                <Link href={
                  section.category === 'featured'
                    ? `/${locale}/catalog`
                    : section.category === 'ebooks'
                      ? `/${locale}/ebooks`
                    : section.category === 'notebooks'
                      ? `/${locale}/notebooks`
                    : `/${locale}/catalog?category=${section.category}`
                }>
                  {section.viewAll}
                </Link>
              </div>
              <ul className="book-grid book-grid--shelf">
                {section.books.map((book) => (
                  <BookCard
                    key={book.$id}
                    book={book}
                    locale={locale}
                    appwrite={appwrite}
                    labels={labels}
                    compact
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      {state === 'ready' && filteredBooks.length > 0 && (!homeSections || visibleHomeSections.length === 0) && (
        <ul className="book-grid">
          {filteredBooks.map((book) => (
            <BookCard
              key={book.$id}
              book={book}
              locale={locale}
              appwrite={appwrite}
              labels={labels}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
