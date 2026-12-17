import 'server-only';

import {AppwriteException, Query, type Databases, type Models} from 'node-appwrite';
import {appwriteConfig, catalogCollectionId} from '@/lib/appwrite/server';
import {
  catalogEntities,
  refCollectionIds,
  type EntityKey,
  type FieldDef
} from '@/lib/catalog/entities';
import {hostMatchesDomains, normalizeIsbn} from '@/lib/catalog/validation';
import type {BookDocument} from '@/lib/store/types';

type Doc = Models.Document & Record<string, unknown>;

/** Runs `task` over `items` with at most `size` Appwrite calls in flight. */
export async function inBatches<T, R>(items: readonly T[], size: number, task: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  for (let start = 0; start < items.length; start += size) {
    results.push(...await Promise.all(items.slice(start, start + size).map(task)));
  }
  return results;
}

/** Lists every document matching `queries`, following cursors up to `max`. */
export async function listAllDocuments<T extends Models.Document>(
  databases: Databases,
  collectionId: string,
  queries: string[] = [],
  max = 5000
): Promise<T[]> {
  const documents: T[] = [];
  let cursor: string | undefined;
  while (documents.length < max) {
    const page = await databases.listDocuments<T>(
      appwriteConfig.databaseId,
      collectionId,
      [...queries, Query.limit(Math.min(100, max - documents.length)), ...(cursor ? [Query.cursorAfter(cursor)] : [])]
    );
    documents.push(...page.documents);
    if (page.documents.length < 100) break;
    cursor = page.documents[page.documents.length - 1].$id;
  }
  return documents;
}

/** Same as listAllDocuments but returns [] when the collection has not been created yet. */
export async function listAllOrEmpty<T extends Models.Document>(
  databases: Databases,
  collectionId: string,
  queries: string[] = [],
  max = 5000
): Promise<T[]> {
  try {
    return await listAllDocuments<T>(databases, collectionId, queries, max);
  } catch (error) {
    if (error instanceof AppwriteException && (error.code === 404 || error.code === 400)) return [];
    throw error;
  }
}

/** Loads the publishing status of many products in one query; null when any id is missing. */
export async function loadBookStatuses(
  databases: Databases,
  ids: string[]
): Promise<Array<Pick<BookDocument, '$id' | 'status'>> | null> {
  if (ids.length === 0) return [];
  const result = await databases.listDocuments<BookDocument>(
    appwriteConfig.databaseId,
    appwriteConfig.booksCollectionId,
    [Query.equal('$id', ids), Query.select(['$id', 'status']), Query.limit(ids.length)]
  );
  return result.documents.length === new Set(ids).size ? result.documents : null;
}

export function entityCollectionId(key: EntityKey): string {
  return catalogCollectionId(catalogEntities[key].collectionId);
}

function refCollection(field: FieldDef): string {
  return catalogCollectionId(refCollectionIds[field.ref ?? 'books']);
}

async function existingIds(databases: Databases, collectionId: string, ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const result = await databases.listDocuments(
    appwriteConfig.databaseId,
    collectionId,
    [Query.equal('$id', ids), Query.select(['$id']), Query.limit(ids.length)]
  );
  return new Set(result.documents.map((document) => document.$id));
}

/** Verifies that every ref/refs value points at an existing document. */
export async function validateReferences(
  databases: Databases,
  fields: readonly FieldDef[],
  data: Record<string, unknown>
): Promise<string | null> {
  const checks = fields.flatMap((field) => {
    if (field.type !== 'ref' && field.type !== 'refs') return [];
    const value = data[field.key];
    const ids = field.type === 'ref'
      ? typeof value === 'string' && value ? [value] : []
      : Array.isArray(value) ? value as string[] : [];
    return ids.length ? [{field, ids}] : [];
  });
  const missing = await Promise.all(checks.map(async ({field, ids}) => {
    const found = await existingIds(databases, refCollection(field), ids);
    return ids.some((id) => !found.has(id)) ? field.key : null;
  }));
  return missing.find((key) => key !== null) ?? null;
}

/**
 * Entity-specific integrity rules that go beyond single-field validation.
 * Returns an error message, or null when the record is valid.
 */
export async function validateEntityRules(
  databases: Databases,
  key: EntityKey,
  data: Record<string, unknown>,
  current: Doc | null
): Promise<string | null> {
  const merged = {...(current ?? {}), ...data} as Record<string, unknown>;

  switch (key) {
    case 'categories': {
      const parentId = merged.parentId as string | undefined;
      if (!parentId) return null;
      if (current && parentId === current.$id) return 'A category cannot be its own parent.';
      // Walk up the tree to prevent circular parent-child relationships.
      let cursor: string | undefined = parentId;
      for (let depth = 0; cursor && depth < 20; depth++) {
        if (current && cursor === current.$id) return 'This parent would create a circular category tree.';
        const parent: Doc = await databases.getDocument<Doc>(
          appwriteConfig.databaseId, entityCollectionId('categories'), cursor
        );
        cursor = (parent.parentId as string | undefined) || undefined;
      }
      return null;
    }
    case 'publishers': {
      const code = merged.countryCode as string | undefined;
      if (code && !/^[A-Z]{2}$/.test(code)) return 'Use a two-letter uppercase ISO country code, such as GB.';
      return null;
    }
    case 'providers': {
      const domains = merged.allowedDomains as string[] | undefined;
      const website = merged.websiteUrl as string | undefined;
      if (!domains?.length) return 'Add at least one allowed destination domain.';
      if (website && !hostMatchesDomains(new URL(website).hostname.replace(/^www\./, ''), domains)) {
        return 'The provider website must be on one of the allowed domains.';
      }
      return null;
    }
    case 'editions': {
      const isbn = merged.isbn as string | undefined;
      if (isbn) {
        const normalized = normalizeIsbn(isbn);
        if (!normalized) return 'The ISBN checksum is not valid.';
        data.isbn = normalized;
      }
      const format = merged.format as string;
      if (merged.audioDurationMinutes && format !== 'audiobook') {
        return 'Audio duration only applies to audiobook editions.';
      }
      if ((merged.trimWidth || merged.trimHeight) && (format === 'ebook' || format === 'audiobook')) {
        return 'Trim size only applies to physical editions.';
      }
      if ((merged.trimWidth || merged.trimHeight) && !merged.dimensionUnit) {
        return 'Select the unit used for the trim size.';
      }
      return null;
    }
    case 'provider-links': {
      const provider = await databases.getDocument<Doc>(
        appwriteConfig.databaseId, entityCollectionId('providers'), merged.providerId as string
      );
      const destination = new URL(merged.destinationUrl as string);
      if (!hostMatchesDomains(destination.hostname, (provider.allowedDomains as string[]) ?? [])) {
        return `The destination must be on one of ${provider.name as string}'s allowed domains.`;
      }
      const territory = (merged.territoryCode as string | undefined) || 'WW';
      if (!/^(WW|[A-Z]{2})$/.test(territory)) return 'Territory must be WW or a two-letter country code.';
      data.territoryCode = territory;
      const editionId = merged.editionId as string | undefined;
      if (editionId) {
        const edition = await databases.getDocument<Doc>(
          appwriteConfig.databaseId, entityCollectionId('editions'), editionId
        );
        if (edition.bookId !== merged.bookId) return 'The selected edition belongs to a different product.';
      } else {
        data.editionId = '';
      }
      return null;
    }
    case 'collections': {
      const startsAt = merged.startsAt as string | null | undefined;
      const endsAt = merged.endsAt as string | null | undefined;
      if (startsAt && endsAt && new Date(endsAt) <= new Date(startsAt)) {
        return 'The end date must be after the start date.';
      }
      return null;
    }
    case 'product-questions': {
      if (typeof data.answer === 'string' && data.answer !== current?.answer) {
        data.answeredAt = data.answer ? new Date().toISOString() : null;
        if (data.answer && !merged.answeredBy) data.answeredBy = 'Krabben Books';
      }
      if (merged.status === 'approved' && !merged.answer && !data.answer) {
        return 'Add an answer before approving a question.';
      }
      return null;
    }
    case 'guides': {
      if (merged.status === 'published' && !merged.publishedAt) data.publishedAt = new Date().toISOString();
      return null;
    }
    default:
      return null;
  }
}

/** Keeps the denormalized edition facets on a book in sync for fast filtering. */
export async function syncBookEditionFacets(databases: Databases, bookId: string) {
  const editions = await listAllOrEmpty<Doc>(
    databases,
    entityCollectionId('editions'),
    [Query.equal('bookId', [bookId]), Query.equal('status', ['published'])],
    200
  );
  const unique = (values: unknown[]) =>
    [...new Set(values.filter((value): value is string => typeof value === 'string' && value !== ''))].slice(0, 20);
  try {
    await databases.updateDocument(appwriteConfig.databaseId, appwriteConfig.booksCollectionId, bookId, {
      editionFormats: unique(editions.map((edition) => edition.format)),
      interiorTypes: unique(editions.map((edition) => edition.interiorType)),
      bindingTypes: unique(editions.map((edition) => edition.binding))
    });
  } catch (error) {
    if (!(error instanceof AppwriteException && (error.code === 404 || error.code === 400))) throw error;
  }
}

export async function deleteBookChildren(databases: Databases, bookId: string) {
  await Promise.all((['provider-links', 'editions'] as const).map(async (key) => {
    const children = await listAllOrEmpty<Doc>(
      databases, entityCollectionId(key), [Query.equal('bookId', [bookId]), Query.select(['$id'])], 500
    );
    await inBatches(children, 10, (child) =>
      databases.deleteDocument(appwriteConfig.databaseId, entityCollectionId(key), child.$id));
  }));
}

/** Finds possible duplicates by ISBN, external identifier or identical title + author. */
export async function findDuplicateCandidates(
  databases: Databases,
  book: BookDocument
): Promise<Array<{$id: string; title: string; reason: 'isbn' | 'externalId' | 'title'}>> {
  const candidates = new Map<string, {$id: string; title: string; reason: 'isbn' | 'externalId' | 'title'}>();
  const sameTitle = await databases.listDocuments<BookDocument>(
    appwriteConfig.databaseId,
    appwriteConfig.booksCollectionId,
    [Query.equal('title', [book.title]), Query.select(['$id', 'title', 'author']), Query.limit(10)]
  );
  for (const match of sameTitle.documents) {
    if (match.$id !== book.$id && match.author.toLowerCase() === book.author.toLowerCase()) {
      candidates.set(match.$id, {$id: match.$id, title: match.title, reason: 'title'});
    }
  }
  const editions = await listAllOrEmpty<Doc>(
    databases, entityCollectionId('editions'), [Query.equal('bookId', [book.$id])], 50
  );
  const isbns = [book.isbn, ...editions.map((edition) => edition.isbn as string)]
    .map((value) => (value ? normalizeIsbn(value) : null))
    .filter((value): value is string => Boolean(value));
  const externalIds = editions.map((edition) => edition.externalId as string).filter(Boolean);
  for (const [field, values, reason] of [
    ['isbn', isbns, 'isbn'],
    ['externalId', externalIds, 'externalId']
  ] as const) {
    if (values.length === 0) continue;
    const matches = await listAllOrEmpty<Doc>(
      databases, entityCollectionId('editions'), [Query.equal(field, [...new Set(values)])], 50
    );
    for (const match of matches) {
      const otherId = match.bookId as string;
      if (otherId && otherId !== book.$id && !candidates.has(otherId)) {
        candidates.set(otherId, {$id: otherId, title: (match.editionTitle as string) || otherId, reason});
      }
    }
  }
  return [...candidates.values()];
}
