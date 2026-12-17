import type {FieldDef} from '@/lib/catalog/entities';
import {sanitizeRichContent} from '@/lib/rich-content';

export function slugify(value: string, maxLength = 160): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLength)
    .replace(/-+$/g, '');
}

export function isSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

/** Returns the normalized ISBN-10/13 (digits and X only) or null when the checksum fails. */
export function normalizeIsbn(raw: string): string | null {
  const value = raw.replace(/[\s-]/g, '').toUpperCase();
  if (/^\d{9}[\dX]$/.test(value)) {
    const sum = [...value].reduce(
      (total, char, index) => total + (char === 'X' ? 10 : Number(char)) * (10 - index),
      0
    );
    return sum % 11 === 0 ? value : null;
  }
  if (/^\d{13}$/.test(value)) {
    const sum = [...value.slice(0, 12)].reduce(
      (total, char, index) => total + Number(char) * (index % 2 === 0 ? 1 : 3),
      0
    );
    return (10 - (sum % 10)) % 10 === Number(value[12]) ? value : null;
  }
  return null;
}

export function normalizeHttpsUrl(raw: string): string | null {
  if (raw.length > 2048) return null;
  try {
    const url = new URL(raw.trim());
    if (url.protocol !== 'https:' || url.username || url.password || !url.hostname.includes('.')) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function isDomain(value: string): boolean {
  return value.length <= 253 &&
    /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(value);
}

/** True when `hostname` equals one of the domains or is a subdomain of it. */
export function hostMatchesDomains(hostname: string, domains: readonly string[]): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  return domains.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

export function isDocumentId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-zA-Z0-9._-]{1,36}$/.test(value);
}

export function isCloudinaryImageUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' &&
      url.hostname === 'res.cloudinary.com' &&
      !url.username && !url.password &&
      url.pathname.includes('/image/upload/');
  } catch {
    return false;
  }
}

export type FieldErrors = Record<string, string>;

type ValidateOptions = {
  /** Only validate keys present in the input (PATCH semantics). */
  partial?: boolean;
  /** Allow writing readonly fields (server-maintained values). */
  includeReadonly?: boolean;
};

function asList(value: unknown): unknown[] | null {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    return value.split(/\r?\n|,(?=\s*\S)/).map((item) => item.trim()).filter(Boolean);
  }
  return value === undefined || value === null ? [] : null;
}

/**
 * Validates and normalizes a JSON payload against catalog field definitions.
 * Returns cleaned data and a map of field keys to error codes.
 */
export function validateFields(
  fields: readonly FieldDef[],
  input: Record<string, unknown>,
  {partial = false, includeReadonly = false}: ValidateOptions = {}
): {data: Record<string, unknown>; errors: FieldErrors} {
  const data: Record<string, unknown> = {};
  const errors: FieldErrors = {};

  for (const field of fields) {
    if (field.readonly && !includeReadonly) continue;
    const present = Object.prototype.hasOwnProperty.call(input, field.key);
    if (partial && !present) continue;
    let raw = input[field.key];

    if (field.type === 'slug' && (raw === undefined || raw === '') && field.slugFrom) {
      const source = input[field.slugFrom];
      raw = typeof source === 'string' ? slugify(source, field.max) : '';
    }

    const empty = raw === undefined || raw === null || raw === '' ||
      (Array.isArray(raw) && raw.length === 0);

    if (empty) {
      if (field.required && field.type !== 'boolean') {
        if (field.default !== undefined && !partial) {
          data[field.key] = field.default;
        } else {
          errors[field.key] = 'required';
        }
        continue;
      }
      if (field.type === 'boolean') data[field.key] = field.default === true;
      else if (field.type === 'refs' || field.type === 'list') data[field.key] = [];
      else if (field.type === 'number' || field.type === 'datetime' || field.type === 'select') {
        data[field.key] = field.default ?? null;
      } else data[field.key] = '';
      continue;
    }

    switch (field.type) {
      case 'text':
      case 'textarea':
      case 'html': {
        if (typeof raw !== 'string') { errors[field.key] = 'invalid'; break; }
        const value = field.type === 'html'
          ? (sanitizeRichContent(raw, {maxLength: field.max ?? 100000}) ?? '')
          : raw.trim().replace(/\u0000/g, '');
        if (field.max && value.length > field.max) { errors[field.key] = 'tooLong'; break; }
        data[field.key] = value;
        break;
      }
      case 'slug': {
        const value = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
        if (!isSlug(value) || (field.max !== undefined && value.length > field.max)) {
          errors[field.key] = 'invalidSlug';
          break;
        }
        data[field.key] = value;
        break;
      }
      case 'url': {
        const value = typeof raw === 'string' ? normalizeHttpsUrl(raw) : null;
        if (!value) { errors[field.key] = 'invalidUrl'; break; }
        data[field.key] = value;
        break;
      }
      case 'image': {
        const value = typeof raw === 'string' ? raw.trim() : '';
        if (!isCloudinaryImageUrl(value) || value.length > 2048) {
          errors[field.key] = 'invalidImage';
          break;
        }
        data[field.key] = value;
        break;
      }
      case 'email': {
        const value = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
        if (value.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
          errors[field.key] = 'invalidEmail';
          break;
        }
        data[field.key] = value;
        break;
      }
      case 'number': {
        const value = typeof raw === 'number' ? raw : typeof raw === 'string' ? Number(raw) : Number.NaN;
        if (
          !Number.isFinite(value) ||
          (!field.float && !Number.isSafeInteger(value)) ||
          (field.min !== undefined && value < field.min) ||
          (field.max !== undefined && value > field.max)
        ) {
          errors[field.key] = 'invalidNumber';
          break;
        }
        data[field.key] = field.float ? Math.round(value * 100) / 100 : value;
        break;
      }
      case 'boolean':
        if (typeof raw !== 'boolean') { errors[field.key] = 'invalid'; break; }
        data[field.key] = raw;
        break;
      case 'select':
        if (typeof raw !== 'string' || !field.options?.includes(raw)) {
          errors[field.key] = 'invalidOption';
          break;
        }
        data[field.key] = raw;
        break;
      case 'datetime': {
        const date = typeof raw === 'string' ? new Date(raw) : Number.NaN;
        if (!(date instanceof Date) || Number.isNaN(date.getTime())) {
          errors[field.key] = 'invalidDate';
          break;
        }
        data[field.key] = date.toISOString();
        break;
      }
      case 'ref':
        if (!isDocumentId(raw)) { errors[field.key] = 'invalidReference'; break; }
        data[field.key] = raw;
        break;
      case 'refs': {
        const list = asList(raw);
        if (
          !list ||
          list.length > (field.maxItems ?? 50) ||
          !list.every(isDocumentId) ||
          new Set(list).size !== list.length
        ) {
          errors[field.key] = 'invalidReference';
          break;
        }
        data[field.key] = list;
        break;
      }
      case 'list': {
        const list = asList(raw);
        if (!list || list.length > (field.maxItems ?? 20)) { errors[field.key] = 'tooMany'; break; }
        const values: string[] = [];
        for (const item of list) {
          if (typeof item !== 'string') { errors[field.key] = 'invalid'; break; }
          let value = item.trim();
          if (field.itemPattern === 'url') {
            const url = normalizeHttpsUrl(value);
            if (!url) { errors[field.key] = 'invalidUrl'; break; }
            value = url;
          } else if (field.itemPattern === 'domain') {
            value = value.toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '');
            if (!isDomain(value)) { errors[field.key] = 'invalidDomain'; break; }
          } else if (field.itemPattern === 'tag') {
            value = slugify(value, field.max);
            if (!value) continue;
          }
          if (field.max && value.length > field.max) { errors[field.key] = 'tooLong'; break; }
          if (!values.includes(value)) values.push(value);
        }
        if (!errors[field.key]) data[field.key] = values;
        break;
      }
    }
  }

  return {data, errors};
}
