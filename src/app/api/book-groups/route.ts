import {AppwriteException, Query} from 'node-appwrite';
import {
  appwriteConfig,
  AppwriteConfigurationError,
  createAdminDatabases
} from '@/lib/appwrite/server';
import type {BookDocument, BookGroupDocument, PublicBookGroup} from '@/lib/store/types';

export async function GET(request: Request) {
  const bookId = new URL(request.url).searchParams.get('bookId')?.trim() ?? '';
  if (!/^[A-Za-z0-9_-]{1,36}$/.test(bookId)) {
    return Response.json({error: 'A valid book identifier is required.'}, {status: 400});
  }

  try {
    const databases = createAdminDatabases();
    const [groupResult, bookResult] = await Promise.all([
      databases.listDocuments<BookGroupDocument>(
        appwriteConfig.databaseId,
        appwriteConfig.bookGroupsCollectionId,
        [Query.equal('status', ['published']), Query.orderDesc('$createdAt'), Query.limit(100)]
      ),
      databases.listDocuments<BookDocument>(
        appwriteConfig.databaseId,
        appwriteConfig.booksCollectionId,
        [Query.equal('status', ['published']), Query.orderDesc('$createdAt'), Query.limit(100)]
      )
    ]);
    const booksById = new Map(bookResult.documents.map((book) => [book.$id, book]));
    const groups: PublicBookGroup[] = groupResult.documents
      .filter((group) => group.bookIds.includes(bookId))
      .map((group) => ({
        $id: group.$id,
        name: group.name,
        kind: group.kind,
        description: group.description,
        coverUrl: group.coverUrl,
        books: group.bookIds.flatMap((id) => {
          const book = booksById.get(id);
          return book ? [{$id: book.$id, title: book.title, author: book.author}] : [];
        })
      }));
    return Response.json({groups});
  } catch (error) {
    if (error instanceof AppwriteConfigurationError ||
        error instanceof AppwriteException && (error.code === 401 || error.code === 404)) {
      return Response.json({error: 'Book groups are not available right now.'}, {status: 503});
    }
    throw error;
  }
}
