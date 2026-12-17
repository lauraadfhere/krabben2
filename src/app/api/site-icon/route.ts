import {AppwriteException} from 'node-appwrite';
import {appwriteConfig, createAdminDatabases} from '@/lib/appwrite/server';
import {normalizeFaviconUrl} from '@/lib/favicon';

const settingsDocumentId = 'social-links';

function redirectTo(url: string, request: Request) {
  return new Response(null, {
    status: 302,
    headers: {
      Location: new URL(url, request.url).toString(),
      'Cache-Control': 'no-store'
    }
  });
}

export async function GET(request: Request) {
  try {
    const settings = await createAdminDatabases().getDocument(
      appwriteConfig.databaseId,
      appwriteConfig.siteSettingsCollectionId,
      settingsDocumentId
    );
    const faviconUrl = normalizeFaviconUrl(settings.faviconUrl);
    return redirectTo(faviconUrl ?? '/favicon-default.png', request);
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) {
      return redirectTo('/favicon-default.png', request);
    }
    throw error;
  }
}
