import Link from 'next/link';

import {SignOutButton} from '@/components/auth-form';

export function AdminAccessDenied({
  locale,
  title,
  body,
  signOutLabel
}: {
  locale: string;
  title: string;
  body: string;
  signOutLabel: string;
}) {
  return (
    <main className="portal-page admin-access-page">
      <header className="portal-header admin-access-header">
        <Link className="portal-brand" href={`/${locale}`}>
          Krabben Books
        </Link>
        <SignOutButton label={signOutLabel} />
      </header>
      <section className="portal-panel admin-access-panel">
        <h1>{title}</h1>
        <p className="shelf-message">{body}</p>
        <Link className="portal-primary-button" href={`/${locale}/account`}>
          Account
        </Link>
      </section>
    </main>
  );
}

export function AdminSetupRequired({
  locale,
  title,
  body,
  signOutLabel
}: {
  locale: string;
  title: string;
  body: string;
  signOutLabel: string;
}) {
  return (
    <main className="portal-page admin-access-page">
      <header className="portal-header admin-access-header">
        <Link className="portal-brand" href={`/${locale}`}>
          Krabben Books
        </Link>
        <SignOutButton label={signOutLabel} />
      </header>
      <section className="portal-panel admin-access-panel">
        <h1>{title}</h1>
        <p className="shelf-message">{body}</p>
        <code className="setup-command">npm run appwrite:setup</code>
      </section>
    </main>
  );
}