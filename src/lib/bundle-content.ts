import {sanitizeRichContent} from '@/lib/rich-content';

export function sanitizeBundleContent(value: unknown): string | null {
  return sanitizeRichContent(value, {allowVideoEmbeds: true});
}

export function normalizeBundleVideoUrl(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return '';
  if (typeof value !== 'string' || value.length > 2048) return null;

  try {
    const url = new URL(value.trim());
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port ||
      !(
        url.hostname === 'res.cloudinary.com' && url.pathname.includes('/video/upload/') ||
        ['youtube.com', 'www.youtube.com', 'youtu.be', 'www.youtube-nocookie.com'].includes(url.hostname) ||
        ['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'].includes(url.hostname)
      )
    ) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function bundleVideoEmbedUrl(value: string): string | null {
  const url = normalizeBundleVideoUrl(value);
  if (!url) return null;
  const parsed = new URL(url);

  if (parsed.hostname === 'youtu.be') {
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(parsed.pathname.slice(1))}`;
  }
  if (parsed.hostname === 'youtube.com' || parsed.hostname === 'www.youtube.com') {
    if (parsed.pathname === '/watch') {
      const id = parsed.searchParams.get('v');
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null;
    }
    if (parsed.pathname.startsWith('/embed/')) {
      return `https://www.youtube-nocookie.com${parsed.pathname}`;
    }
    return null;
  }
  if (parsed.hostname === 'www.youtube-nocookie.com' && parsed.pathname.startsWith('/embed/')) {
    return url;
  }
  if (parsed.hostname === 'vimeo.com' || parsed.hostname === 'www.vimeo.com') {
    const id = parsed.pathname.split('/').filter(Boolean).at(-1);
    return id && /^\d+$/.test(id) ? `https://player.vimeo.com/video/${id}` : null;
  }
  if (parsed.hostname === 'player.vimeo.com' && parsed.pathname.startsWith('/video/')) {
    return url;
  }
  return null;
}
