import type {Models} from 'node-appwrite';
import {
  appwriteConfig,
  catalogCollectionId,
  createAdminDatabases,
  isUserResponse
} from '@/lib/appwrite/server';
import {inBatches, listAllOrEmpty} from '@/lib/catalog/admin';
import {catalogEntities, entityKeys} from '@/lib/catalog/entities';
import {
  handleBackendError,
  requirePermission,
  requestIdFor,
  writeAuditLog
} from '@/lib/catalog/server';

type Doc = Models.Document & Record<string, unknown>;

const maxPerCollection = 10000;

/**
 * Full JSON backup of every store collection. Restricted to storeadmin
 * (data:export) because the file contains customer emails and order data.
 */
export async function GET(request: Request) {
  const user = await requirePermission(request, 'data:export');
  if (isUserResponse(user)) return user;

  try {
    const databases = createAdminDatabases();
    const targets: Array<{key: string; name: string; collectionId: string}> = [
      {key: 'books', name: 'Products', collectionId: appwriteConfig.booksCollectionId},
      {key: 'book-reviews', name: 'Reviews', collectionId: appwriteConfig.bookReviewsCollectionId},
      {key: 'book-groups', name: 'Bundles & series', collectionId: appwriteConfig.bookGroupsCollectionId},
      {key: 'orders', name: 'Orders', collectionId: appwriteConfig.ordersCollectionId},
      {key: 'order-items', name: 'Order items', collectionId: appwriteConfig.orderItemsCollectionId},
      {key: 'site-settings', name: 'Site settings', collectionId: appwriteConfig.siteSettingsCollectionId},
      {key: 'site-pages', name: 'Site pages', collectionId: appwriteConfig.sitePagesCollectionId},
      ...entityKeys.map((key) => ({
        key,
        name: catalogEntities[key].name,
        collectionId: catalogCollectionId(catalogEntities[key].collectionId)
      })),
      {key: 'analytics-events', name: 'Analytics events', collectionId: appwriteConfig.analyticsEventsCollectionId},
      {key: 'audit-logs', name: 'Audit logs', collectionId: appwriteConfig.auditLogsCollectionId}
    ];

    // Custom collection IDs can alias the defaults; export each ID once.
    const seen = new Set<string>();
    const unique = targets.filter((target) => !seen.has(target.collectionId) && seen.add(target.collectionId));
    const collections: Record<string, {name: string; count: number; truncated: boolean; documents: Doc[]}> = {};
    let total = 0;

    const results = await inBatches(unique, 4, async (target) => ({
      target,
      documents: await listAllOrEmpty<Doc>(databases, target.collectionId, [], maxPerCollection)
    }));
    for (const {target, documents} of results) {
      collections[target.collectionId] = {
        name: target.name,
        count: documents.length,
        truncated: documents.length >= maxPerCollection,
        documents
      };
      total += documents.length;
    }

    void writeAuditLog({
      user,
      action: 'export-data',
      entityType: 'database',
      entityId: appwriteConfig.databaseId,
      after: {collections: seen.size, documents: total},
      requestId: requestIdFor(request)
    });

    const payload = {
      exportedAt: new Date().toISOString(),
      databaseId: appwriteConfig.databaseId,
      collectionCount: Object.keys(collections).length,
      documentCount: total,
      collections
    };
    const date = new Date().toISOString().slice(0, 10);

    return new Response(JSON.stringify(payload, null, 2), {
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="krabben-export-${date}.json"`,
        'Cache-Control': 'no-store'
      }
    });
  } catch (error) {
    return handleBackendError(error, 'Admin export');
  }
}
