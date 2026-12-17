import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const localEnv = parseEnv(await readFile(join(root, '.env.local'), 'utf8'));
const requiredKeys = [
  'APPWRITE_ENDPOINT',
  'APPWRITE_PROJECT_ID',
  'APPWRITE_API_KEY',
  'CLOUDINARY_URL',
  'OQUMAIL_API_KEY',
];

for (const key of requiredKeys) {
  if (!localEnv[key]?.trim()) {
    throw new Error(`Missing required deployment setting: ${key} in .env.local`);
  }
}

const configKeys = [
  'SITE_URL',
  'APPWRITE_ENDPOINT',
  'APPWRITE_PROJECT_ID',
  'APPWRITE_DATABASE_ID',
  'APPWRITE_BOOKS_COLLECTION_ID',
  'APPWRITE_BOOK_REVIEWS_COLLECTION_ID',
  'APPWRITE_BOOK_GROUPS_COLLECTION_ID',
  'APPWRITE_ORDERS_COLLECTION_ID',
  'APPWRITE_ORDER_ITEMS_COLLECTION_ID',
  'APPWRITE_SITE_SETTINGS_COLLECTION_ID',
  'APPWRITE_SITE_PAGES_COLLECTION_ID',
  'APPWRITE_BOOK_COVERS_BUCKET_ID',
  'APPWRITE_EBOOK_FILES_BUCKET_ID',
  'STAFF_NOTIFICATION_EMAIL',
];
const config = Object.fromEntries(
  configKeys
    .filter((key) => localEnv[key])
    .map((key) => [key, localEnv[key]])
);
config.SITE_URL ??= 'https://krabben.co.uk';

const tempDir = await mkdtemp(join(tmpdir(), 'krabben-cloudflare-'));
const envFile = join(tempDir, '.env');
const secretsFile = join(tempDir, 'secrets.json');

try {
  await writeFile(
    envFile,
    Object.entries(config)
      .map(([key, value]) => `${key}=${JSON.stringify(value)}`)
      .join('\n')
  );
  await writeFile(
    secretsFile,
    JSON.stringify({
      APPWRITE_API_KEY: localEnv.APPWRITE_API_KEY,
      CLOUDINARY_URL: localEnv.CLOUDINARY_URL,
      OQUMAIL_API_KEY: localEnv.OQUMAIL_API_KEY,
      ...(localEnv.CRON_SECRET?.trim() ? { CRON_SECRET: localEnv.CRON_SECRET } : {}),
    }),
    { mode: 0o600 }
  );

  const childEnv = { ...process.env };
  for (const key of Object.keys(childEnv)) {
    if (
      key.startsWith('APPWRITE_') ||
      key === 'CLOUDINARY_URL' ||
      key === 'OQUMAIL_API_KEY' ||
      key === 'CRON_SECRET' ||
      key === 'BOOKSONLINE_SOURCE_DIR'
    ) {
      delete childEnv[key];
    }
  }
  Object.assign(childEnv, config, {
    KRABBEN_CLOUDFLARE_DEPLOY: '1',
    ...(localEnv.CRON_SECRET?.trim() ? { KRABBEN_HAS_CRON_SECRET: '1' } : {}),
    KRABBEN_CLOUDFLARE_ENV_DIR: tempDir,
  });

  const child = spawn(
    process.execPath,
    [
      join(root, 'node_modules', 'cf', 'bin', 'cf'),
      'deploy',
      '--secrets-file',
      secretsFile,
      ...process.argv.slice(2),
    ],
    { cwd: root, env: childEnv, stdio: 'inherit' }
  );

  const exitCode = await new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', (code, signal) => {
      if (signal) {
        reject(new Error(`Cloudflare deployment stopped by signal ${signal}`));
      } else {
        resolve(code ?? 1);
      }
    });
  });
  process.exitCode = exitCode;
} finally {
  await rm(tempDir, { recursive: true, force: true });
}
