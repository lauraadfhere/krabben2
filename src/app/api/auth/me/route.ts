import {getCurrentUser, storeAdminLabel} from '@/lib/appwrite/server';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({user: null});

  return Response.json({
    user: {
      id: user.$id,
      email: user.email,
      name: user.name,
      emailVerified: user.emailVerification,
      isAdmin: user.labels.includes(storeAdminLabel)
    }
  });
}
