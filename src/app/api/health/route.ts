import {AppwriteConfigurationError, appwriteConfig, createAdminDatabases} from '@/lib/appwrite/server';

/** Liveness/readiness probe for uptime monitoring. Never exposes configuration values. */
export async function GET() {
  const startedAt = Date.now();
  const checks: Record<string, 'ok' | 'not_configured' | 'error'> = {};
  try {
    await createAdminDatabases().get(appwriteConfig.databaseId);
    checks.database = 'ok';
  } catch (error) {
    checks.database = error instanceof AppwriteConfigurationError ? 'not_configured' : 'error';
  }
  checks.email = process.env.OQUMAIL_API_KEY ? 'ok' : 'not_configured';
  checks.media = process.env.CLOUDINARY_URL ? 'ok' : 'not_configured';
  checks.scheduledJobs = process.env.CRON_SECRET ? 'ok' : 'not_configured';

  const healthy = checks.database === 'ok';
  return Response.json(
    {status: healthy ? 'ok' : 'degraded', checks, latencyMs: Date.now() - startedAt, time: new Date().toISOString()},
    {status: healthy ? 200 : 503, headers: {'Cache-Control': 'no-store'}}
  );
}
