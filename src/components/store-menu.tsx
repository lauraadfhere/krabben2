'use client';

import Link from 'next/link';
import {useEffect, useId, useRef, useState, type ReactNode} from 'react';

export type StoreMenuGroup = {
  title: string;
  links: {href: string; label: string}[];
};

/**
 * Category menu: a grouped dropdown on wide screens and a slide-in drawer on
 * phones. The drawer also carries the utilities hidden from the compact header.
 */
export function StoreMenu({
  label,
  closeLabel,
  navigationLabel,
  groups,
  drawerFooter
}: {
  label: string;
  closeLabel: string;
  navigationLabel: string;
  groups: StoreMenuGroup[];
  drawerFooter?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    document.documentElement.classList.add('store-menu-is-open');
    rootRef.current?.querySelector<HTMLAnchorElement>('.store-menu-panel a')?.focus({preventScroll: true});
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
      document.documentElement.classList.remove('store-menu-is-open');
    };
  }, [open]);

  return (
    <div className="store-menu" ref={rootRef} data-open={open || undefined}>
      <button
        ref={toggleRef}
        className="store-menu-toggle"
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24">
          {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
        </svg>
        <span>{label}</span>
      </button>

      <div className="store-menu-backdrop" aria-hidden="true" onClick={() => setOpen(false)} />

      <div className="store-menu-panel" id={panelId} hidden={!open}>
        <div className="store-menu-drawer-head">
          <strong>{label}</strong>
          <button type="button" className="store-menu-close" aria-label={closeLabel} onClick={() => setOpen(false)}>
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </div>
        <nav className="store-menu-groups" aria-label={navigationLabel}>
          {groups.map((group) => (
            <section key={group.title} className="store-menu-group">
              <h2>{group.title}</h2>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} onClick={() => setOpen(false)}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
        {drawerFooter && (
          <div className="store-menu-drawer-footer" onClick={(event) => {
            if ((event.target as HTMLElement).closest('a')) setOpen(false);
          }}>
            {drawerFooter}
          </div>
        )}
      </div>
    </div>
  );
}
