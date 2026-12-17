import sanitizeHtml from 'sanitize-html';

const embedHosts = ['www.youtube.com', 'youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com'];

export function sanitizeRichContent(
  value: unknown,
  {allowVideoEmbeds = false, maxLength = 16_384}: {allowVideoEmbeds?: boolean; maxLength?: number} = {}
): string | null {
  if (typeof value !== 'string' || value.length > maxLength) return null;

  const allowedTags = [
    'h2', 'h3', 'h4', 'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's',
    'ul', 'ol', 'li', 'blockquote', 'a', 'img', 'figure', 'figcaption', 'hr',
    'div', 'span', 'section', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'cite',
    'details', 'summary'
  ];
  if (allowVideoEmbeds) allowedTags.push('video', 'source', 'iframe');

  const sanitized = sanitizeHtml(value, {
    allowedTags,
    allowedAttributes: {
      '*': ['class'],
      a: ['href', 'target', 'rel'],
      img: ['src', 'alt', 'width', 'height'],
      th: ['colspan', 'rowspan', 'scope'],
      td: ['colspan', 'rowspan'],
      video: ['controls', 'playsinline', 'preload', 'width', 'height', 'src'],
      source: ['src', 'type'],
      iframe: ['src', 'title', 'allow', 'allowfullscreen', 'loading', 'referrerpolicy']
    },
    allowedClasses: {
      '*': [/^aplus(-[a-z0-9]+)*$/]
    },
    allowedIframeHostnames: allowVideoEmbeds ? embedHosts : [],
    allowedSchemes: ['https'],
    allowedSchemesByTag: {
      iframe: ['https'],
      img: ['https'],
      video: ['https'],
      source: ['https']
    },
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', {rel: 'noopener noreferrer', target: '_blank'}),
      iframe: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          loading: 'lazy',
          referrerpolicy: 'strict-origin-when-cross-origin'
        }
      })
    }
  });
  return sanitized.length <= maxLength ? sanitized : null;
}

const htmlTagPattern = /<\/?[a-z][^>]*>/i;

/** Renders a rich-or-plain text field as safe HTML (legacy plain text gets escaped, newlines kept). */
export function richFieldToHtml(value: string | undefined | null, maxLength = 16_384): string {
  if (!value) return '';
  if (looksLikeRichHtml(value)) return sanitizeRichContent(value, {maxLength}) ?? '';
  return (value as string)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\n+/g, '<br/>');
}

/** True when a text field contains markup that should render as HTML, not literal text. */
export function looksLikeRichHtml(value: unknown): value is string {
  return typeof value === 'string' && htmlTagPattern.test(value);
}

/** Strips all markup, keeping paragraph/list breaks as newlines and decoding entities. */
export function richContentToPlainText(value: string): string {
  const withBreaks = value.replace(/<\/(p|div|li|h[1-6]|blockquote|ul|ol|tr)>\s*|<br\s*\/?>\s*/gi, '\n');
  return sanitizeHtml(withBreaks, {allowedTags: [], allowedAttributes: {}})
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}
