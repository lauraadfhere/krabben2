import {AppwriteException, Query} from 'node-appwrite';
import type {Models} from 'node-appwrite';
import {
  appwriteConfig,
  createAdminDatabases,
  isUserResponse,
  requireUser
} from '@/lib/appwrite/server';
import type {OrderDocument} from '@/lib/store/types';

type OrderItemDocument = Models.Document & {
  orderId: string;
  bookId: string;
  title: string;
  format: 'ebook' | 'paperback';
};

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (isUserResponse(user)) return user;

  try {
    const databases = createAdminDatabases();
    const result = await databases.listDocuments<OrderDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.ordersCollectionId,
      [
        Query.equal('customerId', [user.$id]),
        Query.orderDesc('$createdAt'),
        Query.limit(100)
      ]
    );
    const items = result.documents.length > 0
      ? await databases.listDocuments<OrderItemDocument>(
        appwriteConfig.databaseId,
        appwriteConfig.orderItemsCollectionId,
        [
          Query.equal('orderId', result.documents.map((order) => order.$id)),
          Query.limit(500)
        ]
      )
      : {documents: [] as OrderItemDocument[]};
    const itemsByOrder = new Map<string, OrderItemDocument[]>();
    for (const item of items.documents) {
      const currentItems = itemsByOrder.get(item.orderId) ?? [];
      currentItems.push(item);
      itemsByOrder.set(item.orderId, currentItems);
    }

    return Response.json({
      orders: result.documents.map((order) => ({
        $id: order.$id,
        orderNumber: order.orderNumber,
        status: order.status,
        totalMinor: order.totalMinor,
        currency: order.currency,
        items: (itemsByOrder.get(order.$id) ?? []).map((item) => ({
          bookId: item.bookId,
          title: item.title,
          format: item.format
        }))
      }))
    });
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) {
      return Response.json(
        {error: 'The store database has not been provisioned. Run npm run appwrite:setup.'},
        {status: 503}
      );
    }
    throw error;
  }
}
