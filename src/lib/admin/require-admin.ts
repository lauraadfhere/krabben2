import 'server-only';

import {redirect} from 'next/navigation';

import {accountSignInPath} from '@/lib/account-redirect';
import {getCurrentUser, storeAdminLabel} from '@/lib/appwrite/server';

export async function requireAdminUser(locale: string) {
  const user = await getCurrentUser();
  if (!user) {
    redirect(accountSignInPath(locale, `/${locale}/admin`));
  }
  const allowed = user.labels.includes(storeAdminLabel);
  return {user, allowed};
}