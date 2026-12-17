import {readFile} from 'node:fs/promises';
import {parseEnv} from 'node:util';
import {Client, Databases, ID, Query} from 'node-appwrite';
import {v2 as cloudinary} from 'cloudinary';
import sanitizeHtml from 'sanitize-html';

// Imports the UMPT Digital Library catalog (Parse Server `Book` class) into the
// Krabben Appwrite store: books + authors, categories, providers, editions and
// provider links. Idempotent — books and entities are deduplicated by slug.
//
//   node --env-file=.env.local scripts/import-umpt.mjs
//
// UMPT_PARSE_* values are read from the UMPT project env file; override the
// path with UMPT_ENV_FILE.

const umptEnvFile = process.env.UMPT_ENV_FILE
  ?? 'C:/Users/DELL/Desktop/UMPTPLATFORM/umpt-platform/.env.local';
const umptEnv = parseEnv(await readFile(umptEnvFile, 'utf8'));
const parseUrl = (umptEnv.PARSE_SERVER_URL ?? '').replace(/\/$/, '');
const parseHeaders = {
  'X-Parse-Application-Id': umptEnv.PARSE_APP_ID ?? '',
  'X-Parse-REST-API-Key': umptEnv.PARSE_REST_KEY ?? ''
};
if (!parseUrl || !parseHeaders['X-Parse-Application-Id'] || !parseHeaders['X-Parse-REST-API-Key']) {
  throw new Error(`Parse credentials missing in ${umptEnvFile}`);
}

const endpoint = process.env.APPWRITE_ENDPOINT;
const projectId = process.env.APPWRITE_PROJECT_ID;
const apiKey = process.env.APPWRITE_API_KEY;
const databaseId = process.env.APPWRITE_DATABASE_ID ?? 'krabben-store';
const cloudinaryUrl = process.env.CLOUDINARY_URL;
if (!endpoint || !projectId || !apiKey) {
  throw new Error('Set APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID and APPWRITE_API_KEY in .env.local.');
}
if (!cloudinaryUrl) throw new Error('Set CLOUDINARY_URL in .env.local to import covers.');

const parsed = new URL(cloudinaryUrl);
cloudinary.config({
  cloud_name: parsed.hostname,
  api_key: decodeURIComponent(parsed.username),
  api_secret: decodeURIComponent(parsed.password),
  secure: true
});

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
const databases = new Databases(client);

const collections = {
  books: process.env.APPWRITE_BOOKS_COLLECTION_ID ?? 'books',
  authors: 'authors',
  categories: 'categories',
  providers: 'providers',
  editions: 'editions',
  providerLinks: 'provider-links'
};

const slugify = (value) => String(value ?? '')
  .toLowerCase()
  .normalize('NFKD')
  .replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 120) || 'untitled';

const text = (value) => typeof value === 'string' ? value.trim()
  : typeof value === 'number' ? String(value) : '';

/** Strips all markup, keeping paragraph/list breaks as newlines and decoding entities. */
const richContentToPlainText = (value) =>
  sanitizeHtml(
    value.replace(/<\/(p|div|li|h[1-6]|blockquote|ul|ol|tr)>\s*|<br\s*\/?>\s*/gi, '\n'),
    {allowedTags: [], allowedAttributes: {}}
  )
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

const fileUrl = (value) => typeof value === 'string' ? value
  : value && typeof value === 'object' && typeof value.url === 'string' ? value.url : '';

async function listAll(collectionId, queries = []) {
  const documents = [];
  let cursor;
  while (true) {
    const page = await databases.listDocuments(databaseId, collectionId, [
      ...queries, Query.limit(100), ...(cursor ? [Query.cursorAfter(cursor)] : [])
    ]);
    documents.push(...page.documents);
    if (page.documents.length < 100) return documents;
    cursor = page.documents[page.documents.length - 1].$id;
  }
}

async function findOrCreate(collectionId, slug, data) {
  const existing = await databases.listDocuments(databaseId, collectionId, [
    Query.equal('slug', [slug]), Query.limit(1)
  ]);
  if (existing.documents.length) return existing.documents[0];
  return databases.createDocument(databaseId, collectionId, ID.unique(), {slug, ...data});
}

function classify(record) {
  const format = text(record.format).toLowerCase();
  const category = text(record.category).toLowerCase();
  const title = text(record.title).toLowerCase();
  if (category === 'notebook' || title.includes('notebook')) {
    return {format: 'paperback', productType: 'notebook', categories: ['notebook'], categorySlug: 'notebooks'};
  }
  if (format.includes('ebook') || format.includes('kindel') || format.includes('kindle') || category === 'ebook') {
    return {format: 'ebook', productType: 'ebook', categories: ['ebook'], categorySlug: 'ebooks'};
  }
  if (format === 'paper' || category === 'paperbook' || category === 'printed-book') {
    return {format: 'paperback', productType: 'printed-book', categories: ['books'], categorySlug: 'printed-books'};
  }
  return {format: 'ebook', productType: 'ebook', categories: ['ebook'], categorySlug: 'ebooks'};
}

function providerFor(url) {
  const host = new URL(url).hostname.replace(/^www\./, '');
  const base = host.split('.')[0];
  const name = {kobo: 'Kobo', amazon: 'Amazon', barnesandnoble: 'Barnes & Noble', google: 'Google Play', apple: 'Apple Books'}[base]
    ?? base.charAt(0).toUpperCase() + base.slice(1);
  return {name, slug: slugify(name), websiteUrl: `https://${host}`, allowedDomains: [host]};
}

const categorySeeds = {
  ebooks: {name: 'Ebooks', kind: 'subject'},
  notebooks: {name: 'Notebooks', kind: 'notebook-use'},
  'printed-books': {name: 'Printed books', kind: 'subject'}
};

async function uploadCover(url, slug) {
  return cloudinary.uploader.upload(url, {
    folder: 'krabben-media/books',
    public_id: `umpt-${slug}`,
    resource_type: 'image',
    overwrite: true
  });
}

// --- Parse fetch ------------------------------------------------------------
const response = await fetch(`${parseUrl}/classes/Book?limit=500&order=-createdAt`, {headers: parseHeaders});
const body = await response.json().catch(() => ({}));
if (!response.ok) throw new Error(body.error || `Parse returned ${response.status}.`);
const records = body.results ?? [];
console.log(`Fetched ${records.length} books from Parse.`);

const normalizeTitle = (value) => slugify(value).replace(/-/g, ' ');
const existingBooks = await listAll(collections.books, [Query.select(['slug', 'title'])]);
const existingSlugs = new Set(existingBooks.map((doc) => doc.slug));
const existingTitles = new Set(existingBooks.map((doc) => normalizeTitle(doc.title)));

// --- Entity caches ----------------------------------------------------------
const authorIds = new Map();
async function authorIdFor(name) {
  const slug = slugify(name);
  if (!authorIds.has(slug)) {
    const doc = await findOrCreate(collections.authors, slug, {name: name.slice(0, 160), status: 'published'});
    authorIds.set(slug, doc.$id);
  }
  return authorIds.get(slug);
}
const categoryIds = new Map();
async function categoryIdFor(slug) {
  if (!categoryIds.has(slug)) {
    const seed = categorySeeds[slug];
    const doc = await findOrCreate(collections.categories, slug, {...seed, sortOrder: 0, status: 'published'});
    categoryIds.set(slug, doc.$id);
  }
  return categoryIds.get(slug);
}
const providerIds = new Map();
async function providerIdFor(url) {
  const provider = providerFor(url);
  if (!providerIds.has(provider.slug)) {
    const doc = await findOrCreate(collections.providers, provider.slug, {
      name: provider.name,
      websiteUrl: provider.websiteUrl,
      allowedDomains: provider.allowedDomains,
      affiliateProgramStatus: 'none',
      redirectAllowed: true,
      priceDataPermitted: false,
      sortOrder: 0,
      status: 'active'
    });
    providerIds.set(provider.slug, doc.$id);
  }
  return {id: providerIds.get(provider.slug), name: provider.name};
}

let imported = 0, skipped = 0, failed = 0;
for (const record of records) {
  const title = text(record.title);
  if (!title) { skipped += 1; continue; }
  const slug = slugify(text(record.slug) || title);
  if (existingSlugs.has(slug) || existingTitles.has(normalizeTitle(title))) {
    console.log(`Skipping "${title}" — already in the store.`);
    skipped += 1;
    continue;
  }

  const kind = classify(record);
  const authors = Array.isArray(record.authors) ? record.authors.map(text).filter(Boolean) : [];
  const rawDescription = text(record.longDescription) || text(record.description) || text(record.excerpt);
  const descriptionIsHtml = /<\/?[a-z][^>]*>/i.test(rawDescription);
  const description = descriptionIsHtml ? richContentToPlainText(rawDescription) : rawDescription;
  const richDescriptionHtml = descriptionIsHtml ? rawDescription.slice(0, 16000) : '';
  const buyUrl = text(record.buyUrl);
  const coverUrl = fileUrl(record.cover) || fileUrl(record.coverImage) || text(record.coverImage);
  const isbn = /\d{9,}/.test(text(record.isbn).replace(/-/g, '')) ? text(record.isbn).slice(0, 17) : '';
  const pageCount = Number(record.pageCount) > 0 ? Math.min(Math.round(Number(record.pageCount)), 100000) : null;

  try {
    const authorIdList = [];
    for (const name of authors.slice(0, 5)) authorIdList.push(await authorIdFor(name));
    const categoryId = await categoryIdFor(kind.categorySlug);

    let cloudCover = '';
    if (coverUrl && /^https:/.test(coverUrl)) {
      try {
        cloudCover = (await uploadCover(coverUrl, slug)).secure_url;
      } catch (error) {
        console.error(`Cover upload failed for "${title}" (${coverUrl}): ${error.message}`);
      }
    }

    const book = await databases.createDocument(databaseId, collections.books, ID.unique(), {
      slug,
      title: title.slice(0, 500),
      author: (authors.join(', ') || 'Krabben Books').slice(0, 200),
      format: kind.format,
      description: description.slice(0, 4000) || title,
      richDescriptionHtml,
      coverFileId: '',
      coverUrl: cloudCover,
      ebookFileId: '',
      priceMinor: 0,
      currency: 'EUR',
      isbn,
      pageCount,
      language: text(record.language) || 'en',
      categories: kind.categories,
      retailerLinks: buyUrl && /^https:/.test(buyUrl) ? [`${providerFor(buyUrl).name}|${buyUrl}`] : [],
      stockQuantity: 0,
      status: buyUrl ? 'published' : 'draft',
      featured: false,
      createdBy: 'umpt-import',
      productType: kind.productType,
      authorIds: authorIdList,
      categoryIds: [categoryId],
      shortDescription: text(record.excerpt).slice(0, 300),
      publicationDate: text(record.publishedAt) || null,
      publishedAt: buyUrl ? new Date().toISOString() : null
    });
    existingSlugs.add(slug);
    existingTitles.add(normalizeTitle(title));

    if (buyUrl && /^https:/.test(buyUrl)) {
      const provider = await providerIdFor(buyUrl);
      const edition = await databases.createDocument(databaseId, collections.editions, ID.unique(), {
        bookId: book.$id,
        editionTitle: kind.format === 'ebook' ? 'Ebook edition' : 'Paperback edition',
        format: kind.format,
        isbn,
        language: book.language,
        pageCount,
        sortOrder: 0,
        status: 'published'
      });
      try {
        await databases.createDocument(databaseId, collections.providerLinks, ID.unique(), {
          bookId: book.$id,
          editionId: edition.$id,
          providerId: provider.id,
          destinationUrl: buyUrl.slice(0, 2048),
          territoryCode: 'WW',
          affiliateEnabled: false,
          linkStatus: 'active',
          source: 'umpt-import',
          sortOrder: 0
        });
      } catch (error) {
        console.error(`Provider link failed for "${title}": ${error.message}`);
      }
    }
    imported += 1;
    console.log(`Imported "${title}" [${kind.productType}] ${buyUrl ? 'published' : 'draft'}.`);
  } catch (error) {
    failed += 1;
    console.error(`Failed "${title}": ${error.message}`);
  }
}

console.log(`\nDone: ${imported} imported, ${skipped} skipped, ${failed} failed.`);
console.log('Drafts need a price or retailer link before publishing — review them in /admin/books.');
