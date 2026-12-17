import {randomBytes} from 'node:crypto';
import {after} from 'next/server';
import {ID, Query} from 'node-appwrite';
import {routing} from '@/i18n/routing';
import {appwriteConfig, createAdminDatabases, sameOrigin} from '@/lib/appwrite/server';
import {entityCollectionId} from '@/lib/catalog/admin';
import {
  apiError,
  clientKey,
  handleBackendError,
  rateLimit,
  readJson,
  recordAnalyticsEvent
} from '@/lib/catalog/server';
import {sendNewsletterConfirmationEmail} from '@/lib/email/oqumail';

/**
 * Newsletter signup with explicit consent. The response never reveals
 * whether an address was already subscribed.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return apiError(403, 'cross_origin', 'Cross-origin requests are not allowed.');
  if (!rateLimit(`newsletter:${clientKey(request)}`, 5, 10 * 60_000)) {
    return apiError(429, 'rate_limited', 'Too many attempts. Please try again later.');
  }
  const input = await readJson<{email?: unknown; consent?: unknown; locale?: unknown; source?: unknown; website?: unknown}>(request);
  if (input instanceof Response) return input;
  // Honeypot field: real visitors never fill it in.
  if (typeof input.website === 'string' && input.website) return Response.json({ok: true});

  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  if (email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return apiError(400, 'invalid_email', 'Enter a valid email address.');
  }
  if (input.consent !== true) return apiError(400, 'consent_required', 'Please confirm that you want to receive emails.');
  const locale = typeof input.locale === 'string' && (routing.locales as readonly string[]).includes(input.locale)
    ? input.locale
    : routing.defaultLocale;
  const source = typeof input.source === 'string' ? input.source.replace(/[^a-z0-9-]/gi, '').slice(0, 60) : 'site';

  try {
    const databases = createAdminDatabases();
    const collectionId = entityCollectionId('newsletter-subscribers');
    const existing = await databases.listDocuments(appwriteConfig.databaseId, collectionId, [
      Query.equal('email', [email]),
      Query.limit(1)
    ]);
    const current = existing.documents[0];
    if (current?.status === 'subscribed') return Response.json({ok: true});

    const unsubscribeToken = randomBytes(32).toString('hex');
    const data = {
      email,
      status: 'subscribed',
      locale,
      source,
      consentAt: new Date().toISOString(),
      unsubscribedAt: null,
      unsubscribeToken
    };
    if (current) await databases.updateDocument(appwriteConfig.databaseId, collectionId, current.$id, data);
    else await databases.createDocument(appwriteConfig.databaseId, collectionId, ID.unique(), data);

    after(async () => {
      await sendNewsletterConfirmationEmail({email, locale, unsubscribeToken});
      await recordAnalyticsEvent({type: 'newsletter_signup', consentState: 'granted'});
    });
    return Response.json({ok: true});
  } catch (error) {
    return handleBackendError(error, 'Unable to save a newsletter signup.');
  }
}
