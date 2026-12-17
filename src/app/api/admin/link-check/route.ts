import {Query, type Models} from 'node-appwrite';
import {createAdminDatabases} from '@/lib/appwrite/server';
import {entityCollectionId, listAllOrEmpty} from '@/lib/catalog/admin';
import {checkProviderLinks, linksDueForCheck} from '@/lib/catalog/jobs';
import {
  apiError,
  clientKey,
  handleBackendError,
  rateLimit,
  readJson,
  requestIdFor,
  requirePermission,
  writeAuditLog
} from '@/lib/catalog/server';
import {isDocumentId} from '@/lib/catalog/validation';

/** Manually checks specific links (or the 10 least recently checked). */
export async function POST(request: Request) {
  const user = await requirePermission(request, 'catalog:write');
  if (user instanceof Response) return user;
  if (!rateLimit(`link-check:${clientKey(request)}`, 6, 60_000)) {
    return apiError(429, 'rate_limited', 'Please wait a minute before checking more links.');
  }
  const input = await readJson<{linkIds?: unknown}>(request);
  if (input instanceof Response) return input;
  const ids = Array.isArray(input.linkIds) ? input.linkIds.filter(isDocumentId).slice(0, 10) : [];

  try {
    const databases = createAdminDatabases();
    const links = ids.length > 0
      ? await listAllOrEmpty<Models.Document & Record<string, unknown>>(
        databases, entityCollectionId('provider-links'), [Query.equal('$id', ids)], 10
      )
      : await linksDueForCheck(databases, 10);
    const results = await checkProviderLinks(databases, links);
    await writeAuditLog({
      user, action: 'links.check', entityType: 'provider-links', entityId: 'batch',
      after: results, requestId: requestIdFor(request)
    });
    return Response.json({results});
  } catch (error) {
    return handleBackendError(error, 'Unable to check provider links.');
  }
}
