import {access} from 'node:fs/promises';
import path from 'node:path';
import {
  Client,
  Databases,
  ID,
  Query,
  Storage
} from 'node-appwrite';
import {InputFile} from 'node-appwrite/file';
import {v2 as cloudinary} from 'cloudinary';

const endpoint = process.env.APPWRITE_ENDPOINT;
const projectId = process.env.APPWRITE_PROJECT_ID;
const apiKey = process.env.APPWRITE_API_KEY;
const sourceDirectory = process.env.BOOKSONLINE_SOURCE_DIR;
const coverImagePath = process.env.CATALOG_COVER_IMAGE;
const databaseId = process.env.APPWRITE_DATABASE_ID ?? 'krabben-store';
const booksCollectionId = process.env.APPWRITE_BOOKS_COLLECTION_ID ?? 'books';
const ebooksBucketId = process.env.APPWRITE_EBOOK_FILES_BUCKET_ID ?? 'ebook-files';
const cloudinaryUrl = process.env.CLOUDINARY_URL;

if (!endpoint || !projectId || !apiKey || !sourceDirectory || !coverImagePath || !cloudinaryUrl) {
  throw new Error(
    'Set Appwrite, BOOKSONLINE_SOURCE_DIR, CATALOG_COVER_IMAGE, and CLOUDINARY_URL in the environment.'
  );
}

const parsedCloudinaryUrl = new URL(cloudinaryUrl);
if (
  parsedCloudinaryUrl.protocol !== 'cloudinary:' ||
  !parsedCloudinaryUrl.hostname ||
  !parsedCloudinaryUrl.username ||
  !parsedCloudinaryUrl.password
) {
  throw new Error('CLOUDINARY_URL must contain a cloud name, API key, and API secret.');
}
cloudinary.config({
  cloud_name: parsedCloudinaryUrl.hostname,
  api_key: decodeURIComponent(parsedCloudinaryUrl.username),
  api_secret: decodeURIComponent(parsedCloudinaryUrl.password),
  secure: true
});

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
const databases = new Databases(client);
const storage = new Storage(client);

const books = [
  {
    slug: 'babbylon-the-best-journey',
    title: 'Babbylon: The Best Journey',
    ebookPath: path.join('Babbylon', 'EPUB', 'Babbylon.epub')
  },
  {
    slug: 'the-kingdom-behind-the-clock',
    title: 'The Kingdom Behind the Clock',
    ebookPath: path.join('THEKINGDOMEBEHINDTHECLOCK', 'FINALCHAPTER', 'READY', 'The_Kingdom_Behind_the_Clock_Final.epub')
  },
  {
    slug: 'lets-learn-korean',
    title: 'Let’s Learn Korean',
    ebookPath: path.join('LEARNKOREAN', 'ebook', 'EPUB', 'ebook.epub')
  },
  {
    slug: 'garden-notes',
    title: 'Garden Notes',
    finishedFilePath: path.join('NOTESBOOKS', 'garden-notes-interior-300.pdf')
  },
  {
    slug: 'do-not-click-complete-edition',
    title: 'DO NOT CLICK - Complete Edition',
    author: 'D. Buckky Moral',
    description: 'The complete ebook edition of DO NOT CLICK.',
    categories: ['children', 'adventure'],
    ebookPath: path.join('DONOTCLICK', 'ebook', 'EPUB', 'EBBOK.epub')
  },
  {
    slug: 'edible-garden',
    title: 'Edible Garden',
    author: 'D. Buckky Moral',
    description: 'A practical guide to growing an edible garden.',
    categories: ['gardening', 'practical-books'],
    ebookPath: path.join('HOWTOCAREGARDEN', 'EPUB', 'ebook.epub')
  },
  {
    slug: 'prevent-sports-injuries',
    title: 'Prevent Sports Injuries: 6 Quick Tips to Stay Strong, Safe and in the Game',
    author: 'The Athlete’s Guide',
    description: 'A concise guide with six tips for staying safe and active in sports.',
    categories: ['sports', 'practical-books'],
    ebookPath: path.join('SPORTINJURIES', 'EPUB', 'KOBOEBBOK.epub')
  },
  {
    slug: 'the-kingdom-behind-the-rainbow',
    title: 'The Kingdom Behind the Rainbow',
    author: 'Author not listed',
    description: 'An ebook edition of The Kingdom Behind the Rainbow.',
    categories: ['children', 'fantasy'],
    ebookPath: path.join('STROYABBYS', 'The_Kingdom_Behind_the_Rainbow_Enhanced.epub')
  },
  {
    slug: 'the-land-of-happiness',
    title: 'The Land of Happiness',
    author: 'Author not listed',
    description: 'An ebook edition of The Land of Happiness.',
    categories: ['children', 'illustrated'],
    ebookPath: path.join('THEMAGICALCIRCLE', 'Ebooks', 'EPUB', 'ebook.epub')
  },
  {
    slug: 'prevent-sports-injuries-paperback',
    title: 'Prevent Sports Injuries: 6 Quick Tips to Stay Strong, Safe and in the Game',
    author: 'The Athlete’s Guide',
    format: 'paperback',
    description: 'A paperback edition with six tips for staying safe and active in sports.',
    categories: ['books', 'practical-books'],
    finishedFilePath: path.join('SPORTINJURIES', 'Prevent_Sports_Injuries_Final_6x9.pdf')
  },
  {
    slug: 'the-kingdom-behind-the-rainbow-paperback',
    title: 'The Kingdom Behind the Rainbow',
    author: 'Author not listed',
    format: 'paperback',
    description: 'A paperback edition of The Kingdom Behind the Rainbow.',
    categories: ['books', 'children', 'fantasy'],
    finishedFilePath: path.join('STROYABBYS', 'PAPER', 'CORRETCED', 'The_Kingdom_Behind_the_Rainbow_Interior_5_5x8_5.pdf')
  },
  {
    slug: 'number-place-puzzle-book',
    title: 'Number Place Puzzle Book',
    author: 'Author not listed',
    format: 'paperback',
    description: 'A 58-page number-placement puzzle book.',
    categories: ['books', 'activities'],
    pageCount: 58,
    finishedFilePath: path.join('MINDGAMES', 'EBOOK1', 'corrected', 'Number_Place_Puzzle_Book_Interior_58p_8.5x11.pdf')
  },
  {
    slug: 'kinpal-notebook',
    title: 'Kinpal Notebook',
    author: 'Author not listed',
    format: 'paperback',
    description: 'A 320-page notebook for notes and everyday writing.',
    categories: ['notebook', 'journaling'],
    pageCount: 320,
    finishedFilePath: path.join('NOTESBOOKS', 'KinpalNoteBooks', 'Kinpal_Interior_6x9_320p.pdf')
  },
  {
    slug: 'nature-notebook',
    title: 'Nature Notebook',
    author: 'Author not listed',
    format: 'paperback',
    description: 'A 340-page notebook for nature notes and everyday writing.',
    categories: ['notebook', 'journaling'],
    pageCount: 340,
    finishedFilePath: path.join('NOTESBOOKS', 'NatureNotebook', 'CORRECTED', 'Nature_Notebook_Interior_340p_8.5x11.pdf')
  }
].map((book) => ({
  author: book.author ?? 'D. Buckky Moral',
  categories: book.categories ?? ['books'],
  currency: 'EUR',
  description: book.description ?? `An ebook edition of ${book.title}.`,
  format: book.format ?? (book.ebookPath ? 'ebook' : 'paperback'),
  language: 'en',
  ...book
}));

async function uploadEbook(filePath) {
  return storage.createFile(
    ebooksBucketId,
    ID.unique(),
    InputFile.fromPath(filePath, path.basename(filePath))
  );
}

async function main() {
  const resolvedCoverPath = path.resolve(coverImagePath);
  await access(resolvedCoverPath);
  const cover = await cloudinary.uploader.upload(resolvedCoverPath, {
    folder: 'krabben-media/books',
    public_id: 'this-and-that-shared-catalog-cover',
    overwrite: true,
    resource_type: 'image'
  });

  for (const book of books) {
    const existing = await databases.listDocuments(databaseId, booksCollectionId, [
      Query.equal('slug', [book.slug]),
      Query.limit(1)
    ]);

    if (existing.documents.length > 0) {
      await databases.updateDocument(databaseId, booksCollectionId, existing.documents[0].$id, {
        coverUrl: cover.secure_url,
        status: 'published'
      });
      console.log(`Published existing title "${book.title}".`);
      continue;
    }

    if (!book.ebookPath && !book.finishedFilePath) {
      throw new Error(`The finished source file for "${book.title}" is not mapped.`);
    }

    const finishedFilePath = path.resolve(sourceDirectory, book.ebookPath ?? book.finishedFilePath);
    await access(finishedFilePath);
    const uploadedEbook = book.ebookPath ? await uploadEbook(finishedFilePath) : null;

    try {
      await databases.createDocument(databaseId, booksCollectionId, ID.unique(), {
        slug: book.slug,
        title: book.title,
        author: book.author,
        format: book.format,
        description: book.description,
        coverFileId: '',
        coverUrl: cover.secure_url,
        ebookFileId: uploadedEbook?.$id ?? '',
        priceMinor: 0,
        currency: book.currency,
        isbn: '',
        language: book.language,
        categories: book.categories,
        stockQuantity: 0,
        status: 'published',
        featured: false,
        createdBy: 'catalog-import',
        ...(book.pageCount ? {pageCount: book.pageCount} : {})
      });
      console.log(`Published "${book.title}" from its finished ${book.format === 'ebook' ? 'EPUB' : 'print interior'}.`);
    } catch (error) {
      if (uploadedEbook) await storage.deleteFile(ebooksBucketId, uploadedEbook.$id);
      throw error;
    }
  }

  console.log(`Catalog publish complete: ${books.length} verified source titles.`);
}

await main();
