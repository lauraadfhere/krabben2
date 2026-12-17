import {NextRequest, NextResponse} from 'next/server';
import createMiddleware from 'next-intl/middleware';
import {routing} from './i18n/routing';

const intlMiddleware = createMiddleware(routing);

// The catalog browser supersedes the old /search page. Redirect it
// permanently, keeping only the parameters the catalog understands.
const catalogParams = new Set([
  'q', 'type', 'format', 'category', 'language', 'publisher', 'author',
  'interior', 'binding', 'level', 'age', 'sort', 'page'
]);
const searchPattern = new RegExp(`^/(${routing.locales.join('|')})/search/?$`);

const canonicalHost = new URL(process.env.SITE_URL ?? 'https://krabben.co.uk').host;

export default function proxy(request: NextRequest) {
  // One host keeps session cookies and same-origin checks consistent.
  const host = request.headers.get('host') ?? '';
  if (host === `www.${canonicalHost}`) {
    const target = request.nextUrl.clone();
    target.host = canonicalHost;
    target.port = '';
    target.protocol = 'https:';
    return NextResponse.redirect(target, 308);
  }

  const match = searchPattern.exec(request.nextUrl.pathname);
  if (match) {
    const target = request.nextUrl.clone();
    target.pathname = `/${match[1]}/catalog`;
    for (const key of [...target.searchParams.keys()]) {
      if (!catalogParams.has(key)) target.searchParams.delete(key);
    }
    return NextResponse.redirect(target, 308);
  }
  return intlMiddleware(request);
}

export const config = {
  matcher: '/((?!api|go/|trpc|_next|_vercel|.*\\..*).*)'
};
