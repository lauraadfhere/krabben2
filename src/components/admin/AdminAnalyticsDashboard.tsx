import Link from 'next/link';
import {getTranslations} from 'next-intl/server';

import {AdminSetupNotice} from '@/components/admin-catalog/setup-notice';
import {getAdminDashboardStats} from '@/lib/admin/dashboard-stats';
import {loadAnalytics, type Ranked} from '@/lib/catalog/analytics';

const ranges = [1, 7, 30, 90] as const;

export async function AdminAnalyticsDashboard({
  locale,
  days
}: {
  locale: string;
  days: number;
}) {
  const [catalogT, adminT, insightsT, stats] = await Promise.all([
    getTranslations('AdminCatalog'),
    getTranslations('Admin'),
    getTranslations('Admin.insights'),
    getAdminDashboardStats()
  ]);

  let data: Awaited<ReturnType<typeof loadAnalytics>>;
  try {
    data = await loadAnalytics(days);
  } catch (error) {
    return <AdminSetupNotice error={error} />;
  }

  const rangeDays = ranges.includes(days as (typeof ranges)[number]) ? days : 30;
  const money = new Intl.NumberFormat(locale, {style: 'currency', currency: data.commerce.currency});
  const maxTrend = Math.max(
    1,
    ...data.trend.map((point) => Math.max(point.views, point.clicks, point.orders))
  );

  const list = (title: string, items: Ranked[], empty: string) => (
    <section className="dashboard-section">
      <h2>{title}</h2>
      {items.length === 0 ? <p className="shelf-message">{empty}</p> : (
        <ol className="admin-bars">
          {items.map((item) => (
            <li key={item.key}>
              <span>{item.label}</span>
              <span className="admin-bar"><span style={{width: `${(item.count / items[0].count) * 100}%`}} /></span>
              <strong>{item.count}</strong>
            </li>
          ))}
        </ol>
      )}
    </section>
  );

  const statusBars = data.commerce.byStatus.filter((row) => row.count > 0);
  const statusMax = Math.max(1, ...statusBars.map((row) => row.count));

  return (
    <div className="admin-analytics-dashboard">
      <nav className="admin-analytics-actions" aria-label={catalogT('quickLinks')}>
        <Link className="portal-secondary-button" href={`/${locale}/admin/orders`}>
          {adminT('orders')}
          {stats.ordersPending > 0 ? (
            <span className="admin-hub-card__stat" data-tone="warn">
              {adminT('hubPendingShort', {pending: stats.ordersPending})}
            </span>
          ) : null}
        </Link>
        <Link className="portal-secondary-button" href={`/${locale}/admin/reviews`}>
          {adminT('reviews')}
        </Link>
        <Link className="portal-secondary-button" href={`/${locale}/admin/books`}>
          {adminT('inventory')}
        </Link>
      </nav>

      <nav className="admin-range" aria-label={catalogT('dateRange')}>
        {ranges.map((range) => (
          <Link
            key={range}
            href={`/${locale}/admin/analytics?days=${range}`}
            aria-current={range === rangeDays ? 'page' : undefined}
          >
            {range === 1 ? catalogT('today') : catalogT('lastDays', {count: range})}
          </Link>
        ))}
      </nav>

      <div className="admin-metric-grid admin-analytics-metric-grid">
        {[
          [catalogT('metrics.orders'), data.totals.orders, catalogT('metrics.ordersHint')],
          [catalogT('metrics.revenue'), money.format(data.commerce.revenueMinor / 100), catalogT('metrics.revenueHint')],
          [catalogT('metrics.views'), data.totals.views, catalogT('lastDays', {days: rangeDays})],
          [catalogT('metrics.clicks'), data.totals.clicks, catalogT('metrics.clicks')],
          [
            catalogT('metrics.ctr'),
            data.clickThroughRate === null ? '—' : `${(data.clickThroughRate * 100).toFixed(1)}%`,
            catalogT('clicksNotSales')
          ],
          [catalogT('metrics.pendingOrders'), data.commerce.pending, adminT('pendingSummary')]
        ].map(([label, value, hint]) => (
          <article className="admin-metric-card" key={String(label)}>
            <span>{label}</span>
            <strong>{value}</strong>
            <small>{hint}</small>
          </article>
        ))}
      </div>

      <p className="form-hint">{catalogT('clicksNotSales')} {catalogT('consentNote')}</p>
      {data.truncated && <p className="portal-error">{catalogT('analyticsTruncated')}</p>}

      <div className="admin-analytics-charts">
        <section className="dashboard-section">
          <h2>{catalogT('trend')}</h2>
          <div className="admin-trend admin-trend--triple" role="img" aria-label={catalogT('trendLabel', {days: rangeDays})}>
            {data.trend.map((point) => (
              <span key={point.day} title={`${point.day}: ${point.views} / ${point.clicks} / ${point.orders}`}>
                <span className="admin-trend-views" style={{height: `${(point.views / maxTrend) * 100}%`}} />
                <span className="admin-trend-clicks" style={{height: `${(point.clicks / maxTrend) * 100}%`}} />
                <span className="admin-trend-orders" style={{height: `${(point.orders / maxTrend) * 100}%`}} />
              </span>
            ))}
          </div>
          <p className="admin-trend-legend">
            <span className="admin-trend-views" aria-hidden="true" /> {catalogT('metrics.views')}
            <span className="admin-trend-clicks" aria-hidden="true" /> {catalogT('metrics.clicks')}
            <span className="admin-trend-orders" aria-hidden="true" /> {catalogT('metrics.orders')}
          </p>
        </section>

        <section className="dashboard-section">
          <h2>{insightsT('orderStatus')}</h2>
          {statusBars.length === 0 ? (
            <p className="shelf-message">{catalogT('noData')}</p>
          ) : (
            <ol className="admin-bars">
              {statusBars.map((row) => (
                <li key={row.status}>
                  <span>{insightsT.has(`status.${row.status}`) ? insightsT(`status.${row.status}`) : row.status}</span>
                  <span className="admin-bar">
                    <span style={{width: `${(row.count / statusMax) * 100}%`}} />
                  </span>
                  <strong>{row.count}</strong>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <div className="admin-panels">
        {list(catalogT('topClicked'), data.topClicked, catalogT('noData'))}
        {list(catalogT('topViewed'), data.topViewed, catalogT('noData'))}
        {list(catalogT('topProviders'), data.topProviders, catalogT('noData'))}
        {list(
          catalogT('trafficSources'),
          data.referrers.map((item) => ({...item, label: catalogT(`values.${item.key}`)})),
          catalogT('noData')
        )}
        {list(catalogT('topSearches'), data.topSearches, catalogT('noData'))}
        {list(catalogT('emptySearches'), data.emptySearches, catalogT('noData'))}
      </div>

      <div className="admin-metric-grid">
        {[
          [catalogT('metrics.searches'), data.totals.searches],
          [catalogT('metrics.emptySearchRate'), data.emptySearchRate === null ? '—' : `${Math.round(data.emptySearchRate * 100)}%`],
          [catalogT('metrics.samples'), data.totals.samples],
          [catalogT('metrics.guideViews'), data.totals.guideViews],
          [catalogT('metrics.signups'), data.totals.signups],
          [
            catalogT('metrics.experience'),
            data.experience.average === null
              ? '—'
              : `${data.experience.average.toFixed(1)} / 5 (${data.experience.count})`
          ]
        ].map(([label, value]) => (
          <article className="admin-metric-card" key={String(label)}>
            <p>{label}</p>
            <strong>{value}</strong>
          </article>
        ))}
      </div>
    </div>
  );
}