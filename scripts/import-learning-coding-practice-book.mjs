/**
 * Upsert "Learning Coding Practice" (Lulu paperback) into Appwrite.
 *
 *   node --env-file=.env.local scripts/import-learning-coding-practice-book.mjs
 *
 * Optional Lulu product page (when known):
 *   LULU_BUY_URL=https://www.lulu.com/shop/.../product-xxxx.html node --env-file=.env.local scripts/import-learning-coding-practice-book.mjs
 *
 * Re-run safe: updates the document when slug already exists.
 */
import {Client, Databases, ID, Query} from 'node-appwrite';
import {v2 as cloudinary} from 'cloudinary';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const slug = 'learning-coding-practice';

const book = {
  slug,
  title: 'Learning Coding Practice',
  subtitle:
    'A Hands-On Guide to Build Real Coding Skills through Practice, Projects, and Challenges',
  author: 'Philipse Edward',
  format: 'paperback',
  language: 'en',
  pageCount: 184,
  isbn: '9780557419104',
  categories: ['computers', 'programming', 'education', 'python', 'books'],
  coverFilePath: path.join(__dirname, 'assets', 'learning-coding-practice-cover.png'),
  luluUrl:
    process.env.LULU_BUY_URL?.trim() ||
    'https://www.lulu.com/shop/philipse-edward/learning-coding-practice/paperback/product-dy2dzgm.html',
  description: `Learn to code by doing, not just reading.

Learning Coding Practice is a friendly, hands-on Python 3 workbook for beginners and students. Its 100 focused activities start with your very first line of code and build step by step to small, real programs.

Each activity gives you a clear goal, starter code to run, short tasks to complete, a helpful hint and space to write your own solution.

Inside you'll find five parts: Getting Started; Logic & Decisions; Loops & Patterns; Functions & Data; and Projects & Challenges—including a tip calculator, guessing game, Caesar cipher, to-do list, bank account, FizzBuzz, quiz scorer, class report and more.

Full answer keys included. All you need is Python 3 (free from python.org) and a simple editor such as IDLE.

Perfect for students, self-learners, classrooms and anyone taking their first steps in programming.`,
  richDescriptionHtml: `<p><strong>Learn to code by doing, not just reading.</strong></p>
<p>Learning Coding Practice is a friendly, hands-on Python 3 workbook for beginners and students. Its 100 focused activities start with your very first line of code and build step by step to small, real programs.</p>
<p>Each activity gives you a clear goal, starter code to run, short tasks to complete, a helpful hint and space to write your own solution.</p>
<p><strong>Inside you'll find five parts:</strong></p>
<ul>
<li><strong>Getting Started:</strong> printing, variables, input, text and simple maths</li>
<li><strong>Logic &amp; Decisions:</strong> comparisons, if / elif / else, and, or, not</li>
<li><strong>Loops &amp; Patterns:</strong> for and while loops, break, continue and patterns</li>
<li><strong>Functions &amp; Data:</strong> functions, lists, dictionaries, tuples, sets and sorting</li>
<li><strong>Projects &amp; Challenges:</strong> a tip calculator, guessing game, Caesar cipher, to-do list, bank account, FizzBuzz, quiz scorer, class report and more</li>
</ul>
<p>Full answer keys included. Check your output, compare solutions, understand how each one works and learn the common mistakes to avoid.</p>
<p>All you need is <strong>Python 3</strong> (free from python.org) and a simple editor such as IDLE.</p>
<p>Perfect for students, self-learners, classrooms and anyone taking their first steps in programming. Pick up a pencil, open your editor and write your first program today.</p>`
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
  return cloudinary.uploader.upload(book.coverFilePath, {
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
    'A 184-page Python 3 workbook with 100 hands-on activities, projects, and full answer keys for beginners and students.',
  coverFileId: '',
  coverUrl: cover.secure_url,
  ebookFileId: '',
  priceMinor: 0,
  currency: 'USD',
  isbn: book.isbn,
  pageCount: book.pageCount,
  language: book.language,
  categories: book.categories,
  retailerLinks,
  stockQuantity: 0,
  status: 'published',
  featured: true,
  createdBy: 'import-learning-coding-practice-book',
  productType: 'printed-book'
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

console.log(`ISBN: ${book.isbn}`);
console.log(`Lulu link: ${book.luluUrl}`);
console.log('Run a catalog revalidation in admin or redeploy if the storefront cache is stale.');