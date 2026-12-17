'use client';

import {Link, usePathname} from '@/i18n/navigation';
import {routing} from '@/i18n/routing';

type LocaleNames = Record<(typeof routing.locales)[number], string>;

function CurrentPathLinks({locale, names}: {locale: string; names: LocaleNames}) {
  return <Links locale={locale} names={names} pathname={usePathname()} />;
}

function Links({locale, names, pathname}: {locale: string; names: LocaleNames; pathname: string}) {
  return routing.locales.map((availableLocale) => (
    <Link
      key={availableLocale}
      className="language-link"
      href={pathname}
      locale={availableLocale}
      aria-label={names[availableLocale]}
      aria-current={locale === availableLocale ? 'page' : undefined}
      lang={availableLocale}
    >
      {availableLocale === 'ar' ? 'عربي' : availableLocale.toUpperCase()}
    </Link>
  ));
}

/** Language links that keep the visitor on the page they are reading. */
export function LocaleLinks({locale, names, staticPath = false}: {
  locale: string;
  names: LocaleNames;
  staticPath?: boolean;
}) {
  if (staticPath) return <Links locale={locale} names={names} pathname="/" />;
  return <CurrentPathLinks locale={locale} names={names} />;
}
