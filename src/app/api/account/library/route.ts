import {AppwriteException} from 'node-appwrite';
import {listCustomerLibraryEbooks} from '@/lib/account/library';
import {isUserResponse, requireUser} from '@/lib/appwrite/server';

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (isUserResponse(user)) return user;

  try {
    const ebooks = await listCustomerLibraryEbooks(user.$id);
    return Response.json({ebooks});
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 404) {
      return Response.json(
        {error: 'The store database has not been provisioned. Run npm run appwrite:setup.'},
        {status: 503}
      );
    }
    throw error;
  }
}