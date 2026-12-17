import { bindings, defineConfig, defineWorker } from "cf/config";

const envText = (name: string, fallback?: string) => {
  const value = process.env[name] ?? fallback;
  return value === undefined ? {} : { [name]: bindings.text(value) };
};

export default defineConfig({
  worker: defineWorker({
    name: "krabben",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-04",
    compatibilityFlags: ["nodejs_compat"],
    observability: {
      enabled: true,
      logs: { enabled: true, headSamplingRate: 1, persist: true },
    },
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      APPWRITE_API_KEY: bindings.secret(),
      CLOUDINARY_URL: bindings.secret(),
      OQUMAIL_API_KEY: bindings.secret(),
      ...(process.env.KRABBEN_HAS_CRON_SECRET ? { CRON_SECRET: bindings.secret() } : {}),
      ...envText("SITE_URL", "https://krabben.co.uk"),
      ...envText("APPWRITE_ENDPOINT"),
      ...envText("APPWRITE_PROJECT_ID"),
      ...envText("APPWRITE_DATABASE_ID", "krabben-store"),
      ...envText("APPWRITE_BOOKS_COLLECTION_ID", "books"),
      ...envText("APPWRITE_BOOK_REVIEWS_COLLECTION_ID", "book-reviews"),
      ...envText("APPWRITE_BOOK_GROUPS_COLLECTION_ID", "book-groups"),
      ...envText("APPWRITE_ORDERS_COLLECTION_ID", "orders"),
      ...envText("APPWRITE_ORDER_ITEMS_COLLECTION_ID", "order-items"),
      ...envText("APPWRITE_SITE_SETTINGS_COLLECTION_ID", "site-settings"),
      ...envText("APPWRITE_SITE_PAGES_COLLECTION_ID", "site-pages"),
      ...envText("APPWRITE_BOOK_COVERS_BUCKET_ID", "book-covers"),
      ...envText("APPWRITE_EBOOK_FILES_BUCKET_ID", "ebook-files"),
      ...envText("STAFF_NOTIFICATION_EMAIL"),
    },
  }),
});
