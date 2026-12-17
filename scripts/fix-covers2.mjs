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
const jobs = [
  // kept doc -> UMPT record title fragment (same product as the deleted dupe)
  ['6b1076fc001afdf9ad0e', 'Learn Korean'],      // Let's Learn Korean
  ['6b107f6d0019168f8e9b', 'Do Not Click']       // DO NOT CLICK - Complete Edition
];
for (const [id, frag] of jobs) {
  const hit = umpt.find(b => (b.title || '').toLowerCase().includes(frag.toLowerCase()));
  const url = hit?.cover?.url ?? hit?.coverImage?.url ?? (typeof hit?.coverImage === 'string' ? hit.coverImage : '');
  if (!url?.startsWith('https:')) { console.log('no cover for', frag); continue; }
  const book = await db.getDocument(dbId, 'books', id);
  const up = await cloudinary.uploader.upload(url, {folder: 'krabben-media/books', public_id: `${book.slug}-${Date.now()}`, resource_type: 'image'});
  await db.updateDocument(dbId, 'books', id, {coverUrl: up.secure_url});
  console.log('cover fixed:', book.title.slice(0, 45));
}
