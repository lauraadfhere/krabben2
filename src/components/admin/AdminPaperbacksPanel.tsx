'use client';

import Image from 'next/image';
import Link from 'next/link';
import {useMemo, useState} from 'react';
import {paperbackRetailerStatus, parseStoredRetailerLinks} from '@/lib/paperback-retailers';
import type {BookDocument, BookStatus} from '@/lib/store/types';

export type PaperbackListBook = Pick<
  BookDocument,
  | '$id'
  | '$createdAt'
  | 'title'
  | 'author'
  | 'format'
  | 'retailerLinks'
  | 'status'
  | 'coverUrl'
  | 'publishedAt'
  | 'publicationDate'
  | 'slug'
>;

type PublishFilter = 'all' | 'published' | 'draft' | 'other';
type RetailerFilter = 'all' | 'complete' | 'partial' | 'missing';

function publishedOn(book: PaperbackListBook): string | null {
  const raw =
    book.publishedAt ||
    book.publicationDate ||
    (book.status === 'published' ? book.$createdAt : null);
  if (!raw) return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function retailerTier(book: PaperbackListBook): RetailerFilter {
  const status = paperbackRetailerStatus(parseStoredRetailerLinks(book.retailerLinks));
  if (status.complete) return 'complete';
  if (status.hasLulu || status.hasKobo) return 'partial';
  return 'missing';
}

function publishBucket(status: BookStatus): PublishFilter {
  if (status === 'published') return 'published';
  if (status === 'draft') return 'draft';
  return 'other';
}

export function AdminPaperbacksPanel({
  locale,
  books,
  labels
}: {
  locale: string;
  books: PaperbackListBook[];
  labels: {
    title: string;
    description: string;
    missing: string;
    complete: string;
    partial: string;
    edit: string;
    empty: string;
    filterSearch: string;
    filterPublish: string;
    filterRetailer: string;
    filterAll: string;
    filterPublished: string;
    filterDraft: string;
    filterOtherStatus: string;
    filterRetailerComplete: string;
    filterRetailerPartial: string;
    filterRetailerMissing: string;
    publishedDateLabel: string;
    publishedDateValue: string;
    notPublished: string;
    catalogStatus: string;
    showingCount: string;
    viewStorefront: string;
    noResults: string;
  };
}) {
  const [query, setQuery] = useState('');
  const [publishFilter, setPublishFilter] = useState<PublishFilter>('all');
  const [retailerFilter, setRetailerFilter] = useState<RetailerFilter>('all');

  const paperbacks = useMemo(
    () => books.filter((book) => book.format === 'paperback'),
    [books]
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return paperbacks.filter((book) => {
      if (publishFilter !== 'all' && publishBucket(book.status) !== publishFilter) return false;
      if (retailerFilter !== 'all' && retailerTier(book) !== retailerFilter) return false;
      if (!needle) return true;
      const haystack = `${book.title} ${book.author} ${book.slug}`.toLowerCase();
      return haystack.includes(needle);
    });
  }, [paperbacks, publishFilter, query, retailerFilter]);

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      }),
    [locale]
  );

  return (
    <section className="dashboard-section admin-paperbacks-panel">
      <div className="admin-paperbacks-panel__head">
        <div>
          <h2>{labels.title}</h2>
          <p className="shelf-message">{labels.description}</p>
        </div>
        <p className="admin-paperbacks-panel__count" role="status">
          {labels.showingCount
            .replace('{shown}', String(filtered.length))
            .replace('{total}', String(paperbacks.length))}
        </p>
      </div>

      {paperbacks.length > 0 && (
        <div className="admin-paperbacks-toolbar" role="search">
          <label className="admin-paperbacks-toolbar__search">
            <span className="visually-hidden">{labels.filterSearch}</span>
            <input
              onChange={(event) => setQuery(event.target.value)}
              placeholder={labels.filterSearch}
              type="search"
              value={query}
            />
          </label>
          <label className="admin-paperbacks-toolbar__select">
            <span>{labels.filterPublish}</span>
            <select
              onChange={(event) => setPublishFilter(event.target.value as PublishFilter)}
              value={publishFilter}
            >
              <option value="all">{labels.filterAll}</option>
              <option value="published">{labels.filterPublished}</option>
              <option value="draft">{labels.filterDraft}</option>
              <option value="other">{labels.filterOtherStatus}</option>
            </select>
          </label>
          <label className="admin-paperbacks-toolbar__select">
            <span>{labels.filterRetailer}</span>
            <select
              onChange={(event) => setRetailerFilter(event.target.value as RetailerFilter)}
              value={retailerFilter}
            >
              <option value="all">{labels.filterAll}</option>
              <option value="complete">{labels.filterRetailerComplete}</option>
              <option value="partial">{labels.filterRetailerPartial}</option>
              <option value="missing">{labels.filterRetailerMissing}</option>
            </select>
          </label>
        </div>
      )}

      {paperbacks.length === 0 && <p className="shelf-message">{labels.empty}</p>}
      {paperbacks.length > 0 && filtered.length === 0 && (
        <p className="shelf-message">{labels.noResults}</p>
      )}

      <ul className="admin-paperbacks-list">
        {filtered.map((book) => {
          const status = paperbackRetailerStatus(parseStoredRetailerLinks(book.retailerLinks));
          const tier = retailerTier(book);
          const badge =
            tier === 'complete' ? labels.complete : tier === 'partial' ? labels.partial : labels.missing;
          const pubIso = publishedOn(book);
          const pubLabel = pubIso
            ? labels.publishedDateValue.replace('{date}', dateFormatter.format(new Date(pubIso)))
            : labels.notPublished;

          return (
            <li
              className={`admin-paperbacks-card${status.complete ? ' admin-paperbacks-card--complete' : ''}`}
              key={book.$id}
            >
              <div className="admin-paperbacks-card__cover">
                {book.coverUrl ? (
                  <Image alt="" height={132} src={book.coverUrl} unoptimized width={99} />
                ) : (
                  <span className="admin-paperbacks-card__fallback">{book.title.slice(0, 1)}</span>
                )}
              </div>
              <div className="admin-paperbacks-card__body">
                <div className="admin-paperbacks-card__titles">
                  <strong>{book.title}</strong>
                  <span className="admin-paperbacks-card__author">{book.author}</span>
                </div>
                <dl className="admin-paperbacks-card__meta">
                  <div>
                    <dt>{labels.publishedDateLabel}</dt>
                    <dd>{pubLabel}</dd>
                  </div>
                  <div>
                    <dt>{labels.catalogStatus}</dt>
                    <dd>
                      <span className={`admin-paperbacks-pill admin-paperbacks-pill--${book.status}`}>
                        {book.status}
                      </span>
                    </dd>
                  </div>
                </dl>
                <div className="admin-paperbacks-card__retail">
                  <span
                    className={`admin-paperbacks-status${status.complete ? ' is-ok' : ''}`}
                  >
                    {badge}
                  </span>
                  <span className="admin-paperbacks-chips">
                    {status.hasLulu && <em>Lulu</em>}
                    {status.hasKobo && <em>Kobo</em>}
                    {!status.hasLulu && !status.hasKobo && <span>—</span>}
                  </span>
                </div>
              </div>
              <div className="admin-paperbacks-card__actions">
                <Link
                  className="portal-secondary-button"
                  href={`/${locale}/admin/books/${encodeURIComponent(book.$id)}`}
                >
                  {labels.edit}
                </Link>
                {book.status === 'published' && (
                  <Link
                    className="portal-text-button"
                    href={`/${locale}/books/${encodeURIComponent(book.$id)}`}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {labels.viewStorefront}
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}