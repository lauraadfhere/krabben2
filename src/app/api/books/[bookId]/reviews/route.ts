import {AppwriteException, ID, Query} from 'node-appwrite';
import {
  appwriteConfig,
  AppwriteConfigurationError,
  createAdminDatabases,
  getCurrentUser,
  sameOrigin
} from '@/lib/appwrite/server';
import type {BookDocument, BookReviewDocument} from '@/lib/store/types';

type RouteParams = {params: Promise<{bookId: string}>};

function isValidBookId(bookId: string) {
  return /^[A-Za-z0-9_-]{1,36}$/.test(bookId);
}

function getGuestReviewId(request: Request) {
  const cookie = request.headers.get('cookie')?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('krabben_review_id='));
  const value = cookie?.slice('krabben_review_id='.length);
  return value && /^[A-Za-z0-9._-]{1,36}$/.test(value) ? value : null;
}

export async function GET(_request: Request, {params}: RouteParams) {
  const {bookId} = await params;
  if (!isValidBookId(bookId)) {
    return Response.json({error: 'Invalid book identifier.'}, {status: 400});
  }

  try {
    const result = await createAdminDatabases().listDocuments<BookReviewDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.bookReviewsCollectionId,
      [
        Query.equal('bookId', [bookId]),
        Query.equal('status', ['approved']),
        Query.orderDesc('$createdAt'),
        Query.limit(100)
      ]
    );
    const reviews = result.documents.map((review) => ({
      $id: review.$id,
      $createdAt: review.$createdAt,
      customerName: review.customerName,
      rating: review.rating,
      title: review.title,
      body: review.body
    }));
    return Response.json({reviews});
  } catch (error) {
    if (error instanceof AppwriteConfigurationError ||
        error instanceof AppwriteException && (error.code === 401 || error.code === 404)) {
      return Response.json({error: 'Reviews are not available right now.'}, {status: 503});
    }
    throw error;
  }
}

export async function POST(request: Request, {params}: RouteParams) {
  if (!sameOrigin(request)) {
    return Response.json({error: 'This request is not allowed.'}, {status: 403});
  }

  const user = await getCurrentUser();

  const {bookId} = await params;
  if (!isValidBookId(bookId)) {
    return Response.json({error: 'Invalid book identifier.'}, {status: 400});
  }

  let input: {rating?: unknown; name?: unknown; title?: unknown; body?: unknown};
  try {
    input = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({error: 'The request body must be valid JSON.'}, {status: 400});
    }
    throw error;
  }

  const rating = Number(input.rating);
  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const body = typeof input.body === 'string' ? input.body.trim() : '';
  if (
    !Number.isInteger(rating) || rating < 1 || rating > 5 ||
    name.length > 128 || title.length > 120 || body.length < 10 || body.length > 3000
  ) {
    return Response.json({error: 'Check the review rating and text.'}, {status: 400});
  }

  const guestId = user ? null : getGuestReviewId(request);
  const customerId = user?.$id ?? guestId ?? ID.unique();
  try {
    const databases = createAdminDatabases();
    const book = await databases.getDocument<BookDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.booksCollectionId,
      bookId
    );
    if (book.status !== 'published') {
      return Response.json({error: 'This book is not available for review.'}, {status: 404});
    }

    const existing = await databases.listDocuments<BookReviewDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.bookReviewsCollectionId,
      [
        Query.equal('bookId', [bookId]),
        Query.equal('customerId', [customerId]),
        Query.limit(1)
      ]
    );
    if (existing.total > 0) {
      return Response.json({error: 'You have already reviewed this book.'}, {status: 409});
    }

    const review = await databases.createDocument<BookReviewDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.bookReviewsCollectionId,
      ID.unique(),
      {
        bookId,
        customerId,
        customerName: name || user?.name.trim().slice(0, 128) || 'Reader',
        rating,
        title,
        body,
        status: 'pending'
      }
    );
    const response = Response.json({reviewId: review.$id, status: review.status}, {status: 201});
    if (!user && !guestId) {
      const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
      response.headers.append(
        'Set-Cookie',
        `krabben_review_id=${encodeURIComponent(customerId)}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secure}`
      );
    }
    return response;
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) {
      return Response.json({error: 'This book was not found.'}, {status: 404});
    }
    if (error instanceof AppwriteException && error.code === 409) {
      return Response.json({error: 'You have already reviewed this book.'}, {status: 409});
    }
    if (error instanceof AppwriteConfigurationError ||
        error instanceof AppwriteException && error.code === 401) {
      return Response.json({error: 'Review submission is not configured.'}, {status: 503});
    }
    throw error;
  }
}
