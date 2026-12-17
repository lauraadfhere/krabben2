/**
 * Upsert "Black Marble Composition Notebook" (Lulu print) into Appwrite.
 *
 *   node --env-file=.env.local scripts/import-black-marble-notebook.mjs
 *
 * Optional:
 *   LULU_BUY_URL=https://www.lulu.com/shop/.../product-7k286j6.html
 */
import {Client, Databases, ID, Query} from 'node-appwrite';
import {v2 as cloudinary} from 'cloudinary';

const slug = 'black-marble-composition-notebook';

const book = {
  slug,
  title: 'Black Marble Composition Notebook',
  subtitle: 'Lined Journal for School, Work, and Home',
  author: 'Philipse Edward',
  format: 'paperback',
  language: 'en',
  pageCount: 320,
  categories: ['notebook', 'school', 'journaling', 'study'],
  coverSourceUrl:
    'https://assets.lulu.com/cover_thumbs/7/k/7k286j6-front-shortedge-384.jpg',
  luluProductId: '7k286j6',
  luluUrl:
    process.env.LULU_BUY_URL?.trim() ||
    'https://www.lulu.com/shop/philipse-edward/black-marble-composition-notebook-lined-journal-for-school-work-and-home/hardcover/product-7k286j6.html',
  description: `The Krabben Books Notebook brings the classic marble composition look to your everyday writing. Its black-and-cream marbled cover, bold red spine and vintage-style label give it a timeless feel that works in the classroom, at the office or at home.

The front label has space for a title, and the back label has lines for your name, subject and class, so you can tell your notebooks apart at a glance.

Use it for class notes and homework; journaling and daily reflections; work notes, meetings and planning; stories, sketches of ideas and to-do lists.

A simple, durable companion for students, teachers, writers and anyone who likes putting thoughts on paper. It also makes a practical gift for the new school term.

Crown Quarto (7.44 × 9.68 in), lined interior, hardcover case wrap with glossy cover.`,
  richDescriptionHtml: `<p>The Krabben Books Notebook brings the <strong>classic marble composition</strong> look to your everyday writing. Its black-and-cream marbled cover, bold red spine and vintage-style label give it a timeless feel that works in the classroom, at the office or at home.</p>
<p>The front label has space for a title, and the back label has lines for your name, subject and class, so you can tell your notebooks apart at a glance.</p>
<p><strong>Use it for:</strong></p>
<ul>
<li>Class notes and homework</li>
<li>Journaling and daily reflections</li>
<li>Work notes, meetings and planning</li>
<li>Stories, sketches of ideas and to-do lists</li>
</ul>
<p>A simple, durable companion for students, teachers, writers and anyone who likes putting thoughts on paper. It also makes a practical gift for the new school term.</p>
<p><em>320 lined pages · Crown Quarto (7.44 × 9.68 in) · Hardcover case wrap, glossy cover</em></p>`
};

const endpoint = process.env.APPWRITE_ENDPOINT;
const projectId = process.env.APPWRITE_PROJECT_ID;
const apiKey = process.env.APPWRITE_API_KEY;
const databaseId = process.env.APPWRITE_DATABASE_ID ?? 'krabben-store';
const booksCollectionId = process.env.APPWRITE_BOOKS_COLLECTION_ID ?? 'books';
const cloudinaryUrl = process.env.CLOUDINARY_URL;

if (!endpoint || !projectId || !apiKey) {
  throw new Error('Set APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, and APPWRITE_API_KEY in .env.local.');
}
if (!cloudinaryUrl) {
  throw new Error('Set CLOUDINARY_URL in .env.local to upload the cover.');
}

const parsed = new URL(cloudinaryUrl);
cloudinary.config({
  cloud_name: parsed.hostname,
  api_key: decodeURIComponent(parsed.username),
  api_secret: decodeURIComponent(parsed.password),
  secure: true
});

const databases = new Databases(
  new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey)
);

async function uploadCover() {
  return cloudinary.uploader.upload(book.coverSourceUrl, {
    folder: 'krabben-media/books',
    public_id: slug,
    resource_type: 'image',
    overwrite: true
  });
}

const cover = await uploadCover();
const retailerLinks = [`Lulu|${book.luluUrl}`];

const payload = {
  slug: book.slug,
  title: book.title,
  subtitle: book.subtitle,
  author: book.author,
  format: book.format,
  description: book.description,
  richDescriptionHtml: book.richDescriptionHtml,
  shortDescription:
    'Classic black marble composition notebook with lined pages for school, work, journaling and everyday notes—320 pages.',
  coverFileId: '',
  coverUrl: cover.secure_url,
  ebookFileId: '',
  priceMinor: 2600,
  currency: 'USD',
  isbn: '',
  pageCount: book.pageCount,
  language: book.language,
  categories: book.categories,
  retailerLinks,
  stockQuantity: 0,
  status: 'published',
  featured: true,
  createdBy: 'import-black-marble-notebook',
  productType: 'notebook'
};

const existing = await databases.listDocuments(databaseId, booksCollectionId, [
  Query.equal('slug', [slug]),
  Query.limit(1)
]);

if (existing.documents.length > 0) {
  const doc = existing.documents[0];
  await databases.updateDocument(databaseId, booksCollectionId, doc.$id, {
    ...payload,
    createdBy: doc.createdBy ?? payload.createdBy
  });
  console.log(`Updated "${book.title}" (${doc.$id}). Cover: ${cover.secure_url}`);
} else {
  const created = await databases.createDocument(
    databaseId,
    booksCollectionId,
    ID.unique(),
    payload
  );
  console.log(`Created "${book.title}" (${created.$id}). Cover: ${cover.secure_url}`);
}

console.log(`Lulu product: ${book.luluProductId}`);
console.log(`Lulu link: ${book.luluUrl}`);
console.log('List price on storefront: USD 26.00 (retailer link for purchase).');
console.log('Run a catalog revalidation in admin or redeploy if the storefront cache is stale.');