import {SiteSlugPage} from '@/components/store/site-slug-page';
import type {PolicySlug} from '@/lib/policy-content';

export type StorePolicySlug = PolicySlug;

export async function StorePolicyRoute({
  locale,
  policy
}: {
  locale: string;
  policy: StorePolicySlug;
}) {
  return <SiteSlugPage locale={locale} slug={policy} searchParams={{}} />;
}
