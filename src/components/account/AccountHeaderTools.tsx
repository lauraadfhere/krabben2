'use client';

import {useEffect, useState} from 'react';
import type {PortalNotification} from '@/components/portal/NotificationPanel';
import {PortalHeaderTools} from '@/components/portal/PortalHeaderTools';
import {listStoredReaderPositions} from '@/lib/reader/reading-position';

export function AccountHeaderTools({
  locale,
  signOutLabel,
  labels
}: {
  locale: string;
  signOutLabel: string;
  labels: {
    notificationsTitle: string;
    notificationsEmpty: string;
    notificationsViewAll: string;
    continueReadingTitle: string;
    continueReadingBody: string;
    continueReadingChapter: string;
  };
}) {
  const [notifications, setNotifications] = useState<PortalNotification[]>([]);

  useEffect(() => {
    let active = true;
    fetch(`/api/account/notifications?locale=${encodeURIComponent(locale)}`)
      .then(async (response) => (response.ok ? response.json() : {items: []}))
      .then((payload: {items?: PortalNotification[]}) => {
        if (!active) return;
        const base = payload.items ?? [];
        const resume = listStoredReaderPositions().find((entry) => entry.progress >= 3 && entry.progress <= 97);
        if (resume) {
          const chapter = resume.chapterLabel
            ? labels.continueReadingChapter.replace('{chapter}', resume.chapterLabel)
            : labels.continueReadingBody.replace('{percent}', String(Math.round(resume.progress)));
          base.unshift({
            id: `resume-${resume.bookId}`,
            title: labels.continueReadingTitle,
            body: chapter,
            href: `/${locale}/read/${encodeURIComponent(resume.bookId)}`,
            timeLabel: 'Reader'
          });
        }
        setNotifications(base);
      })
      .catch(() => {
        if (active) setNotifications([]);
      });
    return () => {
      active = false;
    };
  }, [labels.continueReadingBody, labels.continueReadingChapter, labels.continueReadingTitle, locale]);

  return (
    <PortalHeaderTools
      notificationLabels={{
        title: labels.notificationsTitle,
        empty: labels.notificationsEmpty,
        markRead: labels.notificationsViewAll
      }}
      notifications={notifications}
      notificationsFooter={{label: labels.notificationsViewAll, href: `/${locale}/account`}}
      signOutLabel={signOutLabel}
      variant="account"
    />
  );
}