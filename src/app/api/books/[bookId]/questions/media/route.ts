import {randomUUID} from 'node:crypto';
import type {UploadApiResponse} from 'cloudinary';
import {isUserResponse, requireUser, sameOrigin} from '@/lib/appwrite/server';
import {cloudinaryMediaPrefix, CloudinaryConfigurationError, getCloudinary} from '@/lib/cloudinary/server';
import {apiError, clientKey, handleBackendError, rateLimit} from '@/lib/catalog/server';
import {isDocumentId} from '@/lib/catalog/validation';

const maximumImageSize = 5 * 1024 * 1024;
const allowedImageFormats = ['jpg', 'jpeg', 'png', 'webp', 'gif'];

type Params = {params: Promise<{bookId: string}>};

/**
 * Image uploads for customer questions. Any signed-in customer may attach
 * images; submissions still pass staff moderation before appearing publicly.
 */
export async function POST(request: Request, {params}: Params) {
  if (!sameOrigin(request)) return apiError(403, 'cross_origin', 'Cross-origin requests are not allowed.');
  if (!rateLimit(`question-media:${clientKey(request)}`, 6, 24 * 60 * 60_000)) {
    return apiError(429, 'rate_limited', 'Too many uploads. Please try again later.');
  }
  const {bookId} = await params;
  if (!isDocumentId(bookId)) return apiError(400, 'invalid_id', 'Invalid product identifier.');

  const user = await requireUser(request);
  if (isUserResponse(user)) return user;

  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File) || !file.type.startsWith('image/')) {
    return apiError(400, 'invalid_file', 'Select an image file to upload.');
  }

  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!allowedImageFormats.includes(extension) || file.size === 0 || file.size > maximumImageSize) {
    return apiError(400, 'invalid_file', 'Choose a JPG, PNG, WebP, or GIF image under 5 MB.');
  }

  try {
    const cloudinary = getCloudinary();
    const bytes = Buffer.from(await file.arrayBuffer());
    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream({
        resource_type: 'image',
        public_id: `${cloudinaryMediaPrefix}community/${randomUUID()}`,
        overwrite: false,
        unique_filename: false,
        allowed_formats: allowedImageFormats
      }, (error, response) => {
        if (error) reject(error);
        else if (response) resolve(response);
        else reject(new Error('Cloudinary returned no upload result.'));
      });
      upload.end(bytes);
    });

    return Response.json({asset: {url: result.secure_url, publicId: result.public_id}}, {status: 201});
  } catch (error) {
    if (error instanceof CloudinaryConfigurationError) {
      return apiError(503, 'media_unavailable', 'Image uploads are temporarily unavailable.');
    }
    return handleBackendError(error, 'The image could not be uploaded.');
  }
}
