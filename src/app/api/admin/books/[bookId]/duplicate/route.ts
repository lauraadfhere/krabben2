import {ID, Query, type Models} from 'node-appwrite';
import {appwriteConfig, createAdminDatabases} from '@/lib/appwrite/server';
import {entityCollectionId, inBatches, listAllOrEmpty} from '@/lib/catalog/admin';
import {
  apiError,
  handleBackendError,
  requestIdFor,
  requirePermission,
  writeAuditLog
} from '@/lib/catalog/server';
import {isDocumentId, slugify} from '@/lib/catalog/validation';
import type {BookDocument} from '@/lib/store/types';

type Params = {params: Promise<{bookId: string}>};

const systemKeys = [
  '$id', '$createdAt', '$updatedAt', '$permissions', '$collectionId', '$databaseId', '$sequence', '$tableId'
];

/** Copies a product and its editions into a new draft. Provider links are not copied. */
export async function POST(request: Request, {params}: Params) {
  const user = await requirePermission(request, 'catalog:write');
  if (user instanceof Response) return user;
  const {bookId} = await params;
  if (!isDocumentId(bookId)) return apiError(404, 'not_found', 'Product not found.');

  try {
    const databases = createAdminDatabases();
    const source = await databases.getDocument<BookDocument>(
      appwriteConfig.databaseId, appwriteConfig.booksCollectionId, bookId
    );
    const copy: Record<string, unknown> = Object.fromEntries(
      Object.entries(source).filter(([key]) => !systemKeys.includes(key))
    );
    const title = `${source.title} (copy)`.slice(0, 256);
    Object.assign(copy, {
      title,
      slug: `${slugify(title, 130) || 'book'}-${ID.unique().slice(0, 7)}`,
      status: 'draft',
      featured: false,
      publishedAt: null,
      lastReviewedAt: null,
      scheduledPublishAt: null,
      ebookFileId: '',
      createdBy: user.$id
    });
    const created = await databases.createDocument<BookDocument>(
      appwriteConfig.databaseId, appwriteConfig.booksCollectionId, ID.unique(), copy as Omit<BookDocument, keyof Models.Document>
    );

    const editions = await listAllOrEmpty<Models.Document & Record<string, unknown>>(
      databases, entityCollectionId('editions'), [Query.equal('bookId', [bookId])], 50
    );
    await inBatches(editions, 10, (edition) => {
      const data = Object.fromEntries(Object.entries(edition).filter(([key]) => !systemKeys.includes(key)));
      return databases.createDocument(appwriteConfig.databaseId, entityCollectionId('editions'), ID.unique(), {
        ...data,
        bookId: created.$id,
        status: 'draft'
      });
    });

    await writeAuditLog({
      user,
      action: 'book.duplicate',
      entityType: 'books',
      entityId: created.$id,
      after: {sourceId: bookId},
      requestId: requestIdFor(request)
    });
    return Response.json({book: created}, {status: 201});
  } catch (error) {
    return handleBackendError(error, 'Unable to duplicate the product.');
  }
}
