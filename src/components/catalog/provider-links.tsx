'use client';

import {useEffect, useRef, useState} from 'react';
import {sendCatalogEvent} from '@/components/catalog-events';
import type {PublicProviderLink} from '@/lib/catalog/types';

export type ProviderGroup = {
  key: string;
  heading: string;
  detail: string;
  links: Array<PublicProviderLink & {label: string; territory: string}>;
};

/**
 * Provider buttons grouped by edition/format. Each button names the
 * destination provider. Redirect links go through `/go/:id` (counted
 * server-side); direct links are counted with a beacon.
 */
function trackClick(link: ProviderGroup['links'][number]) {
  if (link.direct && !link.legacy) void sendCatalogEvent({type: 'outbound_click', linkId: link.id});
}

/** Mobile bar that keeps the main store link in reach while the provider box is off-screen. */
function ProviderStickyBar({target, productTitle, primary, allOptions}: {
  target: React.RefObject<HTMLElement | null>;
  productTitle: string;
  primary: ProviderGroup['links'][number];
  allOptions: string;
}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const box = target.current;
    if (!box) return;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, [target]);

  return (
    <div className="provider-sticky-bar" data-visible={visible || undefined} aria-hidden={!visible} inert={!visible}>
      <div className="provider-sticky-copy">
        <strong>{productTitle}</strong>
        <button type="button" onClick={() => target.current?.scrollIntoView({behavior: 'smooth', block: 'start'})}>
          {allOptions}
        </button>
      </div>
      <a
        className="provider-sticky-primary"
        href={primary.href}
        target="_blank"
        rel={`noopener noreferrer${primary.affiliate ? ' sponsored' : ''} nofollow`}
        onClick={() => trackClick(primary)}
      >
        <span>{primary.label}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M14 5h5v5M19 5l-8 8M18 14v5H5V6h5" /></svg>
      </a>
    </div>
  );
}

export function ProviderLinks({
  groups,
  labels,
  productTitle
}: {
  groups: ProviderGroup[];
  labels: {title: string; leaving: string; affiliate: string; affiliateLink: string; disclosureHref: string; none: string; allOptions?: string};
  productTitle?: string;
}) {
  const boxRef = useRef<HTMLElement>(null);
  const hasAffiliate = groups.some((group) => group.links.some((link) => link.affiliate));
  const primary = groups[0]?.links[0];
  return (
    <>
      {primary && productTitle && labels.allOptions && (
        <ProviderStickyBar target={boxRef} productTitle={productTitle} primary={primary} allOptions={labels.allOptions} />
      )}
      <section className="provider-box" aria-labelledby="provider-box-title" ref={boxRef}>
        <h2 id="provider-box-title">{labels.title}</h2>
        {groups.length === 0 ? (
          <p className="provider-box-empty">{labels.none}</p>
        ) : (
          groups.map((group) => (
            <div className="provider-group" key={group.key}>
              <p className="provider-group-heading">
                <strong>{group.heading}</strong>
                {group.detail && <span>{group.detail}</span>}
              </p>
              <ul>
                {group.links.map((link) => (
                  <li key={link.id}>
                    <a
                      className="provider-button"
                      href={link.href}
                      target="_blank"
                      rel={`noopener noreferrer${link.affiliate ? ' sponsored' : ''} nofollow`}
                      onClick={() => trackClick(link)}
                    >
                      <span>{link.label}</span>
                      {link.territory && <small>{link.territory}</small>}
                      <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M14 5h5v5M19 5l-8 8M18 14v5H5V6h5" /></svg>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
        <p className="provider-box-note">{labels.leaving}</p>
        {hasAffiliate && (
          <p className="provider-box-note">
            {labels.affiliate} <a href={labels.disclosureHref}>{labels.affiliateLink}</a>
          </p>
        )}
      </section>
    </>
  );
}
