/** Single sign-in URL; optional `next` must be same-locale path (e.g. /en/admin). */
export function accountSignInPath(locale: string, next?: string): string {
  const base = `/${locale}/account/access`;
  if (!next || !next.startsWith(`/${locale}/`)) return base;
  return `${base}?next=${encodeURIComponent(next)}`;
}

export function isSafeAccountReturnPath(locale: string, path: string | undefined): path is string {
  return Boolean(path && path.startsWith(`/${locale}/`) && !path.includes("//"));
}