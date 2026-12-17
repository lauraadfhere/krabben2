import {getTranslations, setRequestLocale} from 'next-intl/server';
import Image from 'next/image';
import Link from 'next/link';
import {redirect} from 'next/navigation';
import {AdminBookEditor} from '@/components/admin-book-editor';
import {AdminNav} from '@/components/admin-nav';
import {SignOutButton} from '@/components/auth-form';
import {editorLabels} from '@/lib/admin-book-editor-labels';
import {appwriteConfig, getCurrentUser, storeAdminLabel} from '@/lib/appwrite/server';
import {accountSignInPath} from '@/lib/account-redirect';
import {routing} from '@/i18n/routing';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export default async function NewAdminBookPage({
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
