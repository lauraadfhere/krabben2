/**
 * Ready-made A+ content modules ("From the publisher") for the admin book
 * editor. Each module returns sanitized-HTML compatible markup using only
 * tags/classes allowed by sanitizeRichContent (aplus-* class prefix).
 */

export type AplusModuleId = 'hero' | 'split' | 'splitFlip' | 'highlights' | 'quote' | 'specs' | 'banner' | 'image' | 'gallery' | 'steps' | 'perfectFor' | 'faq' | 'callout' | 'cta';

export const aplusModuleIds: AplusModuleId[] = ['hero', 'split', 'splitFlip', 'highlights', 'quote', 'specs', 'banner', 'image', 'gallery', 'steps', 'perfectFor', 'faq', 'callout', 'cta'];

/** Maps a top-level A+ block's class back to the module that produced it. */
export const aplusClassModules: ReadonlyArray<[string, AplusModuleId]> = [
  ['aplus-hero', 'hero'],
  ['aplus-split-flip', 'splitFlip'],
  ['aplus-split', 'split'],
  ['aplus-cols', 'highlights'],
  ['aplus-quote', 'quote'],
  ['aplus-table', 'specs'],
  ['aplus-banner', 'banner'],
  ['aplus-gallery', 'gallery'],
  ['aplus-steps', 'steps'],
  ['aplus-perfect', 'perfectFor'],
  ['aplus-faq', 'faq'],
  ['aplus-callout', 'callout'],
  ['aplus-cta', 'cta']
];

const faqItem = '<details class="aplus-faq-item"><summary>A question readers often ask?</summary><p>A short, direct answer.</p></details>';

const placeholderSvg = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="560" viewBox="0 0 800 560" role="img" aria-label="Image placeholder"><rect width="800" height="560" fill="#f3f1ea"/><rect x="48" y="48" width="704" height="464" rx="8" fill="#fff" stroke="#cfc9b8" stroke-width="2" stroke-dasharray="10 8"/><circle cx="272" cy="210" r="42" fill="#ddd7c8"/><path d="M120 412l108-112 92 88 72-96 88 120H120z" fill="#d4cfc0"/></svg>`
);

/** Visual image slot for A+ modules (replace via the image or media library tools). */
export function aplusImagePlaceholderFigure(caption = 'Add a caption'): string {
  return `<figure class="aplus-img-placeholder"><img src="data:image/svg+xml,${placeholderSvg}" alt="" /><figcaption>${caption}</figcaption></figure>`;
}

const imageHint = aplusImagePlaceholderFigure();

export function aplusModuleHtml(id: AplusModuleId): string {
  switch (id) {
    case 'hero':
      return `<div class="aplus-hero">${imageHint}<h2>Your headline goes here</h2><p>Introduce the book with a short paragraph that sets the mood and the promise of the story.</p></div>`;
    case 'split':
      return `<div class="aplus-split">${imageHint}<div class="aplus-split-text"><h3>Feature title</h3><p>Describe what makes this feature or chapter special in one or two sentences.</p></div></div>`;
    case 'splitFlip':
      return `<div class="aplus-split aplus-split-flip"><div class="aplus-split-text"><h3>Feature title</h3><p>Describe what makes this feature or chapter special in one or two sentences.</p></div>${imageHint}</div>`;
    case 'highlights':
      return `<div class="aplus-cols"><div class="aplus-col"><h4>Highlight one</h4><p>A short benefit or detail worth calling out.</p></div><div class="aplus-col"><h4>Highlight two</h4><p>A short benefit or detail worth calling out.</p></div><div class="aplus-col"><h4>Highlight three</h4><p>A short benefit or detail worth calling out.</p></div></div>`;
    case 'quote':
      return '<blockquote class="aplus-quote"><p>A memorable line from the book, a review, or a short editorial note.</p><cite>— Attribution or source</cite></blockquote>';
    case 'specs':
      return `<table class="aplus-table"><thead><tr><th scope="col">Detail</th><th scope="col">This edition</th></tr></thead><tbody><tr><th scope="row">Feature</th><td>Value</td></tr><tr><th scope="row">Feature</th><td>Value</td></tr><tr><th scope="row">Feature</th><td>Value</td></tr></tbody></table>`;
    case 'banner':
      return '<div class="aplus-banner"><h2>A statement about the book</h2><p>One or two sentences of supporting copy, centered.</p></div>';
    case 'steps':
      return `<div class="aplus-steps"><h3>How it works</h3><ol><li><strong>Step one</strong><p>Describe this step or stage in one short sentence.</p></li><li><strong>Step two</strong><p>Describe this step or stage in one short sentence.</p></li><li><strong>Step three</strong><p>Describe this step or stage in one short sentence.</p></li></ol></div>`;
    case 'gallery':
      return `<div class="aplus-gallery">${imageHint}${imageHint}${imageHint}</div>`;
    case 'perfectFor':
      return '<div class="aplus-perfect"><h3>Perfect for</h3><ul><li><strong>Readers who…</strong> describe who will love this edition.</li><li><strong>Gifting</strong> an occasion this book suits.</li><li><strong>Classrooms or book clubs</strong> another way people use it.</li><li><strong>Travel</strong> one more reason to pick it up.</li></ul></div>';
    case 'faq':
      return `<div class="aplus-faq"><h3>Questions and answers</h3>${faqItem}${faqItem}${faqItem}</div>`;
    case 'callout':
      return '<div class="aplus-callout"><h4>Worth knowing</h4><p>A highlighted note — an edition detail, shipping info, or a short editorial tip for the reader.</p></div>';
    case 'cta':
      return '<p class="aplus-cta"><a href="https://krabben.co.uk/en/books">Browse all titles</a></p>';
    case 'image':
      return imageHint;
  }
}

export type AplusLayoutId = 'pictureBook' | 'novel' | 'notebook' | 'workbook' | 'nonFiction' | 'puzzle';

export const aplusLayoutIds: AplusLayoutId[] = ['pictureBook', 'novel', 'notebook', 'workbook', 'nonFiction', 'puzzle'];

const col = (title: string, body: string) => `<div class="aplus-col"><h4>${title}</h4><p>${body}</p></div>`;
const split = (title: string, body: string, flip = false) => flip
  ? `<div class="aplus-split aplus-split-flip"><div class="aplus-split-text"><h3>${title}</h3><p>${body}</p></div>${imageHint}</div>`
  : `<div class="aplus-split">${imageHint}<div class="aplus-split-text"><h3>${title}</h3><p>${body}</p></div></div>`;
const specs = (rows: Array<[string, string]>) =>
  `<table class="aplus-table"><thead><tr><th scope="col">Detail</th><th scope="col">This edition</th></tr></thead><tbody>${
    rows.map(([label, value]) => `<tr><th scope="row">${label}</th><td>${value}</td></tr>`).join('')
  }</tbody></table>`;
const perfect = (items: Array<[string, string]>) =>
  `<div class="aplus-perfect"><h3>Perfect for</h3><ul>${items.map(([who, why]) => `<li><strong>${who}</strong> ${why}</li>`).join('')}</ul></div>`;
const faq = (items: Array<[string, string]>) =>
  `<div class="aplus-faq"><h3>Questions and answers</h3>${
    items.map(([question, answer]) => `<details class="aplus-faq-item"><summary>${question}</summary><p>${answer}</p></details>`).join('')
  }</div>`;

/**
 * Complete "From the publisher" pages per product type, assembled from the
 * modules above. Placeholder copy is written so the editor only swaps details.
 */
export function aplusLayoutHtml(id: AplusLayoutId): string {
  switch (id) {
    case 'pictureBook':
      return [
        `<div class="aplus-hero">${imageHint}<h2>A story to read together, again and again</h2><p>Meet [main character], who [one-line adventure]. Bright, full-page illustrations bring every moment to life.</p></div>`,
        `<div class="aplus-cols">${col('Read-aloud rhythm', 'Short, musical sentences that are fun to read out loud.')}${col('Full-colour art', 'Every spread is illustrated to spark talk and imagination.')}${col('A gentle message', 'Kindness, courage and curiosity woven into the story.')}</div>`,
        `<div class="aplus-gallery">${imageHint}${imageHint}${imageHint}</div>`,
        split('Inside the story', 'Describe a favourite scene and what children discover on the way.'),
        perfect([['Bedtime', 'a calm, happy story to end the day.'], ['Ages [4–8]', 'early readers and read-aloud sessions.'], ['Gifts', 'birthdays, holidays and new siblings.'], ['Classrooms', 'story time and discussion prompts.']]),
        specs([['Age range', '[4–8 years]'], ['Pages', '[32]'], ['Illustrations', 'Full colour throughout'], ['Format', '[Paperback / Ebook]']])
      ].join('');
    case 'novel':
      return [
        '<div class="aplus-banner"><h2>[A one-line hook that sells the story]</h2><p>A short paragraph that sets the world, the stakes and the tone without spoiling the ending.</p></div>',
        split('Meet [the hero]', 'Who they are, what they want and what stands in the way.'),
        split('The world of [setting]', 'Describe the place, the era or the magic that makes this story different.', true),
        '<blockquote class="aplus-quote"><p>[A memorable line from the book or a reader review.]</p><cite>— [Source]</cite></blockquote>',
        `<div class="aplus-cols">${col('Page-turning pace', 'Short chapters and cliff-hangers that keep readers going.')}${col('Characters to root for', 'A cast readers will remember long after the last page.')}${col('Themes that matter', '[Friendship, loss, courage] explored with heart.')}</div>`,
        perfect([['Readers who love', '[similar books or authors].'], ['Book clubs', 'big questions worth talking about.'], ['Ages [10+]', 'or the audience this story suits best.']]),
        specs([['Genre', '[Fantasy adventure]'], ['Reading age', '[10+]'], ['Pages', '[186]'], ['Series', '[Standalone / Book 1]']])
      ].join('');
    case 'notebook':
      return [
        `<div class="aplus-hero">${imageHint}<h2>Made to be filled, one page at a time</h2><p>A [lined / dotted / blank] notebook with [page count] pages, designed for [notes, journaling, school or planning].</p></div>`,
        `<div class="aplus-cols">${col('[300] pages', 'Plenty of room for weeks of notes, ideas and lists.')}${col('Smooth paper', 'Clean lines and generous margins for comfortable writing.')}${col('Ready to carry', '[6 x 9 in] fits a bag, backpack or desk drawer.')}</div>`,
        split('A look inside', 'Show an interior spread and describe the ruling, page numbers, index or bonus pages.'),
        `<div class="aplus-gallery">${imageHint}${imageHint}${imageHint}</div>`,
        perfect([['Students', 'class notes and homework.'], ['Journaling', 'gratitude, ideas and daily reflections.'], ['Work', 'meetings, lists and planning.'], ['Gifts', 'teachers, friends and stocking fillers.']]),
        specs([['Interior', '[Lined, wide ruled]'], ['Pages', '[300]'], ['Size', '[6 x 9 in]'], ['Cover', '[Matte softcover]']])
      ].join('');
    case 'workbook':
      return [
        '<div class="aplus-banner"><h2>Practise a little every day and watch the progress</h2><p>A step-by-step workbook that helps [learners] build [skill] with clear examples and plenty of practice.</p></div>',
        '<div class="aplus-steps"><h3>How it works</h3><ol><li><strong>Trace</strong><p>Follow guided examples to learn the correct shapes and steps.</p></li><li><strong>Copy</strong><p>Repeat on your own with gentle visual guides.</p></li><li><strong>Write</strong><p>Practise independently and build lasting confidence.</p></li></ol></div>',
        split('Inside the pages', 'Show a sample page and explain the layout, guide lines and difficulty curve.'),
        `<div class="aplus-cols">${col('Clear progression', 'Each section builds on the last at a comfortable pace.')}${col('Lots of practice', '[100] pages of exercises to repeat and master.')}${col('Confidence boosting', 'Small wins on every page keep motivation high.')}</div>`,
        '<div class="aplus-callout"><h4>Tip for parents and teachers</h4><p>Ten minutes a day works better than one long session. Celebrate finished pages together.</p></div>',
        specs([['Skill', '[Cursive handwriting]'], ['Age range', '[5–9 years]'], ['Pages', '[110]'], ['Format', 'Paperback, single-sided practice']])
      ].join('');
    case 'nonFiction':
      return [
        `<div class="aplus-hero">${imageHint}<h2>[The promise of the book in one line]</h2><p>Who this book is for, the problem it solves and what readers will be able to do by the end.</p></div>`,
        `<div class="aplus-cols">${col('Practical', 'Real examples and clear steps you can use straight away.')}${col('Easy to follow', 'Plain language, short chapters and helpful summaries.')}${col('Trustworthy', 'Written by [author credentials or experience].')}</div>`,
        '<div class="aplus-steps"><h3>What you will learn</h3><ol><li><strong>[Topic one]</strong><p>One sentence on what this part covers.</p></li><li><strong>[Topic two]</strong><p>One sentence on what this part covers.</p></li><li><strong>[Topic three]</strong><p>One sentence on what this part covers.</p></li></ol></div>',
        '<blockquote class="aplus-quote"><p>[A key insight or a reader testimonial.]</p><cite>— [Source]</cite></blockquote>',
        faq([['Is this book suitable for beginners?', 'Yes. It starts from the basics and builds up step by step.'], ['Do I need any tools or prior knowledge?', '[Describe requirements, or say none are needed.]'], ['How long does it take to read?', '[About X hours, with chapters you can read on their own.]']]),
        specs([['Level', '[Beginner]'], ['Pages', '[274]'], ['Includes', '[Checklists, examples, summaries]'], ['Format', '[Paperback / Ebook]']])
      ].join('');
    case 'puzzle':
      return [
        '<div class="aplus-banner"><h2>Sharpen your mind, one puzzle at a time</h2><p>[Number] [puzzle type] puzzles across [levels] difficulty levels, with full solutions at the back.</p></div>',
        `<div class="aplus-cols">${col('Graded difficulty', 'Start easy and work up to real challenges.')}${col('Large, clear print', 'Comfortable grids that are easy on the eyes.')}${col('Full solutions', 'Check your answers at the back of the book.')}</div>`,
        `<div class="aplus-gallery">${imageHint}${imageHint}</div>`,
        perfect([['Adults and seniors', 'daily brain training.'], ['Travel', 'screen-free fun on the go.'], ['Gifts', 'puzzle lovers of every level.']]),
        specs([['Puzzles', '[50 classic 9×9]'], ['Levels', '[Easy to hard]'], ['Solutions', 'Included'], ['Pages', '[80]']])
      ].join('');
  }
}
