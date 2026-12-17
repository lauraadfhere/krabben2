import type {Metadata} from 'next';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {Breadcrumbs} from '@/components/catalog/breadcrumbs';
import {StoreHeader} from '@/components/store-header';
import {getPolicyContent, infoPageKeys, type PolicySlug} from '@/lib/policy-content';
import {createPageMetadata} from '@/lib/seo';

type InfoKey = 'about' | 'affiliate' | 'contact' | 'newsletter' | 'linkUnavailable';

const editableSlug = Object.fromEntries(
  Object.entries(infoPageKeys).map(([slug, key]) => [key, slug])
) as Partial<Record<InfoKey, PolicySlug>>;

export async function infoMetadata(locale: string, key: InfoKey, path: string, index = true): Promise<Metadata> {
  const t = await getTranslations({locale, namespace: 'Discovery'});
  const slug = editableSlug[key];
  const content = slug ? await getPolicyContent(locale, slug).catch(() => null) : null;
  return createPageMetadata({
    locale,
    path,
    title: content?.title || t(`info_${key}_title`),
    description: content?.intro || t(`info_${key}_description`),
    keywords: [t(`info_${key}_title`), 'Krabben Books'],
    index
  });
}

/**
 * Editorial page shell. About, affiliate, contact and newsletter copy is
 * editable in Admin → Pages; the `info_<key>_*` translations are the default.
 */
export async function InfoPage({
  locale,
  infoKey,
  children
}: {
  locale: string;
  infoKey: InfoKey;
  children?: React.ReactNode;
}) {
  setRequestLocale(locale);
  const t = await getTranslations('Discovery');
  const slug = editableSlug[infoKey];
  const content = slug ? await getPolicyContent(locale, slug).catch(() => null) : null;
  const title = content?.title || t(`info_${infoKey}_title`);
  const sections = content ? undefined
    : t.raw(`info_${infoKey}_sections`) as Array<{heading: string; body: string}> | undefined;

  return (
    <>
      <StoreHeader locale={locale} />
      <main className="page-width discovery-page info-page">
        <Breadcrumbs label={t('breadcrumb')} items={[{label: t('home'), href: `/${locale}`}, {label: title}]} />
        <header className="discovery-heading">
          <h1>{title}</h1>
          <p>{content?.intro || t(`info_${infoKey}_description`)}</p>
        </header>
        {content?.contentHtml && (
          <div className="info-section policy-rich-content" dangerouslySetInnerHTML={{__html: content.contentHtml}} />
        )}
        {Array.isArray(sections) && sections.map((section) => (
          <section className="info-section" key={section.heading}>
            <h2>{section.heading}</h2>
            {section.body.split('\n\n').map((paragraph) => <p key={paragraph.slice(0, 40)}>{paragraph}</p>)}
          </section>
        ))}
        {children}
      </main>
    </>
  );
}
