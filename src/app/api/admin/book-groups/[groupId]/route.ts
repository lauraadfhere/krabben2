import {AppwriteException} from 'node-appwrite';
import {
  appwriteConfig,
  AppwriteConfigurationError,
  createAdminDatabases,
  isUserResponse,
  requireUser,
  sameOrigin
} from '@/lib/appwrite/server';
import {normalizeCloudinaryImageUrl, type BookGroupDocument} from '@/lib/store/types';
import {normalizeBundleVideoUrl, sanitizeBundleContent} from '@/lib/bundle-content';
import {loadBookStatuses} from '@/lib/catalog/admin';
import {requestIdFor, revalidateCatalog, writeAuditLog} from '@/lib/catalog/server';

type Params = {params: Promise<{groupId: string}>};

export async function PATCH(request: Request, {params}: Params) {
  if (!sameOrigin(request)) {
    return Response.json({error: 'This request is not allowed.'}, {status: 403});
  }
  const user = await requireUser(request, true);
  if (isUserResponse(user)) return user;

  const {groupId} = await params;
  let input: {
    name?: unknown;
    description?: unknown;
    contentHtml?: unknown;
    coverUrl?: unknown;
    videoUrl?: unknown;
    bookIds?: unknown;
    status?: unknown;
  };
  try {
    input = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({error: 'The request body must be valid JSON.'}, {status: 400});
    }
    throw error;
  }

  const updates: {
    name?: string;
    description?: string;
    contentHtml?: string;
    coverUrl?: string;
    videoUrl?: string;
    bookIds?: string[];
    status?: 'draft' | 'published';
  } = {};
  if (input.name !== undefined) {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    if (!name || name.length > 256) {
      return Response.json({error: 'Enter a bundle title up to 256 characters.'}, {status: 400});
    }
    updates.name = name;
  }
  if (input.description !== undefined) {
    const description = typeof input.description === 'string' ? input.description.trim() : '';
    if (!description || description.length > 2000) {
      return Response.json({error: 'Enter a short summary up to 2,000 characters.'}, {status: 400});
    }
    updates.description = description;
  }
  if (input.contentHtml !== undefined) {
    const contentHtml = sanitizeBundleContent(input.contentHtml);
    if (contentHtml === null) {
      return Response.json({error: 'Bundle content must be under 16,384 characters.'}, {status: 400});
    }
    updates.contentHtml = contentHtml;
  }
  if (input.coverUrl !== undefined) {
    const coverUrl = normalizeCloudinaryImageUrl(input.coverUrl);
    if (coverUrl === null) {
      return Response.json({error: 'Upload a valid bundle cover image first.'}, {status: 400});
    }
    updates.coverUrl = coverUrl;
  }
  if (input.videoUrl !== undefined) {
    const videoUrl = normalizeBundleVideoUrl(input.videoUrl);
    if (videoUrl === null) {
      return Response.json({error: 'Use a secure Cloudinary, YouTube, or Vimeo video URL.'}, {status: 400});
    }
    updates.videoUrl = videoUrl;
  }
  if (input.bookIds !== undefined) {
    if (!Array.isArray(input.bookIds)) {
      return Response.json({error: 'Select between two and thirty books.'}, {status: 400});
    }
    const bookIds = [...new Set(input.bookIds.filter((id): id is string =>
      typeof id === 'string' && /^[A-Za-z0-9_-]{1,36}$/.test(id)
    ))];
    if (bookIds.length < 2 || bookIds.length > 30 || bookIds.length !== input.bookIds.length) {
      return Response.json({error: 'Select between two and thirty valid books.'}, {status: 400});
    }
    updates.bookIds = bookIds;
  }
  if (input.status !== undefined) {
    if (input.status !== 'draft' && input.status !== 'published') {
      return Response.json({error: 'Select a valid publishing status.'}, {status: 400});
    }
    updates.status = input.status;
  }
  if (Object.keys(updates).length === 0) {
    return Response.json({error: 'Supply at least one bundle update.'}, {status: 400});
  }

  try {
    const databases = createAdminDatabases();
    const current = await databases.getDocument<BookGroupDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.bookGroupsCollectionId,
      groupId
    );
    if (current.kind !== 'bundle') {
      return Response.json({error: 'This editor only manages bundles.'}, {status: 404});
    }
    const bookIds = updates.bookIds ?? current.bookIds;
    const status = updates.status ?? current.status;
    const books = await loadBookStatuses(databases, bookIds);
    if (!books) return Response.json({error: 'The bundle or one of its books could not be found.'}, {status: 404});
    if (status === 'published' && books.some((book) => book.status !== 'published')) {
      return Response.json({error: 'Publish every book in the bundle before publishing the bundle.'}, {status: 400});
    }
    const group = await databases.updateDocument<BookGroupDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.bookGroupsCollectionId,
      groupId,
      updates
    );
    await writeAuditLog({
      user,
      action: 'bundle.update',
      entityType: 'book-groups',
      entityId: groupId,
      before: {status: current.status, bookIds: current.bookIds},
      after: updates,
      requestId: requestIdFor(request)
    });
    revalidateCatalog();
    return Response.json({group});
  } catch (error) {
    if (error instanceof AppwriteConfigurationError) {
      return Response.json({error: 'The Appwrite server API key is not configured.'}, {status: 503});
    }
    if (error instanceof AppwriteException && error.code === 404) {
      return Response.json({error: 'The bundle or one of its books could not be found.'}, {status: 404});
    }
    if (error instanceof AppwriteException && error.code === 400) {
      return Response.json({error: 'The bundle collection is not ready. Run npm run appwrite:setup.'}, {status: 503});
    }
    throw error;
  }
}
