import {AppwriteException, Query} from 'node-appwrite';
import {
  appwriteConfig,
  AppwriteConfigurationError,
  createAdminDatabases,
  isUserResponse,
  requireUser
} from '@/lib/appwrite/server';
import {
  normalizeBookVideoUrl,
  normalizeCloudinaryImageUrl,
  normalizeGalleryFileIds,
  normalizeRetailerLinks
} from '@/lib/store/types';
import type {BookDocument, BookStatus} from '@/lib/store/types';
import {requestIdFor, revalidateCatalog, writeAuditLog} from '@/lib/catalog/server';
import {deleteBookChildren} from '@/lib/catalog/admin';
import {sanitizeRichContent} from '@/lib/rich-content';

type Params = {params: Promise<{bookId: string}>};

export async function PATCH(request: Request, {params}: Params) {
  const user = await requireUser(request, true);
  if (isUserResponse(user)) return user;

  const {bookId} = await params;
  let input: {
    title?: unknown;
    author?: unknown;
    format?: unknown;
    description?: unknown;
    richDescriptionHtml?: unknown;
    aPlusHtml?: unknown;
    isbn?: unknown;
    pageCount?: unknown;
    videoUrl?: unknown;
    categories?: unknown;
    coverFileId?: unknown;
    coverUrl?: unknown;
    status?: unknown;
    stockQuantity?: unknown;
    priceMinor?: unknown;
    retailerLinks?: unknown;
    galleryFileIds?: unknown;
    ebookFileId?: unknown;
    featured?: unknown;
    language?: unknown;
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
    title?: string;
    author?: string;
    format?: 'ebook' | 'paperback';
    description?: string;
    richDescriptionHtml?: string;
    aPlusHtml?: string;
    isbn?: string;
    pageCount?: number;
    videoUrl?: string;
    categories?: string[];
    coverFileId?: string;
    coverUrl?: string;
    status?: BookStatus;
    stockQuantity?: number;
    priceMinor?: number;
    retailerLinks?: string[];
    galleryFileIds?: string[];
    ebookFileId?: string;
    featured?: boolean;
    language?: string;
  } = {};
  if (input.title !== undefined) {
    const title = typeof input.title === 'string' ? input.title.trim() : '';
    if (!title || title.length > 256) {
      return Response.json({error: 'Enter a book title up to 256 characters.'}, {status: 400});
    }
    updates.title = title;
  }
  if (input.author !== undefined) {
    const author = typeof input.author === 'string' ? input.author.trim() : '';
    if (!author || author.length > 160) {
      return Response.json({error: 'Enter an author up to 160 characters.'}, {status: 400});
    }
    updates.author = author;
  }
  if (input.format !== undefined) {
    if (input.format !== 'ebook' && input.format !== 'paperback') {
      return Response.json({error: 'Select a valid book format.'}, {status: 400});
    }
    updates.format = input.format;
  }
  if (input.description !== undefined) {
    const description = typeof input.description === 'string' ? input.description.trim() : '';
    if (!description || description.length > 4000) {
      return Response.json({error: 'Enter a description up to 4,000 characters.'}, {status: 400});
    }
    updates.description = description;
  }
  if (input.richDescriptionHtml !== undefined) {
    const richDescriptionHtml = sanitizeRichContent(input.richDescriptionHtml);
    if (richDescriptionHtml === null) {
      return Response.json({error: 'Rich book content must be under 16,384 characters.'}, {status: 400});
    }
    updates.richDescriptionHtml = richDescriptionHtml;
  }
  if (input.aPlusHtml !== undefined) {
    const aPlusHtml = sanitizeRichContent(input.aPlusHtml);
    if (aPlusHtml === null) {
      return Response.json({error: 'A+ content must be under 16,384 characters.'}, {status: 400});
    }
    updates.aPlusHtml = aPlusHtml;
  }
  if (input.isbn !== undefined) {
    const isbn = typeof input.isbn === 'string' ? input.isbn.trim() : '';
    if (isbn.length > 20) {
      return Response.json({error: 'ISBN must be 20 characters or fewer.'}, {status: 400});
    }
    updates.isbn = isbn;
  }
  if (input.pageCount !== undefined && input.pageCount !== '') {
    const pageCount = Number(input.pageCount);
    if (!Number.isSafeInteger(pageCount) || pageCount < 1 || pageCount > 1_000_000) {
      return Response.json({error: 'Page count must be a whole number between 1 and 1,000,000.'}, {status: 400});
    }
    updates.pageCount = pageCount;
  }
  if (input.videoUrl !== undefined) {
    const videoUrl = normalizeBookVideoUrl(input.videoUrl);
    if (videoUrl === null) {
      return Response.json(
        {error: 'Enter a secure direct video link ending in .mp4, .webm, .ogv, or .ogg.'},
        {status: 400}
      );
    }
    updates.videoUrl = videoUrl;
  }
  if (input.categories !== undefined) {
    if (typeof input.categories !== 'string') {
      return Response.json({error: 'Enter book categories as comma-separated text.'}, {status: 400});
    }
    const categories = input.categories
      .split(',')
      .map((category) => category.trim())
      .filter(Boolean);
    if (categories.length > 12 || categories.some((category) => category.length > 80)) {
      return Response.json({error: 'Add up to 12 categories, each no longer than 80 characters.'}, {status: 400});
    }
    updates.categories = categories;
  }
  if (input.coverFileId !== undefined) {
    if (
      typeof input.coverFileId !== 'string' ||
      input.coverFileId.length > 36 ||
      input.coverFileId && !/^[a-zA-Z0-9._-]{1,36}$/.test(input.coverFileId)
    ) {
      return Response.json({error: 'Select a valid collection cover image.'}, {status: 400});
    }
    updates.coverFileId = input.coverFileId;
  }
  if (input.coverUrl !== undefined) {
    const coverUrl = normalizeCloudinaryImageUrl(input.coverUrl);
    if (coverUrl === null) {
      return Response.json({error: 'Select a valid Cloudinary cover image.'}, {status: 400});
    }
    updates.coverUrl = coverUrl;
    if (coverUrl) updates.coverFileId = '';
  }
  if (input.status !== undefined) {
    if (input.status !== 'draft' && input.status !== 'published') {
      return Response.json({error: 'Select a valid publishing status.'}, {status: 400});
    }
    updates.status = input.status;
  }
  if (input.stockQuantity !== undefined) {
    const stockQuantity = Number(input.stockQuantity);
    if (!Number.isSafeInteger(stockQuantity) || stockQuantity < 0) {
      return Response.json({error: 'Stock must be a non-negative whole number.'}, {status: 400});
    }
    updates.stockQuantity = stockQuantity;
  }
  if (input.priceMinor !== undefined) {
    const priceMinor = Number(input.priceMinor);
    if (!Number.isSafeInteger(priceMinor) || priceMinor < 0) {
      return Response.json({error: 'Price must be a non-negative amount in cents.'}, {status: 400});
    }
    updates.priceMinor = priceMinor;
  }
  if (input.retailerLinks !== undefined) {
    const retailerLinks = normalizeRetailerLinks(input.retailerLinks);
    if (retailerLinks === null) {
      return Response.json(
        {error: 'Enter up to eight retailer options with a label and valid HTTPS URL.'},
        {status: 400}
      );
    }
    updates.retailerLinks = retailerLinks;
  }
  if (input.galleryFileIds !== undefined) {
    const galleryFileIds = normalizeGalleryFileIds(input.galleryFileIds);
    if (galleryFileIds === null) {
      return Response.json({error: 'Add up to eight unique gallery images.'}, {status: 400});
    }
    updates.galleryFileIds = galleryFileIds;
  }
  if (input.ebookFileId !== undefined) {
    if (
      typeof input.ebookFileId !== 'string' ||
      input.ebookFileId.length > 36 ||
      !/^[a-zA-Z0-9._-]{1,36}$/.test(input.ebookFileId)
    ) {
      return Response.json({error: 'Select a valid PDF or EPUB file.'}, {status: 400});
    }
    updates.ebookFileId = input.ebookFileId;
  }
  if (input.featured !== undefined) {
    if (typeof input.featured !== 'boolean') {
      return Response.json({error: 'Select a valid featured setting.'}, {status: 400});
    }
    updates.featured = input.featured;
  }
  if (input.language !== undefined) {
    const language = typeof input.language === 'string' ? input.language.trim() : '';
    if (!language || language.length > 16) {
      return Response.json({error: 'Enter a language code up to 16 characters.'}, {status: 400});
    }
    updates.language = language;
  }
  if (Object.keys(updates).length === 0) {
    return Response.json({error: 'Supply a supported book update.'}, {status: 400});
  }

  try {
    const databases = createAdminDatabases();
    if (input.format !== undefined || input.status !== undefined || input.ebookFileId !== undefined) {
      const current = await databases.getDocument<BookDocument>(
        appwriteConfig.databaseId,
        appwriteConfig.booksCollectionId,
        bookId
      );
      const finalFormat = updates.format ?? current.format;
      const finalStatus = updates.status ?? current.status;
      const finalEbookFileId = updates.ebookFileId ?? current.ebookFileId;
      if (finalFormat === 'ebook' && finalStatus === 'published' && !finalEbookFileId) {
        return Response.json(
          {error: 'An ebook file is required before publishing an ebook.'},
          {status: 400}
        );
      }
    }
    const book = await databases.updateDocument<BookDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.booksCollectionId,
      bookId,
      updates.status === 'published' ? {...updates, publishedAt: new Date().toISOString()} : updates
    ).catch((error: unknown) => {
      // Before `npm run appwrite:setup` adds publishedAt, retry without it.
      if (updates.status === 'published' && error instanceof AppwriteException && error.code === 400) {
        return databases.updateDocument<BookDocument>(
          appwriteConfig.databaseId, appwriteConfig.booksCollectionId, bookId, updates
        );
      }
      throw error;
    });
    await writeAuditLog({
      user,
      action: updates.status ? `book.${updates.status}` : 'book.update',
      entityType: 'books',
      entityId: bookId,
      after: updates,
      requestId: requestIdFor(request)
    });
    revalidateCatalog();
    return Response.json({book});
  } catch (error) {
    if (error instanceof AppwriteConfigurationError) {
      return Response.json({error: 'The Appwrite server API key is not configured.'}, {status: 503});
    }
    if (error instanceof AppwriteException && error.code === 404) {
      const result = await createAdminDatabases().listDocuments(
        appwriteConfig.databaseId,
        appwriteConfig.booksCollectionId,
        [Query.equal('$id', [bookId]), Query.limit(1)]
      );
      if (result.documents.length === 0) {
        return Response.json({error: 'Book not found.'}, {status: 404});
      }
      return Response.json(
        {error: 'The store database is not ready. Run npm run appwrite:setup.'},
        {status: 503}
      );
    }
    if (error instanceof AppwriteException && error.code === 400) {
      return Response.json(
        {error: 'The book collection schema is not ready. Run npm run appwrite:setup.'},
        {status: 503}
      );
    }
    throw error;
  }
}

export async function DELETE(request: Request, {params}: Params) {
  const user = await requireUser(request, true);
  if (isUserResponse(user)) return user;

  const {bookId} = await params;
  try {
    const databases = createAdminDatabases();
    const current = await databases.getDocument<BookDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.booksCollectionId,
      bookId,
      [Query.select(['title', 'author', 'status', 'format'])]
    );
    // Children go first so a failure never leaves orphaned editions or links.
    await deleteBookChildren(databases, bookId);
    await databases.deleteDocument(
      appwriteConfig.databaseId,
      appwriteConfig.booksCollectionId,
      bookId
    );
    await writeAuditLog({
      user,
      action: 'book.delete',
      entityType: 'books',
      entityId: bookId,
      before: {title: current.title, author: current.author, status: current.status, format: current.format},
      requestId: requestIdFor(request)
    });
    revalidateCatalog();
    return Response.json({ok: true});
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) {
      return Response.json({error: 'Book not found.'}, {status: 404});
    }
    throw error;
  }
}
