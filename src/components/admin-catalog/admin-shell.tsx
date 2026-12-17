import Image from 'next/image';
import Link from 'next/link';
import {redirect} from 'next/navigation';
import {getTranslations} from 'next-intl/server';
import {Query, type Models} from 'node-appwrite';
import {SignOutButton} from '@/components/auth-form';
import {AdminNav} from '@/components/admin-nav';
import type {RefOption, RefOptions} from '@/components/admin-catalog/field-input';
import {appwriteConfig, createAdminDatabases} from '@/lib/appwrite/server';
import {entityCollectionId, listAllOrEmpty} from '@/lib/catalog/admin';
import type {RefTarget} from '@/lib/catalog/entities';
import {hasPermission, type Permission} from '@/lib/catalog/permissions';
import {accountSignInPath} from '@/lib/account-redirect';
import {getStaffUser} from '@/lib/catalog/server';

export const adminSections = [
  {href: '/admin/catalog', key: 'overview', permission: 'catalog:read'},
  {href: '/admin/books', key: 'products', permission: 'catalog:read'},
  {href: '/admin/catalog/categories', key: 'categories', permission: 'catalog:read'},
  {href: '/admin/catalog/authors', key: 'authors', permission: 'catalog:read'},
  {href: '/admin/catalog/publishers', key: 'publishers', permission: 'catalog:read'},
  {href: '/admin/catalog/providers', key: 'providers', permission: 'catalog:read'},
  {href: '/admin/catalog/collections', key: 'collections', permission: 'catalog:read'},
  {href: '/admin/catalog/guides', key: 'guides', permission: 'catalog:read'},
  {href: '/admin/catalog/product-questions', key: 'product-questions', permission: 'inbox:manage'},
  {href: '/admin/catalog/contact-messages', key: 'contact-messages', permission: 'inbox:manage'},
  {href: '/admin/catalog/newsletter-subscribers', key: 'newsletter-subscribers', permission: 'inbox:manage'},
  {href: '/admin/analytics', key: 'analytics', permission: 'analytics:read'},
  {href: '/admin/audit', key: 'audit', permission: 'audit:read'}
] as const satisfies ReadonlyArray<{href: string; key: string; permission: Permission}>;

/** Resolves the signed-in staff user or renders the right redirect / access-denied state. */
export async function requireStaffPage(locale: string, permission: Permission) {
  const {user, allowed} = await getStaffUser(permission);
  if (!user) redirect(accountSignInPath(locale, `/${locale}/admin`));
  return {user, allowed};
}

export async function AdminShell({
  locale,
  labels,
  active,
  title,
  children
}: {
  locale: string;
  labels: string[];
  active: string;
  title: string;
  children: React.ReactNode;
}) {
  const [t, adminT] = await Promise.all([getTranslations('AdminCatalog'), getTranslations('Admin')]);
  return (
    <main className="portal-page dashboard-page admin-dashboard-page admin-catalog-page">
      <header className="portal-header admin-topbar">
        <Link className="portal-brand-logo admin-brand-logo" href={`/${locale}/admin`} aria-label="Krabben Books">
          <Image src="/krabben-books-horizontal.png" alt="Krabben Books" width={7880} height={1865} sizes="180px" />
        </Link>
        <AdminNav
          locale={locale}
          active={
            active === 'overview' ? 'catalog'
              : active === 'products' ? 'products'
                : active === 'analytics' ? 'analytics'
                  : active === 'audit' ? 'audit'
                    : undefined
          }
        />
        <div className="portal-header-actions">
          <SignOutButton label={adminT('signOut')} iconOnly />
        </div>
      </header>
      <div className="admin-catalog-layout">
        <nav className="admin-sidebar" aria-label={t('navigation')}>
          <ul>
            {adminSections.filter((section) => hasPermission(labels, section.permission)).map((section) => (
              <li key={section.key}>
                <Link href={`/${locale}${section.href}`} aria-current={active === section.key ? 'page' : undefined}>
                  {t(`nav.${section.key}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="admin-catalog-content">
          <h1 className="admin-catalog-title">{title}</h1>
          {children}
        </div>
      </div>
    </main>
  );
}

export async function AccessDenied() {
  const t = await getTranslations('Admin');
  return (
    <main className="portal-page">
      <section className="portal-panel">
        <h1>{t('accessDeniedTitle')}</h1>
        <p className="shelf-message">{t('accessDeniedBody')}</p>
      </section>
    </main>
  );
}

type Doc = Models.Document & Record<string, unknown>;

/** Loads select options for reference fields (names only). */
export async function loadRefOptions(targets: RefTarget[]): Promise<RefOptions> {
  const databases = createAdminDatabases();
  const unique = [...new Set(targets)];
  const entries = await Promise.all(unique.map(async (target): Promise<[string, RefOption[]]> => {
    if (target === 'books') {
      const books = await listAllOrEmpty<Doc>(databases, appwriteConfig.booksCollectionId,
        [Query.select(['$id', 'title', 'status']), Query.orderAsc('title')], 2000);
      return [target, books.map((book) => ({
        id: book.$id,
        label: `${String(book.title)}${book.status === 'published' ? '' : ` (${String(book.status)})`}`
      }))];
    }
    const key = target === 'editions' ? 'editions' : target;
    const documents = await listAllOrEmpty<Doc>(databases, entityCollectionId(key), [], 2000);
    return [target, documents.map((document) => ({
      id: document.$id,
      label: String(document.name ?? document.title ?? document.editionTitle ?? document.format ?? document.$id)
    }))];
  }));
  return Object.fromEntries(entries);
}
