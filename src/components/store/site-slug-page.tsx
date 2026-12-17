import {getTranslations, setRequestLocale} from 'next-intl/server';

import {Breadcrumbs} from '@/components/catalog/breadcrumbs';
import {ContactForm, NewsletterSignup} from '@/components/catalog/forms';
import {getPolicyContent, policySlugs, type PolicySlug} from '@/lib/policy-content';

export function isStoreContentSlug(value: string): value is PolicySlug {
  return (policySlugs as readonly string[]).includes(value);
}

function newsletterStatusMessage(
  status: string | undefined,
  t: Awaited<ReturnType<typeof getTranslations<'Discovery'>>>
) {
  if (status === 'done') return t('unsubscribeDone');
  if (status === 'invalid') return t('unsubscribeInvalid');
  if (status === 'error') return t('unsubscribeError');
  return null;
}

export async function SiteSlugPage({
  locale,
  slug,
  searchParams
}: {
  locale: string;
  slug: PolicySlug;
  searchParams: {topic?: string; page?: string; status?: string};
}) {
  setRequestLocale(locale);
  const [discovery, policies, content] = await Promise.all([
    getTranslations('Discovery'),
    getTranslations('Policies'),
    getPolicyContent(locale, slug)
  ]);

  const statusMessage = slug === 'newsletter' ? newsletterStatusMessage(searchParams.status, discovery) : null;
  const showDraftNotice =
    slug === 'privacy' || slug === 'terms' || slug === 'shipping-returns' || slug === 'affiliate-disclosure';

  return (
    <main className="page-width discovery-page info-page">
      <Breadcrumbs
        label={discovery('breadcrumb')}
        items={[
          {label: discovery('home'), href: `/${locale}`},
          {label: content.title}
        ]}
      />
      <header className="discovery-heading">
        <h1>{content.title}</h1>
        <p>{content.intro}</p>
      </header>
      {showDraftNotice ? (
        <p className="policy-draft-notice" role="note">
          {policies('draftNotice')}
        </p>
      ) : null}
      {content.contentHtml ? (
        <div
          className="info-section policy-rich-content"
          dangerouslySetInnerHTML={{__html: content.contentHtml}}
        />
      ) : null}
      {statusMessage ? (
        <p className="dashboard-notice" role="status">
          {statusMessage}
        </p>
      ) : null}
      {slug === 'newsletter' ? <NewsletterSignup locale={locale} source="newsletter-page" /> : null}
      {slug === 'contact' ? (
        <ContactForm
          locale={locale}
          initialTopic={searchParams.topic}
          initialPage={searchParams.page}
        />
      ) : null}
    </main>
  );
}