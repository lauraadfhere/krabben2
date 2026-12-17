// One-off cleanup: remove duplicate books + repair shared covers.
//   node --env-file=.env.local scripts/fix-duplicates.mjs
//
// 1. Merges retailer links from weaker duplicate records onto the keeper
//    documents, then deletes the duplicates and their edition/provider-link
//    children.
// 2. For books stamped with the one shared placeholder cover, pulls the real
//    cover from UMPT's Parse backend, uploads it to Cloudinary, and updates
//    coverUrl. Books with no UMPT match get coverUrl cleared instead of
//    showing another book's cover.
import {readFile} from 'node:fs/promises';
import {parseEnv} from 'node:util';
import {Client, Databases, Query} from 'node-appwrite';
import {v2 as cloudinary} from 'cloudinary';

const endpoint = process.env.APPWRITE_ENDPOINT;
const projectId = process.env.APPWRITE_PROJECT_ID;
const apiKey = process.env.APPWRITE_API_KEY;
const databaseId = process.env.APPWRITE_DATABASE_ID ?? 'krabben-store';
if (!endpoint || !projectId || !apiKey || !process.env.CLOUDINARY_URL) {
  throw new Error('Missing Appwrite or Cloudinary settings in .env.local');
}
cloudinary.config({cloudinary_url: process.env.CLOUDINARY_URL});
const db = new Databases(new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey));

const umptEnv = parseEnv(await readFile(
  process.env.UMPT_ENV_FILE ?? 'C:/Users/DELL/Desktop/UMPTPLATFORM/umpt-platform/.env.local', 'utf8'));
const parseUrl = (umptEnv.PARSE_SERVER_URL ?? '').replace(/\/$/, '');
const parseHeaders = {
  'X-Parse-Application-Id': umptEnv.PARSE_APP_ID ?? '',
  'X-Parse-REST-API-Key': umptEnv.PARSE_REST_KEY ?? ''
};

const uploadCover = async (url, slug) =>
  cloudinary.uploader.upload(url, {
    folder: 'krabben-media/books',
    public_id: `${slug}-${Date.now()}`,
    overwrite: true,
    resource_type: 'image'
  });

// ---------- 1. duplicates ----------
// keeperId gets the losers' retailerLinks merged in, losers get deleted.
const dupGroups = [
  {
    keep: '6b107f6f003400bfd157', // Land of Happiness ebook (price + epub)
    drop: ['6b1830f3000d38035cda']
  },
  {
    keep: '6b108015003de6858cdd', // Kinpal Notebook: 320-Page Dinosaur (price 1800)
    drop: ['6b108015002bb10e5450', '6b1830f50015462cfdfa']
  }
];

const listAll = async (collection, queries) => {
  const out = [];
  let offset = 0;
  for (;;) {
    const page = await db.listDocuments(databaseId, collection, [...queries, Query.limit(100), Query.offset(offset)]);
    out.push(...page.documents);
    if (page.documents.length < 100) return out;
    offset += 100;
  }
};

for (const {keep, drop} of dupGroups) {
  const keeper = await db.getDocument(databaseId, 'books', keep);
  const links = new Set(keeper.retailerLinks ?? []);
  for (const dropId of drop) {
    const loser = await db.getDocument(databaseId, 'books', dropId).catch(() => null);
    if (!loser) continue;
    for (const link of loser.retailerLinks ?? []) links.add(link);
    for (const collection of ['editions', 'provider-links', 'product-questions', 'book-reviews']) {
      for (const doc of await listAll(collection, [Query.equal('bookId', dropId), Query.select(['$id'])]).catch(() => [])) {
        await db.deleteDocument(databaseId, collection, doc.$id).catch(() => {});
        console.log(`  removed ${collection}/${doc.$id} (was attached to ${dropId.slice(0, 8)})`);
      }
    }
    await db.deleteDocument(databaseId, 'books', dropId);
    console.log(`deleted duplicate ${dropId} (${loser.title.slice(0, 45)})`);
  }
  await db.updateDocument(databaseId, 'books', keep, {retailerLinks: [...links].slice(0, 20)});
  console.log(`merged links on keeper ${keep}`);
}

// ---------- 2. shared cover repair ----------
const books = await listAll('books', [Query.select(['$id', 'slug', 'title', 'coverUrl'])]);
const coverCounts = new Map();
for (const b of books) if (b.coverUrl) coverCounts.set(b.coverUrl, (coverCounts.get(b.coverUrl) ?? 0) + 1);
const sharedCover = [...coverCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
const shared = sharedCover ? books.filter((b) => b.coverUrl === sharedCover) : [];
console.log(`\nshared cover on ${shared.length} books: ${sharedCover?.slice(0, 70)}`);

const umptPublicDir = 'C:/Users/DELL/Desktop/UMPTPLATFORM/umpt-platform/public';
const {results: umptBooks} = await fetch(`${parseUrl}/classes/Book?limit=200`, {headers: parseHeaders}).then((r) => r.json());
const norm = (s) => (s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const umptCoverFor = (title) => {
  const t = norm(title);
  const hit = umptBooks.find((b) => t.includes(norm(b.title)) || norm(b.title).includes(t));
  const url = hit?.cover?.url ?? hit?.coverImage?.url ?? (typeof hit?.coverImage === 'string' ? hit.coverImage : '');
  if (typeof url !== 'string') return '';
  if (url.startsWith('https:')) return url;
  if (url.startsWith('/')) return `file:${umptPublicDir}${url}`;
  return '';
};

for (const book of shared) {
  const source = umptCoverFor(book.title);
  if (!source) {
    await db.updateDocument(databaseId, 'books', book.$id, {coverUrl: ''});
    console.log(`cleared wrong cover: ${book.title.slice(0, 50)}`);
    continue;
  }
  try {
    const uploaded = await uploadCover(source.replace(/^file:/, ''), book.slug);
    await db.updateDocument(databaseId, 'books', book.$id, {coverUrl: uploaded.secure_url});
    console.log(`cover fixed: ${book.title.slice(0, 50)}`);
  } catch (error) {
    console.log(`cover upload failed for ${book.title.slice(0, 40)}: ${error.message}`);
  }
}
console.log('\ncleanup done');
