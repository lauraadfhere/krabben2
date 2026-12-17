import Link from 'next/link';
import {getTranslations} from 'next-intl/server';

import {CartLink} from '@/components/cart-context';
import {LocaleSwitcher} from '@/components/locale-switcher';
import {SavedBooksLink} from '@/components/saved-books-context';
import {SocialLinks} from '@/components/social-links';
import {HomeHeaderScrollWrap} from '@/components/store/HomeHeaderScrollWrap';
import {StoreMenuNav} from '@/components/store-header';
import {getStoreLogoUrl} from '@/lib/site-branding';

export async function HomeMergedHeader({locale}: {locale: string}) {
  const [t, booksT, logoUrl] = await Promise.all([
    getTranslations('HomePage'),
    getTranslations('Books'),
    getStoreLogoUrl()
  ]);

  const categoryLinks = [
    {href: `/${locale}/catalog?type=ebook`, label: t('ebooks')},
    {href: `/${locale}/catalog?format=paperback`, label: t('paperbacks')},
    {href: `/${locale}/notebooks`, label: t('notebooks')},
    {href: `/${locale}/catalog?category=coloring`, label: t('coloringBooks')},
    {href: `/${locale}/catalog`, label: t('catalogLink')},
    {href: `/${locale}/about`, label: t('aboutLink')}
  ];

  return (
    <HomeHeaderScrollWrap
      locale={locale}
      logoUrl={logoUrl}
      searchLabels={{
        placeholder: booksT('searchPlaceholder'),
        submit: booksT('searchSubmit'),
        close: t('closeMenu')
      }}
    >
      <StoreMenuNav locale={locale} />
      <nav className="home-category-nav" aria-label={t('categoryNavigation')}>
        {categoryLinks.map((item) => (
          <Link key={item.href} className="home-category-nav-link" href={item.href}>
            {item.label}
          </Link>
        ))}
      </nav>
      <div className="header-actions">
        <SocialLinks />
        <Link
          className="utility-icon account-icon"
          href={`/${locale}/account/access`}
          aria-label={t('accountLink')}
        >
          <svg aria-hidden viewBox="0 0 24 24">
            <circle cx="12" cy="8" r="3.3" />
            <path d="M5 20c.5-3.5 3.2-5.8 7-5.8s6.5 2.3 7 5.8" />
          </svg>
        </Link>
        <SavedBooksLink locale={locale} label={t('savedLink')} />
        <CartLink locale={locale} label={t('cartLink')} />
        <LocaleSwitcher locale={locale} />
      </div>
    </HomeHeaderScrollWrap>
  );
}