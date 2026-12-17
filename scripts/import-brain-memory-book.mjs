/**
 * Upsert "Brain Memory Skills for Children" (Lulu print) into Appwrite.
 *
 *   node --env-file=.env.local scripts/import-brain-memory-book.mjs
 *
 * Re-run safe: updates the document when slug already exists.
 */
import {Client, Databases, ID, Query} from 'node-appwrite';
import {v2 as cloudinary} from 'cloudinary';

const slug = 'brain-memory-skills-for-children';

const book = {
  slug,
  title: 'Brain Memory Skills for Children',
  subtitle:
    'Games, Puzzles, and Activities to Improve Memory, Focus, and Thinking',
  author: 'Philipse Edward',
  format: 'paperback',
  language: 'en',
  pageCount: 220,
  categories: ['children', 'activities', 'education', 'books'],
  coverSourceUrl:
    'https://assets.lulu.com/cover_thumbs/y/v/yv4gj2k-front-shortedge-384.jpg',
  /** Lulu product id yv4gj2k (listed as hardcover on Lulu; storefront format remains paperback/print). */
  luluUrl:
    'https://www.lulu.com/shop/philipse-edward/brain-memory-skills-for-children/hardcover/product-yv4gj2k.html',
  description: `Give your child's brain a playful workout!

Brain Memory Skills for Children is a 220-page activity book packed with fun games, puzzles, and challenges that help kids practice thinking, focus, remembering, and learning, all while having a great time. Children join Zip, a friendly alien guide, on a nine-chapter memory journey.

Perfect for curious kids ages 6 to 10, and for parents and teachers who want learning to feel like play.`,
  richDescriptionHtml: `<p><strong>Give your child's brain a playful workout!</strong></p>
<p>Brain Memory Skills for Children is a 220-page activity book packed with fun games, puzzles, and challenges that help kids practice thinking, focus, remembering, and learning, all while having a great time. Children join Zip, a friendly alien guide, on a nine-chapter memory journey.</p>
<p>Inside you'll find:</p>
<ul>
<li>Shape Memory, Word Memory, and Number Memory games</li>
<li>Pattern Detective puzzles that build focus and attention</li>
<li>Spot the Difference and What's Missing? challenges</li>
<li>Where Was It? grid games and Story Time recall activities</li>
<li>Super Challenges that mix every skill together</li>
<li>Zip's Memory Tricks Toolkit, a progress tracker, and a Brain Explorer certificate to celebrate success</li>
</ul>
<p>Every activity has easy and medium levels, a simple timer, and answers on the page, so children can play on their own or with a parent, teacher, or friend. These short, screen-free challenges fit into a few minutes a day at home, in the classroom, or on the road.</p>
<p>Perfect for curious kids ages 6 to 10, and for parents and teachers who want learning to feel like play.</p>`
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
    'A 220-page memory activity book for ages 6–10 with games, puzzles, and Zip the alien guide—screen-free fun at home or school.',
  coverFileId: '',
  coverUrl: cover.secure_url,
  ebookFileId: '',
  priceMinor: 0,
  currency: 'USD',
  isbn: '',
  pageCount: book.pageCount,
  language: book.language,
  categories: book.categories,
  retailerLinks,
  stockQuantity: 0,
  status: 'published',
  featured: true,
  createdBy: 'import-brain-memory-book',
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

console.log(`Lulu buy link: ${book.luluUrl}`);
console.log('Run a catalog revalidation in admin or redeploy if the storefront cache is stale.');