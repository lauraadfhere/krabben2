'use client';

import Image from 'next/image';
import Link from 'next/link';
import {FormEvent, useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {AddToCartButton} from '@/components/add-to-cart-button';
import {ProductSectionNav} from '@/components/product-section-nav';
import {SaveForLaterButton} from '@/components/save-for-later-button';
import {useCurrency} from '@/components/currency-context';
import type {
  CatalogBook,
  PublicBookGroup,
  PublicBookReview
} from '@/lib/store/types';
import {coverImageUrl} from '@/lib/store/types';

type BookPreviewProps = {
  bookId: string;
  locale: string;
  /** Rendered on the server so the title, description and A+ content ship in the first HTML. */
  book: CatalogBook | null;
  similarBooks: CatalogBook[];
  notebookBooks: CatalogBook[];
  /** Server-rendered extras: under the cover, after the details, and replacing the legacy reviews block. */
  sidebarSlot?: ReactNode;
  contentSlot?: ReactNode;
  communitySlot?: ReactNode;
  appwrite: {
    endpoint: string;
    projectId: string;
    bookCoversBucketId: string;
  };
  labels: {
    loading: string;
    unavailable: string;
    notFound: string;
    breadcrumb: string;
    home: string;
    browse: string;
    bookDetails: string;
    about: string;
    fromThePublisher: string;
    author: string;
    isbn: string;
    pageCount: string;
    pageCountValue: string;
    format: string;
    categories: string;
    price: string;
    stock: string;
    ebook: string;
    paperback: string;
    addToCart: string;
    addedToCart: string;
    saveForLater: string;
    removeFromSaved: string;
    previewOnly: string;
    demoPreview: string;
    pricePending: string;
    coverImage: string;
    galleryImage: string;
    openImage: string;
    closeImageViewer: string;
    previousImage: string;
    nextImage: string;
    imageCount: string;
    buyFrom: string;
    buyAt: string;
    retailerPriceVaries: string;
    reviewTab: string;
    reviews: string;
    reviewCount: string;
    rating: string;
    noReviews: string;
    reviewsUnavailable: string;
    reviewTitle: string;
    reviewName: string;
    reviewBody: string;
    submitReview: string;
    submittingReview: string;
    reviewPending: string;
    reviewTextHint: string;
    reviewError: string;
    reviewDuplicate: string;
    reviewValidation: string;
    reviewDemo: string;
    bookGroups: string;
    bundle: string;
    visitBundle: string;
    series: string;
    groupsUnavailable: string;
    similarBooks: string;
    notebooks: string;
    bookVideo: string;
    backToTop: string;
    similarTab: string;
    questionsTab: string;
    sectionNav: string;
  };
};

function BookRecommendationShelf({
  title,
  books,
  locale,
  appwrite
}: {
  title: string;
  books: CatalogBook[];
  locale: string;
  appwrite: BookPreviewProps['appwrite'];
}) {
  if (books.length === 0) return null;

  return (
    <section className="book-recommendation-shelf" aria-label={title}>
      <h2>{title}</h2>
      <ul className="book-recommendation-grid">
        {books.map((item) => {
          const coverUrl = item.coverUrl || (item.coverFileId
            ? coverImageUrl(
              item.coverFileId,
              appwrite.endpoint,
              appwrite.projectId,
              appwrite.bookCoversBucketId
            )
            : null);
          const coverTone = item.categories.includes('notebook') ? 'notebook'
            : item.categories.includes('coloring-books') ? 'coloring'
              : item.categories.includes('practical-books') ? 'practical'
                : item.categories.includes('activity-books') ? 'activities'
                  : item.format;

          return (
            <li className="book-card" key={item.$id}>
              <div className="book-cover">
                <Link href={`/${locale}/books/${item.$id}`} aria-label={item.title}>
                  {coverUrl ? (
                    <Image
                      src={coverUrl}
                      alt=""
                      width={320}
                      height={440}
                      unoptimized
                    />
                  ) : (
                    <span className={`book-cover-fallback book-cover-fallback--${coverTone}`}>
                      <span>{item.title}</span>
                    </span>
                  )}
                </Link>
              </div>
              <div className="book-details--shelf">
                <h3><Link href={`/${locale}/books/${item.$id}`}>{item.title}</Link></h3>
                <p className="book-author">{item.author}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function BookPreview({
  bookId,
  locale,
  book,
  similarBooks,
  notebookBooks,
  appwrite,
  labels,
  sidebarSlot,
  contentSlot,
  communitySlot
}: BookPreviewProps) {
  const {formatPrice} = useCurrency();
  const [reviews, setReviews] = useState<PublicBookReview[]>([]);
  const [reviewsState, setReviewsState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [groups, setGroups] = useState<PublicBookGroup[]>([]);
  const [groupsState, setGroupsState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [rating, setRating] = useState(5);
  const [reviewName, setReviewName] = useState('');
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewBody, setReviewBody] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewNotice, setReviewNotice] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isImageViewerOpen, setIsImageViewerOpen] = useState(false);
  const imageViewerRef = useRef<HTMLDialogElement>(null);
  const coverUrl = book?.coverUrl || (book?.coverFileId
    ? coverImageUrl(
      book.coverFileId,
      appwrite.endpoint,
      appwrite.projectId,
      appwrite.bookCoversBucketId
    )
    : null);
  const galleryImages = book
    ? [
      ...(coverUrl
        ? [{id: 'cover', src: coverUrl, alt: `${labels.coverImage}: ${book.title}`}]
        : []),
      ...(book.galleryFileIds ?? []).map((fileId, index) => ({
        id: fileId,
        src: coverImageUrl(
          fileId,
          appwrite.endpoint,
          appwrite.projectId,
          appwrite.bookCoversBucketId
        ),
        alt: `${labels.galleryImage} ${index + 1}: ${book.title}`
      }))
    ]
    : [];
  const activeImage = galleryImages[activeImageIndex] ?? galleryImages[0] ?? null;
  const hasAplus = Boolean(book?.aPlusHtml);
  const hasSimilar = similarBooks.length > 0 || notebookBooks.length > 0;
  const hasQuestions = Boolean(communitySlot);
  const sections = useMemo(() => [
    {id: 'about-book', label: labels.about},
    ...(hasAplus ? [{id: 'from-the-publisher', label: labels.fromThePublisher}] : []),
    {id: 'book-details', label: labels.bookDetails},
    ...(hasSimilar ? [{id: 'similar', label: labels.similarTab}] : []),
    ...(hasQuestions ? [{id: 'questions', label: labels.questionsTab}] : []),
    {id: 'reviews', label: labels.reviewTab}
  ], [hasAplus, hasSimilar, hasQuestions, labels.about, labels.fromThePublisher, labels.bookDetails, labels.similarTab, labels.questionsTab, labels.reviewTab]);

  useEffect(() => {
    if (!isImageViewerOpen) return;

    const dialog = imageViewerRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsImageViewerOpen(false);
      if (galleryImages.length > 1 && event.key === 'ArrowLeft') {
        setActiveImageIndex((index) => (index - 1 + galleryImages.length) % galleryImages.length);
      }
      if (galleryImages.length > 1 && event.key === 'ArrowRight') {
        setActiveImageIndex((index) => (index + 1) % galleryImages.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (dialog?.open) dialog.close();
    };
  }, [isImageViewerOpen, galleryImages.length]);

  useEffect(() => {
    let active = true;
    fetch(`/api/books/${encodeURIComponent(bookId)}/reviews`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Reviews are unavailable.');
        return response.json() as Promise<{reviews: PublicBookReview[]}>;
      })
      .then(({reviews: bookReviews}) => {
        if (!active) return;
        setReviews(bookReviews);
        setReviewsState('ready');
      })
      .catch(() => {
        if (active) setReviewsState('error');
      });

    fetch(`/api/book-groups?bookId=${encodeURIComponent(bookId)}`)
      .then(async (response) => {
        if (!response.ok) throw new Error('Book groups are unavailable.');
        return response.json() as Promise<{groups: PublicBookGroup[]}>;
      })
      .then(({groups: bookGroups}) => {
        if (!active) return;
        setGroups(bookGroups);
        setGroupsState('ready');
      })
      .catch(() => {
        if (active) setGroupsState('error');
      });

    return () => {
      active = false;
    };
  }, [bookId]);

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setReviewError('');
    setReviewNotice('');
    setIsSubmittingReview(true);
    try {
      const response = await fetch(`/api/books/${encodeURIComponent(bookId)}/reviews`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({rating, name: reviewName, title: reviewTitle, body: reviewBody})
      });
      if (response.status === 409) throw new Error(labels.reviewDuplicate);
      if (response.status === 400) throw new Error(labels.reviewValidation);
      if (!response.ok) throw new Error(labels.reviewError);
      setReviewName('');
      setReviewTitle('');
      setReviewBody('');
      setReviewNotice(labels.reviewPending);
    } catch (error) {
      setReviewError(error instanceof Error ? error.message : labels.reviewError);
    } finally {
      setIsSubmittingReview(false);
    }
  }

  const averageRating = reviews.length
    ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length
    : null;
  return (
    <main className="page-width book-preview-page discovery-page">
      <nav className="book-breadcrumbs" aria-label={labels.breadcrumb}>
        <Link href={`/${locale}`}>{labels.home}</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/${locale}/catalog`}>{labels.browse}</Link>
        {book && (
          <>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{book.title}</span>
          </>
        )}
      </nav>

      {!book && <p className="shelf-message">{labels.notFound}</p>}

      {book && (
        <ProductSectionNav
          sections={sections}
          topLabel={labels.backToTop}
          label={labels.sectionNav}
          title={book.title}
          coverUrl={coverUrl}
          sentinelSelector=".book-preview-tabs"
        />
      )}

      {book && (
        <article className="book-preview-layout">
          <aside className="book-preview-sidebar">
            <div className="book-preview-gallery">
              <div className="book-preview-cover">
                {activeImage ? (
                  <button
                    className="book-preview-image-button"
                    type="button"
                    aria-label={labels.openImage}
                    onClick={() => setIsImageViewerOpen(true)}
                  >
                    <Image
                      src={activeImage.src}
                      alt={activeImage.alt}
                      width={480}
                      height={640}
                      loading="eager"
                      fetchPriority="high"
                      unoptimized
                    />
                    <span className="book-image-expand-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24">
                        <path d="M8 4H4v4M16 4h4v4M4 16v4h4M20 16v4h-4" />
                      </svg>
                    </span>
                  </button>
                ) : (
                  <span className="book-preview-cover-fallback">
                    <strong>{book.title}</strong>
                    <span>{book.author}</span>
                  </span>
                )}
              </div>
              {galleryImages.length > 1 && (
                <div className="book-gallery-thumbnails" role="group" aria-label={labels.bookDetails}>
                  {galleryImages.map((image, index) => (
                    <button
                      className={index === activeImageIndex ? 'book-gallery-thumbnail is-active' : 'book-gallery-thumbnail'}
                      key={image.id}
                      type="button"
                      aria-label={`${image.alt} (${index + 1}/${galleryImages.length})`}
                      aria-pressed={index === activeImageIndex}
                      onClick={() => setActiveImageIndex(index)}
                    >
                      <Image
                        src={image.src}
                        alt=""
                        width={96}
                        height={128}
                        unoptimized
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
            {sidebarSlot}
            {!sidebarSlot && book.retailerLinks && book.retailerLinks.length > 0 ? (
              <section className="book-retailer-options" aria-labelledby="book-retailers-title">
                <h2 id="book-retailers-title">{labels.buyFrom}</h2>
                {book.retailerLinks.map((retailer, index) => (
                  <a
                    className="book-retailer-link"
                    href={retailer.url}
                    key={`${retailer.url}-${index}`}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {labels.buyAt} {retailer.label}
                  </a>
                ))}
              </section>
            ) : !book.pricePending && !(book.retailerLinks && book.retailerLinks.length > 0) ? (
              <AddToCartButton
                bookId={book.$id}
                format={book.format}
                stockQuantity={book.stockQuantity}
                label={labels.addToCart}
                addedLabel={labels.addedToCart}
                isDemo={book.isDemo === true}
                previewLabel={labels.previewOnly}
              />
            ) : null}
            {!book.isDemo && (
              <SaveForLaterButton
                bookId={book.$id}
                title={book.title}
                author={book.author}
                labels={{save: labels.saveForLater, remove: labels.removeFromSaved}}
              />
            )}
            <Link className="book-preview-back-link" href={`/${locale}/catalog`}>
              {labels.browse}
            </Link>
          </aside>

          <div className="book-preview-content">
            <p className="book-preview-format">
              {book.format === 'ebook' ? labels.ebook : labels.paperback}
              {book.isDemo && <span className="book-demo-badge">{labels.demoPreview}</span>}
            </p>
            <h1>{book.title}</h1>
            <p className="book-preview-author">{labels.author}: {book.author}</p>

            <nav className="book-preview-tabs" aria-label={labels.sectionNav}>
              {sections.map((section) => <a key={section.id} href={`#${section.id}`}>{section.label}</a>)}
            </nav>

            <section id="about-book" className="book-preview-section">
              <h2>{labels.about}</h2>
              {book.richDescriptionHtml ? (
                <div
                  className="book-rich-description"
                  dangerouslySetInnerHTML={{__html: book.richDescriptionHtml}}
                />
              ) : (
                <div className="book-plain-description">
                  {book.description.split(/\n{2,}/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
                </div>
              )}
            </section>
          </div>

          {book.aPlusHtml && (
            <section id="from-the-publisher" className="book-aplus-section" aria-labelledby="book-aplus-title">
              <h2 id="book-aplus-title" className="book-aplus-title">{labels.fromThePublisher}</h2>
              <div className="book-aplus-content" dangerouslySetInnerHTML={{__html: book.aPlusHtml}} />
            </section>
          )}

          <div className="book-preview-content book-preview-content--rest">
            <section id="book-details" className="book-preview-section">
              <h2>{labels.bookDetails}</h2>
              <dl className="book-preview-facts">
                <div>
                  <dt>{labels.author}</dt>
                  <dd>{book.author}</dd>
                </div>
                {book.isbn && (
                  <div>
                    <dt>{labels.isbn}</dt>
                    <dd>{book.isbn}</dd>
                  </div>
                )}
                {book.pageCount && (
                  <div>
                    <dt>{labels.pageCount}</dt>
                    <dd>{labels.pageCountValue.replace('__COUNT__', String(book.pageCount))}</dd>
                  </div>
                )}
                <div>
                  <dt>{labels.format}</dt>
                  <dd>{book.format === 'ebook' ? labels.ebook : labels.paperback}</dd>
                </div>
                {book.categories.length > 0 && (
                  <div>
                    <dt>{labels.categories}</dt>
                    <dd>{book.categories.join(', ')}</dd>
                  </div>
                )}
                <div>
                  <dt>{labels.price}</dt>
                  <dd>
                    {book.retailerLinks && book.retailerLinks.length > 0
                      ? labels.retailerPriceVaries
                      : book.pricePending
                        ? labels.pricePending
                        : formatPrice(locale, book.currency, book.priceMinor)}
                  </dd>
                </div>
                {book.format === 'paperback' && (!book.retailerLinks || book.retailerLinks.length === 0) && (
                  <div>
                    <dt>{labels.stock}</dt>
                    <dd>{book.stockQuantity}</dd>
                  </div>
                )}
              </dl>
            </section>

            {contentSlot}

            {book.videoUrl && (
              <section className="book-preview-section book-video-section">
                <h2>{labels.bookVideo}</h2>
                <video controls playsInline preload="metadata" aria-label={`${book.title}: ${labels.bookVideo}`}>
                  <source src={book.videoUrl} />
                </video>
              </section>
            )}

            {groupsState === 'error' && !book.isDemo && (
              <p className="shelf-message shelf-message-error">{labels.groupsUnavailable}</p>
            )}
            {groupsState === 'ready' && groups.length > 0 && (
              <section className="book-preview-section" aria-labelledby="book-groups-title">
                <h2 id="book-groups-title">{labels.bookGroups}</h2>
                <div className="book-group-list">
                  {groups.map((group) => (
                    <article className="book-group-card" key={group.$id}>
                      <p className="book-preview-format">
                        {group.kind === 'bundle' ? labels.bundle : labels.series}
                      </p>
                      <h3>{group.name}</h3>
                      <p>{group.description}</p>
                      {group.kind === 'bundle' && (
                        <Link className="book-group-visit-link" href={`/${locale}/bundles/${encodeURIComponent(group.$id)}`}>
                          {labels.visitBundle}
                        </Link>
                      )}
                      <ul>
                        {group.books.filter((member) => member.$id !== book.$id).map((member) => (
                          <li key={member.$id}>
                            <Link href={`/${locale}/books/${member.$id}`}>
                              {member.title} <span>· {member.author}</span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </div>
        </article>
      )}
      {book && (
        <div className="book-recommendation-sections" id="similar">
          <BookRecommendationShelf
            title={labels.similarBooks}
            books={similarBooks}
            locale={locale}
            appwrite={appwrite}
          />
          <BookRecommendationShelf
            title={labels.notebooks}
            books={notebookBooks}
            locale={locale}
            appwrite={appwrite}
          />
        </div>
      )}
      {book && (
        <div className="book-preview-community">
          {communitySlot ?? (
          <section id="reviews" className="book-preview-section book-reviews-section">
            <div className="book-reviews-heading">
              <h2>{labels.reviews}</h2>
              {averageRating !== null && (
                <p aria-label={`${labels.rating}: ${averageRating.toFixed(1)} / 5`}>
                  <span aria-hidden="true">{'★'.repeat(Math.round(averageRating))}</span>
                  {' '}{averageRating.toFixed(1)} / 5 ·{' '}
                  {labels.reviewCount.replace('__COUNT__', String(reviews.length))}
                </p>
              )}
            </div>
            {reviewsState === 'loading' && <p className="book-review-feedback">{labels.loading}</p>}
            {reviewsState === 'error' && (
              <p className="book-review-feedback">{labels.reviewsUnavailable}</p>
            )}
            {reviewsState === 'ready' && reviews.length === 0 && (
              <p className="book-review-feedback">{labels.noReviews}</p>
            )}
            {reviews.length > 0 && (
              <ul className="book-review-list">
                {reviews.map((review) => (
                  <li className="book-review" key={review.$id}>
                    <div className="book-review-meta">
                      <strong>{review.customerName}</strong>
                      <span aria-label={`${labels.rating}: ${review.rating} / 5`}>
                        {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                      </span>
                    </div>
                    {review.title && <h3>{review.title}</h3>}
                    <p>{review.body}</p>
                  </li>
                ))}
              </ul>
            )}
            <form className="book-review-form" onSubmit={submitReview}>
              <label>
                <span>{labels.reviewName}</span>
                <input
                  autoComplete="name"
                  maxLength={128}
                  value={reviewName}
                  onChange={(event) => setReviewName(event.target.value)}
                />
              </label>
              <label>
                <span>{labels.rating}</span>
                <select
                  value={rating}
                  onChange={(event) => setRating(Number(event.target.value))}
                >
                  {[5, 4, 3, 2, 1].map((score) => (
                    <option key={score} value={score}>{score} / 5</option>
                  ))}
                </select>
              </label>
              <label>
                <span>{labels.reviewTitle}</span>
                <input
                  maxLength={120}
                  value={reviewTitle}
                  onChange={(event) => setReviewTitle(event.target.value)}
                />
              </label>
              <label>
                <span>{labels.reviewBody}</span>
                <textarea
                  minLength={10}
                  maxLength={3000}
                  required
                  rows={5}
                  value={reviewBody}
                  onChange={(event) => setReviewBody(event.target.value)}
                />
              </label>
              <p className="book-review-hint">{labels.reviewTextHint}</p>
              {reviewError && <p className="portal-error" role="alert">{reviewError}</p>}
              {reviewNotice && <p className="dashboard-notice" role="status">{reviewNotice}</p>}
              <button
                className="portal-primary-button"
                disabled={isSubmittingReview}
                type="submit"
              >
                {isSubmittingReview ? labels.submittingReview : labels.submitReview}
              </button>
            </form>
          </section>
          )}
        </div>
      )}
      {isImageViewerOpen && activeImage && (
        <dialog
          ref={imageViewerRef}
          className="book-image-lightbox"
          aria-label={`${labels.openImage}: ${book?.title ?? ''}`}
          aria-modal="true"
          onCancel={(event) => {
            event.preventDefault();
            setIsImageViewerOpen(false);
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) setIsImageViewerOpen(false);
          }}
        >
          <div className="book-image-lightbox-toolbar">
            <p aria-live="polite">
              {labels.imageCount
                .replace('__CURRENT__', String(activeImageIndex + 1))
                .replace('__TOTAL__', String(galleryImages.length))}
            </p>
            <button autoFocus type="button" onClick={() => setIsImageViewerOpen(false)}>
              {labels.closeImageViewer}
            </button>
          </div>
          <div className="book-image-viewer-stage">
            <Image
              src={activeImage.src}
              alt={activeImage.alt}
              width={1600}
              height={2000}
              loading="eager"
              fetchPriority="high"
              unoptimized
            />
          </div>
          {galleryImages.length > 1 && (
            <nav className="book-image-viewer-controls" aria-label={labels.bookDetails}>
              <button
                type="button"
                aria-label={labels.previousImage}
                onClick={() => setActiveImageIndex((index) => (
                  (index - 1 + galleryImages.length) % galleryImages.length
                ))}
              >
                <span aria-hidden="true">‹</span>
                {labels.previousImage}
              </button>
              <button
                type="button"
                aria-label={labels.nextImage}
                onClick={() => setActiveImageIndex((index) => (index + 1) % galleryImages.length)}
              >
                {labels.nextImage}
                <span aria-hidden="true">›</span>
              </button>
            </nav>
          )}
        </dialog>
      )}
    </main>
  );
}
