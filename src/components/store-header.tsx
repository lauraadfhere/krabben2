import Image from 'next/image';
import Link from 'next/link';
import {getTranslations} from 'next-intl/server';
import {CartLink} from '@/components/cart-context';
import {LocaleSwitcher} from '@/components/locale-switcher';
import {SavedBooksLink} from '@/components/saved-books-context';
import {SocialLinks} from '@/components/social-links';
import {StoreMenu, type StoreMenuGroup} from '@/components/store-menu';
import {getStoreLogoUrl} from '@/lib/site-branding';

/** Category drawer shared by the interior header and the homepage header. */
export async function StoreMenuNav({locale}: {locale: string}) {
  const t = await getTranslations('HomePage');
  const groups: StoreMenuGroup[] = [
    {
      title: t('menuShop'),
      links: [
        {href: `/${locale}/ebooks`, label: t('ebooks')},
        {href: `/${locale}/catalog?format=paperback`, label: t('paperbacks')},
        {href: `/${locale}/notebooks`, label: t('notebooks')},
        {href: `/${locale}/catalog?category=coloring`, label: t('coloringBooks')},
        {href: `/${locale}/audiobooks`, label: t('audiobooksLink')},
        {href: `/${locale}/journals`, label: t('journalsLink')},
        {href: `/${locale}/workbooks`, label: t('workbooksLink')}
      ]
    },
    {
      title: t('menuBrowse'),
      links: [
        {href: `/${locale}/catalog`, label: t('catalogLink')},
        {href: `/${locale}/categories`, label: t('categoriesLink')},
        {href: `/${locale}/collections`, label: t('collectionsLink')},
        {href: `/${locale}/authors`, label: t('authorsLink')},
        {href: `/${locale}/publishers`, label: t('publishersLink')}
      ]
    },
    {
      title: t('menuDiscover'),
      links: [
        {href: `/${locale}/guides`, label: t('guidesLink')},
        {href: `/${locale}/about`, label: t('aboutLink')},
        {href: `/${locale}/shipping-returns`, label: t('discoveryHelpLink')},
        {href: `/${locale}/contact`, label: t('contactLink')}
      ]
    }
  ];

  return (
    <StoreMenu
      label={t('menuLabel')}
      closeLabel={t('closeMenu')}
      navigationLabel={t('categoryNavigation')}
      groups={groups}
      drawerFooter={
        <>
          <div className="store-menu-utilities">
            <Link href={`/${locale}/account`}>{t('accountLink')}</Link>
            <Link href={`/${locale}/account#saved-books`}>{t('savedLink')}</Link>
            <Link href={`/${locale}/cart`}>{t('cartLink')}</Link>
          </div>
          <div className="store-menu-drawer-meta">
            <LocaleSwitcher locale={locale} />
            <SocialLinks />
          </div>
        </>
      }
    />
  );
}

export async function StoreHeader({
  locale,
  surface = 'default'
}: {
  locale: string;
  surface?: 'default' | 'paper';
}) {
  const [t, books, logoUrl] = await Promise.all([
    getTranslations('HomePage'),
    getTranslations('Books'),
    getStoreLogoUrl()
  ]);

  return (
    <div className={`store-header-wrap${surface === 'paper' ? ' store-header-wrap--paper' : ''}`}>
      <header className="store-header store-header-interior page-width">
        <Link className="store-brand" href={`/${locale}`} aria-label="Krabben Books">
          <Image
            src={logoUrl}
            alt="Krabben Books"
            width={7880}
            height={1865}
            sizes="(max-width: 760px) 150px, 190px"
            unoptimized
            loading="eager"
            fetchPriority="high"
          />
        </Link>

        <StoreMenuNav locale={locale} />

        <form className="store-header-search" action={`/${locale}/catalog`} method="get" role="search">
          <label className="visually-hidden" htmlFor={`store-search-${locale}`}>
            {books('searchPlaceholder')}
          </label>
          <input
            id={`store-search-${locale}`}
            autoComplete="off"
            enterKeyHint="search"
            maxLength={100}
            name="q"
            placeholder={books('searchPlaceholder')}
            type="search"
          />
          <button type="submit" aria-label={books('searchSubmit')}>
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <circle cx="10.8" cy="10.8" r="6.8" />
              <path d="m16 16 4.5 4.5" />
            </svg>
          </button>
        </form>

        <div className="header-actions">
          <SocialLinks />
          <Link className="utility-icon account-icon" href={`/${locale}/account/access`} aria-label={t('accountLink')}>
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <circle cx="12" cy="8" r="3.3" />
              <path d="M5 20c.5-3.5 3.2-5.8 7-5.8s6.5 2.3 7 5.8" />
            </svg>
          </Link>
          <SavedBooksLink locale={locale} label={t('savedLink')} />
          <CartLink locale={locale} label={t('cartLink')} />
          <LocaleSwitcher locale={locale} />
        </div>
      </header>
    </div>
  );
}
