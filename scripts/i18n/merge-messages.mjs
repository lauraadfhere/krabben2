// Merges the discovery/admin-catalog message fragments into messages/<locale>.json.
// Locale fragments override the English base, so every key always exists.
import {readFile, writeFile} from 'node:fs/promises';

const root = new URL('../../', import.meta.url);
const read = async (path) => JSON.parse(await readFile(new URL(path, root), 'utf8'));

function deepMerge(target, source) {
  for (const [key, value] of Object.entries(source)) {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      target[key] = deepMerge(target[key] && typeof target[key] === 'object' ? target[key] : {}, value);
    } else {
      target[key] = value;
    }
  }
  return target;
}

const base = deepMerge(await read('scripts/i18n/discovery.en.json'), await read('scripts/i18n/admin-catalog.en.json'));
for (const locale of ['en', 'fr', 'ar']) {
  const messages = await read(`messages/${locale}.json`);
  const fragment = structuredClone(base);
  if (locale !== 'en') {
    deepMerge(fragment, await read(`scripts/i18n/discovery.${locale}.json`));
    try {
      deepMerge(fragment, await read(`scripts/i18n/admin-catalog.${locale}.json`));
    } catch {
      // No translated admin fragment yet: English admin labels are used.
    }
  }
  deepMerge(messages, fragment);
  await writeFile(new URL(`messages/${locale}.json`, root), `${JSON.stringify(messages, null, 2)}\n`);
  console.log(`Updated messages/${locale}.json`);
}
