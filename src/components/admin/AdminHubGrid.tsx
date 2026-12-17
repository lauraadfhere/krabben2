import Link from 'next/link';
import {getTranslations} from 'next-intl/server';

import type {AdminDashboardStats} from '@/lib/admin/dashboard-stats';

type HubBadgeTone = 'neutral' | 'ok' | 'warn';

type HubItem = {
  href: string;
  title: string;
  description: string;
  stat?: string;
  statTone?: HubBadgeTone;
};

function hubStatForItem(
  key: string,
  stats: AdminDashboardStats,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t: (key: any, values?: Record<string, string | number>) => string
): Pick<HubItem, 'stat' | 'statTone'> {
  if (!stats.configured) {
    return {stat: t('hubNotConfigured'), statTone: 'neutral'};
  }

  switch (key) {
    case 'books':
      return {
        stat: t('hubStatBooks', {published: stats.booksPublished, draft: stats.booksDraft}),
        statTone: stats.booksDraft > 0 ? 'warn' : 'ok'
      };
    case 'paperbacks':
      return {
        stat: t('hubStatPaperbacks', {total: stats.paperbacks, gap: stats.paperbacksRetailGap}),
        statTone: stats.paperbacksRetailGap > 0 ? 'warn' : 'ok'
      };
    case 'orders':
      return {
        stat: t('hubStatOrders', {total: stats.ordersTotal, pending: stats.ordersPending}),
        statTone: stats.ordersPending > 0 ? 'warn' : 'neutral'
      };
    case 'reviews':
      return {
        stat: t('hubStatReviews', {pending: stats.reviewsPending}),
        statTone: stats.reviewsPending > 0 ? 'warn' : 'ok'
      };
    case 'groups':
      return {stat: t('hubStatGroups', {total: stats.groupsTotal}), statTone: 'neutral'};
    case 'analytics':
      return {
        stat: t('hubStatOrders', {total: stats.ordersTotal, pending: stats.ordersPending}),
        statTone: stats.ordersPending > 0 ? 'warn' : 'neutral'
      };
    default:
      return {};
  }
}

export async function AdminHubGrid({
  locale,
  stats
}: {
  locale: string;
  stats: AdminDashboardStats;
}) {
  const [t, catalogT] = await Promise.all([getTranslations('Admin'), getTranslations('AdminCatalog')]);

  const baseItems: Array<HubItem & {key: string}> = [
    {
      key: 'books',
      href: `/${locale}/admin/books`,
      title: t('inventory'),
      description: t('manageBooks')
    },
    {
      key: 'add',
      href: `/${locale}/admin/books/new`,
      title: t('addBook'),
      description: t('bookAdded')
    },
    {
      key: 'orders',
      href: `/${locale}/admin/orders`,
      title: t('orders'),
      description: t('status')
    },
    {
      key: 'reviews',
      href: `/${locale}/admin/reviews`,
      title: t('reviewModeration'),
      description: t('reviews')
    },
    {
      key: 'analytics',
      href: `/${locale}/admin/analytics`,
      title: catalogT('nav.analytics'),
      description: catalogT('analyticsPageIntro')
    },
    {
      key: 'catalog',
      href: `/${locale}/admin/catalog`,
      title: catalogT('nav.overview'),
      description: catalogT('navigation')
    },
    {
      key: 'settings',
      href: `/${locale}/admin/settings`,
      title: t('settings'),
      description: t('settingsDescription')
    }
  ];

  const items = baseItems.map((item) => {
    const live = hubStatForItem(item.key, stats, t);
    return {...item, ...live};
  });

  return (
    <section className="admin-hub-grid" aria-labelledby="admin-hub-title">
      <AdminHubKpiRow t={t} stats={stats} locale={locale} />
      <h2 id="admin-hub-title" className="admin-hub-grid__title">
        {t('hubSectionsTitle')}
      </h2>
      <p className="admin-hub-grid__hint shelf-message">{t('hubMoreInNav')}</p>
      <ul className="admin-hub-grid__list">
        {items.map((item) => (
          <li key={item.href}>
            <Link className="admin-hub-card" href={item.href}>
              <span className="admin-hub-card__top">
                <strong>{item.title}</strong>
                {item.stat ? (
                  <span className="admin-hub-card__stat" data-tone={item.statTone ?? 'neutral'}>
                    {item.stat}
                  </span>
                ) : null}
              </span>
              <span className="admin-hub-card__desc">{item.description}</span>
              <span aria-hidden="true" className="admin-hub-card__chevron" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function AdminHubKpiRow({
  t,
  stats,
  locale
}: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t: (key: any, values?: Record<string, string | number>) => string;
  stats: AdminDashboardStats;
  locale: string;
}) {
  if (!stats.configured) {
    return (
      <div className="admin-hub-kpi admin-hub-kpi--muted" role="status">
        <p>{t('hubNotConfigured')}</p>
        <code className="setup-command">npm run appwrite:setup</code>
      </div>
    );
  }

  const tiles = [
    {label: t('inventory'), value: stats.booksTotal, href: `/${locale}/admin/books`, highlight: 0},
    {label: t('orders'), value: stats.ordersTotal, href: `/${locale}/admin/orders`, highlight: stats.ordersPending},
    {label: t('reviews'), value: stats.reviewsPending, href: `/${locale}/admin/reviews`, highlight: stats.reviewsPending},
    {label: t('paperbacks'), value: stats.paperbacks, href: `/${locale}/admin/paperbacks`, highlight: stats.paperbacksRetailGap}
  ];

  return (
    <div className="admin-hub-kpi" aria-labelledby="admin-hub-kpi-title">
      <div className="admin-hub-kpi__head">
        <h2 id="admin-hub-kpi-title">{t('hubQuickStats')}</h2>
        <p className="admin-backend-pill">{t('hubBackendLive')}</p>
      </div>
      <ul className="admin-hub-kpi__list">
        {tiles.map((tile) => (
          <li key={tile.href}>
            <Link className="admin-hub-kpi__tile" href={tile.href}>
              <span className="admin-hub-kpi__value">{tile.value}</span>
              <span className="admin-hub-kpi__label">{tile.label}</span>
              {tile.highlight > 0 && !tile.href.endsWith('/reviews') ? (
                <span className="admin-hub-kpi__flag" data-tone="warn">
                  {tile.href.endsWith('/paperbacks')
                    ? t('hubGapShort', {gap: tile.highlight})
                    : t('hubPendingShort', {pending: tile.highlight})}
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}