'use client';

import Image from 'next/image';
import Link from 'next/link';
import {FormEvent, type ReactNode, useEffect, useState} from 'react';
import type {
  BookDocument,
  BookGroupDocument,
  BookReviewDocument,
  OrderDocument,
  OrderStatus
} from '@/lib/store/types';
import {AdminNav} from '@/components/admin-nav';
import {AdminTopbarActions} from '@/components/admin/AdminTopbarActions';

type AdminMessages = {
  title: string;
  dashboardNavigation: string;
  greeting: string;
  signOut: string;
  viewStorefront: string;
  mediaLibrary: string;
  managePages: string;
  settings: string;
  search: string;
  closeSearch: string;
  searchLabel: string;
  searchPlaceholder: string;
  searchHint: string;
  searchNoResults: string;
  inventory: string;
  manageBooks: string;
  ebooks: string;
  paperbacks: string;
  notebooks: string;
  orders: string;
  reviews: string;
  bookGroups: string;
  bundlePages: string;
  socialLinks: string;
  socialLinksHint: string;
  youtubeUrl: string;
  linkedinUrl: string;
  saveSocialLinks: string;
  loadingSocialLinks: string;
  savingSocialLinks: string;
  socialLinksSaved: string;
  socialLinksError: string;
  addBook: string;
  bookTitle: string;
  author: string;
  format: string;
  bookType: string;
  book: string;
  notebook: string;
  coloringBook: string;
  practicalBook: string;
  activityBook: string;
  other: string;
  ebook: string;
  paperback: string;
  description: string;
  price: string;
  retailerPriceManaged: string;
  retailerPriceHint: string;
  isbn: string;
  pageCount: string;
  language: string;
  categories: string;
  stock: string;
  cover: string;
  collectionCoverHint: string;
  videoUrl: string;
  videoUrlHint: string;
  editBook: string;
  bookUpdated: string;
  galleryImages: string;
  galleryImagesHint: string;
  galleryLimit: string;
  galleryImagesAdded: string;
  uploadingGallery: string;
  ebookFile: string;
  publishing: string;
  draft: string;
  published: string;
  featured: string;
  saveBook: string;
  savingBook: string;
  noBooks: string;
  noOrders: string;
  customer: string;
  total: string;
  status: string;
  tryAgain: string;
  fileError: string;
  bookAdded: string;
  publishedSummary: string;
  pendingSummary: string;
  totalInventory: string;
  retailerOptions: string;
  retailerOptionsHint: string;
  createGroup: string;
  groupName: string;
  groupKind: string;
  bundle: string;
  series: string;
  groupDescription: string;
  groupBooks: string;
  groupCreated: string;
  noGroups: string;
  createGroupButton: string;
  savingGroup: string;
  reviewModeration: string;
  noReviews: string;
  approveReview: string;
  rejectReview: string;
  reviewPending: string;
  reviewApproved: string;
  reviewRejected: string;
};

type AdminDashboardProps = {
  locale: string;
  userName: string;
  books: BookDocument[];
  groups: BookGroupDocument[];
  reviews: BookReviewDocument[];
  orders: OrderDocument[];
  messages: AdminMessages;
  insights?: ReactNode;
  hub?: ReactNode;
};

const orderStatuses: OrderStatus[] = [
  'pending',
  'paid',
  'processing',
  'shipped',
  'fulfilled',
  'cancelled',
  'refunded'
];

export function AdminDashboard({
  locale,
  userName,
  books: startingBooks,
  groups: startingGroups,
  reviews: startingReviews,
  orders: startingOrders,
  messages,
  insights,
  hub
}: AdminDashboardProps) {
  const [books] = useState(startingBooks);
  const [groups, setGroups] = useState(startingGroups);
  const [reviews, setReviews] = useState(startingReviews);
  const [orders, setOrders] = useState(startingOrders);
  const [isSavingGroup, setIsSavingGroup] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [socialLinks, setSocialLinks] = useState({youtubeUrl: '#', linkedinUrl: '#'});
  const [socialLinksState, setSocialLinksState] = useState<'loading' | 'ready' | 'saving' | 'saved' | 'error'>('loading');
  const publishedBooks = books.filter((book) => book.status === 'published').length;
  const pendingOrders = orders.filter((order) => order.status === 'pending').length;

  useEffect(() => {
    let active = true;
    fetch('/api/admin/social-links')
      .then(async (response) => {
        if (!response.ok) throw new Error('Social settings are unavailable.');
        return response.json() as Promise<{youtubeUrl: string; linkedinUrl: string}>;
      })
      .then((result) => {
        if (!active) return;
        setSocialLinks(result);
        setSocialLinksState('ready');
      })
      .catch(() => {
        if (active) setSocialLinksState('error');
      });

    return () => {
      active = false;
    };
  }, []);

  async function saveSocialLinks(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSocialLinksState('saving');
    try {
      const response = await fetch('/api/admin/social-links', {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(socialLinks)
      });
      if (!response.ok) throw new Error(messages.socialLinksError);
      const result = await response.json() as {youtubeUrl: string; linkedinUrl: string};
      setSocialLinks(result);
      setSocialLinksState('saved');
    } catch {
      setSocialLinksState('error');
    }
  }

  async function addBookGroup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError('');
    setNotice('');
    setIsSavingGroup(true);
    const form = event.currentTarget;
    const data = new FormData(form);

    try {
      const response = await fetch('/api/admin/book-groups', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          name: data.get('name'),
          kind: data.get('kind'),
          description: data.get('description'),
          bookIds: data.getAll('bookIds'),
          status: data.get('status')
        })
      });
      const result = await response.json() as {group?: BookGroupDocument; error?: string};
      if (!response.ok || !result.group) {
        throw new Error(result.error ?? messages.tryAgain);
      }
      setGroups((current) => [result.group!, ...current]);
      setNotice(messages.groupCreated);
      form.reset();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : messages.tryAgain);
    } finally {
      setIsSavingGroup(false);
    }
  }

  async function moderateReview(reviewId: string, status: 'approved' | 'rejected') {
    setFormError('');
    const response = await fetch('/api/admin/reviews', {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({reviewId, status})
    });
    const result = await response.json() as {review?: BookReviewDocument; error?: string};
    if (!response.ok || !result.review) {
      setFormError(result.error ?? messages.tryAgain);
      return;
    }
    setReviews((current) => current.map((review) => (
      review.$id === reviewId ? result.review! : review
    )));
  }

  async function updateOrder(orderId: string, status: OrderStatus) {
    setFormError('');
    const response = await fetch(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({status})
    });
    const result = await response.json() as {error?: string};
    if (!response.ok) {
      setFormError(result.error ?? messages.tryAgain);
      return;
    }
    setOrders((current) => current.map((order) => (
      order.$id === orderId ? {...order, status} : order
    )));
  }

  return (
    <main className="portal-page dashboard-page admin-dashboard-page">
      <header className="portal-header admin-topbar">
        <a className="portal-brand-logo admin-brand-logo" href={`/${locale}`} aria-label="Krabben Books">
          <Image
            src="/krabben-books-horizontal.png"
            alt="Krabben Books"
            width={7880}
            height={1865}
            sizes="(max-width: 760px) 155px, 180px"
          />
        </a>
        <AdminNav locale={locale} active="dashboard" />
        <AdminTopbarActions locale={locale} storefrontHref={`/${locale}`} />
      </header>

      <section className="dashboard-intro">
        <p className="portal-eyebrow">{messages.title}</p>
        <h1>{messages.greeting.replace('__NAME__', userName)}</h1>
      </section>

      {hub}

      <section className="admin-metric-grid" aria-label={messages.dashboardNavigation}>
        <article className="admin-metric-card">
          <span>{messages.inventory}</span>
          <strong>{books.length}</strong>
          <small>{messages.totalInventory}</small>
        </article>
        <article className="admin-metric-card">
          <span>{messages.published}</span>
          <strong>{publishedBooks}</strong>
          <small>{messages.publishedSummary}</small>
        </article>
        <article className="admin-metric-card admin-metric-card-accent">
          <span>{messages.orders}</span>
          <strong>{pendingOrders}</strong>
          <small>{messages.pendingSummary}</small>
        </article>
      </section>

      {insights}

      <section className="dashboard-section admin-social-settings" id="social-links">
        <h2>{messages.socialLinks}</h2>
        <p>{messages.socialLinksHint}</p>
        <form className="form-grid" onSubmit={saveSocialLinks}>
          <label>
            <span>{messages.youtubeUrl}</span>
            <input
              maxLength={2048}
              onChange={(event) => {
                setSocialLinks((current) => ({...current, youtubeUrl: event.target.value}));
                setSocialLinksState('ready');
              }}
              required
              value={socialLinks.youtubeUrl}
            />
          </label>
          <label>
            <span>{messages.linkedinUrl}</span>
            <input
              maxLength={2048}
              onChange={(event) => {
                setSocialLinks((current) => ({...current, linkedinUrl: event.target.value}));
                setSocialLinksState('ready');
              }}
              required
              value={socialLinks.linkedinUrl}
            />
          </label>
          <div className="admin-social-settings-footer">
            {socialLinksState === 'saved' && <p className="dashboard-notice" role="status">{messages.socialLinksSaved}</p>}
            {socialLinksState === 'error' && <p className="portal-error" role="alert">{messages.socialLinksError}</p>}
            <button
              className="portal-primary-button"
              disabled={socialLinksState === 'loading' || socialLinksState === 'saving'}
              type="submit"
            >
              {socialLinksState === 'loading'
                ? messages.loadingSocialLinks
                : socialLinksState === 'saving'
                  ? messages.savingSocialLinks
                  : messages.saveSocialLinks}
            </button>
          </div>
        </form>
      </section>

      {formError && <p className="portal-error dashboard-alert" role="alert">{formError}</p>}
      {notice && <p className="dashboard-notice" role="status">{notice}</p>}

      <div className="admin-grid">
        <section className="dashboard-section inventory-section" id="inventory">
          <div className="dashboard-section-heading">
            <h2>{messages.inventory}</h2>
            <span className="dashboard-count">{books.length}</span>
          </div>
          <p className="shelf-message">{messages.manageBooks}</p>
          <div className="admin-inventory-summary">
            <div>
              <strong>{books.filter((book) => book.format === 'ebook' && !book.categories.includes('notebook')).length}</strong>
              <span>{messages.ebooks}</span>
            </div>
            <div>
              <strong>{books.filter((book) => book.format === 'paperback' && !book.categories.includes('notebook')).length}</strong>
              <span>{messages.paperbacks}</span>
            </div>
            <div>
              <strong>{books.filter((book) => book.categories.includes('notebook')).length}</strong>
              <span>{messages.notebooks}</span>
            </div>
          </div>
          <div className="admin-inventory-actions">
            <Link className="portal-secondary-button" href={`/${locale}/admin/books`}>{messages.inventory}</Link>
            <Link className="portal-primary-button" href={`/${locale}/admin/books/new`}>{messages.addBook}</Link>
          </div>
        </section>

        <section className="dashboard-section order-section" id="orders">
          <div className="dashboard-section-heading">
            <h2>{messages.orders}</h2>
            <span className="dashboard-count">{orders.length}</span>
          </div>
          {orders.length === 0 && <p className="shelf-message">{messages.noOrders}</p>}
          <div className="dashboard-list order-list">
            {orders.map((order) => (
              <article className="order-row" key={order.$id}>
                <div className="order-summary">
                  <strong>{order.orderNumber}</strong>
                  <span>{order.customerEmail}</span>
                  <span>{new Intl.NumberFormat(undefined, {
                    style: 'currency',
                    currency: order.currency
                  }).format(order.totalMinor / 100)}</span>
                </div>
                <label>
                  <span className="visually-hidden">{messages.status}: {order.orderNumber}</span>
                  <select
                    value={order.status}
                    onChange={(event) => updateOrder(order.$id, event.target.value as OrderStatus)}
                  >
                    {orderStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                  </select>
                </label>
              </article>
            ))}
          </div>
        </section>

        <section className="dashboard-section group-section" id="book-groups">
          <div className="dashboard-section-heading">
            <h2>{messages.bookGroups}</h2>
            <span className="dashboard-count">{groups.length}</span>
          </div>
          <form className="book-admin-form" onSubmit={addBookGroup}>
            <h3>{messages.createGroup}</h3>
            <div className="form-grid">
              <label>
                <span>{messages.groupName}</span>
                <input name="name" maxLength={256} required />
              </label>
              <label>
                <span>{messages.groupKind}</span>
                <select name="kind" defaultValue="bundle">
                  <option value="bundle">{messages.bundle}</option>
                  <option value="series">{messages.series}</option>
                </select>
              </label>
              <label className="wide-field">
                <span>{messages.groupDescription}</span>
                <textarea name="description" rows={3} maxLength={2000} required />
              </label>
              <fieldset className="wide-field group-book-options">
                <legend>{messages.groupBooks}</legend>
                {books.map((book) => (
                  <label key={book.$id}>
                    <input type="checkbox" name="bookIds" value={book.$id} />
                    <span>{book.title}</span>
                  </label>
                ))}
              </fieldset>
              <label>
                <span>{messages.publishing}</span>
                <select name="status" defaultValue="draft">
                  <option value="draft">{messages.draft}</option>
                  <option value="published">{messages.published}</option>
                </select>
              </label>
            </div>
            <button className="portal-primary-button form-submit" disabled={isSavingGroup} type="submit">
              {isSavingGroup ? messages.savingGroup : messages.createGroupButton}
            </button>
          </form>
          <div className="dashboard-list">
            {groups.length === 0 && <p className="shelf-message">{messages.noGroups}</p>}
            {groups.map((group) => (
              <article className="admin-group-row" key={group.$id}>
                <strong>
                  {group.kind === 'bundle' ? (
                    <Link href={`/${locale}/admin/bundles/${encodeURIComponent(group.$id)}`}>{group.name}</Link>
                  ) : group.name}
                </strong>
                <span>
                  {group.kind === 'bundle' ? messages.bundle : messages.series} ·{' '}
                  {group.status === 'published' ? messages.published : messages.draft}
                </span>
                <p>{group.description}</p>
                <small>{group.bookIds.map((id) => books.find((book) => book.$id === id)?.title ?? id).join(' · ')}</small>
              </article>
            ))}
          </div>
        </section>

        <section className="dashboard-section review-moderation-section" id="review-moderation">
          <div className="dashboard-section-heading">
            <h2>{messages.reviewModeration}</h2>
            <span className="dashboard-count">
              {reviews.filter((review) => review.status === 'pending').length}
            </span>
          </div>
          {reviews.length === 0 && <p className="shelf-message">{messages.noReviews}</p>}
          <div className="dashboard-list">
            {reviews.map((review) => (
              <article className="admin-review-row" key={review.$id}>
                <strong>{books.find((book) => book.$id === review.bookId)?.title ?? review.bookId}</strong>
                <span>
                  {review.customerName} · {'★'.repeat(review.rating)} ·{' '}
                  {review.status === 'approved'
                    ? messages.reviewApproved
                    : review.status === 'rejected' ? messages.reviewRejected : messages.reviewPending}
                </span>
                {review.title && <h3>{review.title}</h3>}
                <p>{review.body}</p>
                {review.status === 'pending' && (
                  <div className="admin-review-actions">
                    <button
                      className="portal-secondary-button"
                      type="button"
                      onClick={() => moderateReview(review.$id, 'approved')}
                    >
                      {messages.approveReview}
                    </button>
                    <button
                      className="portal-secondary-button"
                      type="button"
                      onClick={() => moderateReview(review.$id, 'rejected')}
                    >
                      {messages.rejectReview}
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
