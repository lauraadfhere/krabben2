import {AppwriteException} from 'node-appwrite';
import {
  appwriteConfig,
  AppwriteConfigurationError,
  createAdminDatabases
} from '@/lib/appwrite/server';
import {defaultSocialLinks, normalizeSocialUrl} from '@/lib/social-links';

const socialLinksDocumentId = 'social-links';

export async function GET() {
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
    if (error instanceof AppwriteConfigurationError ||
        error instanceof AppwriteException && error.code === 401) {
      return Response.json({error: 'Social links are not configured.'}, {status: 503});
    }
    throw error;
  }
}
