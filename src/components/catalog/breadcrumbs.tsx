import Link from 'next/link';
import {JsonLd} from '@/components/catalog/json-ld';
import {SITE_URL} from '@/lib/seo';

export type Crumb = {label: string; href?: string};

/** Visible breadcrumbs with matching BreadcrumbList structured data. */
export function Breadcrumbs({items, label}: {items: Crumb[]; label: string}) {
  return (
    <>
      <nav className="discovery-breadcrumbs" aria-label={label}>
        <ol>
          {items.map((item, index) => (
            <li key={`${item.label}-${index}`}>
              {item.href && index < items.length - 1
                ? <Link href={item.href}>{item.label}</Link>
                : <span aria-current="page">{item.label}</span>}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd data={{
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: item.label,
          ...(item.href ? {item: `${SITE_URL}${item.href}`} : {})
        }))
      }} />
    </>
  );
}
