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
const databaseId = process.env.APPWRITE_DATABASE_ID ?? 'krabben-store';
const booksCollectionId = process.env.APPWRITE_BOOKS_COLLECTION_ID ?? 'books';
const ebooksBucketId = process.env.APPWRITE_EBOOK_FILES_BUCKET_ID ?? 'ebook-files';
const cloudinaryUrl = process.env.CLOUDINARY_URL;

if (!endpoint || !projectId || !apiKey) {
  throw new Error('Set APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, and an API key with database and file write scopes in .env.local.');
}
if (!sourceDirectory) {
  throw new Error('Set BOOKSONLINE_SOURCE_DIR to the supplied BOOKSONLINE folder in .env.local.');
}
if (!cloudinaryUrl) {
  throw new Error('Set CLOUDINARY_URL in .env.local to upload book covers to Cloudinary.');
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
    author: 'D. Buckky Moral',
    format: 'ebook',
    description: 'An illustrated children’s adventure about a bright, imaginative journey through welcoming villages and new discoveries.',
    coverPath: path.join('Babbylon', 'Babbylon_cover_HQ.jpg'),
    ebookPath: path.join('Babbylon', 'EPUB', 'Babbylon.epub'),
    categories: ['children', 'adventure'],
    language: 'en'
  },
  {
    slug: 'the-kingdom-behind-the-clock',
    title: 'The Kingdom Behind the Clock',
    author: 'D. Buckky Moral',
    format: 'ebook',
    description: 'A richly illustrated fantasy adventure that follows a young explorer through a mysterious kingdom hidden behind a clock.',
    coverPath: path.join('THEKINGDOMEBEHINDTHECLOCK', 'THECOVER', 'EBOOKCOVER.png'),
    ebookPath: path.join('THEKINGDOMEBEHINDTHECLOCK', 'FINALCHAPTER', 'READY', 'The_Kingdom_Behind_the_Clock_Final.epub'),
    categories: ['children', 'fantasy'],
    language: 'en'
  },
  {
    slug: 'lets-learn-korean',
    title: 'Let’s Learn Korean',
    author: 'D. Buckky Moral',
    format: 'ebook',
    description: 'A beginner-friendly guide to reading, writing, and speaking Korean, with vocabulary, everyday conversations, activities, and audio support.',
    coverPath: path.join('LEARNKOREAN', 'ebook', 'Ebook_Cover.png'),
    ebookPath: path.join('LEARNKOREAN', 'ebook', 'EPUB', 'ebook.epub'),
    categories: ['education', 'language learning'],
    language: 'en'
  },
  {
    slug: 'garden-notes',
    title: 'Garden Notes',
    author: 'D. Buckky Moral',
    format: 'paperback',
    description: 'A 300-page lined notebook for quiet days, garden observations, and everyday thoughts.',
    coverPath: path.join('NOTESBOOKS', 'notebook-cover.png'),
    ebookPath: '',
    categories: ['notebook', 'journaling', 'garden'],
    language: 'en'
  }
];

async function uploadFile(bucketId, filePath) {
  return storage.createFile(
    bucketId,
    ID.unique(),
    InputFile.fromPath(filePath, path.basename(filePath))
  );
}

async function uploadCover(filePath) {
  return cloudinary.uploader.upload(filePath, {
    folder: 'krabben-media/books',
    resource_type: 'image'
  });
}

for (const book of books) {
  const existing = await databases.listDocuments(databaseId, booksCollectionId, [
    Query.equal('slug', [book.slug]),
    Query.limit(1)
  ]);
  if (existing.documents.length > 0) {
    console.log(`Already imported "${book.title}".`);
    continue;
  }

  const coverPath = path.resolve(sourceDirectory, book.coverPath);
  const ebookPath = book.ebookPath
    ? path.resolve(sourceDirectory, book.ebookPath)
    : '';
  await access(coverPath);
  if (ebookPath) await access(ebookPath);

  const uploadedFileIds = [];
  let uploadedCoverPublicId;
  try {
    const cover = await uploadCover(coverPath);
    uploadedCoverPublicId = cover.public_id;

    let ebookFileId = '';
    if (ebookPath) {
      const ebook = await uploadFile(ebooksBucketId, ebookPath);
      ebookFileId = ebook.$id;
      uploadedFileIds.push({bucketId: ebooksBucketId, fileId: ebook.$id});
    }

    await databases.createDocument(databaseId, booksCollectionId, ID.unique(), {
      slug: book.slug,
      title: book.title,
      author: book.author,
      format: book.format,
      description: book.description,
      coverFileId: '',
      coverUrl: cover.secure_url,
      ebookFileId,
      priceMinor: 0,
      currency: 'EUR',
      isbn: '',
      language: book.language,
      categories: book.categories,
      stockQuantity: 0,
      status: 'draft',
      featured: false,
      createdBy: 'catalog-seed'
    });

    console.log(`Imported "${book.title}" as a draft. Set a price and review it before publishing.`);
  } catch (error) {
    if (uploadedCoverPublicId) {
      try {
        await cloudinary.uploader.destroy(uploadedCoverPublicId, {resource_type: 'image'});
      } catch {
        console.error(`Could not clean up an unused Cloudinary cover for "${book.title}".`);
      }
    }
    for (const uploaded of uploadedFileIds) {
      try {
        await storage.deleteFile(uploaded.bucketId, uploaded.fileId);
      } catch {
        console.error(`Could not clean up an unused file for "${book.title}".`);
      }
    }
    throw error;
  }
}

console.log('Catalog seed complete. All imported books remain unpublished drafts.');
