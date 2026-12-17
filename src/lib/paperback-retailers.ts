import {normalizeRetailerLinks, parseRetailerLinks, type RetailerLink} from '@/lib/store/types';

export type PaperbackRetailerKey = 'lulu' | 'kobo' | 'amazon';

const presetLabels: Record<PaperbackRetailerKey, string> = {
  lulu: 'Lulu',
  kobo: 'Kobo',
  amazon: 'Amazon'
};

function matchPreset(label: string): PaperbackRetailerKey | null {
  const normalized = label.trim().toLowerCase();
  if (normalized === 'lulu') return 'lulu';
  if (normalized === 'kobo') return 'kobo';
  if (normalized.startsWith('amazon')) return 'amazon';
  return null;
}

export function splitPaperbackRetailers(links: RetailerLink[]): {
  luluUrl: string;
  koboUrl: string;
  amazonUrl: string;
  otherLines: string;
} {
  const buckets: Record<PaperbackRetailerKey, string> = {lulu: '', kobo: '', amazon: ''};
  const other: string[] = [];

  for (const link of links) {
    const preset = matchPreset(link.label);
    if (preset && !buckets[preset]) buckets[preset] = link.url;
    else other.push(`${link.label} | ${link.url}`);
  }

  return {
    luluUrl: buckets.lulu,
    koboUrl: buckets.kobo,
    amazonUrl: buckets.amazon,
    otherLines: other.join('\n')
  };
}

export function buildPaperbackRetailerLinks(input: {
  luluUrl?: string;
  koboUrl?: string;
  amazonUrl?: string;
  otherLines?: string;
}): string[] | null {
  const links: RetailerLink[] = [];

  for (const key of ['lulu', 'kobo', 'amazon'] as const) {
    const url = input[`${key}Url`]?.trim() ?? '';
    if (!url) continue;
    links.push({label: presetLabels[key], url});
  }

  const extra = (input.otherLines ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .flatMap((line) => {
      const separator = line.indexOf('|');
      if (separator < 1) return [];
      const label = line.slice(0, separator).trim();
      const url = line.slice(separator + 1).trim();
      if (!label || !url) return [];
      const preset = matchPreset(label);
      if (preset) return [];
      return [{label, url}];
    });

  links.push(...extra);
  return normalizeRetailerLinks(links) ?? [];
}

export function paperbackRetailerStatus(links: RetailerLink[]): {
  hasLulu: boolean;
  hasKobo: boolean;
  complete: boolean;
} {
  const parsed = splitPaperbackRetailers(links);
  const hasLulu = Boolean(parsed.luluUrl);
  const hasKobo = Boolean(parsed.koboUrl);
  return {hasLulu, hasKobo, complete: hasLulu && hasKobo};
}

export function parseStoredRetailerLinks(input: unknown): RetailerLink[] {
  return parseRetailerLinks(input);
}