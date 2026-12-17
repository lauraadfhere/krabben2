import {timingSafeEqual} from 'node:crypto';
import {createAdminDatabases} from '@/lib/appwrite/server';
import {
  checkProviderLinks,
  linksDueForCheck,
  publishScheduledProducts,
  pruneAnalyticsEvents
} from '@/lib/catalog/jobs';
import {apiError, handleBackendError} from '@/lib/catalog/server';

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 24) return false;
  const header = request.headers.get('authorization') ?? '';
  const provided = Buffer.from(header.replace(/^Bearer\s+/i, ''));
  const expected = Buffer.from(secret);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

/**
 * Scheduled maintenance, called by an external scheduler with
 * `Authorization: Bearer $CRON_SECRET`:
 * publishes due products, checks a small batch of provider links and
 * enforces analytics retention. Each task fails independently.
 */
export async function POST(request: Request) {
  if (!authorized(request)) return apiError(401, 'unauthorized', 'A valid job secret is required.');

  const databases = createAdminDatabases();
  const report: Record<string, unknown> = {startedAt: new Date().toISOString()};
  const tasks: Array<[string, () => Promise<unknown>]> = [
    ['scheduledPublishing', () => publishScheduledProducts(databases)],
    ['linkChecks', async () => (await checkProviderLinks(databases, await linksDueForCheck(databases, 15))).length],
    ['prunedEvents', () => pruneAnalyticsEvents(databases)]
  ];
  let failed = false;
  for (const [name, task] of tasks) {
    try {
      report[name] = await task();
    } catch (error) {
      failed = true;
      report[name] = {error: handleBackendError(error, `Scheduled job "${name}" failed.`).status};
    }
  }
  report.finishedAt = new Date().toISOString();
  return Response.json(report, {status: failed ? 207 : 200, headers: {'Cache-Control': 'no-store'}});
}
