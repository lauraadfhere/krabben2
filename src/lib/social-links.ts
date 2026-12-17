export type SocialLinks = {
  youtubeUrl: string;
  linkedinUrl: string;
};

export const defaultSocialLinks: SocialLinks = {
  youtubeUrl: '#',
  linkedinUrl: '#'
};

function isAllowedHost(hostname: string, platform: 'youtube' | 'linkedin') {
  const host = hostname.toLowerCase();
  if (platform === 'youtube') {
    return host === 'youtu.be' || host === 'youtube.com' || host.endsWith('.youtube.com');
  }
  return host === 'linkedin.com' || host.endsWith('.linkedin.com');
}

export function normalizeSocialUrl(
  input: unknown,
  platform: 'youtube' | 'linkedin'
): string | null {
  if (input === '#') return '#';
  if (typeof input !== 'string' || input.length > 2048) return null;

  const value = input.trim();
  if (!value || value === '#') return '#';

  try {
    const url = new URL(value);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      !isAllowedHost(url.hostname, platform)
    ) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}
