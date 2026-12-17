// Reconciles the Krabben catalog with the UMPT Parse `Book` class.
//   node --env-file=.env.local scripts/sync-umpt-catalog.mjs          (dry run)
//   node --env-file=.env.local scripts/sync-umpt-catalog.mjs --apply
//
// 1. Upgrades older seed records in place with UMPT metadata (they hold the
//    ebook files and links, so they are kept rather than re-imported).
// 2. Merges duplicate products into one keeper: children, links, files,
//    edition formats and collection memberships move over, then the duplicate
//    is deleted.
// Every touched document is written to backups/ before it changes.
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {parseEnv} from 'node:util';
import {Client, Databases, Query} from 'node-appwrite';
import sanitizeHtml from 'sanitize-html';

const apply = process.argv.includes('--apply');
const databaseId = process.env.APPWRITE_DATABASE_ID ?? 'krabben-store';
const books = process.env.APPWRITE_BOOKS_COLLECTION_ID ?? 'books';
const db = new Databases(new Client()
  .setEndpoint(process.env.APPWRITE_ENDPOINT)
  .setProject(process.env.APPWRITE_PROJECT_ID)
  .setKey(process.env.APPWRITE_API_KEY));

const umptEnv = parseEnv(await readFile(
  process.env.UMPT_ENV_FILE ?? 'C:/Users/DELL/Desktop/UMPTPLATFORM/umpt-platform/.env.local', 'utf8'));
const parseUrl = (umptEnv.PARSE_SERVER_URL ?? '').replace(/\/$/, '');
const {results: umpt = []} = await fetch(`${parseUrl}/classes/Book?limit=500`, {
  headers: {'X-Parse-Application-Id': umptEnv.PARSE_APP_ID ?? '', 'X-Parse-REST-API-Key': umptEnv.PARSE_REST_KEY ?? ''}
}).then((response) => response.json());

const slugify = (value) => String(value ?? '').toLowerCase().normalize('NFKD')
  .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 120);
const text = (value) => typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : '';
const realIsbn = (value) => /\d{9,}/.test(text(value).replace(/-/g, '')) ? text(value).slice(0, 17) : '';
const toPlain = (html) => sanitizeHtml(
  html.replace(/<\/(p|div|li|h[1-6]|blockquote|ul|ol|tr)>\s*|<br\s*\/?>\s*/gi, '\n'),
  {allowedTags: [], allowedAttributes: {}}
).replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

const upgrades = [
  {id: '6b107f6d0019168f8e9b', umptId: 'p5X0HFVfxe'},
  {id: '6b1076f2000b81a9e9c5', umptId: 'nUB9qhh757'},
  {id: '6b1076fc001afdf9ad0e', umptId: 'ugDG0MewWE'}
];

const merges = [
  {keep: '6b1830e90037f65a4275', drop: '6b1076e1001aa39a16d4'},
  {keep: '6b1830e70027ba2d8292', drop: '6b107700002e4c1e1c1f'},
  {keep: '6b1830eb00168f766f7d', drop: '6b1080150017580b0f65'},
  {keep: '6b107f6e00277f8adc19', drop: '6b108014002e4ac90092'},
  {keep: '6b107f6f000bbfbf8368', drop: '6b1080150006d612b360'}
];

const childCollections = ['editions', 'provider-links', 'product-questions', 'book-reviews'];
const memberCollections = [process.env.APPWRITE_BOOK_GROUPS_COLLECTION_ID ?? 'book-groups', 'collections', 'guides'];

async function listAll(collectionId, queries) {
  const out = [];
  let cursor;
  for (;;) {
    const page = await db.listDocuments(databaseId, collectionId, [
      ...queries, Query.limit(100), ...(cursor ? [Query.cursorAfter(cursor)] : [])
    ]).catch((error) => (error.code === 404 ? {documents: []} : Promise.reject(error)));
    out.push(...page.documents);
    if (page.documents.length < 100) return out;
    cursor = page.documents.at(-1).$id;
  }
}

const backup = {createdAt: new Date().toISOString(), updated: [], deleted: []};
const clean = ({$databaseId, $collectionId, $permissions, ...rest}) => rest;

async function update(collectionId, document, data) {
  backup.updated.push({collectionId, before: clean(document)});
  console.log(`  update ${collectionId}/${document.$id}: ${Object.keys(data).join(', ')}`);
  if (apply) await db.updateDocument(databaseId, collectionId, document.$id, data);
}

console.log(apply ? 'APPLYING changes' : 'DRY RUN (pass --apply to write)');

console.log('\n1. Upgrade older records with UMPT metadata');
for (const {id, umptId} of upgrades) {
  const record = umpt.find((item) => item.objectId === umptId);
  const doc = await db.getDocument(databaseId, books, id).catch(() => null);
  if (!record || !doc) {
    console.log(`  skip ${id}: ${!doc ? 'already gone' : 'UMPT record missing'}`);
    continue;
  }
  const raw = text(record.longDescription) || text(record.description) || text(record.excerpt);
  const isHtml = /<\/?[a-z][^>]*>/i.test(raw);
  const pages = Number(record.pageCount);
  console.log(`- "${doc.title}" -> "${text(record.title)}"`);
  await update(books, doc, {
    title: text(record.title).slice(0, 500),
    slug: slugify(text(record.slug) || text(record.title)),
    description: (isHtml ? toPlain(raw) : raw).slice(0, 4000) || doc.description,
    ...(isHtml ? {richDescriptionHtml: raw.slice(0, 16000)} : {}),
    shortDescription: text(record.excerpt).slice(0, 300) || doc.shortDescription || '',
    ...(realIsbn(record.isbn) ? {isbn: realIsbn(record.isbn)} : {}),
    ...(pages > 0 ? {pageCount: Math.round(pages)} : {}),
    ...(Array.isArray(record.authors) && record.authors.length && !/learn korean/i.test(record.authors[0])
      ? {author: record.authors.map(text).filter(Boolean).join(', ').slice(0, 200)} : {})
  });
}

console.log('\n2. Merge duplicates');
for (const {keep, drop} of merges) {
  const [keeper, loser] = await Promise.all([
    db.getDocument(databaseId, books, keep).catch(() => null),
    db.getDocument(databaseId, books, drop).catch(() => null)
  ]);
  if (!keeper || !loser) {
    console.log(`  skip ${drop}: ${!loser ? 'already removed' : 'keeper missing'}`);
    continue;
  }
  console.log(`- keep "${keeper.title.slice(0, 60)}" (${keeper.format}); drop ${drop} (${loser.format})`);

  const patch = {};
  const links = [...new Set([...(keeper.retailerLinks ?? []), ...(loser.retailerLinks ?? [])])];
  if (links.length !== (keeper.retailerLinks ?? []).length) patch.retailerLinks = links.slice(0, 20);
  if (!keeper.ebookFileId && loser.ebookFileId) patch.ebookFileId = loser.ebookFileId;
  if (!keeper.coverUrl && !keeper.coverFileId && (loser.coverUrl || loser.coverFileId)) {
    patch.coverUrl = loser.coverUrl ?? '';
    patch.coverFileId = loser.coverFileId ?? '';
  }
  if (loser.format !== keeper.format) {
    const formats = [...new Set([...(keeper.editionFormats ?? []), loser.format])];
    if (formats.length !== (keeper.editionFormats ?? []).length) patch.editionFormats = formats;
  }
  if (!keeper.pageCount && loser.pageCount) patch.pageCount = loser.pageCount;
  if (Object.keys(patch).length) await update(books, keeper, patch);

  for (const collectionId of childCollections) {
    for (const child of await listAll(collectionId, [Query.equal('bookId', [drop])])) {
      await update(collectionId, child, {bookId: keep});
    }
  }
  for (const collectionId of memberCollections) {
    for (const parent of await listAll(collectionId, [Query.contains('bookIds', [drop])])) {
      const ids = [...new Set((parent.bookIds ?? []).map((value) => (value === drop ? keep : value)))];
      await update(collectionId, parent, {bookIds: ids});
    }
  }

  backup.deleted.push({collectionId: books, before: clean(loser)});
  console.log(`  delete ${books}/${drop}`);
  if (apply) await db.deleteDocument(databaseId, books, drop);
}

if (apply) {
  await mkdir(new URL('../backups/', import.meta.url), {recursive: true});
  const file = new URL(`../backups/catalog-sync-${backup.createdAt.replace(/[:.]/g, '-')}.json`, import.meta.url);
  await writeFile(file, JSON.stringify(backup, null, 2));
  console.log(`\nBackup written: ${file.pathname}`);
}
console.log(`\n${backup.updated.length} updates, ${backup.deleted.length} deletions ${apply ? 'applied' : 'planned'}.`);
