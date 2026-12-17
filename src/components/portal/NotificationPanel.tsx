'use client';

import Link from 'next/link';
import {useEffect, useRef} from 'react';

export type PortalNotification = {
  id: string;
  title: string;
  body?: string;
  href?: string;
  timeLabel?: string;
};

export function NotificationPanel({
  id,
  open,
  onClose,
  title,
  emptyLabel,
  items,
  footerAction
}: {
  id: string;
  open: boolean;
  onClose: () => void;
  title: string;
  emptyLabel: string;
  items: PortalNotification[];
  footerAction?: {label: string; href: string};
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target)) return;
      if ((event.target as HTMLElement).closest('[data-notification-trigger]')) return;
      onClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose, open]);

  if (!open) return null;

  return (
    <div className="portal-notifications-panel" id={id} ref={panelRef} role="dialog" aria-label={title}>
      <div className="portal-notifications-panel__head">
        <h3>{title}</h3>
        <button className="portal-notifications-panel__close" onClick={onClose} type="button">
          ×
        </button>
      </div>
      {items.length === 0 ? (
        <p className="portal-notifications-empty">{emptyLabel}</p>
      ) : (
        <ul className="portal-notifications-list">
          {items.map((item) => (
            <li key={item.id}>
              {item.href ? (
                <Link className="portal-notification-item" href={item.href} onClick={onClose}>
                  <strong>{item.title}</strong>
                  {item.body && <span>{item.body}</span>}
                  {item.timeLabel && <time>{item.timeLabel}</time>}
                </Link>
              ) : (
                <div className="portal-notification-item">
                  <strong>{item.title}</strong>
                  {item.body && <span>{item.body}</span>}
                  {item.timeLabel && <time>{item.timeLabel}</time>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {footerAction && (
        <p className="portal-notifications-footer">
          <Link href={footerAction.href} onClick={onClose}>{footerAction.label}</Link>
        </p>
      )}
    </div>
  );
}