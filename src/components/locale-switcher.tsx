import {Suspense} from 'react';
import {getTranslations} from 'next-intl/server';
import {LocaleLinks} from '@/components/locale-links';

type LocaleSwitcherProps = {
  locale: string;
};

export async function LocaleSwitcher({locale}: LocaleSwitcherProps) {
  const t = await getTranslations('HomePage');
  const names = {en: t('english'), fr: t('french'), ar: t('arabic')};

  return (
    <nav className="language-switcher" aria-label={t('languageLabel')}>
      <Suspense fallback={<LocaleLinks locale={locale} names={names} staticPath />}>
        <LocaleLinks locale={locale} names={names} />
      </Suspense>
    </nav>
  );
}
