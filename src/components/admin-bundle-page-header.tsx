import Image from 'next/image';
import Link from 'next/link';
import {SignOutButton} from '@/components/auth-form';
import {AdminNav} from '@/components/admin-nav';
import {getStoreLogoUrl} from '@/lib/site-branding';

export async function AdminBundlePageHeader({
  locale,
  labels
}: {
  locale: string;
  labels: {
    dashboardNavigation: string;
    dashboard: string;
    bundles: string;
    settings: string;
    signOut: string;
  };
}) {
  const logoUrl = await getStoreLogoUrl();
  return (
    <header className="portal-header admin-topbar">
      <Link className="portal-brand-logo admin-brand-logo" href={`/${locale}`} aria-label="Krabben Books">
        <Image src={logoUrl} alt="Krabben Books" width={7880} height={1865} sizes="(max-width: 760px) 155px, 180px" unoptimized />
      </Link>
      <AdminNav locale={locale} active="bundles" />
      <div className="portal-header-actions">
        <SignOutButton label={labels.signOut} iconOnly />
      </div>
    </header>
  );
}
