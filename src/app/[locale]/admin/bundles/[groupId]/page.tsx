import {AppwriteException, Query} from 'node-appwrite';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {notFound, redirect} from 'next/navigation';
import {AdminBundleEditor} from '@/components/admin-bundle-editor';
import {AdminBundlePageHeader} from '@/components/admin-bundle-page-header';
import {adminBundleEditorLabels} from '@/lib/admin-bundle-editor-labels';
import {
  appwriteConfig,
  AppwriteConfigurationError,
  createAdminDatabases,
  getCurrentUser,
  storeAdminLabel
} from '@/lib/appwrite/server';
import {accountSignInPath} from '@/lib/account-redirect';
import {sanitizeBundleContent} from '@/lib/bundle-content';
import type {BookDocument, BookGroupDocument} from '@/lib/store/types';

export default async function EditAdminBundlePage({
  params
}: {
  params: Promise<{locale: string; groupId: string}>;
}) {
  const {locale, groupId} = await params;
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

  let group: BookGroupDocument;
  let books: BookDocument[];
  try {
    const databases = createAdminDatabases();
    group = await databases.getDocument<BookGroupDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.bookGroupsCollectionId,
      groupId
    );
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) notFound();
    if (error instanceof AppwriteConfigurationError || error instanceof AppwriteException && error.code === 401) {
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

  if (group.kind !== 'bundle') notFound();

  try {
    const result = await createAdminDatabases().listDocuments<BookDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.booksCollectionId,
      [Query.orderDesc('$createdAt'), Query.limit(100)]
    );
    books = result.documents;
  } catch (error) {
    if (error instanceof AppwriteConfigurationError ||
      error instanceof AppwriteException && (error.code === 401 || error.code === 404)) {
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
    <main className="portal-page dashboard-page admin-dashboard-page admin-bundle-pages">
      <AdminBundlePageHeader
        locale={locale}
        labels={{
          dashboardNavigation: t('dashboardNavigation'),
          dashboard: t('dashboard'),
          bundles: t('bundlePages'),
          settings: t('settings'),
          signOut: t('signOut')
        }}
      />
      <AdminBundleEditor
        locale={locale}
        group={{...group, contentHtml: sanitizeBundleContent(group.contentHtml ?? '') ?? ''}}
        books={books}
        labels={await adminBundleEditorLabels()}
      />
    </main>
  );
}
