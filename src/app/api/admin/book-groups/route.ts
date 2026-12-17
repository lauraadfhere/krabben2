import {AppwriteException, ID, Query} from 'node-appwrite';
import {
  appwriteConfig,
  AppwriteConfigurationError,
  createAdminDatabases,
  isUserResponse,
  requireUser,
  sameOrigin
} from '@/lib/appwrite/server';
import type {BookGroupDocument} from '@/lib/store/types';
import {normalizeCloudinaryImageUrl} from '@/lib/store/types';
import {normalizeBundleVideoUrl, sanitizeBundleContent} from '@/lib/bundle-content';
import {loadBookStatuses} from '@/lib/catalog/admin';
import {requestIdFor, revalidateCatalog, writeAuditLog} from '@/lib/catalog/server';

export async function GET(request: Request) {
  const user = await requireUser(request, true);
  if (isUserResponse(user)) return user;

  try {
    const result = await createAdminDatabases().listDocuments<BookGroupDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.bookGroupsCollectionId,
      [Query.orderDesc('$createdAt'), Query.limit(100)]
    );
    return Response.json({groups: result.documents});
  } catch (error) {
    if (error instanceof AppwriteConfigurationError) {
      return Response.json({error: 'The Appwrite server API key is not configured.'}, {status: 503});
    }
    if (error instanceof AppwriteException && (error.code === 401 || error.code === 404)) {
      return Response.json({error: 'The book groups collection is not ready. Run npm run appwrite:setup.'}, {status: 503});
    }
    throw error;
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return Response.json({error: 'This request is not allowed.'}, {status: 403});
  }
  const user = await requireUser(request, true);
  if (isUserResponse(user)) return user;

  let input: {
    name?: unknown;
    kind?: unknown;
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

  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const description = typeof input.description === 'string' ? input.description.trim() : '';
  const contentHtml = input.contentHtml === undefined ? '' : sanitizeBundleContent(input.contentHtml);
  const coverUrl = normalizeCloudinaryImageUrl(input.coverUrl);
  const videoUrl = normalizeBundleVideoUrl(input.videoUrl);
  const bookIds = Array.isArray(input.bookIds)
    ? [...new Set(input.bookIds.filter((id): id is string =>
      typeof id === 'string' && /^[A-Za-z0-9_-]{1,36}$/.test(id)
    ))]
    : [];
  if (
    !name || name.length > 256 || !description || description.length > 2000 ||
    contentHtml === null || coverUrl === null || videoUrl === null ||
    (input.kind !== 'bundle' && input.kind !== 'series') ||
    (input.status !== 'draft' && input.status !== 'published') ||
    !Array.isArray(input.bookIds) || bookIds.length < 2 || bookIds.length > 30 ||
    bookIds.length !== input.bookIds.length
  ) {
    return Response.json({error: 'Check the group details and select between two and thirty books.'}, {status: 400});
  }

  try {
    const databases = createAdminDatabases();
    const books = await loadBookStatuses(databases, bookIds);
    if (!books) return Response.json({error: 'A selected book could not be found.'}, {status: 400});
    if (input.status === 'published' && books.some((book) => book.status !== 'published')) {
      return Response.json({error: 'Publish every book in the group before publishing the group.'}, {status: 400});
    }

    const group = await databases.createDocument<BookGroupDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.bookGroupsCollectionId,
      ID.unique(),
      {
        name,
        kind: input.kind,
        description,
        contentHtml,
        coverUrl,
        videoUrl,
        bookIds,
        status: input.status,
        createdBy: user.$id
      }
    );
    await writeAuditLog({
      user,
      action: `${input.kind}.create`,
      entityType: 'book-groups',
      entityId: group.$id,
      after: {name, status: input.status, bookIds},
      requestId: requestIdFor(request)
    });
    if (input.status === 'published') revalidateCatalog();
    return Response.json({group}, {status: 201});
  } catch (error) {
    if (error instanceof AppwriteConfigurationError) {
      return Response.json({error: 'The Appwrite server API key is not configured.'}, {status: 503});
    }
    if (error instanceof AppwriteException && error.code === 404) {
      return Response.json({error: 'A selected book could not be found.'}, {status: 400});
    }
    if (error instanceof AppwriteException && (error.code === 401 || error.code === 409)) {
      return Response.json({error: 'The book groups collection is not ready. Run npm run appwrite:setup.'}, {status: 503});
    }
    throw error;
  }
}
