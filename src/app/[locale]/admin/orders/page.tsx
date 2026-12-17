import {AppwriteException, Query} from 'node-appwrite';
import {getTranslations, setRequestLocale} from 'next-intl/server';

import {AdminOrdersPanel} from '@/components/admin/AdminOrdersPanel';
import {AdminAccessDenied} from '@/components/admin/AdminAccessPanels';
import {AdminPageShell} from '@/components/admin/AdminPageShell';
import {
  appwriteConfig,
  AppwriteConfigurationError,
  createAdminDatabases,
} from '@/lib/appwrite/server';
import {requireAdminUser} from '@/lib/admin/require-admin';
import {routing} from '@/i18n/routing';
import type {OrderDocument} from '@/lib/store/types';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export const instant = false;

export default async function AdminOrdersPage({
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
      <AdminAccessDenied
        locale={locale}
        title={t('accessDeniedTitle')}
        body={t('accessDeniedBody')}
        signOutLabel={t('signOut')}
      />
    );
  }

  let orders: OrderDocument[] = [];
  try {
    const result = await createAdminDatabases().listDocuments<OrderDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.ordersCollectionId,
      [Query.orderDesc('$createdAt'), Query.limit(200)],
    );
    orders = result.documents;
  } catch (error) {
    if (!(error instanceof AppwriteConfigurationError) &&
      !(error instanceof AppwriteException && (error.code === 401 || error.code === 404))) {
      throw error;
    }
  }

  return (
    <AdminPageShell
      locale={locale}
      active="orders"
      title={t('orders')}
      description={t('pendingSummary')}
    >
      <AdminOrdersPanel
        initialOrders={orders}
        messages={{
          orders: t('orders'),
          noOrders: t('noOrders'),
          status: t('status'),
          tryAgain: t('tryAgain'),
        }}
      />
    </AdminPageShell>
  );
}