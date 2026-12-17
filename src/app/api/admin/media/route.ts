import {randomUUID} from 'node:crypto';
import type {UploadApiResponse} from 'cloudinary';
import {
  cloudinaryMediaPrefix,
  CloudinaryConfigurationError,
  getCloudinary
} from '@/lib/cloudinary/server';
import {isUserResponse, requireUser, sameOrigin} from '@/lib/appwrite/server';

const maximumImageSize = 10 * 1024 * 1024;
const allowedImageFormats = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif', 'heic'];

type CloudinaryAsset = {
  public_id: string;
  secure_url: string;
  format: string;
  bytes: number;
  width: number;
  height: number;
  created_at: string;
};

function mediaError(error: unknown) {
  if (error instanceof CloudinaryConfigurationError) {
    return Response.json(
      {error: 'Cloudinary is not configured. Set CLOUDINARY_URL in .env.local and restart the app.'},
      {status: 503}
    );
  }

  console.error(
    'Cloudinary media request failed:',
    error instanceof Error ? error.message : 'Unknown provider error.'
  );
  return Response.json({error: 'The Cloudinary media request failed. Check the server logs and try again.'}, {status: 502});
}

export async function GET(request: Request) {
  const user = await requireUser(request, true);
  if (isUserResponse(user)) return user;

  const cursor = new URL(request.url).searchParams.get('cursor');
  if (cursor && cursor.length > 1024) {
    return Response.json({error: 'The media page cursor is invalid.'}, {status: 400});
  }

  try {
    const cloudinary = getCloudinary();
    const result = await cloudinary.api.resources({
      type: 'upload',
      resource_type: 'image',
      prefix: cloudinaryMediaPrefix,
      max_results: 30,
      direction: 'desc',
      ...(cursor ? {next_cursor: cursor} : {})
    }) as {resources: CloudinaryAsset[]; next_cursor?: string};

    return Response.json({
      assets: result.resources.map((asset) => ({
        publicId: asset.public_id,
        url: asset.secure_url,
        format: asset.format,
        bytes: asset.bytes,
        width: asset.width,
        height: asset.height,
        createdAt: asset.created_at
      })),
      nextCursor: result.next_cursor ?? null
    });
  } catch (error) {
    return mediaError(error);
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return Response.json({error: 'The request origin could not be verified.'}, {status: 403});
  }

  const user = await requireUser(request, true);
  if (isUserResponse(user)) return user;

  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File) || !file.type.startsWith('image/')) {
    return Response.json({error: 'Select an image file to upload.'}, {status: 400});
  }

  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!allowedImageFormats.includes(extension) || file.size === 0 || file.size > maximumImageSize) {
    return Response.json(
      {error: 'Choose a JPG, PNG, WebP, GIF, AVIF, or HEIC image under 10 MB.'},
      {status: 400}
    );
  }

  try {
    const cloudinary = getCloudinary();
    const bytes = Buffer.from(await file.arrayBuffer());
    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream({
        resource_type: 'image',
        public_id: `${cloudinaryMediaPrefix}${randomUUID()}`,
        overwrite: false,
        unique_filename: false,
        allowed_formats: allowedImageFormats
      }, (error, response) => {
        if (error) {
          reject(error);
        } else if (response) {
          resolve(response);
        } else {
          reject(new Error('Cloudinary returned no upload result.'));
        }
      });

      upload.end(bytes);
    });

    return Response.json({
      asset: {
        publicId: result.public_id,
        url: result.secure_url,
        format: result.format,
        bytes: result.bytes,
        width: result.width,
        height: result.height,
        createdAt: result.created_at
      }
    }, {status: 201});
  } catch (error) {
    return mediaError(error);
  }
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) {
    return Response.json({error: 'The request origin could not be verified.'}, {status: 403});
  }

  const user = await requireUser(request, true);
  if (isUserResponse(user)) return user;

  let input: {publicId?: unknown};
  try {
    input = await request.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({error: 'The request body must be valid JSON.'}, {status: 400});
    }
    throw error;
  }

  if (
    typeof input.publicId !== 'string' ||
    !input.publicId.startsWith(cloudinaryMediaPrefix) ||
    input.publicId.length > 255
  ) {
    return Response.json({error: 'Select a Krabben media image to delete.'}, {status: 400});
  }

  try {
    const cloudinary = getCloudinary();
    const result = await cloudinary.uploader.destroy(input.publicId, {
      resource_type: 'image',
      type: 'upload',
      invalidate: true
    });

    if (result.result !== 'ok') {
      return Response.json({error: 'The media image was not found.'}, {status: 404});
    }
    return Response.json({deleted: true});
  } catch (error) {
    return mediaError(error);
  }
}
