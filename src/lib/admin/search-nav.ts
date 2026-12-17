export type AdminSearchNavItem = {label: string; href: string};

export function buildAdminSearchNav(locale: string, labels: {
  inventory: string;
  paperbacks: string;
  socialLinks: string;
  orders: string;
  bookGroups: string;
  reviews: string;
  mediaLibrary: string;
  managePages: string;
  settings: string;
  analytics?: string;
  catalog?: string;
}): AdminSearchNavItem[] {
  const base = `/${locale}/admin`;
  return [
    {label: labels.inventory, href: `${base}/books`},
    {label: labels.paperbacks, href: `${base}/paperbacks`},
    {label: labels.orders, href: `${base}/orders`},
    ...(labels.analytics ? [{label: labels.analytics, href: `${base}/analytics`}] : []),
    {label: labels.reviews, href: `${base}/reviews`},
    {label: labels.bookGroups, href: `${base}/groups`},
    {label: labels.mediaLibrary, href: `${base}/media`},
    {label: labels.managePages, href: `${base}/pages`},
    {label: labels.settings, href: `${base}/settings`},
    ...(labels.catalog ? [{label: labels.catalog, href: `${base}/catalog`}] : []),
    {label: labels.socialLinks, href: `${base}#social-links`}
  ];
}