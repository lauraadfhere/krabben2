import {revalidateTag} from 'next/cache';
import {SITE_BRANDING_TAG} from '@/lib/site-branding';
import {AppwriteException} from 'node-appwrite';
import {
  appwriteConfig,
  createAdminDatabases,
  isUserResponse,
  requireUser,
  sameOrigin
} from '@/lib/appwrite/server';
import {normalizeFaviconUrl} from '@/lib/favicon';

const settingsDocumentId = 'social-links';

export async function GET(request: Request) {
  const user = await requireUser(request, true);
  if (isUserResponse(user)) return user;

  try {
    const settings = await createAdminDatabases().getDocument(
      appwriteConfig.databaseId,
      appwriteConfig.siteSettingsCollectionId,
      settingsDocumentId
    );
    const faviconUrl = settings.faviconUrl ?? '';
    const logoUrl = settings.logoUrl ?? '';
    if (faviconUrl && !normalizeFaviconUrl(faviconUrl)) {
      return Response.json({error: 'The saved favicon URL is invalid.'}, {status: 503});
    }
    if (logoUrl && !normalizeFaviconUrl(logoUrl)) {
      return Response.json({error: 'The saved brand logo URL is invalid.'}, {status: 503});
    }
    return Response.json({faviconUrl, logoUrl});
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) {
      return Response.json({faviconUrl: '', logoUrl: ''});
    }
    throw error;
  }
}

export async function PATCH(request: Request) {
  if (!sameOrigin(request)) {
    return Response.json({error: 'This request is not allowed.'}, {status: 403});
  }

  const user = await requireUser(request, true);
  if (isUserResponse(user)) return user;

  let body: unknown;
  try {
    body = await request.json() as unknown;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({error: 'The request body must be valid JSON.'}, {status: 400});
    }
    throw error;
  }

  if (!body || typeof body !== 'object' || !('faviconUrl' in body || 'logoUrl' in body)) {
    return Response.json({error: 'Provide an image URL or an empty value to restore the default.'}, {status: 400});
  }

  const updates: {faviconUrl?: string; logoUrl?: string} = {};
  if ('faviconUrl' in body) {
    const inputFaviconUrl = body.faviconUrl;
    const faviconUrl = inputFaviconUrl === '' ? '' : normalizeFaviconUrl(inputFaviconUrl);
    if (faviconUrl === null) {
      return Response.json(
        {error: 'Upload a favicon image from the Krabben media library first.'},
        {status: 400}
      );
    }
    updates.faviconUrl = faviconUrl;
  }
  if ('logoUrl' in body) {
    const inputLogoUrl = body.logoUrl;
    const logoUrl = inputLogoUrl === '' ? '' : normalizeFaviconUrl(inputLogoUrl);
    if (logoUrl === null) {
      return Response.json(
        {error: 'Upload a brand logo image to the Krabben media library first.'},
        {status: 400}
      );
    }
    updates.logoUrl = logoUrl;
  }

  const databases = createAdminDatabases();
  try {
    const settings = await databases.updateDocument(
      appwriteConfig.databaseId,
      appwriteConfig.siteSettingsCollectionId,
      settingsDocumentId,
      updates
    );
    revalidateTag(SITE_BRANDING_TAG, 'max');
    return Response.json({
      faviconUrl: settings.faviconUrl ?? '',
      logoUrl: settings.logoUrl ?? ''
    });
  } catch (error) {
    if (!(error instanceof AppwriteException && error.code === 404)) {
      if (error instanceof AppwriteException && error.code === 400) {
        return Response.json(
          {error: 'Site settings are not ready. Run npm run appwrite:setup and try again.'},
          {status: 503}
        );
      }
      throw error;
    }

    try {
      const settings = await databases.createDocument(
        appwriteConfig.databaseId,
        appwriteConfig.siteSettingsCollectionId,
        settingsDocumentId,
        {youtubeUrl: '#', linkedinUrl: '#', faviconUrl: '', logoUrl: '', ...updates}
      );
      revalidateTag(SITE_BRANDING_TAG, 'max');
      return Response.json({
        faviconUrl: settings.faviconUrl ?? '',
        logoUrl: settings.logoUrl ?? ''
      });
    } catch (createError) {
      if (createError instanceof AppwriteException && createError.code === 400) {
        return Response.json(
          {error: 'Site settings are not ready. Run npm run appwrite:setup and try again.'},
          {status: 503}
        );
      }
      throw createError;
    }
  }
}
