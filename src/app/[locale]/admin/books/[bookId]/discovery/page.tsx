import {notFound} from 'next/navigation';
import {AppwriteException, Query, type Models} from 'node-appwrite';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {LinkCheckButton} from '@/components/admin-catalog/actions';
import {AccessDenied, AdminShell, loadRefOptions, requireStaffPage} from '@/components/admin-catalog/admin-shell';
import {BookDiscoveryEditor} from '@/components/admin-catalog/book-discovery';
import {EntityManager} from '@/components/admin-catalog/entity-manager';
import {AdminSetupNotice} from '@/components/admin-catalog/setup-notice';
import {appwriteConfig, createAdminDatabases} from '@/lib/appwrite/server';
import {entityCollectionId, findDuplicateCandidates, listAllOrEmpty} from '@/lib/catalog/admin';
import {catalogEntities} from '@/lib/catalog/entities';
import {toAdminDocument} from '@/lib/catalog/entity-api';
import {hasPermission} from '@/lib/catalog/permissions';
import {assessListing} from '@/lib/catalog/quality';
import {isDocumentId} from '@/lib/catalog/validation';
import type {BookDocument} from '@/lib/store/types';

type PageProps = {params: Promise<{locale: string; bookId: string}>};
type Doc = Models.Document & Record<string, unknown>;

export default async function BookDiscoveryPage({params}: PageProps) {
  const {locale, bookId} = await params;
  setRequestLocale(locale);
  if (!isDocumentId(bookId)) notFound();
  const {user, allowed} = await requireStaffPage(locale, 'catalog:read');
  if (!allowed) return <AccessDenied />;
  const t = await getTranslations('AdminCatalog');

  const databases = createAdminDatabases();
  let book: BookDocument;
  let editions: Doc[];
  let links: Doc[];
  let duplicates: Awaited<ReturnType<typeof findDuplicateCandidates>>;
  let refOptions: Awaited<ReturnType<typeof loadRefOptions>>;
  try {
    book = await databases.getDocument<BookDocument>(appwriteConfig.databaseId, appwriteConfig.booksCollectionId, bookId);
    [editions, links, duplicates, refOptions] = await Promise.all([
      listAllOrEmpty<Doc>(databases, entityCollectionId('editions'), [Query.equal('bookId', [bookId]), Query.orderAsc('sortOrder')], 100),
      listAllOrEmpty<Doc>(databases, entityCollectionId('provider-links'), [Query.equal('bookId', [bookId]), Query.orderAsc('sortOrder')], 200),
      findDuplicateCandidates(databases, book),
      loadRefOptions(['authors', 'publishers', 'categories', 'providers'])
    ]);
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) notFound();
    return <AdminShell locale={locale} labels={user.labels} active="products" title={t('nav.products')}><AdminSetupNotice error={error} /></AdminShell>;
  }

  const quality = assessListing(book, {
    activeLinkCount: links.filter((link) => link.linkStatus === 'active').length + (book.retailerLinks?.length ?? 0),
    editionCount: editions.length
  });
  const editionOptions = editions.map((edition) => ({
    id: edition.$id,
    label: String(edition.editionTitle || t(`values.${String(edition.format)}`))
  }));
  const canWrite = hasPermission(user.labels, 'catalog:write');
  const {sampleHtml, ...rest} = book;

  return (
    <AdminShell locale={locale} labels={user.labels} active="products" title={t('discoveryTitle', {title: book.title})}>
      <BookDiscoveryEditor
        locale={locale}
        book={{...rest, sampleHtml: sampleHtml ?? ''} as BookDocument & Record<string, unknown>}
        refOptions={refOptions}
        quality={quality}
        duplicates={duplicates}
        canPublish={hasPermission(user.labels, 'catalog:publish')}
      />
      <div id="editions">
        <EntityManager
          compact
          entityKey="editions"
          parent={{field: 'bookId', id: bookId}}
          initialDocuments={editions.map((document) => toAdminDocument(catalogEntities.editions, document) as Doc)}
          refOptions={refOptions}
          canDelete={canWrite}
        />
      </div>
      <div id="provider-links">
        <EntityManager
          compact
          entityKey="provider-links"
          parent={{field: 'bookId', id: bookId}}
          initialDocuments={links.map((document) => toAdminDocument(catalogEntities['provider-links'], document) as Doc)}
          refOptions={{...refOptions, editions: editionOptions}}
          canDelete={canWrite}
        />
        {links.length > 0 && canWrite && <LinkCheckButton linkIds={links.map((link) => link.$id).slice(0, 10)} />}
      </div>
    </AdminShell>
  );
}
