import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname, resolve} from 'node:path';
import ts from 'typescript';

const dryRun = process.argv.includes('--dry-run');
const recipient = process.argv.slice(2).find((argument) => argument !== '--dry-run')?.trim();
if (!recipient || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
  throw new Error('Provide a valid recipient email address.');
}

const apiKey = process.env.OQUMAIL_API_KEY;
if (!apiKey && !dryRun) {
  throw new Error('Set OQUMAIL_API_KEY in .env.local before sending test emails.');
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = await readFile(resolve(root, 'src/lib/email/oqumail.ts'), 'utf8');
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const {
  createOrderConfirmationEmail,
  createVerificationEmail,
  createWelcomeEmail,
} = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`
);
const siteUrl = process.env.SITE_URL ?? 'https://krabben.co.uk';
console.log(`Using SITE_URL=${siteUrl} for links in test messages.`);

const messages = [
  {
    label: 'Email verification',
    message: createVerificationEmail({
      email: recipient,
      name: 'Test recipient',
      locale: 'en',
      userId: 'test-user-id-not-real',
      secret: 'test-secret-not-valid-for-verification',
    }),
  },
  {
    label: 'Welcome email',
    message: createWelcomeEmail({
      email: recipient,
      name: 'Test recipient',
      locale: 'en',
    }),
  },
  {
    label: 'Order confirmation email',
    message: createOrderConfirmationEmail({
      email: recipient,
      name: 'Test recipient',
      locale: 'en',
      orderNumber: 'TEST-KB-NOT-AN-ORDER',
      currency: 'EUR',
      subtotalMinor: 1250,
      items: [{
        title: 'Test sample book',
        format: 'ebook',
        quantity: 1,
        lineTotalMinor: 1250,
      }],
    }),
  },
];

let failed = false;
for (const {label, message} of messages) {
  if (dryRun) {
    console.log(`${label}: template rendered; no email sent.`);
    continue;
  }

  const notice = 'TEST ONLY - no account or order was created and no payment was taken.';
  const response = await fetch('https://api.oqumail.com/api/v1/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to: [recipient],
      subject: `[TEST] ${message.subject}`,
      text: `${notice}\n\n${message.text}`,
      html: message.html.replace(
        '<h1 ',
        `<p style="margin:0 0 16px;font-weight:700;color:#754f00;">${notice}</p><h1 `,
      ),
      fromName: 'Krabben Books',
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (response.status !== 202) {
    console.error(`${label}: OquMail did not accept the message (HTTP ${response.status}).`);
    failed = true;
    continue;
  }

  console.log(`${label}: accepted by OquMail (HTTP 202).`);
}

if (failed) process.exitCode = 1;
