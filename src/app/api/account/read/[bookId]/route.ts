import {AppwriteException, Query} from 'node-appwrite';
import {requireEmailVerified} from '@/lib/auth/email-verification-guard';
import {
  appwriteConfig,
  createAdminDatabases,
  createAdminStorage,
  isUserResponse,
  requireUser
} from '@/lib/appwrite/server';
import type {BookDocument, OrderDocument} from '@/lib/store/types';

const readEligibleStatuses = ['paid', 'processing', 'shipped', 'fulfilled'];

// Streams the ebook file for the in-browser reader. Same purchase check as
// the download endpoint; served inline rather than as an attachment.
export async function GET(
  request: Request,
  {params}: {params: Promise<{bookId: string}>}
) {
  const user = await requireUser(request);
  if (isUserResponse(user)) return user;
  const verificationBlock = requireEmailVerified(user);
  if (verificationBlock) return verificationBlock;

  const {bookId} = await params;
  const databases = createAdminDatabases();
  const paidOrders = await databases.listDocuments<OrderDocument>(
    appwriteConfig.databaseId,
    appwriteConfig.ordersCollectionId,
    [
      Query.equal('customerId', [user.$id]),
      Query.equal('status', readEligibleStatuses),
      Query.limit(100)
    ]
  );
  if (paidOrders.documents.length === 0) {
    return Response.json({error: 'A completed purchase is required to read this book.'}, {status: 403});
  }

  const orderItems = await databases.listDocuments(
    appwriteConfig.databaseId,
    appwriteConfig.orderItemsCollectionId,
    [
      Query.equal('bookId', [bookId]),
      Query.equal('orderId', paidOrders.documents.map((order) => order.$id)),
      Query.limit(1)
    ]
  );
  if (orderItems.documents.length === 0) {
    return Response.json({error: 'This book is not available in your orders.'}, {status: 403});
  }

  const book = await databases.getDocument<BookDocument>(
    appwriteConfig.databaseId,
    appwriteConfig.booksCollectionId,
    bookId
  );
  if (book.format !== 'ebook' || !book.ebookFileId) {
    return Response.json({error: 'The ebook file is not available.'}, {status: 404});
  }

  try {
    const storage = createAdminStorage();
    const storedFile = await storage.getFile(appwriteConfig.ebookFilesBucketId, book.ebookFileId);
    if (!storedFile.name.toLowerCase().endsWith('.epub')) {
      return Response.json({error: 'The online reader supports EPUB files only.'}, {status: 415});
    }
    const content = await storage.getFileDownload(
      appwriteConfig.ebookFilesBucketId,
      book.ebookFileId
    );
    return new Response(content, {
      headers: {
        'Content-Type': 'application/epub+zip',
        'Content-Disposition': `inline; filename="${encodeURIComponent(storedFile.name)}"`,
        'Cache-Control': 'private, no-store'
      }
    });
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) {
      return Response.json({error: 'The ebook file was not found.'}, {status: 404});
    }
    throw error;
  }
}
