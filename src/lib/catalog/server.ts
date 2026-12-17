import 'server-only';

import {revalidateTag} from 'next/cache';
import {after} from 'next/server';
import {AppwriteException, ID, type Models} from 'node-appwrite';
import {
  AppwriteConfigurationError,
  appwriteConfig,
  createAdminDatabases,
  getCurrentUser,
  isUserResponse,
  requireUser,
  sameOrigin
} from '@/lib/appwrite/server';
import type {analyticsEventTypes} from '@/lib/catalog/entities';
import {hasPermission, type Permission} from '@/lib/catalog/permissions';

/**
 * Server-side authorization for staff APIs. Mutating requests must also be
 * same-origin (CSRF protection on top of SameSite=Lax session cookies).
 */
export async function requirePermission(
  request: Request,
  permission: Permission
): Promise<Models.User<Models.Preferences> | Response> {
  if (request.method !== 'GET' && request.method !== 'HEAD' && !sameOrigin(request)) {
    return apiError(403, 'cross_origin', 'Cross-origin requests are not allowed.');
  }
  const user = await requireUser(request);
  if (isUserResponse(user)) return user;
  if (!hasPermission(user.labels, permission)) {
    return apiError(403, 'forbidden', 'Your staff role does not allow this action.');
  }
  return user;
}

/** For server components: returns the user when they hold the permission. */
export async function getStaffUser(permission: Permission) {
  const user = await getCurrentUser();
  if (!user) return {user: null, allowed: false} as const;
  return {user, allowed: hasPermission(user.labels, permission)} as const;
}

export const CATALOG_CACHE_TAG = 'catalog';

/** Invalidates cached public catalog data after an admin mutation. */
export function revalidateCatalog() {
  try {
    revalidateTag(CATALOG_CACHE_TAG, 'max');
  } catch (error) {
    console.error('Unable to revalidate the catalog cache.', error);
  }
}

export function requestIdFor(request: Request): string {
  return request.headers.get('cf-ray') ??
    request.headers.get('x-request-id') ??
    ID.unique();
}

export function apiError(
  status: number,
  code: string,
  message: string,
  extra: Record<string, unknown> = {}
): Response {
  return Response.json({error: message, code, ...extra}, {status});
}

/** Maps Appwrite/configuration failures to safe, consistent API responses. */
export function handleBackendError(error: unknown, context: string): Response {
  if (error instanceof AppwriteConfigurationError) {
    return apiError(503, 'not_configured', 'The store backend is not configured.');
  }
  if (error instanceof AppwriteException) {
    if (error.code === 409) {
      return apiError(409, 'conflict', 'A record with the same unique value already exists.');
    }
    if (error.code === 404) {
      return apiError(404, 'not_found', 'The record was not found. If this is a new feature, run npm run appwrite:setup.');
    }
    if (error.code === 401) {
      return apiError(503, 'not_authorized', 'The Appwrite API key is missing a required scope.');
    }
    if (error.code === 400) {
      console.error(context, error.message);
      return apiError(400, 'schema_mismatch', 'The database rejected the record. Run npm run appwrite:setup to update the schema.');
    }
  }
  console.error(context, error instanceof Error ? error.message : error);
  return apiError(500, 'internal_error', 'Something went wrong. Please try again.');
}

export async function readJson<T>(request: Request): Promise<T | Response> {
  try {
    return await request.json() as T;
  } catch {
    return apiError(400, 'invalid_json', 'The request body must be valid JSON.');
  }
}

// Basic per-instance fixed-window limiter. It bounds abuse from a single
// client on one worker instance; it is not a global quota.
const buckets = new Map<string, {count: number; resetAt: number}>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [bucketKey, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(bucketKey);
    }
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, {count: 1, resetAt: now + windowMs});
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

export function clientKey(request: Request): string {
  return request.headers.get('cf-connecting-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'anonymous';
}

const AUDIT_DATA_LIMIT = 20000;

function serializeForAudit(value: unknown): string {
  if (value === undefined || value === null) return '';
  const json = JSON.stringify(value, (key, item) =>
    key === 'unsubscribeToken' || key.startsWith('$permissions') ? undefined : item
  );
  return json.length > AUDIT_DATA_LIMIT ? `${json.slice(0, AUDIT_DATA_LIMIT - 1)}…` : json;
}

type AuditEntry = {
  user: Models.User<Models.Preferences>;
  action: string;
  entityType: string;
  entityId: string;
  before?: unknown;
  after?: unknown;
  requestId?: string;
};

/**
 * Records an admin action after the response is sent, so audit writes never
 * delay the mutation. Outside a request scope it is written immediately.
 */
export async function writeAuditLog(entry: AuditEntry): Promise<void> {
  try {
    after(() => persistAuditLog(entry));
  } catch {
    await persistAuditLog(entry);
  }
}

async function persistAuditLog({user, action, entityType, entityId, before, after: afterData, requestId}: AuditEntry) {
  try {
    await createAdminDatabases().createDocument(
      appwriteConfig.databaseId,
      appwriteConfig.auditLogsCollectionId,
      ID.unique(),
      {
        actorId: user.$id,
        actorName: (user.name || user.email).slice(0, 160),
        action: action.slice(0, 40),
        entityType: entityType.slice(0, 40),
        entityId: entityId.slice(0, 36),
        beforeData: serializeForAudit(before),
        afterData: serializeForAudit(afterData),
        requestId: requestId?.slice(0, 64) ?? '',
        occurredAt: new Date().toISOString()
      }
    );
  } catch (error) {
    console.error('Unable to write an audit log entry.', error instanceof Error ? error.message : error);
  }
}

export type AnalyticsEventType = (typeof analyticsEventTypes)[number];

export type AnalyticsEventInput = {
  type: AnalyticsEventType;
  bookId?: string;
  editionId?: string;
  providerId?: string;
  providerLinkId?: string;
  entityId?: string;
  query?: string;
  resultCount?: number;
  referrerCategory?: 'direct' | 'search' | 'social' | 'internal' | 'other';
  consentState?: 'granted' | 'not-required' | 'unknown';
};

/**
 * Stores an anonymous analytics event. No IP address, user agent or
 * session identifier is stored. Errors are swallowed so analytics outages
 * never block navigation.
 */
export async function recordAnalyticsEvent(event: AnalyticsEventInput): Promise<void> {
  try {
    await createAdminDatabases().createDocument(
      appwriteConfig.databaseId,
      appwriteConfig.analyticsEventsCollectionId,
      ID.unique(),
      {
        type: event.type,
        bookId: event.bookId ?? '',
        editionId: event.editionId ?? '',
        providerId: event.providerId ?? '',
        providerLinkId: event.providerLinkId ?? '',
        entityId: event.entityId ?? '',
        query: event.query?.slice(0, 120) ?? '',
        resultCount: event.resultCount ?? null,
        referrerCategory: event.referrerCategory ?? null,
        consentState: event.consentState ?? 'unknown',
        occurredAt: new Date().toISOString()
      }
    );
  } catch (error) {
    console.error('Unable to record an analytics event.', error instanceof Error ? error.message : error);
  }
}

export function referrerCategory(request: Request): AnalyticsEventInput['referrerCategory'] {
  const referrer = request.headers.get('referer');
  if (!referrer) return 'direct';
  try {
    const host = new URL(referrer).hostname;
    if (host === new URL(request.url).hostname) return 'internal';
    if (/(google|bing|duckduckgo|yahoo|ecosia|baidu|yandex)\./.test(host)) return 'search';
    if (/(facebook|instagram|t\.co|twitter|x\.com|linkedin|pinterest|tiktok|youtube|reddit)/.test(host)) {
      return 'social';
    }
    return 'other';
  } catch {
    return 'other';
  }
}
