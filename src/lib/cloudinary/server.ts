import 'server-only';

import {v2 as cloudinary} from 'cloudinary';

export class CloudinaryConfigurationError extends Error {}

export const cloudinaryMediaPrefix = 'krabben-media/';

export function getCloudinary() {
  const cloudinaryUrl = process.env.CLOUDINARY_URL;
  if (!cloudinaryUrl) {
    throw new CloudinaryConfigurationError('CLOUDINARY_URL is not configured.');
  }

  let url: URL;
  try {
    url = new URL(cloudinaryUrl);
  } catch {
    throw new CloudinaryConfigurationError('CLOUDINARY_URL is invalid.');
  }

  if (
    url.protocol !== 'cloudinary:' ||
    !url.hostname ||
    !url.username ||
    !url.password
  ) {
    throw new CloudinaryConfigurationError('CLOUDINARY_URL must contain a cloud name, API key, and API secret.');
  }

  cloudinary.config({
    cloud_name: url.hostname,
    api_key: decodeURIComponent(url.username),
    api_secret: decodeURIComponent(url.password),
    secure: true
  });

  return cloudinary;
}
