// Read-only catalog audit against the UMPT Parse `Book` class.
//   node --env-file=.env.local scripts/catalog-audit.mjs [--json]
//
// Reports UMPT titles missing from Krabben and Krabben products that share a
// normalized title + format (duplicates). Writes nothing.
import {readFile} from 'node:fs/promises';
import {parseEnv} from 'node:util';
import {Client, Databases, Query} from 'node-appwrite';

const databaseId = process.env.APPWRITE_DATABASE_ID ?? 'krabben-store';
const booksCollection = process.env.APPWRITE_BOOKS_COLLECTION_ID ?? 'books';
const db = new Databases(new Client()
  .setEndpoint(process.env.APPWRITE_ENDPOINT)
  .setProject(process.env.APPWRITE_PROJECT_ID)
  .setKey(process.env.APPWRITE_API_KEY));

const umptEnv = parseEnv(await readFile(
  process.env.UMPT_ENV_FILE ?? 'C:/Users/DELL/Desktop/UMPTPLATFORM/umpt-platform/.env.local', 'utf8'));
const parseUrl = (umptEnv.PARSE_SERVER_URL ?? '').replace(/\/$/, '');
const parseHeaders = {
  'X-Parse-Application-Id': umptEnv.PARSE_APP_ID ?? '',
  'X-Parse-REST-API-Key': umptEnv.PARSE_REST_KEY ?? ''
};

export const normalizeTitle = (value) => String(value ?? '')
  .toLowerCase()
  .normalize('NFKD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

async function listAll(collectionId, queries = []) {
  const documents = [];
  let cursor;
  for (;;) {
    const page = await db.listDocuments(databaseId, collectionId, [
      ...queries, Query.limit(100), ...(cursor ? [Query.cursorAfter(cursor)] : [])
    ]);
    documents.push(...page.documents);
    if (page.documents.length < 100) return documents;
    cursor = page.documents[page.documents.length - 1].$id;
  }
}

const books = await listAll(booksCollection, [Query.select([
  '$id', '$createdAt', 'slug', 'title', 'format', 'status', 'coverUrl', 'coverFileId', 'retailerLinks',
  'priceMinor', 'ebookFileId', 'createdBy', 'productType', 'categories'
])]);
const {results: umpt = []} = await fetch(`${parseUrl}/classes/Book?limit=500`, {headers: parseHeaders}).then((r) => r.json());

const byTitle = new Map();
for (const book of books) {
  const key = normalizeTitle(book.title);
  byTitle.set(key, [...(byTitle.get(key) ?? []), book]);
}

const missing = umpt.filter((record) => !byTitle.has(normalizeTitle(record.title)));
const duplicates = [...byTitle.values()].filter((group) => group.length > 1);

const row = (book) => [
  book.$id, book.status.padEnd(9), String(book.format).padEnd(9), String(book.productType ?? '').padEnd(12),
  book.coverUrl || book.coverFileId ? 'cover' : 'NOCOVER', `links:${(book.retailerLinks ?? []).length}`,
  `price:${book.priceMinor}`, book.ebookFileId ? 'file' : '-', book.createdBy, book.$createdAt.slice(0, 10)
].join(' ');

if (process.argv.includes('--json')) {
  console.log(JSON.stringify({books, missing: missing.map((r) => r.title), duplicates: duplicates.map((g) => g.map((b) => b.$id))}, null, 2));
} else {
  console.log(`Krabben products: ${books.length}  UMPT books: ${umpt.length}\n`);
  console.log(`Missing from Krabben (${missing.length}):`);
  for (const record of missing) console.log(`  - ${record.title} [${record.format ?? ''} / ${record.category ?? ''}]`);
  console.log(`\nSame-title groups (${duplicates.length}):`);
  for (const group of duplicates) {
    console.log(`  ${group[0].title.slice(0, 90)}`);
    for (const book of group) console.log(`    ${row(book)}`);
  }
  console.log('\nAll products:');
  for (const book of [...books].sort((a, b) => a.title.localeCompare(b.title))) console.log(`  ${row(book)}  ${book.title.slice(0, 70)}`);
}
