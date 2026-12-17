/**
 * Upload the latest BOOKSONLINE EPUB for each catalog ebook and wire sample preview.
 *
 *   node --env-file=.env.local scripts/sync-booksonline-epubs.mjs
 *   node --env-file=.env.local scripts/sync-booksonline-epubs.mjs --dry-run
 *
 * Optional: BOOKSONLINE_SOURCE_DIR (defaults to Desktop elspith folder).
 */
import {access, readdir, stat} from 'node:fs/promises';
import path from 'node:path';
import {Client, Databases, ID, Query, Storage} from 'node-appwrite';
import {InputFile} from 'node-appwrite/file';

const endpoint = process.env.APPWRITE_ENDPOINT;
const projectId = process.env.APPWRITE_PROJECT_ID;
const apiKey = process.env.APPWRITE_API_KEY;
const sourceDirectory =
  process.env.BOOKSONLINE_SOURCE_DIR ??
  'C:\\Users\\DELL\\Desktop\\elspith\\BOOKSONLINE';
const databaseId = process.env.APPWRITE_DATABASE_ID ?? 'krabben-store';
const booksCollectionId = process.env.APPWRITE_BOOKS_COLLECTION_ID ?? 'books';
const ebooksBucketId = process.env.APPWRITE_EBOOK_FILES_BUCKET_ID ?? 'ebook-files';

const dryRun = process.argv.includes('--dry-run');
const force = process.argv.includes('--force');

if (!endpoint || !projectId || !apiKey) {
  throw new Error('Set APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, and APPWRITE_API_KEY in .env.local.');
}

/** Slug → finished EPUB path under BOOKSONLINE (newest/clean export per title). */
const epubBySlug = [
  ['babbylon-a-girl-a-basket-and-the-long-road-to-marke', 'Babbylon/EPUB/Babbylon.epub'],
  [
    'the-kingdom-behind-the-clock-a-magical-adventure-through-the-lost-hours',
    'THEKINGDOMEBEHINDTHECLOCK/FINALCHAPTER/READY/The_Kingdom_Behind_the_Clock_Final.epub'
  ],
  ['learn-korean-for-beginners', 'LEARNKOREAN/EPUB/ebook2.epub'],
  [
    'do-not-click-real-stories-and-simple-habits-to-protect-your-money-passwords-and-privacy-online',
    'DONOTCLICK/ebook/EPUB/EBBOK.epub'
  ],
  ['edible-garden', 'HOWTOCAREGARDEN/EPUB/ebook.epub'],
  ['prevent-sports-injuries', 'SPORTINJURIES/EPUB/KOBOEBBOK.epub'],
  ['the-kingdom-behind-the-rainbow', 'STROYABBYS/The_Kingdom_Behind_the_Rainbow_Enhanced.epub'],
  ['the-land-of-happiness', 'THEMAGICALCIRCLE/Ebooks/EPUB/ebook.epub'],
  ['the-connection-of-personalities', 'THECONNECTIONPERONSLLATITIESL/EPUB/Ebook8.epub'],
  ['brave', 'BRAVE/EPUB/Ebook.epub'],
  [
    'a-practical-guide-for-beginners-to-learn-python-programming-step-by-step',
    'PYTHON10DAYS/EPUB/ebooks.epub'
  ],
  ['the-craftsmen-adventure', 'CRAFFSMENADVENTURES/EPUB/ebook.epub'],
  ['understand-economic', 'UNDERSTANDECONOMIC/EPUB/Ebook2.epub'],
  ['self-growth-and-strategic-building', 'SELFGROWTH/EPUB/Ebook.epub'],
  ['english-spelling-mistakes-avoid-them', 'ENGLISHMISTAKES/EPUB/Ebook.epub'],
  ['lost-in-sahara', 'LOSTINSHARA/EPUB/Ebooks.epub']
];

const client = new Client().setEndpoint(endpoint).setProject(projectId).setKey(apiKey);
const databases = new Databases(client);
const storage = new Storage(client);

async function newestEpubInFolder(relativeFolder) {
  const root = path.resolve(sourceDirectory, relativeFolder);
  const stack = [root];
  let best = null;
  while (stack.length > 0) {
    const dir = stack.pop();
    let entries;
    try {
      entries = await readdir(dir, {withFileTypes: true});
    } catch {
      continue;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) stack.push(full);
      else if (entry.isFile() && entry.name.toLowerCase().endsWith('.epub')) {
        const info = await stat(full);
        if (!best || info.mtimeMs > best.mtimeMs) {
          best = {path: full, mtimeMs: info.mtimeMs, size: info.size};
        }
      }
    }
  }
  return best?.path ?? null;
}

async function resolveEpubPath(relativePath) {
  const absolute = path.resolve(sourceDirectory, relativePath);
  try {
    await access(absolute);
    return absolute;
  } catch {
    const folder = relativePath.split('/')[0];
    const fallback = await newestEpubInFolder(folder);
    if (fallback) {
      console.warn(`  Using newest EPUB in ${folder}: ${path.relative(sourceDirectory, fallback)}`);
      return fallback;
    }
    throw new Error(`EPUB not found: ${relativePath}`);
  }
}

async function uploadEbook(filePath) {
  return storage.createFile(
    ebooksBucketId,
    ID.unique(),
    InputFile.fromPath(filePath, path.basename(filePath))
  );
}

async function main() {
  await access(sourceDirectory);
  let updated = 0;
  let skipped = 0;

  for (const [slug, relativeEpub] of epubBySlug) {
    const listing = await databases.listDocuments(databaseId, booksCollectionId, [
      Query.equal('slug', [slug]),
      Query.limit(1)
    ]);
    if (listing.documents.length === 0) {
      console.warn(`Skip "${slug}": no catalog document.`);
      skipped += 1;
      continue;
    }
    const doc = listing.documents[0];
    if (doc.format !== 'ebook') {
      console.warn(`Skip "${slug}": format is ${doc.format}.`);
      skipped += 1;
      continue;
    }
    if (doc.ebookFileId && !force) {
      console.log(`Skip "${doc.title}": already has ebook file (${doc.ebookFileId}). Use --force to replace.`);
      skipped += 1;
      continue;
    }

    const epubPath = await resolveEpubPath(relativeEpub);
    const sizeMb = (await stat(epubPath)).size / (1024 * 1024);
    console.log(`→ ${doc.title}`);
    console.log(`  ${path.relative(sourceDirectory, epubPath)} (${sizeMb.toFixed(2)} MB)`);

    if (dryRun) {
      updated += 1;
      continue;
    }

    const uploaded = await uploadEbook(epubPath);
    const oldEbookId = doc.ebookFileId;
    const oldSampleId = doc.sampleFileId;

    await databases.updateDocument(databaseId, booksCollectionId, doc.$id, {
      ebookFileId: uploaded.$id,
      samplePermission: 'owned',
      sampleFileId: uploaded.$id,
      sampleFileType: 'epub',
      status: doc.status === 'draft' ? 'published' : doc.status
    });

    for (const fileId of [oldEbookId, oldSampleId]) {
      if (fileId && fileId !== uploaded.$id) {
        try {
          await storage.deleteFile(ebooksBucketId, fileId);
        } catch {
          // Previous file may already be gone.
        }
      }
    }

    console.log(`  Uploaded ${uploaded.$id}`);
    updated += 1;
  }

  console.log(
    dryRun
      ? `Dry run complete: ${updated} titles would update, ${skipped} skipped.`
      : `Sync complete: ${updated} updated, ${skipped} skipped.`
  );
}

await main();