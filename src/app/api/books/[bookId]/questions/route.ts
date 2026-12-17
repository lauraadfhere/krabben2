import {after} from 'next/server';
import {ID, Query, type Models} from 'node-appwrite';
import {appwriteConfig, createAdminDatabases, getCurrentUser, sameOrigin} from '@/lib/appwrite/server';
import {entityCollectionId, listAllOrEmpty} from '@/lib/catalog/admin';
import {apiError, clientKey, handleBackendError, rateLimit, readJson} from '@/lib/catalog/server';
import {isDocumentId} from '@/lib/catalog/validation';
import {sendStaffNotification} from '@/lib/email/oqumail';
import {looksLikeRichHtml, richContentToPlainText, richFieldToHtml, sanitizeRichContent} from '@/lib/rich-content';
import type {BookDocument} from '@/lib/store/types';

type Params = {params: Promise<{bookId: string}>};
type QuestionDoc = Models.Document & {
  bookId: string;
  question: string;
  askerName?: string;
  status: string;
  answer?: string;
  answeredBy?: string;
  answeredAt?: string | null;
};

/** Renders an answer as safe HTML — stored answers may be rich or legacy plain text. */
function answerToHtml(answer: string | undefined): string {
  if (!answer) return '';
  if (looksLikeRichHtml(answer)) return sanitizeRichContent(answer, {maxLength: 4000}) ?? '';
  return (answer as string)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\n+/g, '<br/>');
}

/** Approved, answered questions for a published product. */
export async function GET(_request: Request, {params}: Params) {
  const {bookId} = await params;
  if (!isDocumentId(bookId)) return apiError(400, 'invalid_id', 'Invalid product identifier.');
  try {
    const questions = await listAllOrEmpty<QuestionDoc>(createAdminDatabases(), entityCollectionId('product-questions'), [
      Query.equal('bookId', [bookId]),
      Query.equal('status', ['approved']),
      Query.orderDesc('answeredAt')
    ], 200);
    return Response.json({
      questions: questions.map((question) => ({
        $id: question.$id,
        $createdAt: question.$createdAt,
        question: richFieldToHtml(question.question, 8000),
        askerName: question.askerName || '',
        answer: answerToHtml(question.answer),
        answeredBy: question.answeredBy ?? '',
        answeredAt: question.answeredAt ?? null
      }))
    }, {headers: {'Cache-Control': 'public, max-age=60'}});
  } catch (error) {
    return handleBackendError(error, 'Unable to load product questions.');
  }
}

/** Customers and guests may ask a question; it is published only after staff answer and approve it. */
export async function POST(request: Request, {params}: Params) {
  if (!sameOrigin(request)) return apiError(403, 'cross_origin', 'Cross-origin requests are not allowed.');
  if (!rateLimit(`questions:${clientKey(request)}`, 5, 10 * 60_000)) {
    return apiError(429, 'rate_limited', 'Too many questions. Please try again later.');
  }
  const {bookId} = await params;
  if (!isDocumentId(bookId)) return apiError(400, 'invalid_id', 'Invalid product identifier.');
  const input = await readJson<{question?: unknown; name?: unknown; website?: unknown}>(request);
  if (input instanceof Response) return input;
  if (typeof input.website === 'string' && input.website) return Response.json({status: 'pending'}, {status: 201});

  const rawQuestion = typeof input.question === 'string' ? input.question : '';
  const question = looksLikeRichHtml(rawQuestion)
    ? (sanitizeRichContent(rawQuestion, {maxLength: 8000}) ?? '')
    : (rawQuestion as string).trim().replace(/\s+/g, ' ').slice(0, 8000);
  const name = typeof input.name === 'string' ? input.name.trim().slice(0, 80) : '';
  const plainQuestion = looksLikeRichHtml(question)
    ? richContentToPlainText(question).replace(/\s+/g, ' ').trim()
    : question;
  if (plainQuestion.length < 10 || plainQuestion.length > 2000) {
    return apiError(400, 'validation_failed', 'Questions must be between 10 and 2000 characters.');
  }

  try {
    const databases = createAdminDatabases();
    const book = await databases.getDocument<BookDocument>(appwriteConfig.databaseId, appwriteConfig.booksCollectionId, bookId);
    if (book.status !== 'published') return apiError(404, 'not_found', 'This product is not available.');
    const user = await getCurrentUser();
    await databases.createDocument(appwriteConfig.databaseId, entityCollectionId('product-questions'), ID.unique(), {
      bookId,
      question,
      askerName: name || user?.name?.slice(0, 80) || '',
      customerId: user?.$id ?? '',
      status: 'pending',
      answer: '',
      answeredBy: '',
      answeredAt: null,
      helpfulCount: 0
    });
    after(() => sendStaffNotification({
      subject: 'New customer question to answer',
      lines: [`Product: ${book.title}`, `Question: ${question}`]
    }));
    return Response.json({status: 'pending'}, {status: 201});
  } catch (error) {
    return handleBackendError(error, 'Unable to save a product question.');
  }
}
