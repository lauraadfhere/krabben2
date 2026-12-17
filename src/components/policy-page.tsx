import {StoreHeader} from '@/components/store-header';

export function PolicyPage({
  locale,
  title,
  intro,
  draftNotice,
  contentHtml
}: {
  locale: string;
  title: string;
  intro: string;
  draftNotice: string;
  contentHtml: string;
}) {
  return (
    <>
      <StoreHeader locale={locale} />
      <main className="portal-page policy-page">
        <article className="policy-content">
          <p className="portal-eyebrow">{draftNotice}</p>
          <h1>{title}</h1>
          <p className="policy-intro">{intro}</p>
          <div className="policy-rich-content" dangerouslySetInnerHTML={{__html: contentHtml}} />
        </article>
      </main>
    </>
  );
}
