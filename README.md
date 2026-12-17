# Krabben

A multilingual Next.js application using the App Router, TypeScript, and
[next-intl](https://next-intl.dev/). English (`en`), French (`fr`), and Arabic
(`ar`) are supported. Arabic pages use right-to-left layout.

The homepage storefront styling follows the existing WordPress reference. Its
Krabben Books logo is served from `public/krabben-books-horizontal.png`.

## Appwrite setup

Copy `.env.example` to `.env.local` and set your project settings. Keep the
server API key private: `.env.local` is gitignored, and the key is never sent
to the browser.

The setup key needs the `databases`, `collections`, `attributes`, `indexes`,
`documents`, `buckets`, and `files` read/write scopes. To grant administrator
access, also add `users.read` and `users.write`. Run the idempotent setup to
create the books, orders, reviews, bundle/series, site-settings, and editable
site-pages collections and indexes, plus public-cover and private-ebook storage buckets:

```bash
npm run appwrite:setup
```

The same setup also creates the discovery-catalog collections (authors,
publishers, categories, providers, editions, provider links, collections,
guides, product questions, newsletter subscribers, contact messages,
analytics events, and audit logs). Index keys must be 36 characters or
shorter; the script is idempotent and safe to re-run.

## Discovery catalog

Beyond the cart/storefront, the site runs an Amazon-style discovery layer.
Staff manage every entity from `/<locale>/admin/catalog` (products, authors,
publishers, categories, providers, editions, provider links, collections,
guides, Q&A moderation, contact inbox, newsletter subscribers). Each book's
discovery metadata (subtitle, badges, taxonomy, editorial fields, sample) is
edited from `/<locale>/admin/books/<bookId>/discovery`, which also runs
publish-quality checks.

Public surfaces: `/catalog` (sidebar filters, grid/list, sort), `/categories`,
`/authors`, `/publishers`, `/collections`, `/guides`, `/about`, `/contact`,
`/affiliate-disclosure`, `/newsletter`, and per-format landing pages
(`/ebooks`, `/audiobooks`, `/journals`, `/workbooks`). Product pages gain
provider buy buttons, a Q&A section, review search and summary, JSON-LD
structured data, related products, and a recently-viewed rail.

Outbound retailer links route through `/go/<linkId>`, which validates the
destination against the provider's allowed domains, records a click event via
`after()`, then redirects. Broken links surface on `/link-unavailable`.
Analytics events (page views, searches, outbound clicks, experience ratings)
land in the `analytics-events` collection and are aggregated on
`/<locale>/admin/analytics`; admin mutations write `audit-logs` rows viewable
at `/<locale>/admin/audit`.

Customers can ask/answer product questions (staff-moderated) and read an
authorized excerpt in the built-in sample reader when a book's
`samplePermission` allows it. Newsletter signup stores subscribers and sends
a confirmation email; contact and takedown requests create inbox records and
notify `STAFF_NOTIFICATION_EMAIL` when set.

`/api/jobs/run?job=<name>` executes scheduled maintenance (currently
`link-check`) and requires the `CRON_SECRET` bearer token. `/api/v1/*` is a
versioned, read-only public API served from the cached catalog snapshot.
`/api/health` reports service status for monitoring.

Books store a format (`ebook` or `paperback`), localized language code, ISBN,
optional page count and direct video URL, price in EUR cents, publication
status, stock, categories, cover file ID, and private ebook file ID. Run
`npm run appwrite:setup` to add the optional page-count and video URL attributes
to an existing Appwrite database. Each book can also include up to eight additional
gallery images, uploaded from the admin inventory form and displayed beside
the cover; customers can open any image in the full-size viewer. Run
`npm run appwrite:setup` to add the gallery attribute before uploading images
to an existing Appwrite project. They can also have up to eight labeled HTTPS purchase links per book, including
notebooks. Add a separate line for every retailer, marketplace, or shop where
that specific item is available; these links are not limited to Amazon. When
retailer links are set, the book page offers those destinations instead of
adding the book to the local cart; checkout also rejects those books if they
remain in an older cart. Retailer-only books can leave their local price blank.

Visitors can leave one review per published book without an account. New
reviews are pending until a store administrator approves them; only approved
reviews are shown publicly. Administrators can create published bundles or
series from two or more published books. Those groups are displayed on each
member book's detail page. The admin dashboard stores the YouTube and LinkedIn
header URLs in `site-settings`; use `#` to leave either link unset. Customers
can update their display name and upload a profile photo from their account;
profile photos are stored in Cloudinary. Administrators can upload a favicon in
the admin Settings page; its Cloudinary URL is stored in `site-settings` and
served to the storefront through the dynamic `/api/site-icon` route. Run
`npm run appwrite:setup` to add the optional `faviconUrl` attribute to an
existing Appwrite project.

Order lines retain the purchased book title and price.
Digital downloads are delivered through an authenticated endpoint only after
the customer's order is marked paid, processing, or fulfilled.

The customer cart is stored in the browser, but checkout reloads published
books from Appwrite and calculates prices and stock on the server. Submitting
checkout creates a pending order request only: it does not charge or reserve
inventory. The store must confirm shipping and payment separately before
fulfilment. The privacy, terms, and shipping/returns pages contain starter
copy and must be reviewed and completed by the store owner before launch.
Store administrators can edit those pages for each supported language from
`/<locale>/admin/pages`; saved content is sanitized before it appears publicly.

When Appwrite configuration is missing during local development, the public
catalog shows a clearly labeled set of non-purchasable sample books so the UI
can be previewed. This fallback is disabled in production and does not create
or save records in Appwrite.

Register a customer account at `/<locale>/account/access`. To grant an existing
customer store-admin access, run:

```bash
npm run appwrite:grant-admin -- reader@example.com
```

This adds the server-controlled `storeadmin` user label. Only users with that
label can access `/<locale>/admin` or the admin APIs. Payment processing is
not configured; an administrator must update order statuses after payment is
verified externally.

To import starter books from your local BOOKSONLINE folder, set
`BOOKSONLINE_SOURCE_DIR` and `CLOUDINARY_URL` in `.env.local`, configure the
Appwrite API key, and run `npm run appwrite:seed-catalog` after
`npm run appwrite:setup`. The import is idempotent, stores book covers in
Cloudinary and ebook files in Appwrite, and creates three ebooks plus the Garden
Notes paperback as unpublished drafts with no price or stock set; review each
item and set its price before publishing.

## Cloudinary media library

Set `CLOUDINARY_URL` in the ignored `.env.local` file using the URL from your
Cloudinary console. The Cloudinary API secret must stay server-side; never add
it to a `NEXT_PUBLIC_` variable. Restart the dev server after changing the
environment file.

Users must sign in through the Appwrite admin page and have the
`storeadmin` label to use `/<locale>/admin/media`. The media library stores
JPG, PNG, WebP, GIF, AVIF, and HEIC images in the `krabben-media/` Cloudinary
folder, up to 10 MB per image. The Cloudinary API credentials need permission
to upload, list, and delete assets. New book cover uploads from the admin
inventory are stored in Cloudinary; private ebook files remain in Appwrite.

## Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The default locale is
English, and locale-prefixed pages are available at `/en`, `/fr`, and `/ar`.

## Deploy to Cloudflare Workers

Set the Appwrite and Cloudinary values described above in `.env.local`, then
deploy the `krabben` Worker with:

```bash
npm run deploy:vinext
```

The deploy command uses `.env.local` for Worker configuration and uploads the
declared `APPWRITE_API_KEY`, `CLOUDINARY_URL`, `OQUMAIL_API_KEY`, and
`CRON_SECRET` values as encrypted secrets. It excludes local-only settings
such as `BOOKSONLINE_SOURCE_DIR`. Keep `.env.local` private and out of
version control.

## Transactional email

Set `OQUMAIL_API_KEY` in the ignored `.env.local` file. The app uses OquMail's
HTTPS send API for localized account welcome and order-request confirmation
emails; the API key stays server-side and is uploaded as an encrypted Worker
secret during deployment. Newsletter confirmations and staff inbox
notifications (contact, takedown, publisher claims) use the same transport;
set `STAFF_NOTIFICATION_EMAIL` to the mailbox that should receive them.
The email layouts use Krabben's yellow and ink colors
without a logo or branded header. Order emails make clear that an order request
is not a payment confirmation.

To send marked test versions of both templates to a mailbox, run
`node --env-file=.env.local scripts/send-test-emails.mjs recipient@example.com`.
The order example is clearly marked as a test and does not create an order.

## Domain and search indexing

Set `SITE_URL` in `.env.local` and in the production hosting environment to
the public HTTPS origin (currently `https://krabben.co.uk`). It drives localized
canonical URLs, language alternates, Open Graph/Twitter metadata, `/robots.txt`,
and `/sitemap.xml`. Point the domain's DNS records at the hosting provider and
enable HTTPS there; those domain and certificate settings are managed outside
this repository.

```bash
npm run lint
npm run build
npm start
```

## Add a language

1. Add its locale code to `locales` in `src/i18n/routing.ts`.
2. Create `messages/<locale>.json` with the same message keys as the other
   translation files.
3. Add the language's display name to `localeNames` in
   `src/components/locale-switcher.tsx`.
4. Set `dir="rtl"` for right-to-left languages in
   `src/app/[locale]/layout.tsx`.

Translations are loaded in `src/i18n/request.ts`. Add page content under the
appropriate namespace in each message file, then access it in Server
Components with `getTranslations` from `next-intl/server`.
