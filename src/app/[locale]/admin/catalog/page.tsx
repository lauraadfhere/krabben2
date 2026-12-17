import Link from 'next/link';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {LinkCheckButton} from '@/components/admin-catalog/actions';
import {AccessDenied, AdminShell, requireStaffPage} from '@/components/admin-catalog/admin-shell';
import {AdminSetupNotice} from '@/components/admin-catalog/setup-notice';
import {loadAnalytics, loadCatalogHealth} from '@/lib/catalog/analytics';
import {hasPermission} from '@/lib/catalog/permissions';

type PageProps = {params: Promise<{locale: string}>};

function percent(value: number | null) {
  return value === null ? '—' : `${Math.round(value * 100)}%`;
}

export default async function AdminCatalogOverview({params}: PageProps) {
  const {locale} = await params;
  setRequestLocale(locale);
  const {user, allowed} = await requireStaffPage(locale, 'catalog:read');
  if (!allowed) return <AccessDenied />;
  const t = await getTranslations('AdminCatalog');

  let health: Awaited<ReturnType<typeof loadCatalogHealth>>;
  let analytics: Awaited<ReturnType<typeof loadAnalytics>> | null = null;
  try {
    [health, analytics] = await Promise.all([
      loadCatalogHealth(),
      hasPermission(user.labels, 'analytics:read') ? loadAnalytics(30) : Promise.resolve(null)
    ]);
  } catch (error) {
    return <AdminShell locale={locale} labels={user.labels} active="overview" title={t('nav.overview')}><AdminSetupNotice error={error} /></AdminShell>;
  }
  const metric = (label: string, value: string | number, href?: string, accent = false) => (
    <article className={`admin-metric-card${accent ? ' admin-metric-card-accent' : ''}`}>
      <p>{label}</p>
      <strong>{value}</strong>
      {href && <Link href={href}>{t('view')}</Link>}
    </article>
  );

  return (
    <AdminShell locale={locale} labels={user.labels} active="overview" title={t('nav.overview')}>
      <div className="admin-metric-grid">
        {metric(t('metrics.published'), health.statusCounts.published ?? 0, `/${locale}/admin/books`, true)}
        {metric(t('metrics.drafts'), health.statusCounts.draft ?? 0)}
        {metric(t('metrics.pendingReview'), health.statusCounts.pending_review ?? 0)}
        {metric(t('metrics.collections'), health.publishedCollections, `/${locale}/admin/catalog/collections`)}
        {metric(t('metrics.publishers'), health.activePublishers, `/${locale}/admin/catalog/publishers`)}
        {analytics && metric(t('metrics.clicks30'), analytics.totals.clicks, `/${locale}/admin/analytics`)}
        {metric(t('metrics.linkHealth'), percent(health.links.healthRate))}
        {metric(t('metrics.completeness'), health.completeness.average === null ? '—' : `${health.completeness.average}%`)}
        {metric(t('metrics.pendingQuestions'), health.pendingQuestions, `/${locale}/admin/catalog/product-questions`)}
        {metric(t('metrics.newMessages'), health.newMessages, `/${locale}/admin/catalog/contact-messages`)}
      </div>
      {analytics && <p className="form-hint">{t('clicksNotSales')}</p>}

      <div className="admin-panels">
        <section className="dashboard-section">
          <div className="dashboard-section-heading">
            <h2>{t('linksNeedingAttention')}</h2>
            {hasPermission(user.labels, 'catalog:write') && <LinkCheckButton />}
          </div>
          {health.links.attention.length === 0 ? <p className="shelf-message">{t('allLinksHealthy')}</p> : (
            <ul className="dashboard-list">
              {health.links.attention.map((link) => (
                <li key={link.id}>
                  <Link href={`/${locale}/admin/books/${link.bookId}/discovery#provider-links`}>{link.title}</Link>
                  <span className={`status-pill status-pill--${link.linkStatus}`}>{t(`values.${link.linkStatus}`)}</span>
                  <small>{link.lastCheckResult || t('neverChecked')}</small>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="dashboard-section">
          <h2>{t('pendingReviewQueue')}</h2>
          {health.pendingReview.length === 0 ? <p className="shelf-message">{t('nothingPending')}</p> : (
            <ul className="dashboard-list">
              {health.pendingReview.map((book) => (
                <li key={book.id}><Link href={`/${locale}/admin/books/${book.id}/discovery`}>{book.title}</Link></li>
              ))}
            </ul>
          )}
        </section>

        <section className="dashboard-section">
          <h2>{t('completenessReport')}</h2>
          {health.completeness.issues.length > 0 && (
            <ul className="admin-bars">
              {health.completeness.issues.map((issue) => (
                <li key={issue.key}>
                  <span>{t(`quality.${issue.key}`)}</span>
                  <span className="admin-bar"><span style={{width: `${Math.min(100, (issue.count / Math.max(1, health.totalProducts)) * 100)}%`}} /></span>
                  <strong>{issue.count}</strong>
                </li>
              ))}
            </ul>
          )}
          <h3>{t('weakestListings')}</h3>
          <ul className="dashboard-list">
            {health.completeness.weakest.map((book) => (
              <li key={book.id}>
                <Link href={`/${locale}/admin/books/${book.id}/discovery`}>{book.title}</Link>
                <span className="status-pill">{book.score}%</span>
                {book.blocking.length > 0 && <small className="portal-error">{t('blockingCount', {count: book.blocking.length})}</small>}
              </li>
            ))}
          </ul>
        </section>

        <section className="dashboard-section">
          <h2>{t('staleListings')}</h2>
          <p className="form-hint">{t('staleHint')}</p>
          {health.stale.length === 0 ? <p className="shelf-message">{t('nothingStale')}</p> : (
            <ul className="dashboard-list">
              {health.stale.map((book) => (
                <li key={book.id}>
                  <Link href={`/${locale}/admin/books/${book.id}/discovery`}>{book.title}</Link>
                  <small>{new Date(book.lastReviewedAt).toLocaleDateString(locale)}</small>
                </li>
              ))}
            </ul>
          )}
          <h3>{t('recentlyUpdated')}</h3>
          <ul className="dashboard-list">
            {health.recent.map((book) => (
              <li key={book.id}>
                <Link href={`/${locale}/admin/books/${book.id}/discovery`}>{book.title}</Link>
                <span className="status-pill">{t(`values.${book.status}`)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </AdminShell>
  );
}
