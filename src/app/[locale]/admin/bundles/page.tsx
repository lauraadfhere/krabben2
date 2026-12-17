import {AppwriteException, Query} from 'node-appwrite';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import Link from 'next/link';
import {redirect} from 'next/navigation';
import {AdminBundlePageHeader} from '@/components/admin-bundle-page-header';
import {
  appwriteConfig,
  AppwriteConfigurationError,
  createAdminDatabases,
  getCurrentUser,
  storeAdminLabel
} from '@/lib/appwrite/server';
import type {BookGroupDocument} from '@/lib/store/types';
import {accountSignInPath} from '@/lib/account-redirect';
import {routing} from '@/i18n/routing';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export default async function AdminBundlesPage({
  params
}: {
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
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

  let groups: BookGroupDocument[];
  try {
    const result = await createAdminDatabases().listDocuments<BookGroupDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.bookGroupsCollectionId,
      [Query.equal('kind', ['bundle']), Query.orderDesc('$createdAt'), Query.limit(100)]
    );
    groups = result.documents;
  } catch (error) {
    if (!(error instanceof AppwriteConfigurationError) &&
      !(error instanceof AppwriteException && (error.code === 401 || error.code === 404))) {
      throw error;
    }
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
      <section className="admin-bundle-manager" aria-labelledby="admin-bundle-manager-title">
        <div className="admin-bundle-manager-heading">
          <div>
            <h1 id="admin-bundle-manager-title">{t('bundlePages')}</h1>
            <p>{t('bundleManagerDescription')}</p>
          </div>
          <div className="admin-book-manager-actions">
            <Link className="portal-secondary-button" href={`/${locale}/admin`}>{t('backToAdmin')}</Link>
            <Link className="portal-primary-button" href={`/${locale}/admin/bundles/new`}>{t('newBundle')}</Link>
          </div>
        </div>
        {groups.length === 0 ? (
          <p className="shelf-message admin-bundle-empty">{t('noBundles')}</p>
        ) : (
          <div className="admin-bundle-list">
            {groups.map((group) => (
              <article className="admin-bundle-row" key={group.$id}>
                <div>
                  <strong>{group.name}</strong>
                  <span>{group.status === 'published' ? t('published') : t('draft')}</span>
                  <p>{group.description}</p>
                  <small>{t('bundleBookCount', {count: group.bookIds.length})}</small>
                </div>
                <Link
                  className="admin-book-edit-link"
                  href={`/${locale}/admin/bundles/${encodeURIComponent(group.$id)}`}
                >
                  {t('editBundle')} <span className="visually-hidden">: {group.name}</span>
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
