'use client';

import {useEffect, useState} from 'react';
import type {SocialLinks as SocialLinksData} from '@/lib/social-links';
import {defaultSocialLinks} from '@/lib/social-links';

export function SocialLinks() {
  const [links, setLinks] = useState<SocialLinksData>(defaultSocialLinks);

  useEffect(() => {
    let active = true;
    fetch('/api/social-links')
      .then(async (response) => {
        if (!response.ok) throw new Error('Social links are unavailable.');
        return response.json() as Promise<SocialLinksData>;
      })
      .then((socialLinks) => {
        if (active) setLinks(socialLinks);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="header-social-links" role="group" aria-label="Social profiles">
      <a
        className="header-social-link"
        href={links.youtubeUrl}
        aria-label="YouTube"
        {...(links.youtubeUrl !== '#' ? {target: '_blank', rel: 'noopener noreferrer'} : {})}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M22 8.2a3 3 0 0 0-2.1-2.1C18 5.6 12 5.6 12 5.6s-6 0-7.9.5A3 3 0 0 0 2 8.2a31 31 0 0 0-.5 3.8 31 31 0 0 0 .5 3.8 3 3 0 0 0 2.1 2.1c1.9.5 7.9.5 7.9.5s6 0 7.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-3.8 31 31 0 0 0-.5-3.8Z" />
          <path d="m10 15 5-3-5-3z" />
        </svg>
      </a>
      <a
        className="header-social-link"
        href={links.linkedinUrl}
        aria-label="LinkedIn"
        {...(links.linkedinUrl !== '#' ? {target: '_blank', rel: 'noopener noreferrer'} : {})}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M8 10v7m0-10h.01M12 17v-7m0 3a3 3 0 0 1 6 0v4" />
        </svg>
      </a>
    </div>
  );
}
