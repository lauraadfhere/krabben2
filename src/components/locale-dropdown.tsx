'use client';

import {usePathname, useRouter} from '@/i18n/navigation';
import {routing} from '@/i18n/routing';

type LocaleCode = (typeof routing.locales)[number];

export function LocaleDropdown({
  locale,
  label,
  names
}: {
  locale: string;
  label: string;
  names: Record<LocaleCode, string>;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const current = routing.locales.includes(locale as LocaleCode) ? (locale as LocaleCode) : routing.defaultLocale;

  function onChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value as LocaleCode;
    if (next === current) return;
    router.replace(pathname, {locale: next});
    router.refresh();
  }

  return (
    <label className="locale-dropdown">
      <span className="visually-hidden">{label}</span>
      <select
        aria-label={label}
        className="locale-dropdown__select"
        onChange={onChange}
        value={current}
      >
        {routing.locales.map((code) => (
          <option key={code} lang={code} value={code}>
            {names[code]}
          </option>
        ))}
      </select>
    </label>
  );
}