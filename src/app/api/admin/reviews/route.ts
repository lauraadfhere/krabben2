import {AppwriteException, Query} from 'node-appwrite';
import {
  appwriteConfig,
  AppwriteConfigurationError,
  createAdminDatabases,
  isUserResponse,
  requireUser,
  sameOrigin
} from '@/lib/appwrite/server';
import type {BookReviewDocument} from '@/lib/store/types';
import {requestIdFor, revalidateCatalog, writeAuditLog} from '@/lib/catalog/server';

export async function GET(request: Request) {
  const user = await requireUser(request, true);
  if (isUserResponse(user)) return user;

  try {
    const result = await createAdminDatabases().listDocuments<BookReviewDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.bookReviewsCollectionId,
      [Query.orderDesc('$createdAt'), Query.limit(100)]
    );
    return Response.json({reviews: result.documents});
  } catch (error) {
    if (error instanceof AppwriteConfigurationError) {
      return Response.json({error: 'The Appwrite server API key is not configured.'}, {status: 503});
    }
    if (error instanceof AppwriteException && (error.code === 401 || error.code === 404)) {
      return Response.json({error: 'The reviews collection is not ready. Run npm run appwrite:setup.'}, {status: 503});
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

  let input: {reviewId?: unknown; status?: unknown};
  try {
    input = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({error: 'The request body must be valid JSON.'}, {status: 400});
    }
    throw error;
  }

  if (
    typeof input.reviewId !== 'string' || !/^[A-Za-z0-9_-]{1,36}$/.test(input.reviewId) ||
    (input.status !== 'approved' && input.status !== 'rejected')
  ) {
    return Response.json({error: 'Select a valid review and moderation status.'}, {status: 400});
  }

  try {
    const databases = createAdminDatabases();
    const current = await databases.getDocument<BookReviewDocument>(
      appwriteConfig.databaseId, appwriteConfig.bookReviewsCollectionId, input.reviewId
    );
    const review = await databases.updateDocument<BookReviewDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.bookReviewsCollectionId,
      input.reviewId,
      {status: input.status}
    );
    await writeAuditLog({
      user,
      action: `review.${input.status}`,
      entityType: 'book-reviews',
      entityId: input.reviewId,
      before: {status: current.status},
      after: {status: input.status, bookId: current.bookId},
      requestId: requestIdFor(request)
    });
    // Approved ratings feed the star summaries shown on product cards.
    revalidateCatalog();
    return Response.json({review});
  } catch (error) {
    if (error instanceof AppwriteConfigurationError) {
      return Response.json({error: 'The Appwrite server API key is not configured.'}, {status: 503});
    }
    if (error instanceof AppwriteException && error.code === 404) {
      return Response.json({error: 'Review not found.'}, {status: 404});
    }
    throw error;
  }
}
