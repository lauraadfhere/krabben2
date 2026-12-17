'use client';

import Image from 'next/image';
import Link from 'next/link';
import {useSavedBooks} from '@/components/saved-books-context';
import type {ChangeEvent, FormEvent} from 'react';
import {useEffect, useState} from 'react';
import type {OrderDocument} from '@/lib/store/types';
import {AccountHeaderTools} from '@/components/account/AccountHeaderTools';
import {AccountLibraryHub} from '@/components/account-library-hub';
import {LocaleDropdown} from '@/components/locale-dropdown';
import {VerifyEmailBanner} from '@/components/verify-email-banner';

type AccountOrder = OrderDocument & {
  items: Array<{bookId: string; title: string; format: 'ebook' | 'paperback'}>;
};

type AccountMessages = {
  account: string;
  greeting: string;
  profile: string;
  displayName: string;
  email: string;
  saveProfile: string;
  savingProfile: string;
  profileSaved: string;
  profileError: string;
  profileNameInvalid: string;
  profileAvatar: string;
  changeAvatar: string;
  uploadingAvatar: string;
  avatarSaved: string;
  avatarError: string;
  avatarFileInvalid: string;
  orders: string;
  noOrders: string;
  loading: string;
  unavailable: string;
  order: string;
  signOut: string;
  backToStore: string;
  download: string;
  read: string;
  savedBooks: string;
  savedBooksEmpty: string;
  viewSavedBook: string;
  removeSavedBook: string;
  adminDashboard: string;
  verifyBannerTitle: string;
  verifyBannerBody: string;
  resendVerification: string;
  resendingVerification: string;
  verificationResent: string;
  verificationCooldown: string;
  verificationUnavailable: string;
  emailVerified: string;
  emailNotVerified: string;
  libraryTitle: string;
  libraryIntro: string;
  readingPace: string;
  readingPaceValue: string;
  readingTimeTotal: string;
  readingTimeValue: string;
  readingTimeValueHours: string;
  readingTimeEmpty: string;
  readingTimeBook: string;
  readingChapterStage: string;
  readingChapterFallback: string;
  booksInProgress: string;
  booksInProgressValue: string;
  booksInProgressZero: string;
  readingProgressTitle: string;
  readingProgressEmpty: string;
  continueReading: string;
  continueProgress: string;
  resumeReading: string;
  myEbooks: string;
  myEbooksEmpty: string;
  viewBook: string;
  unavailableLibrary: string;
  notificationsTitle: string;
  notificationsEmpty: string;
  notificationsViewAll: string;
  languageLabel: string;
  languageEnglish: string;
  languageFrench: string;
  languageArabic: string;
};

export function AccountDashboard({
  locale,
  userName,
  userEmail,
  emailVerified,
  isAdmin,
  profileAvatarUrl,
  messages
}: {
  locale: string;
  userName: string;
  userEmail: string;
  emailVerified: boolean;
  isAdmin: boolean;
  profileAvatarUrl: string;
  messages: AccountMessages;
}) {
  const [orders, setOrders] = useState<AccountOrder[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [profileName, setProfileName] = useState(userName);
  const [accountName, setAccountName] = useState(userName);
  const [avatarUrl, setAvatarUrl] = useState(profileAvatarUrl);
  const [profileState, setProfileState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [avatarState, setAvatarState] = useState<'idle' | 'saving' | 'saved' | 'error' | 'invalid'>('idle');
  const {books: savedBooks, isReady: savedBooksReady, removeBook} = useSavedBooks();

  useEffect(() => {
    let active = true;
    fetch('/api/account/orders')
      .then(async (response) => {
        if (!response.ok) throw new Error('Orders are unavailable.');
        return response.json() as Promise<{orders: AccountOrder[]}>;
      })
      .then(({orders: currentOrders}) => {
        if (!active) return;
        setOrders(currentOrders);
        setState('ready');
      })
      .catch(() => {
        if (active) setState('error');
      });

    return () => {
      active = false;
    };
  }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = profileName.trim();
    if (!name || name.length > 128) {
      setProfileState('error');
      return;
    }

    setProfileState('saving');
    try {
      const response = await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({name})
      });
      if (!response.ok) {
        setProfileState('error');
        return;
      }

      const result = await response.json() as {user: {name: string}};
      setProfileName(result.user.name);
      setAccountName(result.user.name);
      setProfileState('saved');
    } catch {
      setProfileState('error');
    }
  }

  async function uploadAvatar(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type) ||
        file.size === 0 || file.size > 5 * 1024 * 1024) {
      setAvatarState('invalid');
      input.value = '';
      return;
    }

    setAvatarState('saving');
    const formData = new FormData();
    formData.set('file', file);
    try {
      const response = await fetch('/api/account/profile/avatar', {
        method: 'POST',
        body: formData
      });
      const result = await response.json() as {avatarUrl?: string};
      if (!response.ok || !result.avatarUrl) {
        setAvatarState('error');
        return;
      }

      setAvatarUrl(result.avatarUrl);
      setAvatarState('saved');
    } catch {
      setAvatarState('error');
    } finally {
      input.value = '';
    }
  }

  return (
    <main className="portal-page dashboard-page account-page">
      <div className="account-masthead">
        <header className="portal-header">
          <Link className="portal-brand-logo account-brand-logo" href={`/${locale}`} aria-label="Krabben Books">
            <Image
              src="/krabben-books-horizontal.png"
              alt="Krabben Books"
              width={7880}
              height={1865}
              sizes="(max-width: 600px) 155px, 190px"
              loading="eager"
              fetchPriority="high"
              unoptimized
            />
          </Link>
          <div className="portal-header-actions account-header-actions">
            <LocaleDropdown
              label={messages.languageLabel}
              locale={locale}
              names={{
                en: messages.languageEnglish,
                fr: messages.languageFrench,
                ar: messages.languageArabic
              }}
            />
            {isAdmin && (
              <Link className="account-admin-link" href={`/${locale}/admin`}>
                <span>{messages.adminDashboard}</span>
              </Link>
            )}
            <Link className="portal-back-link account-back-link" href={`/${locale}`}>
              {messages.backToStore}
            </Link>
            <AccountHeaderTools
              locale={locale}
              labels={{
                notificationsTitle: messages.notificationsTitle,
                notificationsEmpty: messages.notificationsEmpty,
                notificationsViewAll: messages.notificationsViewAll,
                continueReadingTitle: messages.continueReading,
                continueReadingBody: messages.continueProgress,
                continueReadingChapter: messages.readingChapterStage
              }}
              signOutLabel={messages.signOut}
            />
          </div>
        </header>
        <section className="dashboard-intro account-intro">
          <p className="portal-eyebrow account-eyebrow">{messages.account}</p>
          <h1>{messages.greeting.replace('{name}', accountName)}</h1>
        </section>
      </div>
      <div className="account-content">
        {!emailVerified && <VerifyEmailBanner locale={locale} email={userEmail} messages={messages} />}
        <AccountLibraryHub
          locale={locale}
          messages={{
            libraryTitle: messages.libraryTitle,
            libraryIntro: messages.libraryIntro,
            readingPace: messages.readingPace,
            readingPaceValue: messages.readingPaceValue,
            readingTimeTotal: messages.readingTimeTotal,
            readingTimeValue: messages.readingTimeValue,
            readingTimeValueHours: messages.readingTimeValueHours,
            readingTimeEmpty: messages.readingTimeEmpty,
            readingTimeBook: messages.readingTimeBook,
            readingChapterStage: messages.readingChapterStage,
            readingChapterFallback: messages.readingChapterFallback,
            booksInProgress: messages.booksInProgress,
            booksInProgressValue: messages.booksInProgressValue,
            booksInProgressZero: messages.booksInProgressZero,
            readingProgressTitle: messages.readingProgressTitle,
            readingProgressEmpty: messages.readingProgressEmpty,
            continueReading: messages.continueReading,
            continueProgress: messages.continueProgress,
            resumeReading: messages.resumeReading,
            myEbooks: messages.myEbooks,
            myEbooksEmpty: messages.myEbooksEmpty,
            savedBooks: messages.savedBooks,
            savedBooksEmpty: messages.savedBooksEmpty,
            viewSavedBook: messages.viewSavedBook,
            removeSavedBook: messages.removeSavedBook,
            read: messages.read,
            download: messages.download,
            viewBook: messages.viewBook,
            loading: messages.loading,
            unavailable: messages.unavailableLibrary
          }}
          onRemoveSaved={removeBook}
          savedBooks={savedBooks}
          savedBooksReady={savedBooksReady}
        />
        {isAdmin && (
          <section className="dashboard-section account-admin-hub" aria-labelledby="account-admin-hub-title">
            <h2 id="account-admin-hub-title">{messages.adminDashboard}</h2>
            <p className="shelf-message">Manage ebooks, notebooks, orders, and store settings.</p>
            <div className="account-admin-hub__links">
              <Link className="portal-primary-button account-admin-hub__cta" href={`/${locale}/admin`}>
                Open admin
              </Link>
              <Link className="portal-secondary-button" href={`/${locale}/admin/books`}>
                Book inventory
              </Link>
              <Link className="portal-secondary-button" href={`/${locale}/admin/books/new`}>
                Add book
              </Link>
              <Link className="portal-secondary-button" href={`/${locale}/admin/orders`}>
                Orders
              </Link>
              <Link className="portal-secondary-button" href={`/${locale}/admin/reviews`}>
                Reviews
              </Link>
              <Link className="portal-secondary-button" href={`/${locale}/admin/bundles`}>
                Bundle / A+ pages
              </Link>
              <Link className="portal-secondary-button" href={`/${locale}/admin/catalog`}>
                Catalog data
              </Link>
              <Link className="portal-secondary-button" href={`/${locale}/admin/media`}>
                Media library
              </Link>
              <Link className="portal-secondary-button" href={`/${locale}/admin/settings`}>
                Settings
              </Link>
            </div>
          </section>
        )}
        <section className="dashboard-section account-profile" aria-labelledby="account-profile-title">
          <h2 id="account-profile-title">{messages.profile}</h2>
          <div className="account-profile-identity">
            <div className="account-avatar">
              {avatarUrl ? (
                <Image
                  alt=""
                  className="account-avatar-image"
                  height={76}
                  src={avatarUrl}
                  unoptimized
                  width={76}
                />
              ) : (
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <circle cx="12" cy="8" r="3.5" />
                  <path d="M4.5 20c.5-3.8 3.2-6 7.5-6s7 2.2 7.5 6" />
                </svg>
              )}
            </div>
            <div className="account-avatar-controls">
              <p>{messages.profileAvatar}</p>
              <label className="account-avatar-picker">
                <span>{avatarState === 'saving' ? messages.uploadingAvatar : messages.changeAvatar}</span>
                <input
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  disabled={avatarState === 'saving'}
                  onChange={uploadAvatar}
                  type="file"
                />
              </label>
              {avatarState === 'saved' && <p className="account-profile-success" role="status">{messages.avatarSaved}</p>}
              {avatarState === 'error' && <p className="portal-error" role="alert">{messages.avatarError}</p>}
              {avatarState === 'invalid' && <p className="portal-error" role="alert">{messages.avatarFileInvalid}</p>}
            </div>
          </div>
          <form className="portal-form account-profile-form" onSubmit={saveProfile}>
            <label>
              <span>{messages.displayName}</span>
              <input
                autoComplete="name"
                maxLength={128}
                onChange={(event) => {
                  setProfileName(event.target.value);
                  if (profileState !== 'saving') setProfileState('idle');
                }}
                required
                value={profileName}
              />
            </label>
            <div className="account-profile-email">
              <span>{messages.email}</span>
              <p>
                {userEmail}
                <span className={`account-email-status account-email-status--${emailVerified ? 'ok' : 'pending'}`}>
                  {emailVerified ? messages.emailVerified : messages.emailNotVerified}
                </span>
              </p>
            </div>
            <div className="account-profile-actions">
              {profileState === 'saved' && <p className="account-profile-success" role="status">{messages.profileSaved}</p>}
              {profileState === 'error' && (
                <p className="portal-error" role="alert">
                  {!profileName.trim() || profileName.trim().length > 128
                    ? messages.profileNameInvalid
                    : messages.profileError}
                </p>
              )}
              <button className="portal-primary-button" disabled={profileState === 'saving'} type="submit">
                {profileState === 'saving' ? messages.savingProfile : messages.saveProfile}
              </button>
            </div>
          </form>
        </section>
        <section className="dashboard-section customer-orders">
          <h2>{messages.orders}</h2>
          {state === 'loading' && <p className="shelf-message">{messages.loading}</p>}
          {state === 'error' && <p className="portal-error" role="alert">{messages.unavailable}</p>}
          {state === 'ready' && orders.length === 0 && <p className="shelf-message">{messages.noOrders}</p>}
          {state === 'ready' && orders.map((order) => (
            <article className="customer-order" key={order.$id}>
              <div className="customer-order-heading">
                <strong>{messages.order} {order.orderNumber}</strong>
                <span className="order-status">{order.status}</span>
              </div>
              <ul>
                {order.items.map((item, index) => (
                  <li key={`${order.$id}-${item.bookId}-${index}`}>
                    <span>{item.title}</span>
                    {item.format === 'ebook' && ['paid', 'processing', 'fulfilled'].includes(order.status) && (
                      <span className="customer-order-links">
                        <Link className="portal-text-button" href={`/${locale}/read/${encodeURIComponent(item.bookId)}`}>
                          {messages.read}
                        </Link>
                        <a className="portal-text-button" href={`/api/account/download/${encodeURIComponent(item.bookId)}`}>
                          {messages.download}
                        </a>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              <p className="customer-order-total">
                {new Intl.NumberFormat(undefined, {
                  style: 'currency',
                  currency: order.currency
                }).format(order.totalMinor / 100)}
              </p>
            </article>
          ))}
        </section>
      </div>
    </main>
  );
}
