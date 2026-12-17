import {AppwriteException, Query} from 'node-appwrite';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Suspense} from 'react';
import {redirect} from 'next/navigation';
import {AdminHubGrid} from '@/components/admin/AdminHubGrid';
import {AdminAccessDenied, AdminSetupRequired} from '@/components/admin/AdminAccessPanels';
import {AdminDashboard} from '@/components/admin-dashboard';
import {AdminInsights, AdminInsightsLoading} from '@/components/admin-insights';
import {Loader} from '@/components/loader';
import {
  appwriteConfig,
  AppwriteConfigurationError,
  createAdminDatabases,
  getCurrentUser,
  storeAdminLabel
} from '@/lib/appwrite/server';
import type {
  BookDocument,
  BookGroupDocument,
  BookReviewDocument,
  OrderDocument
} from '@/lib/store/types';
import {accountSignInPath} from '@/lib/account-redirect';
import {routing} from '@/i18n/routing';
import {summarizeAdminDashboardStats, type AdminDashboardStats} from '@/lib/admin/dashboard-stats';
import {listAllDocuments} from '@/lib/catalog/admin';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

function DashboardLoading({label}: {label: string}) {
  return (
    <main className="portal-page admin-loading-page">
      <Loader size={56} label={label} />
      <p className="shelf-message">{label}</p>
    </main>
  );
}

async function AdminContent({locale}: {locale: string}) {
  const t = await getTranslations('Admin');
  const user = await getCurrentUser();
  if (!user) redirect(accountSignInPath(locale, `/${locale}/admin`));

  if (!user.labels.includes(storeAdminLabel)) {
    return (
      <AdminAccessDenied
        locale={locale}
        title={t('accessDeniedTitle')}
        body={t('accessDeniedBody')}
        signOutLabel={t('signOut')}
      />
    );
  }

  let books: BookDocument[];
  let groups: BookGroupDocument[];
  let reviews: BookReviewDocument[];
  let orders: OrderDocument[];
  let hubStats: AdminDashboardStats;
  try {
    const databases = createAdminDatabases();
    const [bookDocuments, orderResult, groupResult, reviewResult, ordersPendingPage, reviewsPendingPage] =
      await Promise.all([
        listAllDocuments<BookDocument>(
          databases,
          appwriteConfig.booksCollectionId,
          [
            Query.orderDesc('$createdAt'),
            Query.select(['title', 'format', 'categories', 'status', 'retailerLinks'])
          ],
          2000
        ),
        databases.listDocuments<OrderDocument>(
          appwriteConfig.databaseId,
          appwriteConfig.ordersCollectionId,
          [Query.orderDesc('$createdAt'), Query.limit(100)]
        ),
        databases.listDocuments<BookGroupDocument>(
          appwriteConfig.databaseId,
          appwriteConfig.bookGroupsCollectionId,
          [Query.orderDesc('$createdAt'), Query.limit(100)]
        ),
        databases.listDocuments<BookReviewDocument>(
          appwriteConfig.databaseId,
          appwriteConfig.bookReviewsCollectionId,
          [Query.orderDesc('$createdAt'), Query.limit(100)]
        ),
        databases.listDocuments<OrderDocument>(
          appwriteConfig.databaseId,
          appwriteConfig.ordersCollectionId,
          [Query.equal('status', ['pending']), Query.limit(1)]
        ),
        databases.listDocuments<BookReviewDocument>(
          appwriteConfig.databaseId,
          appwriteConfig.bookReviewsCollectionId,
          [Query.equal('status', ['pending']), Query.limit(1)]
        )
      ]);
    books = bookDocuments;
    orders = orderResult.documents;
    groups = groupResult.documents;
    reviews = reviewResult.documents;
    hubStats = summarizeAdminDashboardStats({
      books: bookDocuments,
      ordersTotal: orderResult.total,
      ordersPending: ordersPendingPage.total,
      groupsTotal: groupResult.total,
      reviewsPending: reviewsPendingPage.total
    });
  } catch (error) {
    if (error instanceof AppwriteConfigurationError ||
        error instanceof AppwriteException && (error.code === 401 || error.code === 404)) {
      return (
        <AdminSetupRequired
          locale={locale}
          title={t('setupTitle')}
          body={t('setupBody')}
          signOutLabel={t('signOut')}
        />
      );
    }
    throw error;
  }

  const messages = {
    title: t('title'),
    dashboardNavigation: t('dashboardNavigation'),
    greeting: t('greeting', {name: '__NAME__'}),
    signOut: t('signOut'),
    viewStorefront: t('viewStorefront'),
    mediaLibrary: t('mediaLibrary'),
    managePages: t('managePages'),
    settings: t('settings'),
    search: t('search'),
    closeSearch: t('closeSearch'),
    searchLabel: t('searchLabel'),
    searchPlaceholder: t('searchPlaceholder'),
    searchHint: t('searchHint'),
    searchNoResults: t('searchNoResults'),
    inventory: t('inventory'),
    manageBooks: t('manageBooks'),
    ebooks: t('ebooks'),
    paperbacks: t('paperbacks'),
    notebooks: t('notebooks'),
    orders: t('orders'),
    reviews: t('reviews'),
    bookGroups: t('bookGroups'),
    bundlePages: t('bundlePages'),
    socialLinks: t('socialLinks'),
    socialLinksHint: t('socialLinksHint'),
    youtubeUrl: t('youtubeUrl'),
    linkedinUrl: t('linkedinUrl'),
    saveSocialLinks: t('saveSocialLinks'),
    loadingSocialLinks: t('loadingSocialLinks'),
    savingSocialLinks: t('savingSocialLinks'),
    socialLinksSaved: t('socialLinksSaved'),
    socialLinksError: t('socialLinksError'),
    addBook: t('addBook'),
    bookTitle: t('bookTitle'),
    author: t('author'),
    format: t('format'),
    bookType: t('bookType'),
    book: t('book'),
    notebook: t('notebook'),
    coloringBook: t('coloringBook'),
    practicalBook: t('practicalBook'),
    activityBook: t('activityBook'),
    other: t('other'),
    ebook: t('ebook'),
    paperback: t('paperback'),
    description: t('description'),
    price: t('price'),
    retailerPriceManaged: t('retailerPriceManaged'),
    retailerPriceHint: t('retailerPriceHint'),
    isbn: t('isbn'),
    pageCount: t('pageCount'),
    language: t('language'),
    categories: t('categories'),
    stock: t('stock'),
    cover: t('cover'),
    collectionCoverHint: t('collectionCoverHint'),
    videoUrl: t('videoUrl'),
    videoUrlHint: t('videoUrlHint'),
    editBook: t('editBook'),
    bookUpdated: t('bookUpdated'),
    galleryImages: t('galleryImages'),
    galleryImagesHint: t('galleryImagesHint'),
    galleryLimit: t('galleryLimit'),
    galleryImagesAdded: t('galleryImagesAdded'),
    uploadingGallery: t('uploadingGallery'),
    ebookFile: t('ebookFile'),
    publishing: t('publishing'),
    draft: t('draft'),
    published: t('published'),
    featured: t('featured'),
    saveBook: t('saveBook'),
    savingBook: t('savingBook'),
    noBooks: t('noBooks'),
    noOrders: t('noOrders'),
    customer: t('customer'),
    total: t('total'),
    status: t('status'),
    tryAgain: t('tryAgain'),
    fileError: t('fileError'),
    bookAdded: t('bookAdded'),
    publishedSummary: t('publishedSummary'),
    pendingSummary: t('pendingSummary'),
    totalInventory: t('totalInventory'),
    retailerOptions: t('retailerOptions'),
    retailerOptionsHint: t('retailerOptionsHint'),
    createGroup: t('createGroup'),
    groupName: t('groupName'),
    groupKind: t('groupKind'),
    bundle: t('bundle'),
    series: t('series'),
    groupDescription: t('groupDescription'),
    groupBooks: t('groupBooks'),
    groupCreated: t('groupCreated'),
    noGroups: t('noGroups'),
    createGroupButton: t('createGroupButton'),
    savingGroup: t('savingGroup'),
    reviewModeration: t('reviewModeration'),
    noReviews: t('noReviews'),
    approveReview: t('approveReview'),
    rejectReview: t('rejectReview'),
    reviewPending: t('reviewPending'),
    reviewApproved: t('reviewApproved'),
    reviewRejected: t('reviewRejected'),
  };

  return (
    <AdminDashboard
      locale={locale}
      userName={user.name || user.email}
      books={books}
      groups={groups}
      reviews={reviews}
      orders={orders}
      messages={messages}
      insights={
        <Suspense fallback={<AdminInsightsLoading label={t('loading')} />}>
          <AdminInsights locale={locale} />
        </Suspense>
      }
      hub={<AdminHubGrid locale={locale} stats={hubStats} />}
    />
  );
}

export default async function AdminPage({
  params
}: {
  params: Promise<{locale: string}>;
}) {
  const {locale} = await params;
  setRequestLocale(locale);
  const t = await getTranslations('Admin');

  return (
    <Suspense fallback={<DashboardLoading label={t('loading')} />}>
      <AdminContent locale={locale} />
    </Suspense>
  );
}
