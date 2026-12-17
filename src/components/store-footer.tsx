import Image from 'next/image';
import Link from 'next/link';
import {getTranslations} from 'next-intl/server';
import {CookiePreferencesButton} from '@/components/cookie-consent';
import {CurrencySwitcher} from '@/components/currency-context';
import {LocaleSwitcher} from '@/components/locale-switcher';
import {ScrollControls} from '@/components/scroll-controls';
import {getStoreLogoUrl} from '@/lib/site-branding';

export async function StoreFooter({locale}: {locale: string}) {
  const [t, home, logoUrl] = await Promise.all([
    getTranslations('Footer'),
    getTranslations('HomePage'),
    getStoreLogoUrl()
  ]);

  return (
    <>
      <footer className="store-footer">
        <div className="store-footer-top">
          <div className="page-width store-footer-top-inner">
            <a href="#top">{t('backToTop')} <span aria-hidden="true">↑</span></a>
          </div>
        </div>

        <div className="store-footer-inner page-width">
          <div className="store-footer-main">
            <div className="store-footer-brand">
              <Link href={`/${locale}`} aria-label={t('home')}>
                <Image
                  src={logoUrl}
                  alt="Krabben Books"
                  width={7880}
                  height={1865}
                  sizes="220px"
                  unoptimized
                  className="store-footer-logo"
                />
              </Link>
              <p>{t('description')}</p>
            </div>

            <nav className="store-footer-links" aria-label={t('explore')}>
              <h2>{t('explore')}</h2>
              <Link href={`/${locale}/catalog`}>{t('browse')}</Link>
              <Link href={`/${locale}/ebooks`}>{home('ebooks')}</Link>
              <Link href={`/${locale}/catalog?format=paperback`}>{home('paperbacks')}</Link>
            </nav>

            <nav className="store-footer-links" aria-label={t('books')}>
              <h2>{t('books')}</h2>
              <Link href={`/${locale}/notebooks`}>{home('notebooks')}</Link>
              <Link href={`/${locale}/catalog?category=coloring`}>{home('coloringBooks')}</Link>
              <Link href={`/${locale}/audiobooks`}>{home('audiobooksLink')}</Link>
              <Link href={`/${locale}/journals`}>{home('journalsLink')}</Link>
              <Link href={`/${locale}/workbooks`}>{home('workbooksLink')}</Link>
              <Link href={`/${locale}/collections`}>{home('collectionsLink')}</Link>
            </nav>

            <nav className="store-footer-links" aria-label={t('discover')}>
              <h2>{t('discover')}</h2>
              <Link href={`/${locale}/catalog`}>{home('catalogLink')}</Link>
              <Link href={`/${locale}/categories`}>{home('categoriesLink')}</Link>
              <Link href={`/${locale}/authors`}>{home('authorsLink')}</Link>
              <Link href={`/${locale}/publishers`}>{home('publishersLink')}</Link>
              <Link href={`/${locale}/guides`}>{home('guidesLink')}</Link>
            </nav>

            <nav className="store-footer-links" aria-label={t('about')}>
              <h2>{t('about')}</h2>
              <Link href={`/${locale}/about`}>{home('aboutLink')}</Link>
              <Link href={`/${locale}/contact`}>{t('contact')}</Link>
              <Link href={`/${locale}/contact?topic=publisher-claim`}>{t('publisherInformation')}</Link>
              <Link href={`/${locale}/newsletter`}>{t('newsletter')}</Link>
            </nav>

            <nav className="store-footer-links" aria-label={t('account')}>
              <h2>{t('account')}</h2>
              <Link href={`/${locale}/account/access`}>{t('customerAccount')}</Link>
              <Link href={`/${locale}/admin/access`}>{t('staffAccess')}</Link>
            </nav>

          </div>
        </div>

        <div className="store-footer-legal">
          <div className="page-width store-footer-legal-inner">
            <nav aria-label={t('legalLinks')}>
              <Link href={`/${locale}/privacy`}>{t('privacy')}</Link>
              <Link href={`/${locale}/terms`}>{t('terms')}</Link>
              <Link href={`/${locale}/shipping-returns`}>{t('shippingReturns')}</Link>
              <Link href={`/${locale}/affiliate-disclosure`}>{t('affiliateDisclosure')}</Link>
              <Link href={`/${locale}/contact?topic=takedown`}>{t('copyrightPolicy')}</Link>
              <CookiePreferencesButton label={t('privacyChoices')} />
            </nav>
          </div>
        </div>

        <div className="store-footer-bottom">
          <div className="page-width store-footer-bottom-inner">
            <span>{t('copyright')}</span>
            <span className="store-footer-payment-note">{t('paymentNote')} {t('externalPurchaseNote')}</span>
            <CurrencySwitcher labels={{
              label: t('currencyLabel'),
              loading: t('currencyRatesLoading'),
              unavailable: t('currencyRatesUnavailable'),
              note: t('currencyRateNote'),
              preferenceError: t('currencyPreferenceError')
            }} />
            <LocaleSwitcher locale={locale} />
          </div>
        </div>
      </footer>
      <ScrollControls labels={{
        navigation: t('navigation'),
        toTop: t('scrollToTop'),
        toBottom: t('scrollToBottom')
      }} />
    </>
  );
}
