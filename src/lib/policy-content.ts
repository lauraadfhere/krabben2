import 'server-only';

import {cache} from 'react';
import {AppwriteException, type Models} from 'node-appwrite';
import {getTranslations} from 'next-intl/server';
import {
  appwriteConfig,
  AppwriteConfigurationError,
  createAdminDatabases
} from '@/lib/appwrite/server';
import {sanitizeRichContent} from '@/lib/rich-content';

export const policySlugs = [
  'privacy',
  'terms',
  'shipping-returns',
  'about',
  'affiliate-disclosure',
  'contact',
  'newsletter'
] as const;
export type PolicySlug = typeof policySlugs[number];

/** Footer info pages whose defaults live in the Discovery `info_<key>_*` translations. */
export const infoPageKeys = {
  about: 'about',
  'affiliate-disclosure': 'affiliate',
  contact: 'contact',
  newsletter: 'newsletter'
} as const satisfies Partial<Record<PolicySlug, string>>;
type InfoPageSlug = keyof typeof infoPageKeys;

function isInfoPageSlug(value: PolicySlug): value is InfoPageSlug {
  return value in infoPageKeys;
}

export type PolicyContent = {
  title: string;
  intro: string;
  contentHtml: string;
};

type PolicySection = {title: string; body: string};
type PolicyPageDocument = Models.Document & PolicyContent & {
  policy: PolicySlug;
  locale: string;
  updatedBy: string;
};

function isPolicySlug(value: string): value is PolicySlug {
  return policySlugs.includes(value as PolicySlug);
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export async function getDefaultPolicyContent(
  locale: string,
  policy: PolicySlug
): Promise<PolicyContent> {
  if (isInfoPageSlug(policy)) {
    const discovery = await getTranslations({locale, namespace: 'Discovery'});
    const key = infoPageKeys[policy];
    const rawSections: unknown = discovery.raw(`info_${key}_sections`);
    const sections = Array.isArray(rawSections)
      ? rawSections.filter((section): section is {heading: string; body: string} =>
        Boolean(section) && typeof section === 'object' &&
        typeof (section as {heading?: unknown}).heading === 'string' &&
        typeof (section as {body?: unknown}).body === 'string')
      : [];
    const contentHtml = sections.map((section) =>
      `<h2>${escapeHtml(section.heading)}</h2>` +
      section.body.split('\n\n').map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')
    ).join('');
    return {
      title: discovery(`info_${key}_title`),
      intro: discovery(`info_${key}_description`),
      contentHtml: sanitizeRichContent(contentHtml) ?? ''
    };
  }
  const t = await getTranslations({locale, namespace: 'Policies'});
  const rawSections: unknown = t.raw(`${policy}.sections`);
  const sections = Array.isArray(rawSections)
    ? rawSections.filter((section): section is PolicySection =>
      Boolean(section) &&
      typeof section === 'object' &&
      'title' in section &&
      'body' in section &&
      typeof section.title === 'string' &&
      typeof section.body === 'string'
    )
    : [];
  const contentHtml = sections.map((section) =>
    `<h2>${escapeHtml(section.title)}</h2><p>${escapeHtml(section.body)}</p>`
  ).join('');
  return {
    title: t(`${policy}.title`),
    intro: t(`${policy}.intro`),
    contentHtml: sanitizeRichContent(contentHtml) ?? ''
  };
}

export const getPolicyContent = cache(async (
  locale: string,
  policy: PolicySlug
): Promise<PolicyContent> => {
  const fallback = await getDefaultPolicyContent(locale, policy);
  try {
    const document = await createAdminDatabases().getDocument<PolicyPageDocument>(
      appwriteConfig.databaseId,
      appwriteConfig.sitePagesCollectionId,
      `policy-${locale}-${policy}`
    );
    const contentHtml = sanitizeRichContent(document.contentHtml);
    if (contentHtml === null) {
      console.error(`Saved ${locale} ${policy} page content is invalid; using its translation fallback.`);
      return fallback;
    }
    return {
      title: document.title,
      intro: document.intro,
      contentHtml
    };
  } catch (error) {
    if (
      error instanceof AppwriteConfigurationError ||
      error instanceof AppwriteException && error.code === 404
    ) {
      return fallback;
    }
    throw error;
  }
});

export function isValidPolicySlug(value: string): value is PolicySlug {
  return isPolicySlug(value);
}
