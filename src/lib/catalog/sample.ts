import {cacheLife, cacheTag} from 'next/cache';
import {AppwriteException} from 'node-appwrite';
import {AppwriteConfigurationError, appwriteConfig, createAdminDatabases} from '@/lib/appwrite/server';
import {CATALOG_CACHE_TAG} from '@/lib/catalog/server';
import {sanitizeRichContent} from '@/lib/rich-content';
import type {BookDocument} from '@/lib/store/types';

export type SampleFile = {type: 'pdf' | 'epub'; fileId: string};

/**
 * Published, rights-cleared sample for a product: pasted HTML, an uploaded
 * PDF/EPUB, or both. Null unless `samplePermission` records an authorization.
 */
export async function loadSample(bookId: string) {
  'use cache';
  cacheTag(CATALOG_CACHE_TAG);
  cacheLife('hours');
  try {
    const book = await createAdminDatabases().getDocument<BookDocument>(
      appwriteConfig.databaseId, appwriteConfig.booksCollectionId, bookId
    );
    if (book.status !== 'published' || !book.samplePermission || book.samplePermission === 'none') return null;
    const file: SampleFile | null = book.sampleFileId && (book.sampleFileType === 'pdf' || book.sampleFileType === 'epub')
      ? {type: book.sampleFileType, fileId: book.sampleFileId}
      : null;
    const html = book.sampleHtml ? sanitizeRichContent(book.sampleHtml, {maxLength: 100000}) ?? '' : '';
    if (!html && !file) return null;
    return {title: book.title, author: book.author, language: book.language, html, file};
  } catch (error) {
    if (error instanceof AppwriteConfigurationError || error instanceof AppwriteException) return null;
    throw error;
  }
}
