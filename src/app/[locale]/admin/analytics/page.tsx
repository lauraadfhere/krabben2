import {getTranslations, setRequestLocale} from 'next-intl/server';

import {AdminAnalyticsDashboard} from '@/components/admin/AdminAnalyticsDashboard';
import {AdminPageShell} from '@/components/admin/AdminPageShell';
import {AdminAccessDenied} from '@/components/admin/AdminAccessPanels';
import {getStaffUser} from '@/lib/catalog/server';
import {accountSignInPath} from '@/lib/account-redirect';
import {redirect} from 'next/navigation';

type PageProps = {
  params: Promise<{locale: string}>;
  searchParams: Promise<{days?: string}>;
};

const ranges = [1, 7, 30, 90];

export default async function AdminAnalyticsPage({params, searchParams}: PageProps) {
  const [{locale}, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);

  const {user, allowed} = await getStaffUser('analytics:read');
  if (!user) redirect(accountSignInPath(locale, `/${locale}/admin/analytics`));
  if (!allowed) {
    const t = await getTranslations('Admin');
    return (
      <AdminAccessDenied
        locale={locale}
        title={t('accessDeniedTitle')}
        body={t('accessDeniedBody')}
        signOutLabel={t('signOut')}
      />
    );
  }

  const catalogT = await getTranslations('AdminCatalog');
  const days = ranges.includes(Number(query.days)) ? Number(query.days) : 30;

  return (
    <AdminPageShell
      locale={locale}
      active="analytics"
      title={catalogT('nav.analytics')}
      description={catalogT('analyticsPageIntro')}
    >
      <AdminAnalyticsDashboard locale={locale} days={days} />
    </AdminPageShell>
  );
}