import {AppwriteException, Query} from 'node-appwrite';
import {
  appwriteConfig,
  createAdminDatabases,
  isUserResponse,
  requireUser,
  storeAdminLabel
} from '@/lib/appwrite/server';
import type {BookReviewDocument, OrderDocument} from '@/lib/store/types';

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (isUserResponse(user)) return user;
  if (!user.labels.includes(storeAdminLabel)) {
    return Response.json({error: 'Forbidden'}, {status: 403});
  }

  try {
    const databases = createAdminDatabases();
    const [orders, reviews] = await Promise.all([
      databases.listDocuments<OrderDocument>(
        appwriteConfig.databaseId,
        appwriteConfig.ordersCollectionId,
        [Query.equal('status', ['pending']), Query.limit(20)]
      ),
      databases.listDocuments<BookReviewDocument>(
        appwriteConfig.databaseId,
        appwriteConfig.bookReviewsCollectionId,
        [Query.equal('status', ['pending']), Query.limit(20)]
      )
    ]);

    const locale = new URL(request.url).searchParams.get('locale') ?? 'en';
    const admin = `/${locale}/admin`;
    const items = [
      ...orders.documents.map((order) => ({
        id: `order-${order.$id}`,
        title: `Order ${order.orderNumber} awaiting action`,
        body: `Status: ${order.status}`,
        href: `${admin}/orders`,
        timeLabel: order.$createdAt?.slice(0, 10)
      })),
      ...reviews.documents.map((review) => ({
        id: `review-${review.$id}`,
        title: 'Review waiting for moderation',
        body: review.title || review.body?.slice(0, 80) || 'New reader review',
        href: `${admin}/reviews`,
        timeLabel: review.$createdAt?.slice(0, 10)
      }))
    ];

    return Response.json({items, count: items.length});
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) {
      return Response.json({items: [], count: 0});
    }
    throw error;
  }
}