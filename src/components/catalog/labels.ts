type Translator = {
  (key: string, values?: Record<string, string | number>): string;
  has: (key: string) => boolean;
};

/** Human label for taxonomy values (formats, product types, interiors…), falling back to a readable form. */
export function valueLabel(t: Translator, value: string): string {
  if (!value) return '';
  const key = `values.${value}`;
  if (t.has(key)) return t(key);
  return value.replace(/[-_]/g, ' ').replace(/^./, (char) => char.toUpperCase());
}

export function languageLabel(locale: string, code: string): string {
  if (!code) return '';
  try {
    return new Intl.DisplayNames([locale], {type: 'language'}).of(code) ?? code;
  } catch {
    return code;
  }
}

export function countryLabel(locale: string, code: string): string {
  if (!code || code === 'WW') return '';
  try {
    return new Intl.DisplayNames([locale], {type: 'region'}).of(code) ?? code;
  } catch {
    return code;
  }
}
