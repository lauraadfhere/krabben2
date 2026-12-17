import 'server-only';

import {Query, type Databases, type Models} from 'node-appwrite';
import {appwriteConfig} from '@/lib/appwrite/server';
import {entityCollectionId, listAllOrEmpty} from '@/lib/catalog/admin';
import {revalidateCatalog} from '@/lib/catalog/server';
import {hostMatchesDomains} from '@/lib/catalog/validation';
import type {BookDocument} from '@/lib/store/types';

type Doc = Models.Document & Record<string, unknown>;

export const ANALYTICS_RETENTION_DAYS = 400;

/**
 * Checks provider links politely: one request at a time, HEAD first, short
 * timeout, only to allow-listed provider domains. Retailers often block bots,
 * so a failed check only moves an active link to `needs_review`; it never
 * marks a product unavailable on its own.
 */
export async function checkProviderLinks(
  databases: Databases,
  links: Doc[]
): Promise<Array<{id: string; result: string; linkStatus: string}>> {
  const providers = new Map(
    (await listAllOrEmpty<Doc>(databases, entityCollectionId('providers'))).map((provider) => [provider.$id, provider])
  );
  const results: Array<{id: string; result: string; linkStatus: string}> = [];

  for (const link of links) {
    const provider = providers.get(link.providerId as string);
    let result: string;
    let linkStatus = link.linkStatus as string;
    let destination: URL | null = null;
    try {
      destination = new URL(link.destinationUrl as string);
    } catch {
      destination = null;
    }

    if (!provider || !destination || destination.protocol !== 'https:' ||
        !hostMatchesDomains(destination.hostname, (provider.allowedDomains as string[]) ?? [])) {
      result = 'blocked: destination is not on an allowed provider domain';
      linkStatus = 'needs_review';
    } else {
      try {
        const request = (method: 'HEAD' | 'GET') => fetch(destination!, {
          method,
          redirect: 'follow',
          headers: {'User-Agent': 'KrabbenBooksLinkChecker/1.0 (+https://krabben.co.uk)'},
          signal: AbortSignal.timeout(8000)
        });
        let response = await request('HEAD');
        if (response.status === 405 || response.status === 501) response = await request('GET');
        result = `HTTP ${response.status}`;
        if ((response.status === 404 || response.status === 410) && linkStatus === 'active') {
          linkStatus = 'needs_review';
        }
      } catch (error) {
        result = `error: ${error instanceof Error ? error.name : 'network'}`;
      }
    }

    await databases.updateDocument(appwriteConfig.databaseId, entityCollectionId('provider-links'), link.$id, {
      lastCheckedAt: new Date().toISOString(),
      lastCheckResult: result.slice(0, 120),
      linkStatus
    });
    results.push({id: link.$id, result, linkStatus});
  }
  if (results.some((entry, index) => entry.linkStatus !== links[index].linkStatus)) revalidateCatalog();
  return results;
}

/** Publishes approved products whose scheduled publication time has passed. */
export async function publishScheduledProducts(databases: Databases): Promise<string[]> {
  const due = await listAllOrEmpty<BookDocument>(databases, appwriteConfig.booksCollectionId, [
    Query.equal('status', ['approved']),
    Query.lessThanEqual('scheduledPublishAt', new Date().toISOString())
  ], 200);
  const published: string[] = [];
  for (const book of due) {
    if (!book.scheduledPublishAt) continue;
    await databases.updateDocument(appwriteConfig.databaseId, appwriteConfig.booksCollectionId, book.$id, {
      status: 'published',
      publishedAt: new Date().toISOString()
    });
    published.push(book.$id);
  }
  if (published.length > 0) revalidateCatalog();
  return published;
}

/** Enforces the analytics retention period by deleting old raw events. */
export async function pruneAnalyticsEvents(databases: Databases, maxDeletes = 500): Promise<number> {
  const cutoff = new Date(Date.now() - ANALYTICS_RETENTION_DAYS * 86_400_000).toISOString();
  const old = await listAllOrEmpty<Doc>(databases, appwriteConfig.analyticsEventsCollectionId, [
    Query.lessThan('occurredAt', cutoff),
    Query.select(['$id'])
  ], maxDeletes);
  for (const event of old) {
    await databases.deleteDocument(appwriteConfig.databaseId, appwriteConfig.analyticsEventsCollectionId, event.$id);
  }
  return old.length;
}

/** Picks the links checked least recently (never-checked first). */
export async function linksDueForCheck(databases: Databases, limit: number): Promise<Doc[]> {
  const never = await listAllOrEmpty<Doc>(databases, entityCollectionId('provider-links'), [
    Query.isNull('lastCheckedAt'),
    Query.notEqual('linkStatus', ['disabled'])
  ], limit);
  if (never.length >= limit) return never;
  const oldest = await listAllOrEmpty<Doc>(databases, entityCollectionId('provider-links'), [
    Query.isNotNull('lastCheckedAt'),
    Query.notEqual('linkStatus', ['disabled']),
    Query.orderAsc('lastCheckedAt')
  ], limit - never.length);
  return [...never, ...oldest];
}
