import 'server-only';

import {Query} from 'node-appwrite';
import type {Models} from 'node-appwrite';
import {appwriteConfig, createAdminDatabases} from '@/lib/appwrite/server';
import {getProductById} from '@/lib/catalog/repository';
import type {OrderDocument} from '@/lib/store/types';

type OrderItemDocument = Models.Document & {
  orderId: string;
  bookId: string;
  title: string;
  format: 'ebook' | 'paperback';
};

const readableStatuses = new Set(['paid', 'processing', 'fulfilled']);

export type AccountLibraryEbook = {
  bookId: string;
  title: string;
  author: string;
  coverUrl: string | null;
};

export async function listCustomerLibraryEbooks(userId: string): Promise<AccountLibraryEbook[]> {
  const databases = createAdminDatabases();
  const orders = await databases.listDocuments<OrderDocument>(
    appwriteConfig.databaseId,
    appwriteConfig.ordersCollectionId,
    [
      Query.equal('customerId', [userId]),
      Query.orderDesc('$createdAt'),
      Query.limit(100)
    ]
  );

  const eligibleOrderIds = orders.documents
    .filter((order) => readableStatuses.has(order.status))
    .map((order) => order.$id);

  if (eligibleOrderIds.length === 0) return [];

  const items = await databases.listDocuments<OrderItemDocument>(
    appwriteConfig.databaseId,
    appwriteConfig.orderItemsCollectionId,
    [
      Query.equal('orderId', eligibleOrderIds),
      Query.equal('format', ['ebook']),
      Query.limit(500)
    ]
  );

  const byBookId = new Map<string, {title: string}>();
  for (const item of items.documents) {
    if (!byBookId.has(item.bookId)) {
      byBookId.set(item.bookId, {title: item.title});
    }
  }

  const ebooks = await Promise.all(
    [...byBookId.entries()].map(async ([bookId, meta]) => {
      const product = await getProductById(bookId).catch(() => null);
      return {
        bookId,
        title: product?.title ?? meta.title,
        author: product?.authorName ?? '',
        coverUrl: product?.coverUrl ?? null
      } satisfies AccountLibraryEbook;
    })
  );

  return ebooks.sort((a, b) => a.title.localeCompare(b.title, undefined, {sensitivity: 'base'}));
}