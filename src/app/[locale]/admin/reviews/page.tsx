import {AppwriteException, Query} from 'node-appwrite';
import {getTranslations, setRequestLocale} from 'next-intl/server';

import {AdminReviewsPanel} from '@/components/admin/AdminReviewsPanel';
import {AdminPageShell} from '@/components/admin/AdminPageShell';
import {listAllDocuments} from '@/lib/catalog/admin';
import {
  appwriteConfig,
  AppwriteConfigurationError,
  createAdminDatabases,
} from '@/lib/appwrite/server';
import {requireAdminUser} from '@/lib/admin/require-admin';
import {routing} from '@/i18n/routing';
import type {BookDocument, BookReviewDocument} from '@/lib/store/types';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export const instant = false;

export default async function AdminReviewsPage({
  params,
}: {
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Admin');
  const {allowed} = await requireAdminUser(locale);

  if (!allowed) {
    return (
      <AdminPageShell locale={locale}>
        <section className="portal-panel">
          <h1>{t('accessDeniedTitle')}</h1>
          <p className="shelf-message">{t('accessDeniedBody')}</p>
        </section>
      </AdminPageShell>
    );
  }

  let books: Pick<BookDocument, '$id' | 'title'>[] = [];
  let reviews: BookReviewDocument[] = [];
  try {
    const databases = createAdminDatabases();
    const [bookDocs, reviewResult] = await Promise.all([
      listAllDocuments<BookDocument>(
        databases,
        appwriteConfig.booksCollectionId,
        [Query.select(['title']), Query.orderDesc('$createdAt')],
        2000,
      ),
      databases.listDocuments<BookReviewDocument>(
        appwriteConfig.databaseId,
        appwriteConfig.bookReviewsCollectionId,
        [Query.orderDesc('$createdAt'), Query.limit(500)],
      ),
    ]);
    books = bookDocs;
    reviews = reviewResult.documents;
  } catch (error) {
    if (!(error instanceof AppwriteConfigurationError) &&
      !(error instanceof AppwriteException && (error.code === 401 || error.code === 404))) {
      throw error;
    }
  }

  return (
    <AdminPageShell locale={locale} active="reviews">
      <AdminReviewsPanel
        books={books}
        initialReviews={reviews}
        messages={{
          reviewModeration: t('reviewModeration'),
          noReviews: t('noReviews'),
          approveReview: t('approveReview'),
          rejectReview: t('rejectReview'),
          reviewPending: t('reviewPending'),
          reviewApproved: t('reviewApproved'),
          reviewRejected: t('reviewRejected'),
          tryAgain: t('tryAgain'),
        }}
      />
    </AdminPageShell>
  );
}