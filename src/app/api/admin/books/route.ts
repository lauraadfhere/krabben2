import {AppwriteException, ID, Query} from 'node-appwrite';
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
  normalizeRetailerLinks,
  type BookDocument,
  type BookFormat,
  type BookStatus
} from '@/lib/store/types';
import {sanitizeRichContent} from '@/lib/rich-content';
import {requestIdFor, revalidateCatalog, writeAuditLog} from '@/lib/catalog/server';

type BookInput = {
  title?: unknown;
  author?: unknown;
  format?: unknown;
  description?: unknown;
  richDescriptionHtml?: unknown;
  aPlusHtml?: unknown;
  price?: unknown;
  isbn?: unknown;
  pageCount?: unknown;
  videoUrl?: unknown;
  language?: unknown;
  categories?: unknown;
  stockQuantity?: unknown;
  status?: unknown;
  featured?: unknown;
  coverFileId?: unknown;
  coverUrl?: unknown;
  ebookFileId?: unknown;
  retailerLinks?: unknown;
  galleryFileIds?: unknown;
};

function validateBook(input: BookInput, creatorId: string) {
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const author = typeof input.author === 'string' ? input.author.trim() : '';
  const format = input.format;
  const description = typeof input.description === 'string' ? input.description.trim() : '';
  const richDescriptionHtml = input.richDescriptionHtml === undefined
    ? ''
    : sanitizeRichContent(input.richDescriptionHtml);
  const aPlusHtml = input.aPlusHtml === undefined
    ? ''
    : sanitizeRichContent(input.aPlusHtml);
  const price = typeof input.price === 'string' ? input.price.trim() : '';
  const language = typeof input.language === 'string' ? input.language.trim() : '';
  const isbn = typeof input.isbn === 'string' ? input.isbn.trim() : '';
  const videoUrl = normalizeBookVideoUrl(input.videoUrl);
  const coverUrl = normalizeCloudinaryImageUrl(input.coverUrl);
  const rawPageCount = input.pageCount;
  const pageCount = rawPageCount === undefined || rawPageCount === ''
    ? undefined
    : typeof rawPageCount === 'number'
      ? rawPageCount
      : typeof rawPageCount === 'string'
        ? Number(rawPageCount)
        : Number.NaN;
  const categories = typeof input.categories === 'string'
    ? input.categories.split(',').map((category) => category.trim()).filter(Boolean).slice(0, 12)
    : [];
  const stockQuantity = Number(input.stockQuantity ?? 0);
  const retailerLinks = normalizeRetailerLinks(input.retailerLinks ?? []);
  const galleryFileIds = normalizeGalleryFileIds(input.galleryFileIds ?? []);
  const hasRetailerLinks = retailerLinks !== null && retailerLinks.length > 0;
  const validPrice = price === ''
    ? hasRetailerLinks
    : /^\d{1,7}(\.\d{1,2})?$/.test(price) &&
      (Number(price) > 0 || hasRetailerLinks && Number(price) === 0);

  if (
    !title || title.length > 256 || !author || author.length > 160 ||
    (format !== 'ebook' && format !== 'paperback') ||
    !description || description.length > 4000 || richDescriptionHtml === null ||
    aPlusHtml === null ||
    !validPrice ||
    !language || language.length > 16 ||
    !Number.isSafeInteger(stockQuantity) || stockQuantity < 0 ||
    (isbn.length > 20) ||
    videoUrl === null ||
    (pageCount !== undefined &&
      (!Number.isSafeInteger(pageCount) || pageCount < 1 || pageCount > 1_000_000)) ||
    (input.status !== 'draft' && input.status !== 'published') ||
    (format === 'ebook' && input.status === 'published' && !input.ebookFileId) ||
    (input.ebookFileId !== undefined &&
      (typeof input.ebookFileId !== 'string' || !/^[a-zA-Z0-9._-]{1,36}$/.test(input.ebookFileId))) ||
    categories.some((category) => category.length > 80) ||
    coverUrl === null ||
    retailerLinks === null ||
    galleryFileIds === null ||
    (typeof input.coverFileId === 'string' && galleryFileIds.includes(input.coverFileId))
  ) {
    return null;
  }

  const priceMinor = price === '' ? 0 : Math.round(Number(price) * 100);
  if (!Number.isSafeInteger(priceMinor) || priceMinor > 2_147_483_647) return null;
  const validFormat: BookFormat = format === 'ebook' ? 'ebook' : 'paperback';
  const status: BookStatus = input.status === 'published' ? 'published' : 'draft';

  return {
    slug: `${title.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 130) || 'book'}-${ID.unique().slice(0, 7)}`,
    title,
    author,
    format: validFormat,
    description,
    richDescriptionHtml,
    aPlusHtml,
    priceMinor,
    currency: 'EUR',
    isbn,
    ...(pageCount === undefined ? {} : {pageCount}),
    videoUrl,
    language,
    categories,
    retailerLinks,
    galleryFileIds,
    stockQuantity,
    status,
    featured: input.featured === true,
    coverFileId: typeof input.coverFileId === 'string' ? input.coverFileId : '',
    coverUrl,
    ebookFileId: typeof input.ebookFileId === 'string' ? input.ebookFileId : '',
    createdBy: creatorId
  };
}

export async function GET(request: Request) {
  const user = await requireUser(request, true);
  if (isUserResponse(user)) return user;

  try {
    const result = await createAdminDatabases().listDocuments<BookDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.booksCollectionId,
      [Query.orderDesc('$createdAt'), Query.limit(100)]
    );
    return Response.json({books: result.documents});
  } catch (error) {
    if (error instanceof AppwriteConfigurationError) {
      return Response.json({error: 'The Appwrite server API key is not configured.'}, {status: 503});
    }
    if (error instanceof AppwriteException && (error.code === 401 || error.code === 404)) {
      return Response.json(
        {error: 'The Appwrite API key needs database, collection, and document read scopes. Run npm run appwrite:setup after updating its scopes.'},
        {status: 503}
      );
    }
    throw error;
  }
}

export async function POST(request: Request) {
  const user = await requireUser(request, true);
  if (isUserResponse(user)) return user;

  let input: BookInput;
  try {
    input = await request.json() as BookInput;
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({error: 'The request body must be valid JSON.'}, {status: 400});
    }
    throw error;
  }

  const book = validateBook(input, user.$id);
  if (!book) return Response.json({error: 'Check the book details and try again.'}, {status: 400});

  try {
    const created = await createAdminDatabases().createDocument<BookDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.booksCollectionId,
      ID.unique(),
      book
    );
    await writeAuditLog({
      user,
      action: 'book.create',
      entityType: 'books',
      entityId: created.$id,
      after: book,
      requestId: requestIdFor(request)
    });
    revalidateCatalog();
    return Response.json({book: created}, {status: 201});
  } catch (error) {
    if (error instanceof AppwriteConfigurationError) {
      return Response.json({error: 'The Appwrite server API key is not configured.'}, {status: 503});
    }
    if (error instanceof AppwriteException && (error.code === 401 || error.code === 404)) {
      return Response.json(
        {error: 'The Appwrite API key needs database, collection, and document read/write scopes. Run npm run appwrite:setup after updating its scopes.'},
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
