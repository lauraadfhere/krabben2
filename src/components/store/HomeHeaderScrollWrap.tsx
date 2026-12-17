'use client';

import Image from 'next/image';
import Link from 'next/link';
import {useEffect, useState, type ReactNode} from 'react';

import {HomeStickySearch} from '@/components/store/HomeStickySearch';

export function HomeHeaderScrollWrap({
  locale,
  logoUrl,
  searchLabels,
  children
}: {
  locale: string;
  logoUrl: string;
  searchLabels: {placeholder: string; submit: string; close: string};
  children: ReactNode;
}) {
  const [pastHero, setPastHero] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const sentinel = document.getElementById('home-hero-scroll-sentinel');
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const past = !entry.isIntersecting;
        setPastHero(past);
        if (!past) setSearchOpen(false);
      },
      {threshold: 0}
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={`store-header-wrap store-header-wrap--home-merged${pastHero ? ' is-past-hero' : ''}${searchOpen ? ' is-search-open' : ''}`}
    >
      <div className="store-header store-header-interior store-header--merged store-header--home-band store-header--home-one page-width home-merged-header">
        <Link
          className="store-header__home-brand store-header__home-brand--sticky-reveal"
          href={`/${locale}`}
          aria-label="Krabben Books"
          tabIndex={pastHero ? 0 : -1}
          aria-hidden={!pastHero}
        >
          <Image
            src={logoUrl}
            alt=""
            width={190}
            height={48}
            className="store-header__home-brand-img"
            priority
            unoptimized={logoUrl.startsWith('http')}
          />
        </Link>
        {children}
        <HomeStickySearch
          visible={pastHero}
          placeholder={searchLabels.placeholder}
          submitLabel={searchLabels.submit}
          closeLabel={searchLabels.close}
          onOpenChange={setSearchOpen}
        />
      </div>
    </div>
  );
}