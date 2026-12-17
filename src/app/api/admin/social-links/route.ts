import {AppwriteException} from 'node-appwrite';
import {
  appwriteConfig,
  createAdminDatabases,
  isUserResponse,
  requireUser,
  sameOrigin
} from '@/lib/appwrite/server';
import {defaultSocialLinks, normalizeSocialUrl} from '@/lib/social-links';

const socialLinksDocumentId = 'social-links';

export async function GET(request: Request) {
  const user = await requireUser(request, true);
  if (isUserResponse(user)) return user;

  try {
    const settings = await createAdminDatabases().getDocument(
      appwriteConfig.databaseId,
      appwriteConfig.siteSettingsCollectionId,
      socialLinksDocumentId
    );
    return Response.json({
      youtubeUrl: normalizeSocialUrl(settings.youtubeUrl, 'youtube') ?? '#',
      linkedinUrl: normalizeSocialUrl(settings.linkedinUrl, 'linkedin') ?? '#'
    });
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) {
      return Response.json(defaultSocialLinks);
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

  let input: {youtubeUrl?: unknown; linkedinUrl?: unknown};
  try {
    input = await request.json() as {youtubeUrl?: unknown; linkedinUrl?: unknown};
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({error: 'The request body must be valid JSON.'}, {status: 400});
    }
    throw error;
  }

  const youtubeUrl = normalizeSocialUrl(input.youtubeUrl, 'youtube');
  const linkedinUrl = normalizeSocialUrl(input.linkedinUrl, 'linkedin');
  if (youtubeUrl === null || linkedinUrl === null) {
    return Response.json(
      {error: 'Use a YouTube URL and a LinkedIn URL, or # to leave a link unset.'},
      {status: 400}
    );
  }

  const databases = createAdminDatabases();
  try {
    const settings = await databases.updateDocument(
      appwriteConfig.databaseId,
      appwriteConfig.siteSettingsCollectionId,
      socialLinksDocumentId,
      {youtubeUrl, linkedinUrl}
    );
    return Response.json({
      youtubeUrl: normalizeSocialUrl(settings.youtubeUrl, 'youtube') ?? '#',
      linkedinUrl: normalizeSocialUrl(settings.linkedinUrl, 'linkedin') ?? '#'
    });
  } catch (error) {
    if (!(error instanceof AppwriteException && error.code === 404)) throw error;
    const settings = await databases.createDocument(
      appwriteConfig.databaseId,
      appwriteConfig.siteSettingsCollectionId,
      socialLinksDocumentId,
      {youtubeUrl, linkedinUrl}
    );
    return Response.json({
      youtubeUrl: normalizeSocialUrl(settings.youtubeUrl, 'youtube') ?? '#',
      linkedinUrl: normalizeSocialUrl(settings.linkedinUrl, 'linkedin') ?? '#'
    });
  }
}
