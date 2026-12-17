<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Project notes

- Rendering: `cacheComponents` + `partialPrefetching` are on. Data-driven
  pages export `export const instant = false`; shared reads go through
  `'use cache'` functions with `cacheTag`/`cacheLife` (see
  `src/lib/catalog/repository.ts`, `src/lib/site-branding.ts`). Call
  `revalidateCatalog()` from `src/lib/catalog/server.ts` after mutations.
- Appwrite: still uses the deprecated `Databases` API on purpose (works on
  server 2.7.2). Index keys must be ≤36 chars, `[a-zA-Z0-9._-]`.
  `npm run appwrite:setup` is idempotent — safe to re-run after schema edits
  in `src/lib/catalog/entities.ts`.
- Verification: `node node_modules/typescript/bin/tsc --noEmit` and
  `node node_modules/eslint/bin/eslint.js src` (the `npx` shim is flaky on
  this Windows machine).
- `src/lib/email/oqumail.ts` is CRLF — after editing it, always re-run tsc;
  `\n` escapes in string literals have broken the build before.
- Fire-and-forget work on Cloudflare Workers must use `after()` from
  `next/server` (see `src/app/go/[linkId]/route.ts`); detached promises are
  cancelled once the response is sent.
