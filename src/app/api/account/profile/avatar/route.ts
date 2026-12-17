import {randomUUID} from 'node:crypto';
import {AppwriteException} from 'node-appwrite';
import type {UploadApiResponse} from 'cloudinary';
import {
  CloudinaryConfigurationError,
  cloudinaryMediaPrefix,
  getCloudinary
} from '@/lib/cloudinary/server';
import {
  createSessionAccount,
  isUserResponse,
  requireUser,
  sameOrigin
} from '@/lib/appwrite/server';

const maximumImageSize = 5 * 1024 * 1024;
const allowedImageFormats = ['jpg', 'jpeg', 'png', 'webp', 'avif'];

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return Response.json({error: 'This request is not allowed.'}, {status: 403});
  }

  const user = await requireUser(request);
  if (isUserResponse(user)) return user;

  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > maximumImageSize + 16_384) {
    return Response.json({error: 'Choose a profile image under 5 MB.'}, {status: 413});
  }

  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File) || !file.type.startsWith('image/')) {
    return Response.json({error: 'Choose an image file for your profile.'}, {status: 400});
  }

  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!allowedImageFormats.includes(extension) || file.size === 0 || file.size > maximumImageSize) {
    return Response.json(
      {error: 'Choose a JPG, PNG, WebP, or AVIF image under 5 MB.'},
      {status: 400}
    );
  }

  const account = await createSessionAccount();
  if (!account) {
    return Response.json({error: 'Sign in to update your profile photo.'}, {status: 401});
  }

  let uploadedPublicId: string | undefined;
  try {
    const cloudinary = getCloudinary();
    const bytes = Buffer.from(await file.arrayBuffer());
    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream({
        resource_type: 'image',
        public_id: `${cloudinaryMediaPrefix}profile-avatars/${user.$id}/${randomUUID()}`,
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
    uploadedPublicId = result.public_id;

    await account.updatePrefs({
      ...user.prefs,
      profileAvatarUrl: result.secure_url
    });
    return Response.json({avatarUrl: result.secure_url}, {status: 200});
  } catch (error) {
    if (uploadedPublicId) {
      try {
        await getCloudinary().uploader.destroy(uploadedPublicId, {resource_type: 'image'});
      } catch (cleanupError) {
        console.error(
          'Could not clean up an unused profile image:',
          cleanupError instanceof Error ? cleanupError.message : 'Unknown cleanup error.'
        );
      }
    }
    if (error instanceof CloudinaryConfigurationError) {
      return Response.json({error: 'Profile image storage is not configured.'}, {status: 503});
    }
    if (error instanceof AppwriteException && error.code === 401) {
      return Response.json({error: 'Your session has expired. Please sign in again.'}, {status: 401});
    }
    console.error(
      'Profile image update failed:',
      error instanceof Error ? error.message : 'Unknown provider error.'
    );
    return Response.json({error: 'The profile image could not be saved.'}, {status: 502});
  }
}
