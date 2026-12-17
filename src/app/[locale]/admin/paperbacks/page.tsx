import {Query} from 'node-appwrite';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {AdminPaperbacksPanel} from '@/components/admin/AdminPaperbacksPanel';
import {AdminPageShell} from '@/components/admin/AdminPageShell';
import {AdminAccessDenied} from '@/components/admin/AdminAccessPanels';
import {
  appwriteConfig,
  AppwriteConfigurationError,
  createAdminDatabases
} from '@/lib/appwrite/server';
import {requireAdminUser} from '@/lib/admin/require-admin';
import {listAllDocuments} from '@/lib/catalog/admin';
import type {BookDocument} from '@/lib/store/types';
import {routing} from '@/i18n/routing';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export default async function AdminPaperbacksPage({
  params
}: {
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
  setRequestLocale(locale);
  const [t, auth] = await Promise.all([
    getTranslations('Admin'),
    requireAdminUser(locale)
  ]);
  if (!auth.allowed) {
    return (
      <AdminAccessDenied
        locale={locale}
        title={t('accessDeniedTitle')}
        body={t('accessDeniedBody')}
        signOutLabel={t('signOut')}
      />
    );
  }

  let books: BookDocument[] = [];
  try {
    books = await listAllDocuments<BookDocument>(
      createAdminDatabases(),
      appwriteConfig.booksCollectionId,
      [
        Query.equal('format', ['paperback']),
        Query.orderDesc('$updatedAt'),
        Query.select([
          'title',
          'author',
          'format',
          'retailerLinks',
          'status',
          'coverUrl',
          'publishedAt',
          'publicationDate',
          'slug'
        ])
      ],
      500
    );
  } catch (error) {
    if (!(error instanceof AppwriteConfigurationError)) throw error;
  }

  return (
    <AdminPageShell
      locale={locale}
      active="paperbacks"
      title={t('paperbacksAdminTitle')}
      description={t('paperbacksAdminIntro')}
    >
      <AdminPaperbacksPanel
        locale={locale}
        books={books}
        labels={{
          title: t('paperbacksListTitle'),
          description: t('paperbacksListDescription'),
          missing: t('paperbacksStatusMissing'),
          partial: t('paperbacksStatusPartial'),
          complete: t('paperbacksStatusComplete'),
          edit: t('editBook'),
          empty: t('paperbacksListEmpty'),
          filterSearch: t('paperbacksFilterSearch'),
          filterPublish: t('paperbacksFilterPublish'),
          filterRetailer: t('paperbacksFilterRetailer'),
          filterAll: t('paperbacksFilterAll'),
          filterPublished: t('published'),
          filterDraft: t('draft'),
          filterOtherStatus: t('paperbacksFilterOtherStatus'),
          filterRetailerComplete: t('paperbacksStatusComplete'),
          filterRetailerPartial: t('paperbacksStatusPartial'),
          filterRetailerMissing: t('paperbacksStatusMissing'),
          publishedDateLabel: t('paperbacksPublishedDateLabel'),
          publishedDateValue: t('paperbacksPublishedDateValue'),
          notPublished: t('paperbacksNotPublished'),
          catalogStatus: t('status'),
          showingCount: t('paperbacksShowingCount'),
          viewStorefront: t('viewStorefront'),
          noResults: t('paperbacksNoResults')
        }}
      />
    </AdminPageShell>
  );
}