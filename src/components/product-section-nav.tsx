'use client';

import Image from 'next/image';
import {useEffect, useRef, useState} from 'react';

type SectionLink = {id: string; label: string};

/**
 * Amazon-style section bar: hidden while the in-page tabs are on screen, then
 * pinned under the store header with the active section highlighted.
 */
export function ProductSectionNav({
  sections,
  topLabel,
  label,
  title,
  coverUrl,
  sentinelSelector
}: {
  sections: SectionLink[];
  topLabel: string;
  label: string;
  title: string;
  coverUrl: string | null;
  sentinelSelector: string;
}) {
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState('');
  const [offset, setOffset] = useState(0);
  const navRef = useRef<HTMLElement>(null);

  // A scroll check rather than an IntersectionObserver: anchor jumps can skip
  // past the tabs without them ever intersecting, which never fires an entry.
  useEffect(() => {
    const header = document.querySelector('.store-header-wrap');
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const headerBottom = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
        const sentinel = document.querySelector(sentinelSelector);
        setOffset(headerBottom);
        setVisible(sentinel ? sentinel.getBoundingClientRect().bottom < headerBottom : false);
      });
    };
    measure();
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, {passive: true});
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure);
    };
  }, [sentinelSelector]);

  useEffect(() => {
    const targets = sections
      .map((section) => document.getElementById(section.id))
      .filter((element): element is HTMLElement => element !== null);
    if (!targets.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (hit) setActive(hit.target.id);
      },
      {rootMargin: '-30% 0px -60% 0px'}
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [sections]);

  useEffect(() => {
    navRef.current?.toggleAttribute('inert', !visible);
  }, [visible]);

  return (
    <nav
      ref={navRef}
      className={visible ? 'product-section-nav is-visible' : 'product-section-nav'}
      aria-label={label}
      aria-hidden={!visible}
      style={{top: offset}}
    >
      <div className="page-width product-section-nav-inner">
        <ul>
          <li>
            <a href="#top" onClick={(event) => {
              event.preventDefault();
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
              {topLabel}
            </a>
          </li>
          {sections.map((section) => (
            <li key={section.id}>
              <a href={`#${section.id}`} aria-current={active === section.id ? 'location' : undefined}>
                {section.label}
              </a>
            </li>
          ))}
        </ul>
        <p className="product-section-nav-product">
          {coverUrl && <Image src={coverUrl} alt="" width={28} height={38} unoptimized />}
          <span>{title}</span>
        </p>
      </div>
    </nav>
  );
}
