'use client';

import {useEffect, useMemo, useState} from 'react';
import {useTranslations} from 'next-intl';
import {PortalHeaderTools} from '@/components/portal/PortalHeaderTools';
import type {PortalNotification} from '@/components/portal/NotificationPanel';
import {buildAdminSearchNav} from '@/lib/admin/search-nav';

export function AdminTopbarActions({
  locale,
  storefrontHref
}: {
  locale: string;
  storefrontHref: string;
}) {
  const t = useTranslations('Admin');
  const catalogT = useTranslations('AdminCatalog');
  const [notifications, setNotifications] = useState<PortalNotification[]>([]);

  const searchItems = useMemo(
    () => buildAdminSearchNav(locale, {
      inventory: t('inventory'),
      paperbacks: t('paperbacksNav'),
      socialLinks: t('socialLinks'),
      orders: t('orders'),
      bookGroups: t('bookGroups'),
      reviews: t('reviews'),
      mediaLibrary: t('mediaLibrary'),
      managePages: t('managePages'),
      settings: t('settings'),
      analytics: catalogT('nav.analytics'),
      catalog: catalogT('nav.overview')
    }),
    [catalogT, locale, t]
  );

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/notifications?locale=${encodeURIComponent(locale)}`)
      .then(async (response) => (response.ok ? response.json() : {items: []}))
      .then((payload: {items?: PortalNotification[]}) => {
        if (active) setNotifications(payload.items ?? []);
      })
      .catch(() => {
        if (active) setNotifications([]);
      });
    return () => {
      active = false;
    };
  }, [locale]);

  return (
    <PortalHeaderTools
      notificationLabels={{
        title: t('notificationsTitle'),
        empty: t('notificationsEmpty'),
        markRead: t('notificationsViewAll')
      }}
      notifications={notifications}
      notificationsFooter={{label: t('notificationsViewAll'), href: `/${locale}/admin/orders`}}
      searchItems={searchItems}
      searchLabels={{
        search: t('search'),
        closeSearch: t('closeSearch'),
        searchLabel: t('searchLabel'),
        searchPlaceholder: t('searchPlaceholder'),
        searchHint: t('searchHint'),
        searchNoResults: t('searchNoResults')
      }}
      signOutLabel={t('signOut')}
      storefrontHref={storefrontHref}
      storefrontLabel={t('viewStorefront')}
      variant="admin"
    />
  );
}