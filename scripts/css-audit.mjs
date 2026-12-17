// Lists class names used in src/**/*.tsx that no stylesheet in src/app defines.
//   node scripts/css-audit.mjs
import {readdir, readFile} from 'node:fs/promises';
import {join} from 'node:path';

async function walk(dir, ext, out = []) {
  for (const entry of await readdir(dir, {withFileTypes: true})) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) await walk(path, ext, out);
    else if (ext.some((suffix) => entry.name.endsWith(suffix))) out.push(path);
  }
  return out;
}

const defined = new Set();
for (const file of await walk('src', ['.css'])) {
  for (const match of (await readFile(file, 'utf8')).matchAll(/\.(-?[a-zA-Z_][\w-]*)/g)) defined.add(match[1]);
}
const used = new Map();
const record = (name, file) => {
  if (!/^[a-z][a-z0-9-]*[a-z0-9]$/.test(name) || !name.includes('-')) return;
  if (!used.has(name)) used.set(name, new Set());
  used.get(name).add(file.replace(/\\/g, '/').replace(/^src\//, ''));
};
for (const file of await walk('src', ['.tsx', '.ts'])) {
  const source = await readFile(file, 'utf8');
  const chunks = [
    ...[...source.matchAll(/className=(?:"([^"]+)"|\{`([^`]+)`\}|\{'([^']+)'\})/g)].map((m) => m[1] ?? m[2] ?? m[3]),
    ...[...source.matchAll(/className=\{[^}]*?\?\s*'([^']+)'\s*:\s*'([^']+)'/g)].flatMap((m) => [m[1], m[2]]),
    ...[...source.matchAll(/class="([^"]+)"/g)].map((m) => m[1])
  ];
  for (const chunk of chunks) {
    for (const token of chunk.replace(/\$\{[^}]*\}/g, ' ').split(/\s+/)) {
      if (token && !token.endsWith('-') && !token.endsWith('--')) record(token, file);
    }
  }
}

const missing = [...used].filter(([name]) => !defined.has(name)).sort(([a], [b]) => a.localeCompare(b));
for (const [name, files] of missing) console.log(`${name.padEnd(42)} ${[...files].slice(0, 3).join(', ')}`);
console.log(`\n${missing.length} class names without a CSS rule (of ${used.size} used).`);
