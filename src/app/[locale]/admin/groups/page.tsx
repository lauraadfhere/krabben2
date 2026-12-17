import {AppwriteException, Query} from 'node-appwrite';
import {getTranslations, setRequestLocale} from 'next-intl/server';

import {AdminGroupsPanel} from '@/components/admin/AdminGroupsPanel';
import {AdminPageShell} from '@/components/admin/AdminPageShell';
import {listAllDocuments} from '@/lib/catalog/admin';
import {
  appwriteConfig,
  AppwriteConfigurationError,
  createAdminDatabases,
} from '@/lib/appwrite/server';
import {requireAdminUser} from '@/lib/admin/require-admin';
import {routing} from '@/i18n/routing';
import type {BookDocument, BookGroupDocument} from '@/lib/store/types';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export const instant = false;

export default async function AdminGroupsPage({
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
  let groups: BookGroupDocument[] = [];
  try {
    const databases = createAdminDatabases();
    const [bookDocs, groupResult] = await Promise.all([
      listAllDocuments<BookDocument>(
        databases,
        appwriteConfig.booksCollectionId,
        [Query.select(['title']), Query.orderDesc('$createdAt')],
        2000,
      ),
      databases.listDocuments<BookGroupDocument>(
        appwriteConfig.databaseId,
        appwriteConfig.bookGroupsCollectionId,
        [Query.orderDesc('$createdAt'), Query.limit(200)],
      ),
    ]);
    books = bookDocs;
    groups = groupResult.documents;
  } catch (error) {
    if (!(error instanceof AppwriteConfigurationError) &&
      !(error instanceof AppwriteException && (error.code === 401 || error.code === 404))) {
      throw error;
    }
  }

  return (
    <AdminPageShell locale={locale} active="groups">
      <AdminGroupsPanel
        locale={locale}
        books={books}
        initialGroups={groups}
        messages={{
          bookGroups: t('bookGroups'),
          createGroup: t('createGroup'),
          groupName: t('groupName'),
          groupKind: t('groupKind'),
          bundle: t('bundle'),
          series: t('series'),
          groupDescription: t('groupDescription'),
          groupBooks: t('groupBooks'),
          publishing: t('publishing'),
          draft: t('draft'),
          published: t('published'),
          createGroupButton: t('createGroupButton'),
          savingGroup: t('savingGroup'),
          groupCreated: t('groupCreated'),
          noGroups: t('noGroups'),
          tryAgain: t('tryAgain'),
        }}
      />
    </AdminPageShell>
  );
}