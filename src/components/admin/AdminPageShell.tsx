import Image from 'next/image';
import Link from 'next/link';
import {getTranslations} from 'next-intl/server';

import {AdminNav, type AdminNavSection} from '@/components/admin-nav';
import {AdminTopbarActions} from '@/components/admin/AdminTopbarActions';

export async function AdminPageShell({
  locale,
  active,
  title,
  description,
  storeHref,
  children,
  className = '',
}: {
  locale: string;
  active?: AdminNavSection;
  title?: string;
  description?: string;
  storeHref?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const t = await getTranslations('Admin');
  const storefront = storeHref ?? `/${locale}`;

  return (
    <main className={`portal-page dashboard-page admin-dashboard-page ${className}`.trim()}>
      <header className="portal-header admin-topbar">
        <Link className="portal-brand-logo admin-brand-logo" href={`/${locale}`} aria-label="Krabben Books">
          <Image
            src="/krabben-books-horizontal.png"
            alt="Krabben Books"
            width={7880}
            height={1865}
            sizes="(max-width: 760px) 155px, 180px"
            priority
          />
        </Link>
        <AdminNav locale={locale} active={active} />
        <AdminTopbarActions locale={locale} storefrontHref={storefront} />
      </header>
      <div className="admin-page-body">
        {(title || description) && (
          <header className="admin-page-intro">
            <div>
              {title ? <h1>{title}</h1> : null}
              {description ? <p className="shelf-message">{description}</p> : null}
            </div>
            <p className="admin-backend-pill" role="status">
              {t('hubBackendLive')}
            </p>
          </header>
        )}
        {children}
      </div>
    </main>
  );
}