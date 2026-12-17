import {Query} from 'node-appwrite';
import {routing} from '@/i18n/routing';
import {appwriteConfig, createAdminDatabases} from '@/lib/appwrite/server';
import {entityCollectionId} from '@/lib/catalog/admin';

/** One-click unsubscribe from the link in every newsletter email. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get('token') ?? '';
  const requested = url.searchParams.get('l') ?? '';
  const locale = (routing.locales as readonly string[]).includes(requested) ? requested : routing.defaultLocale;
  let result = 'invalid';

  if (/^[a-f0-9]{64}$/.test(token)) {
    try {
      const databases = createAdminDatabases();
      const collectionId = entityCollectionId('newsletter-subscribers');
      const found = await databases.listDocuments(appwriteConfig.databaseId, collectionId, [
        Query.equal('unsubscribeToken', [token]),
        Query.limit(1)
      ]);
      const subscriber = found.documents[0];
      if (subscriber) {
        if (subscriber.status !== 'unsubscribed') {
          await databases.updateDocument(appwriteConfig.databaseId, collectionId, subscriber.$id, {
            status: 'unsubscribed',
            unsubscribedAt: new Date().toISOString()
          });
        }
        result = 'done';
      }
    } catch (error) {
      console.error('Unable to process a newsletter unsubscribe.', error instanceof Error ? error.message : error);
      result = 'error';
    }
  }

  return new Response(null, {
    status: 303,
    headers: {
      Location: new URL(`/${locale}/newsletter?status=${result}`, request.url).toString(),
      'Cache-Control': 'no-store'
    }
  });
}

/** RFC 8058 one-click unsubscribe (mail clients POST to the same URL). */
export const POST = GET;
