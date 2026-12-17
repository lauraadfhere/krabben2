import {AppwriteException} from 'node-appwrite';
import {appwriteConfig, createAdminStorage} from '@/lib/appwrite/server';
import {apiError} from '@/lib/catalog/server';
import {loadSample} from '@/lib/catalog/sample';
import {isDocumentId} from '@/lib/catalog/validation';

type Params = {params: Promise<{bookId: string}>};

const contentTypes = {pdf: 'application/pdf', epub: 'application/epub+zip'} as const;

/** Streams an uploaded PDF/EPUB sample inline for the sample reader. */
export async function GET(_request: Request, {params}: Params) {
  const {bookId} = await params;
  if (!isDocumentId(bookId)) return apiError(400, 'invalid_id', 'Invalid product identifier.');
  const sample = await loadSample(bookId);
  if (!sample?.file) return apiError(404, 'no_sample', 'No sample file is available for this product.');
  try {
    const content = await createAdminStorage().getFileView(appwriteConfig.ebookFilesBucketId, sample.file.fileId);
    return new Response(content, {
      headers: {
        'Content-Type': contentTypes[sample.file.type],
        'Content-Disposition': `inline; filename="sample.${sample.file.type}"`,
        'Cache-Control': 'public, max-age=300, s-maxage=3600',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) {
      return apiError(404, 'no_sample', 'The sample file was not found.');
    }
    throw error;
  }
}
