import {Client, Databases, Query} from 'node-appwrite';
import {v2 as cloudinary} from 'cloudinary';
cloudinary.config({cloudinary_url: process.env.CLOUDINARY_URL});
const db = new Databases(new Client().setEndpoint(process.env.APPWRITE_ENDPOINT).setProject(process.env.APPWRITE_PROJECT_ID).setKey(process.env.APPWRITE_API_KEY));
const dbId = process.env.APPWRITE_DATABASE_ID ?? 'krabben-store';
const zilos = [
  ['6b1830f5003b3f1dd58f', 'zilo-whispering-cave', 'zilo-whispering-cave.webp'],
  ['6b1830f60012a53629f0', 'zilo-river-runs-backwards', 'zilo-river-runs-backwards.webp'],
  ['6b1830f6002adcd38bc7', 'zilo-mountain-of-almost', 'zilo-mountain-of-almost.webp']
];
for (const [id, slug, file] of zilos) {
  const up = await cloudinary.uploader.upload('C:/Users/DELL/Desktop/UMPTPLATFORM/umpt-platform/public/books/' + file, {folder: 'krabben-media/books', public_id: slug + '-' + Date.now(), resource_type: 'image'});
  await db.updateDocument(dbId, 'books', id, {coverUrl: up.secure_url});
  console.log('zilo cover fixed:', slug);
}
