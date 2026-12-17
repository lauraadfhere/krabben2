import 'server-only';

import {cacheLife, cacheTag} from 'next/cache';
import {AppwriteException, Query} from 'node-appwrite';
import {AppwriteConfigurationError, appwriteConfig, createAdminDatabases} from '@/lib/appwrite/server';
import {CATALOG_CACHE_TAG} from '@/lib/catalog/server';
import {getRatingSummaries} from '@/lib/catalog/ratings';
import {looksLikeRichHtml, richContentToPlainText, sanitizeRichContent} from '@/lib/rich-content';
import {demoBooks} from '@/lib/store/demo-books';
import {parseRetailerLinks, type BookDocument, type CatalogBook} from '@/lib/store/types';

type Rating = {average: number; count: number} | undefined;

/** Public shape of one product. A+ HTML is only included for the product page. */
export function toCatalogBook(book: BookDocument, rating: Rating, {withAplus = false} = {}): CatalogBook {
  return {
    ratingAverage: rating?.average,
    ratingCount: rating?.count,
    $id: book.$id,
    title: book.title,
    author: book.author,
    format: book.format,
    description: looksLikeRichHtml(book.description)
      ? richContentToPlainText(book.description)
      : book.description,
    richDescriptionHtml: sanitizeRichContent(book.richDescriptionHtml ?? '')
      ?? (looksLikeRichHtml(book.description) ? sanitizeRichContent(book.description) ?? '' : ''),
    aPlusHtml: withAplus ? sanitizeRichContent(book.aPlusHtml ?? '') ?? '' : '',
    coverFileId: book.coverFileId,
    coverUrl: book.coverUrl ?? '',
    priceMinor: book.priceMinor,
    pricePending: book.priceMinor <= 0 && parseRetailerLinks(book.retailerLinks).length === 0,
    currency: book.currency,
    isbn: book.isbn ?? '',
    pageCount: book.pageCount,
    videoUrl: book.videoUrl ?? '',
    stockQuantity: book.stockQuantity,
    categories: book.categories,
    retailerLinks: parseRetailerLinks(book.retailerLinks),
    galleryFileIds: book.galleryFileIds ?? [],
    featured: book.featured,
    isDemo: false
  };
}

const LIST_FIELDS = [
  'title', 'author', 'format', 'description', 'coverFileId', 'coverUrl',
  'priceMinor', 'currency', 'isbn', 'pageCount', 'stockQuantity', 'categories',
  'retailerLinks', 'galleryFileIds', 'featured', 'status'
];

/**
 * Every published product in shelf shape (no rich HTML), newest first. Shared
 * by server-rendered shelves and /api/books; cleared by revalidateCatalog().
 */
export async function getPublishedCatalogBooks(): Promise<CatalogBook[]> {
  'use cache';
  cacheTag(CATALOG_CACHE_TAG);
  cacheLife('minutes');

  try {
    const database = createAdminDatabases();
    const ratingsPromise = getRatingSummaries();
    const documents: BookDocument[] = [];
    let cursor: string | undefined;
    for (let page = 0; page < 10; page += 1) {
      const result = await database.listDocuments<BookDocument>(appwriteConfig.databaseId, appwriteConfig.booksCollectionId, [
        Query.equal('status', ['published']),
        Query.orderDesc('$createdAt'),
        Query.select(LIST_FIELDS),
        Query.limit(100),
        ...(cursor ? [Query.cursorAfter(cursor)] : [])
      ]);
      documents.push(...result.documents);
      if (result.documents.length < 100) break;
      cursor = result.documents.at(-1)?.$id;
    }
    const ratings = await ratingsPromise;
    return documents.map((book) => toCatalogBook(book, ratings[book.$id]));
  } catch (error) {
    if (error instanceof AppwriteConfigurationError && process.env.NODE_ENV === 'development') return demoBooks;
    throw error;
  }
}

/**
 * One published product for the product page, sanitized once and cached with
 * the rest of the catalog (revalidateCatalog() clears it after edits).
 */
export async function getCatalogBook(bookId: string): Promise<CatalogBook | null> {
  'use cache';
  cacheTag(CATALOG_CACHE_TAG);
  cacheLife('minutes');

  if (!/^[a-zA-Z0-9._-]{1,36}$/.test(bookId)) return null;
  try {
    const [book, ratings] = await Promise.all([
      createAdminDatabases().getDocument<BookDocument>(appwriteConfig.databaseId, appwriteConfig.booksCollectionId, bookId),
      getRatingSummaries()
    ]);
    if (book.status !== 'published') return null;
    return toCatalogBook(book, ratings[book.$id], {withAplus: true});
  } catch (error) {
    if (error instanceof AppwriteConfigurationError) {
      return process.env.NODE_ENV === 'development' ? demoBooks.find((item) => item.$id === bookId) ?? null : null;
    }
    if (error instanceof AppwriteException && error.code === 404) return null;
    throw error;
  }
}
