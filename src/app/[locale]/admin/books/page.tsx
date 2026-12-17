import {AppwriteException, Query} from 'node-appwrite';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {AdminBookManager} from '@/components/admin-book-manager';
import {AdminPageShell} from '@/components/admin/AdminPageShell';
import {AdminAccessDenied, AdminSetupRequired} from '@/components/admin/AdminAccessPanels';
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

export default async function AdminBooksPage({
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

  let books: BookDocument[];
  try {
    books = await listAllDocuments<BookDocument>(
      createAdminDatabases(),
      appwriteConfig.booksCollectionId,
      [
        Query.orderDesc('$createdAt'),
        Query.select(['title', 'author', 'format', 'categories', 'status', 'coverUrl', 'coverFileId', 'featured', 'ebookFileId', 'slug'])
      ],
      2000
    );
  } catch (error) {
    if (!(error instanceof AppwriteConfigurationError) &&
      !(error instanceof AppwriteException && (error.code === 401 || error.code === 404))) {
      throw error;
    }
    return (
      <AdminSetupRequired
        locale={locale}
        title={t('setupTitle')}
        body={t('setupBody')}
        signOutLabel={t('signOut')}
      />
    );
  }

  return (
    <AdminPageShell locale={locale} active="products" className="admin-book-pages">
      <AdminBookManager
        locale={locale}
        books={books}
        appwrite={{
          endpoint: appwriteConfig.endpoint,
          projectId: appwriteConfig.projectId,
          bookCoversBucketId: appwriteConfig.bookCoversBucketId
        }}
        labels={{
          inventory: t('inventory'),
          addBook: t('addBook'),
          totalInventory: t('totalInventory'),
          backToAdmin: t('backToAdmin'),
          noBooks: t('noBooks'),
          ebooks: t('ebooks'),
          paperbacks: t('paperbacks'),
          notebooks: t('notebooks'),
          editBook: t('editBook'),
          draft: t('draft'),
          published: t('published'),
          book: t('book'),
          notebook: t('notebook'),
          ebook: t('ebook'),
          paperback: t('paperback')
        }}
      />
    </AdminPageShell>
  );
}