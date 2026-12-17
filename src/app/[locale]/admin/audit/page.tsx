import Link from 'next/link';
import {Query, type Models} from 'node-appwrite';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {AccessDenied, AdminShell, requireStaffPage} from '@/components/admin-catalog/admin-shell';
import {AdminSetupNotice} from '@/components/admin-catalog/setup-notice';
import {appwriteConfig, createAdminDatabases} from '@/lib/appwrite/server';

type PageProps = {
  params: Promise<{locale: string}>;
  searchParams: Promise<{entity?: string; cursor?: string}>;
};

type AuditDoc = Models.Document & {
  actorName?: string;
  action: string;
  entityType: string;
  entityId: string;
  beforeData?: string;
  afterData?: string;
  occurredAt: string;
};

const entityTypes = ['books', 'authors', 'publishers', 'categories', 'providers', 'editions', 'provider-links',
  'collections', 'guides', 'contact-messages', 'newsletter-subscribers', 'product-questions'];

export default async function AdminAuditPage({params, searchParams}: PageProps) {
  const [{locale}, query] = await Promise.all([params, searchParams]);
  setRequestLocale(locale);
  const {user, allowed} = await requireStaffPage(locale, 'audit:read');
  if (!allowed) return <AccessDenied />;
  const t = await getTranslations('AdminCatalog');
  const entity = entityTypes.includes(query.entity ?? '') ? query.entity! : '';
  const cursor = query.cursor && /^[a-zA-Z0-9._-]{1,36}$/.test(query.cursor) ? query.cursor : '';

  let logs: AuditDoc[];
  try {
    const result = await createAdminDatabases().listDocuments<AuditDoc>(
      appwriteConfig.databaseId,
      appwriteConfig.auditLogsCollectionId,
      [
        ...(entity ? [Query.equal('entityType', [entity])] : []),
        Query.orderDesc('occurredAt'),
        Query.limit(50),
        ...(cursor ? [Query.cursorAfter(cursor)] : [])
      ]
    );
    logs = result.documents;
  } catch (error) {
    return <AdminShell locale={locale} labels={user.labels} active="audit" title={t('nav.audit')}><AdminSetupNotice error={error} /></AdminShell>;
  }

  return (
    <AdminShell locale={locale} labels={user.labels} active="audit" title={t('nav.audit')}>
      <form className="admin-range" method="get">
        <label>
          <span>{t('filterByEntity')}</span>
          <select name="entity" defaultValue={entity}>
            <option value="">{t('allEntities')}</option>
            {entityTypes.map((type) => <option key={type} value={type}>{t(`entities.${type}`)}</option>)}
          </select>
        </label>
        <button className="community-outline-button" type="submit">{t('apply')}</button>
      </form>
      {logs.length === 0 ? <p className="shelf-message">{t('noData')}</p> : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">{t('when')}</th>
                <th scope="col">{t('who')}</th>
                <th scope="col">{t('action')}</th>
                <th scope="col">{t('record')}</th>
                <th scope="col">{t('changes')}</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((log) => (
                <tr key={log.$id}>
                  <td>{new Date(log.occurredAt).toLocaleString(locale)}</td>
                  <td>{log.actorName || '—'}</td>
                  <td><code>{log.action}</code></td>
                  <td>
                    {log.entityType === 'books'
                      ? <Link href={`/${locale}/admin/books/${log.entityId}/discovery`}>{log.entityId}</Link>
                      : `${log.entityType} · ${log.entityId}`}
                  </td>
                  <td>
                    {(log.beforeData || log.afterData) ? (
                      <details>
                        <summary>{t('viewChanges')}</summary>
                        {log.beforeData && <><p>{t('before')}</p><pre>{log.beforeData}</pre></>}
                        {log.afterData && <><p>{t('after')}</p><pre>{log.afterData}</pre></>}
                      </details>
                    ) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {logs.length === 50 && (
        <Link className="community-outline-button" href={`/${locale}/admin/audit?${new URLSearchParams({...(entity ? {entity} : {}), cursor: logs[49].$id})}`}>
          {t('olderEntries')}
        </Link>
      )}
    </AdminShell>
  );
}
