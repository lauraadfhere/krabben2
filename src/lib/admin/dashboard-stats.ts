import 'server-only';

import {Query} from 'node-appwrite';
import {
  appwriteConfig,
  AppwriteConfigurationError,
  createAdminDatabases
} from '@/lib/appwrite/server';
import {listAllDocuments} from '@/lib/catalog/admin';
import {paperbackRetailerStatus} from '@/lib/paperback-retailers';
import type {
  BookDocument,
  BookGroupDocument,
  BookReviewDocument,
  OrderDocument
} from '@/lib/store/types';
import {parseRetailerLinks} from '@/lib/store/types';

export type AdminDashboardStats = {
  booksTotal: number;
  booksPublished: number;
  booksDraft: number;
  paperbacks: number;
  paperbacksRetailGap: number;
  ordersTotal: number;
  ordersPending: number;
  reviewsPending: number;
  groupsTotal: number;
  configured: boolean;
};

const emptyStats: AdminDashboardStats = {
  booksTotal: 0,
  booksPublished: 0,
  booksDraft: 0,
  paperbacks: 0,
  paperbacksRetailGap: 0,
  ordersTotal: 0,
  ordersPending: 0,
  reviewsPending: 0,
  groupsTotal: 0,
  configured: false
};

type StatsBookSlice = Pick<BookDocument, 'status' | 'format' | 'retailerLinks'>;

/** Derive hub KPIs from an already-loaded catalog snapshot (avoids duplicate Appwrite reads). */
export function summarizeAdminDashboardStats(input: {
  books: StatsBookSlice[];
  ordersTotal: number;
  ordersPending: number;
  groupsTotal: number;
  reviewsPending: number;
  configured?: boolean;
}): AdminDashboardStats {
  const published = input.books.filter((book) => book.status === 'published').length;
  const paperbacks = input.books.filter((book) => book.format === 'paperback');
  const paperbacksRetailGap = paperbacks.filter((book) => {
    const links = parseRetailerLinks(book.retailerLinks);
    return !paperbackRetailerStatus(links).complete;
  }).length;

  return {
    booksTotal: input.books.length,
    booksPublished: published,
    booksDraft: input.books.length - published,
    paperbacks: paperbacks.length,
    paperbacksRetailGap,
    ordersTotal: input.ordersTotal,
    ordersPending: input.ordersPending,
    reviewsPending: input.reviewsPending,
    groupsTotal: input.groupsTotal,
    configured: input.configured ?? true
  };
}

/** Live counts from Appwrite for admin hub badges (standalone pages). */
export async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  try {
    const databases = createAdminDatabases();
    const [books, ordersTotal, ordersPending, groupsTotal, reviewsPending] = await Promise.all([
      listAllDocuments<BookDocument>(
        databases,
        appwriteConfig.booksCollectionId,
        [Query.select(['status', 'format', 'retailerLinks'])],
        5000
      ),
      databases.listDocuments<OrderDocument>(
        appwriteConfig.databaseId,
        appwriteConfig.ordersCollectionId,
        [Query.limit(1)]
      ).then((page) => page.total),
      databases.listDocuments<OrderDocument>(
        appwriteConfig.databaseId,
        appwriteConfig.ordersCollectionId,
        [Query.equal('status', ['pending']), Query.limit(1)]
      ).then((page) => page.total),
      databases.listDocuments<BookGroupDocument>(
        appwriteConfig.databaseId,
        appwriteConfig.bookGroupsCollectionId,
        [Query.limit(1)]
      ).then((page) => page.total),
      databases.listDocuments<BookReviewDocument>(
        appwriteConfig.databaseId,
        appwriteConfig.bookReviewsCollectionId,
        [Query.equal('status', ['pending']), Query.limit(1)]
      ).then((page) => page.total)
    ]);

    return summarizeAdminDashboardStats({
      books,
      ordersTotal,
      ordersPending,
      groupsTotal,
      reviewsPending
    });
  } catch (error) {
    if (error instanceof AppwriteConfigurationError) return emptyStats;
    throw error;
  }
}