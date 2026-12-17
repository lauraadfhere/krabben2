import {AppwriteException, ID} from 'node-appwrite';
import {InputFile} from 'node-appwrite/file';
import {appwriteConfig, createAdminStorage} from '@/lib/appwrite/server';
import {requirePermission} from '@/lib/catalog/server';

const signatures: Record<string, (bytes: Uint8Array) => boolean> = {
  pdf: (bytes) => String.fromCharCode(...bytes.subarray(0, 5)) === '%PDF-',
  epub: (bytes) => bytes[0] === 0x50 && bytes[1] === 0x4b,
  jpg: (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8,
  jpeg: (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8,
  png: (bytes) => bytes[0] === 0x89 && String.fromCharCode(...bytes.subarray(1, 4)) === 'PNG',
  webp: (bytes) => String.fromCharCode(...bytes.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.subarray(8, 12)) === 'WEBP'
};

export async function POST(request: Request) {
  const user = await requirePermission(request, 'catalog:write');
  if (user instanceof Response) return user;

  const form = await request.formData();
  const file = form.get('file');
  const kind = form.get('kind');
  if (!(file instanceof File) || (kind !== 'cover' && kind !== 'ebook' && kind !== 'sample')) {
    return Response.json({error: 'Select a supported file to upload.'}, {status: 400});
  }

  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  const allowedExtensions = kind === 'cover'
    ? ['jpg', 'jpeg', 'png', 'webp']
    : ['pdf', 'epub'];
  const maximumSize = kind === 'cover' ? 10 : kind === 'sample' ? 15 : 50;
  const noun = kind === 'cover' ? 'Cover images' : kind === 'sample' ? 'Samples' : 'Ebooks';

  if (!allowedExtensions.includes(extension) || file.size === 0 || file.size > maximumSize * 1024 * 1024) {
    return Response.json(
      {error: `${noun} must be ${allowedExtensions.join(', ')} files under ${maximumSize} MB.`},
      {status: 400}
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!signatures[extension]?.(bytes)) {
    return Response.json({error: `This file is not a valid ${extension.toUpperCase()} file.`}, {status: 400});
  }

  const storage = createAdminStorage();
  const bucketId = kind === 'cover'
    ? appwriteConfig.bookCoversBucketId
    : appwriteConfig.ebookFilesBucketId;
  try {
    const storedFile = await storage.createFile(
      bucketId,
      ID.unique(),
      InputFile.fromBuffer(bytes, file.name)
    );
    return Response.json({fileId: storedFile.$id, fileType: extension, fileName: file.name}, {status: 201});
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 401) {
      return Response.json(
        {error: 'Appwrite is missing the files.create scope for the server API key.'},
        {status: 503}
      );
    }
    throw error;
  }
}
