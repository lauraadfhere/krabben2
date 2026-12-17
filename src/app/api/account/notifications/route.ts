import {AppwriteException, Query} from 'node-appwrite';
import {listCustomerLibraryEbooks} from '@/lib/account/library';
import {
  appwriteConfig,
  createAdminDatabases,
  isUserResponse,
  requireUser
} from '@/lib/appwrite/server';
import type {OrderDocument} from '@/lib/store/types';

const activeStatuses = new Set(['paid', 'processing', 'shipped', 'fulfilled']);

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (isUserResponse(user)) return user;

  const locale = new URL(request.url).searchParams.get('locale') ?? 'en';
  const accountBase = `/${locale}/account`;
  const readBase = `/${locale}/read`;

  try {
    const databases = createAdminDatabases();
    const orders = await databases.listDocuments<OrderDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.ordersCollectionId,
      [
        Query.equal('customerId', [user.$id]),
        Query.orderDesc('$createdAt'),
        Query.limit(8)
      ]
    );

    const ebooks = await listCustomerLibraryEbooks(user.$id);
    const items: Array<{id: string; title: string; body?: string; href?: string; timeLabel?: string}> = [];

    if (!user.emailVerification) {
      items.push({
        id: 'verify-email',
        title: 'Confirm your email address',
        body: 'Unlock checkout, downloads, and your full library.',
        href: accountBase,
        timeLabel: 'Account'
      });
    }

    for (const order of orders.documents) {
      if (!activeStatuses.has(order.status) && order.status !== 'pending') continue;
      items.push({
        id: `order-${order.$id}`,
        title: `Order ${order.orderNumber}`,
        body: order.status === 'pending'
          ? 'We received your order request.'
          : `Your order is ${order.status}.`,
        href: accountBase,
        timeLabel: order.$createdAt?.slice(0, 10)
      });
    }

    if (ebooks.length > 0) {
      const first = ebooks[0];
      items.push({
        id: 'library-ready',
        title: ebooks.length === 1 ? 'Your ebook is ready to read' : `${ebooks.length} ebooks in your library`,
        body: ebooks.length === 1 ? first.title : `Including “${first.title}” and more.`,
        href: `${readBase}/${encodeURIComponent(first.bookId)}`,
        timeLabel: 'Library'
      });
    }

    items.push({
      id: 'store-offers',
      title: 'New titles and offers',
      body: 'Browse the storefront for featured books and seasonal picks.',
      href: `/${locale}`,
      timeLabel: 'Store'
    });

    return Response.json({items: items.slice(0, 12), count: items.length});
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) {
      return Response.json({items: [], count: 0});
    }
    throw error;
  }
}