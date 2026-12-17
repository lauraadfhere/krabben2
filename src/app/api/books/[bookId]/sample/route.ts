import {apiError} from '@/lib/catalog/server';
import {loadSample} from '@/lib/catalog/sample';
import {isDocumentId} from '@/lib/catalog/validation';

type Params = {params: Promise<{bookId: string}>};

/** Rights-cleared preview for the in-browser sample reader. */
export async function GET(_request: Request, {params}: Params) {
  const {bookId} = await params;
  if (!isDocumentId(bookId)) return apiError(400, 'invalid_id', 'Invalid product identifier.');
  const sample = await loadSample(bookId);
  if (!sample) return apiError(404, 'no_sample', 'No sample is available for this product.');
  const {file, ...rest} = sample;
  return Response.json(
    {...rest, file: file ? {type: file.type, url: `/api/books/${encodeURIComponent(bookId)}/sample/file`} : null},
    {headers: {'Cache-Control': 'public, max-age=300, s-maxage=3600'}}
  );
}
