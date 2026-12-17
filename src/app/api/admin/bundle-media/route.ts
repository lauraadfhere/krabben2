import {randomUUID} from 'node:crypto';
import type {UploadApiResponse} from 'cloudinary';
import {
  cloudinaryMediaPrefix,
  CloudinaryConfigurationError,
  getCloudinary
} from '@/lib/cloudinary/server';
import {isUserResponse, requireUser, sameOrigin} from '@/lib/appwrite/server';

const maximumVideoSize = 50 * 1024 * 1024;
const allowedVideoFormats = ['mp4', 'webm', 'mov', 'ogv', 'ogg'];

export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return Response.json({error: 'The request origin could not be verified.'}, {status: 403});
  }
  const user = await requireUser(request, true);
  if (isUserResponse(user)) return user;

  const form = await request.formData();
  const file = form.get('file');
  if (!(file instanceof File) || !file.type.startsWith('video/')) {
    return Response.json({error: 'Select a video file to upload.'}, {status: 400});
  }

  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!allowedVideoFormats.includes(extension) || file.size === 0 || file.size > maximumVideoSize) {
    return Response.json(
      {error: 'Choose an MP4, WebM, MOV, OGV, or OGG video under 50 MB.'},
      {status: 400}
    );
  }

  try {
    const cloudinary = getCloudinary();
    const bytes = Buffer.from(await file.arrayBuffer());
    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      const upload = cloudinary.uploader.upload_stream({
        resource_type: 'video',
        public_id: `${cloudinaryMediaPrefix}bundles/${randomUUID()}`,
        overwrite: false,
        unique_filename: false,
        allowed_formats: allowedVideoFormats
      }, (error, response) => {
        if (error) reject(error);
        else if (response) resolve(response);
        else reject(new Error('Cloudinary returned no video upload result.'));
      });
      upload.end(bytes);
    });

    return Response.json({
      asset: {url: result.secure_url, format: result.format, bytes: result.bytes}
    }, {status: 201});
  } catch (error) {
    if (error instanceof CloudinaryConfigurationError) {
      return Response.json(
        {error: 'Cloudinary is not configured. Set CLOUDINARY_URL and try again.'},
        {status: 503}
      );
    }
    console.error(
      'Cloudinary bundle video upload failed:',
      error instanceof Error ? error.message : 'Unknown provider error.'
    );
    return Response.json({error: 'The video could not be uploaded. Check the server logs and try again.'}, {status: 502});
  }
}
