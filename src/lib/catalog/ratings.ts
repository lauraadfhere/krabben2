import 'server-only';

import {cacheLife, cacheTag} from 'next/cache';
import {AppwriteException, Query, type Models} from 'node-appwrite';
import {AppwriteConfigurationError, appwriteConfig, createAdminDatabases} from '@/lib/appwrite/server';
import {listAllOrEmpty} from '@/lib/catalog/admin';
import {CATALOG_CACHE_TAG} from '@/lib/catalog/server';

export type RatingSummary = {average: number; count: number};

/**
 * Average star rating per product, computed only from approved customer
 * reviews. Products without approved reviews have no entry: ratings are never
 * estimated or invented.
 */
export async function getRatingSummaries(): Promise<Record<string, RatingSummary>> {
  'use cache';
  cacheTag(CATALOG_CACHE_TAG);
  cacheLife('minutes');
  try {
    const reviews = await listAllOrEmpty<Models.Document & {bookId: string; rating: number}>(
      createAdminDatabases(),
      appwriteConfig.bookReviewsCollectionId,
      [Query.equal('status', ['approved']), Query.select(['$id', 'bookId', 'rating'])],
      20000
    );
    const totals = new Map<string, {sum: number; count: number}>();
    for (const review of reviews) {
      if (!Number.isInteger(review.rating) || review.rating < 1 || review.rating > 5) continue;
      const entry = totals.get(review.bookId) ?? {sum: 0, count: 0};
      entry.sum += review.rating;
      entry.count += 1;
      totals.set(review.bookId, entry);
    }
    return Object.fromEntries([...totals].map(([bookId, {sum, count}]) => [
      bookId,
      {average: Math.round((sum / count) * 10) / 10, count}
    ]));
  } catch (error) {
    if (error instanceof AppwriteConfigurationError || error instanceof AppwriteException) return {};
    throw error;
  }
}
