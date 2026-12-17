import {notFound} from 'next/navigation';
import {Query, type Models} from 'node-appwrite';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {AccessDenied, AdminShell, loadRefOptions, requireStaffPage} from '@/components/admin-catalog/admin-shell';
import {EntityManager} from '@/components/admin-catalog/entity-manager';
import {entityCollectionId, listAllOrEmpty} from '@/lib/catalog/admin';
import {catalogEntities, isEntityKey, type RefTarget} from '@/lib/catalog/entities';
import {readPermission, toAdminDocument} from '@/lib/catalog/entity-api';
import {hasPermission} from '@/lib/catalog/permissions';
import {createAdminDatabases} from '@/lib/appwrite/server';

type PageProps = {params: Promise<{locale: string; entity: string}>};

export default async function AdminEntityPage({params}: PageProps) {
  const {locale, entity: key} = await params;
  setRequestLocale(locale);
  if (!isEntityKey(key) || catalogEntities[key].parentField) notFound();
  const entity = catalogEntities[key];
  const {user, allowed} = await requireStaffPage(locale, readPermission(key));
  if (!allowed) return <AccessDenied />;

  const t = await getTranslations('AdminCatalog');
  const refs = entity.fields.flatMap((field) => (field.ref ? [field.ref as RefTarget] : []));
  const [documents, refOptions] = await Promise.all([
    listAllOrEmpty<Models.Document & Record<string, unknown>>(
      createAdminDatabases(),
      entityCollectionId(key),
      [entity.orderField ? Query.orderAsc(entity.orderField) : Query.orderDesc('$createdAt')],
      1000
    ),
    loadRefOptions(refs)
  ]);

  return (
    <AdminShell locale={locale} labels={user.labels} active={key} title={t(`entities.${key}`)}>
      <EntityManager
        entityKey={key}
        initialDocuments={documents.map((document) => toAdminDocument(entity, document) as Models.Document & Record<string, unknown>)}
        refOptions={refOptions}
        canDelete={hasPermission(user.labels, key === 'providers' ? 'providers:manage' : 'catalog:delete')}
      />
    </AdminShell>
  );
}
