'use client';

import Image from 'next/image';
import Link from 'next/link';
import {useCart} from '@/components/cart-context';
import {useCartCatalog} from '@/components/cart-catalog';
import {useCurrency} from '@/components/currency-context';
import {coverImageUrl} from '@/lib/store/types';

type CartPageProps = {
  locale: string;
  appwrite: {endpoint: string; projectId: string; bookCoversBucketId: string};
  labels: {
    title: string;
    loading: string;
    unavailable: string;
    empty: string;
    continueShopping: string;
    checkout: string;
    quantity: string;
    remove: string;
    subtotal: string;
    stockWarning: string;
    missingBook: string;
    add: string;
    subtract: string;
  };
};

export function CartPage({locale, appwrite, labels}: CartPageProps) {
  const {formatPrice} = useCurrency();
  const {setQuantity, removeBook} = useCart();
  const {items, lines, state, subtotalMinor} = useCartCatalog();
  const canCheckout = state === 'ready' &&
    items.length > 0 &&
    lines.every(({item, book}) => (
      book !== null &&
      !book.isDemo &&
      (book.format === 'ebook' || item.quantity <= book.stockQuantity)
    ));

  return (
    <main className="page-width cart-page discovery-page">
      <header className="cart-page-header">
        <h1>{labels.title}</h1>
        <Link className="cart-page-back" href={`/${locale}/catalog`}>{labels.continueShopping}</Link>
      </header>

      {state === 'loading' && <p className="shelf-message">{labels.loading}</p>}
      {state === 'error' && <p className="shelf-message shelf-message-error">{labels.unavailable}</p>}
      {state === 'ready' && items.length === 0 && (
        <section className="dashboard-section cart-empty-state">
          <p className="shelf-message">{labels.empty}</p>
          <Link className="portal-primary-button cart-continue-button" href={`/${locale}/catalog`}>
            {labels.continueShopping}
          </Link>
        </section>
      )}
      {state === 'ready' && items.length > 0 && (
        <div className="cart-layout">
          <section className="dashboard-section cart-items" aria-label={labels.title}>
            {lines.map(({item, book}) => (
              <article className="cart-row" key={item.bookId}>
                {book?.coverUrl || book?.coverFileId ? (
                  <Image
                    className="cart-cover"
                    src={book.coverUrl || coverImageUrl(
                      book.coverFileId,
                      appwrite.endpoint,
                      appwrite.projectId,
                      appwrite.bookCoversBucketId
                    )}
                    alt=""
                    width={80}
                    height={106}
                    unoptimized
                  />
                ) : <div className="cart-cover cart-cover-empty" />}
                <div className="cart-item-details">
                  <h2>{book?.title ?? labels.missingBook}</h2>
                  {book && <p>{book.author} · {book.format}</p>}
                  {book && (
                    <strong>{formatPrice(locale, book.currency, book.priceMinor)}</strong>
                  )}
                  {!book && <p className="portal-error">{labels.missingBook}</p>}
                  {book?.format === 'paperback' && item.quantity > book.stockQuantity && (
                    <p className="portal-error">{labels.stockWarning}</p>
                  )}
                  <div className="cart-row-actions">
                    {book && (
                      <div className="quantity-control">
                        <button
                          aria-label={`${labels.subtract}: ${book.title}`}
                          onClick={() => setQuantity(item.bookId, item.quantity - 1)}
                          type="button"
                        >−</button>
                        <span>{labels.quantity}: {item.quantity}</span>
                        <button
                          aria-label={`${labels.add}: ${book.title}`}
                          disabled={book.format === 'paperback' && item.quantity >= book.stockQuantity}
                          onClick={() => setQuantity(item.bookId, item.quantity + 1)}
                          type="button"
                        >+</button>
                      </div>
                    )}
                    <button
                      className="portal-text-button"
                      onClick={() => removeBook(item.bookId)}
                      type="button"
                    >
                      {labels.remove}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>

          <aside className="dashboard-section cart-summary">
            <h2>{labels.subtotal}</h2>
            <p>{formatPrice(
              locale,
              lines.find((line) => line.book)?.book?.currency ?? 'EUR',
              subtotalMinor
            )}</p>
            {canCheckout ? (
              <Link className="portal-primary-button cart-checkout-button" href={`/${locale}/checkout`}>
                {labels.checkout}
              </Link>
            ) : (
              <span className="portal-primary-button cart-checkout-button is-disabled" aria-disabled="true">
                {labels.checkout}
              </span>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}
