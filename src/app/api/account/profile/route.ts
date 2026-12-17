import {AppwriteException} from 'node-appwrite';
import {
  createSessionAccount,
  isUserResponse,
  requireUser,
  sameOrigin
} from '@/lib/appwrite/server';

export async function PATCH(request: Request) {
  if (!sameOrigin(request)) {
    return Response.json({error: 'This request is not allowed.'}, {status: 403});
  }

  const user = await requireUser(request);
  if (isUserResponse(user)) return user;

  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > 4096) {
    return Response.json({error: 'The profile name is too long.'}, {status: 413});
  }

  let input: {name?: unknown};
  try {
    input = await request.json() as {name?: unknown};
  } catch (error) {
    if (error instanceof SyntaxError) {
      return Response.json({error: 'The request body must be valid JSON.'}, {status: 400});
    }
    throw error;
  }

  const name = typeof input.name === 'string' ? input.name.trim() : '';
  if (!name || name.length > 128) {
    return Response.json({error: 'Enter a name between 1 and 128 characters.'}, {status: 400});
  }

  const account = await createSessionAccount();
  if (!account) {
    return Response.json({error: 'Sign in to update your profile.'}, {status: 401});
  }

  try {
    const updatedUser = await account.updateName(name);
    return Response.json({user: {name: updatedUser.name}});
  } catch (error) {
    if (error instanceof AppwriteException && error.code === 401) {
      return Response.json({error: 'Your session has expired. Please sign in again.'}, {status: 401});
    }
    if (error instanceof AppwriteException && error.code === 400) {
      return Response.json({error: 'The profile name could not be saved.'}, {status: 400});
    }
    throw error;
  }
}
