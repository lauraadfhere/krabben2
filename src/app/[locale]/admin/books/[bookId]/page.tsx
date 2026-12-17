import {AppwriteException} from 'node-appwrite';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import Image from 'next/image';
import Link from 'next/link';
import {notFound, redirect} from 'next/navigation';
import {AdminBookEditor} from '@/components/admin-book-editor';
import {AdminNav} from '@/components/admin-nav';
import {SignOutButton} from '@/components/auth-form';
import {editorLabels} from '@/lib/admin-book-editor-labels';
import {
  appwriteConfig,
  AppwriteConfigurationError,
  createAdminDatabases,
  getCurrentUser,
  storeAdminLabel
} from '@/lib/appwrite/server';
import type {BookDocument} from '@/lib/store/types';
import {accountSignInPath} from '@/lib/account-redirect';
import {sanitizeRichContent} from '@/lib/rich-content';

export default async function EditAdminBookPage({
  params
}: {
  params: Promise<{locale: string; bookId: string}>;
}) {
  const {locale, bookId} = await params;
  setRequestLocale(locale);
  const [user, t] = await Promise.all([getCurrentUser(), getTranslations('Admin')]);
  if (!user) redirect(accountSignInPath(locale, `/${locale}/admin`));
  if (!user.labels.includes(storeAdminLabel)) {
    return (
      <main className="portal-page">
        <section className="portal-panel">
          <h1>{t('accessDeniedTitle')}</h1>
          <p className="shelf-message">{t('accessDeniedBody')}</p>
        </section>
      </main>
    );
  }

  let book: BookDocument;
  try {
    book = await createAdminDatabases().getDocument<BookDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.booksCollectionId,
      bookId
    );
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) notFound();
    if (error instanceof AppwriteConfigurationError ||
      error instanceof AppwriteException && error.code === 401) {
      return (
        <main className="portal-page">
          <section className="portal-panel">
            <h1>{t('setupTitle')}</h1>
            <p className="shelf-message">{t('setupBody')}</p>
            <code className="setup-command">npm run appwrite:setup</code>
          </section>
        </main>
      );
    }
    throw error;
  }

  return (
    <main className="portal-page dashboard-page admin-dashboard-page admin-book-pages">
      <header className="portal-header admin-topbar">
        <Link className="portal-brand-logo admin-brand-logo" href={`/${locale}`} aria-label="Krabben Books">
          <Image src="/krabben-books-horizontal.png" alt="Krabben Books" width={7880} height={1865} sizes="(max-width: 760px) 155px, 180px" />
        </Link>
        <AdminNav locale={locale} active="products" />
        <div className="portal-header-actions">
          <SignOutButton label={t('signOut')} iconOnly />
        </div>
      </header>
      <AdminBookEditor
        locale={locale}
        book={{
          ...book,
          richDescriptionHtml: sanitizeRichContent(book.richDescriptionHtml ?? '') ?? '',
          aPlusHtml: sanitizeRichContent(book.aPlusHtml ?? '') ?? '',
        }}
        appwrite={{
          endpoint: appwriteConfig.endpoint,
          projectId: appwriteConfig.projectId,
          bookCoversBucketId: appwriteConfig.bookCoversBucketId
        }}
        labels={await editorLabels()}
      />
    </main>
  );
}
