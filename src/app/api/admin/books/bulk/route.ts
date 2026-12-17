import {Query} from 'node-appwrite';
import {appwriteConfig, createAdminDatabases} from '@/lib/appwrite/server';
import {deleteBookChildren, inBatches} from '@/lib/catalog/admin';
import {hasPermission, type Permission} from '@/lib/catalog/permissions';
import {
  apiError,
  handleBackendError,
  readJson,
  requestIdFor,
  requirePermission,
  revalidateCatalog,
  writeAuditLog
} from '@/lib/catalog/server';
import {isDocumentId} from '@/lib/catalog/validation';
import type {BookDocument} from '@/lib/store/types';

const actions = {
  publish: 'catalog:publish',
  draft: 'catalog:write',
  archive: 'catalog:publish',
  feature: 'catalog:write',
  unfeature: 'catalog:write',
  delete: 'catalog:delete'
} as const satisfies Record<string, Permission>;

type BulkAction = keyof typeof actions;
const MAX_IDS = 100;

/** Applies one action to many products; each product succeeds or is reported as skipped. */
export async function POST(request: Request) {
  const user = await requirePermission(request, 'catalog:read');
  if (user instanceof Response) return user;
  const input = await readJson<{action?: unknown; ids?: unknown}>(request);
  if (input instanceof Response) return input;
  const action = typeof input.action === 'string' && input.action in actions ? input.action as BulkAction : null;
  if (!action) return apiError(400, 'invalid_action', 'Choose a supported bulk action.');
  const ids = Array.isArray(input.ids) ? [...new Set(input.ids)] : [];
  if (ids.length === 0 || ids.length > MAX_IDS || !ids.every((id) => typeof id === 'string' && isDocumentId(id))) {
    return apiError(400, 'invalid_ids', `Select between 1 and ${MAX_IDS} products.`);
  }

  if (!hasPermission(user.labels, actions[action])) {
    return apiError(403, 'forbidden', 'Your staff role does not allow this action.');
  }

  try {
    const databases = createAdminDatabases();
    const {documents} = await databases.listDocuments<BookDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.booksCollectionId,
      [Query.equal('$id', ids as string[]), Query.select(['$id', 'title', 'format', 'status', 'ebookFileId', 'featured']), Query.limit(MAX_IDS)]
    );
    const skipped: Array<{id: string; title: string; reason: string}> = (ids as string[])
      .filter((id) => !documents.some((book) => book.$id === id))
      .map((id) => ({id, title: id, reason: 'not_found'}));
    const targets = documents.filter((book) => {
      if (action === 'publish' && book.format === 'ebook' && !book.ebookFileId) {
        skipped.push({id: book.$id, title: book.title, reason: 'ebook_file_required'});
        return false;
      }
      return true;
    });

    const now = new Date().toISOString();
    const updates: Record<Exclude<BulkAction, 'delete'>, Record<string, unknown>> = {
      publish: {status: 'published', publishedAt: now},
      draft: {status: 'draft'},
      archive: {status: 'archived'},
      feature: {featured: true},
      unfeature: {featured: false}
    };
    const requestId = requestIdFor(request);
    const updated: string[] = [];

    await inBatches(targets, 8, async (book) => {
      try {
        if (action === 'delete') {
          await deleteBookChildren(databases, book.$id);
          await databases.deleteDocument(appwriteConfig.databaseId, appwriteConfig.booksCollectionId, book.$id);
        } else {
          await databases.updateDocument(appwriteConfig.databaseId, appwriteConfig.booksCollectionId, book.$id, updates[action]);
        }
        updated.push(book.$id);
        await writeAuditLog({
          user,
          action: `book.bulk_${action}`,
          entityType: 'books',
          entityId: book.$id,
          before: action === 'delete' ? {title: book.title, status: book.status} : {status: book.status, featured: book.featured},
          after: action === 'delete' ? undefined : updates[action],
          requestId
        });
      } catch (error) {
        console.error(`Bulk ${action} failed for ${book.$id}`, error instanceof Error ? error.message : error);
        skipped.push({id: book.$id, title: book.title, reason: 'failed'});
      }
    });

    if (updated.length > 0) revalidateCatalog();
    return Response.json({action, updated, skipped});
  } catch (error) {
    return handleBackendError(error, 'Unable to apply the bulk action.');
  }
}
