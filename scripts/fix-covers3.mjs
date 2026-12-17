import {readFile} from 'node:fs/promises';
import {parseEnv} from 'node:util';
import {Client, Databases, Query} from 'node-appwrite';
import {v2 as cloudinary} from 'cloudinary';
cloudinary.config({cloudinary_url: process.env.CLOUDINARY_URL});
const db = new Databases(new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID).setKey(process.env.APPWRITE_API_KEY));
const dbId = process.env.APPWRITE_DATABASE_ID ?? 'krabben-store';
const umptEnv = parseEnv(await readFile('C:/Users/DELL/Desktop/UMPTPLATFORM/umpt-platform/.env.local', 'utf8'));
const parseUrl = (umptEnv.PARSE_SERVER_URL ?? '').replace(/\/$/, '');
const headers = {'X-Parse-Application-Id': umptEnv.PARSE_APP_ID, 'X-Parse-REST-API-Key': umptEnv.PARSE_REST_KEY};
const {results: umpt} = await fetch(`${parseUrl}/classes/Book?limit=200`, {headers}).then(r => r.json());

async function setCover(id, source) {
  const book = await db.getDocument(dbId, 'books', id);
  const up = await cloudinary.uploader.upload(source, {folder: 'krabben-media/books', public_id: `${book.slug}-${Date.now()}`, resource_type: 'image'});
  await db.updateDocument(dbId, 'books', id, {coverUrl: up.secure_url});
  console.log('cover fixed:', book.title.slice(0, 45));
}

// BUCKKY — local UMPT public file
const buckky = await db.listDocuments(dbId, 'books', [Query.contains('title', 'BUCKKY'), Query.limit(1), Query.select(['$id'])]);
if (buckky.documents[0]) await setCover(buckky.documents[0].$id, 'C:/Users/DELL/Desktop/UMPTPLATFORM/umpt-platform/public/books/buckky-riff-mysterious-hat.webp');

// Dinosaur Notebook — UMPT now has an Amazon cover URL
const dino = await db.listDocuments(dbId, 'books', [Query.contains('title', 'Dinosaur Notebook'), Query.limit(1), Query.select(['$id'])]);
const umptDino = umpt.find(b => (b.title || '').includes('Dinosaur Notebook'));
const dinoUrl = umptDino?.cover?.url ?? umptDino?.coverImage?.url ?? umptDino?.coverImage;
if (dino.documents[0] && typeof dinoUrl === 'string' && dinoUrl.startsWith('https:')) {
  await setCover(dino.documents[0].$id, dinoUrl);
} else console.log('dino cover unavailable');
