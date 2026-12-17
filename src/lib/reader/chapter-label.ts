import type {NavItem} from 'epubjs';

function normalizeHref(href: string): string {
  const bare = href.split('#')[0] ?? href;
  const segments = bare.split('/').filter(Boolean);
  return segments[segments.length - 1] ?? bare;
}

/** Best-effort TOC label for the spine href the reader is currently showing. */
export function chapterLabelForSpineHref(toc: NavItem[], spineHref: string): string | undefined {
  if (!spineHref.trim()) return undefined;
  const spineKey = normalizeHref(spineHref);
  let best: {label: string; score: number} | undefined;

  const visit = (items: NavItem[]) => {
    for (const item of items) {
      const label = item.label?.trim();
      const href = item.href;
      if (label && href) {
        const tocKey = normalizeHref(href);
        let score = 0;
        if (spineKey === tocKey) score = 3;
        else if (spineKey.endsWith(tocKey) || tocKey.endsWith(spineKey)) score = 2;
        else if (spineHref.includes(tocKey)) score = 1;
        if (score > 0 && (!best || score >= best.score)) {
          best = {label, score};
        }
      }
      if (item.subitems?.length) visit(item.subitems);
    }
  };

  visit(toc);
  return best?.label;
}