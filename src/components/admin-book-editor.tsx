'use client';

import Image from 'next/image';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {FormEvent, useRef, useState} from 'react';
import {
  coverImageUrl,
  type BookDocument
} from '@/lib/store/types';
import {AdminPaperbackRetailers} from '@/components/admin-paperback-retailers';
import {RichTextEditor} from '@/components/admin-rich-text-editor';
import {aplusModuleHtml, type AplusModuleId} from '@/lib/aplus-templates';
import {buildPaperbackRetailerLinks} from '@/lib/paperback-retailers';

const bookTypes = ['books', 'notebook', 'coloring-books', 'practical-books', 'activity-books', 'other'] as const;
type BookType = typeof bookTypes[number];

type Labels = {
  addBook: string;
  editBook: string;
  backToInventory: string;
  bookTitle: string;
  author: string;
  format: string;
  bookType: string;
  book: string;
  notebook: string;
  coloringBook: string;
  practicalBook: string;
  activityBook: string;
  other: string;
  ebook: string;
  paperback: string;
  description: string;
  descriptionRequired: string;
  richDescription: string;
  richDescriptionHint: string;
  aPlusContent: string;
  aPlusContentHint: string;
  aPlusModules: string;
  aplusModuleNames: {id: string; name: string}[];
  insertImage: string;
  uploadingImage: string;
  editorBold: string;
  editorItalic: string;
  editorHeading: string;
  editorSubheading: string;
  editorBulletList: string;
  editorNumberedList: string;
  editorQuote: string;
  editorLinkUrl: string;
  editorInsertLink: string;
  price: string;
  retailerPriceHint: string;
  isbn: string;
  pageCount: string;
  language: string;
  categories: string;
  stock: string;
  cover: string;
  collectionCoverHint: string;
  videoUrl: string;
  videoUrlHint: string;
  retailerOptions: string;
  retailerOptionsHint: string;
  paperbackRetailersTitle: string;
  paperbackRetailersHint: string;
  paperbackLulu: string;
  paperbackLuluHint: string;
  paperbackKobo: string;
  paperbackKoboHint: string;
  paperbackAmazon: string;
  paperbackOtherRetailers: string;
  paperbackOtherHint: string;
  paperbackDiscoveryLink: string;
  galleryImages: string;
  galleryImagesHint: string;
  galleryLimit: string;
  ebookFile: string;
  ebookFileAttached: string;
  publishing: string;
  draft: string;
  published: string;
  featured: string;
  saveBook: string;
  savingBook: string;
  bookAdded: string;
  bookUpdated: string;
  tryAgain: string;
  fileError: string;
  ebookRequired: string;
  removeImage: string;
  mediaLibrary: string;
};

type Props = {
  locale: string;
  book?: BookDocument;
  appwrite: {
    endpoint: string;
    projectId: string;
    bookCoversBucketId: string;
  };
  labels: Labels;
};

function categoriesForType(type: string, value: string) {
  const categories = value.split(',').map((category) => category.trim()).filter(Boolean);
  const selectedType = bookTypes.includes(type as BookType) && type !== 'other' ? type : '';
  return [...new Set([selectedType, ...categories].filter(Boolean))];
}

function extraCategories(categories: string[] = []) {
  return categories.filter((category) => !bookTypes.includes(category as BookType)).join(', ');
}

async function uploadFile(file: File, kind: 'cover' | 'ebook', fallback: string): Promise<string> {
  const formData = new FormData();
  formData.set('file', file);
  formData.set('kind', kind);
  const response = await fetch('/api/admin/files', {method: 'POST', body: formData});
  const result = await response.json() as {fileId?: string; error?: string};
  if (!response.ok || !result.fileId) throw new Error(result.error ?? fallback);
  return result.fileId;
}

async function uploadCover(file: File, fallback: string): Promise<string> {
  const formData = new FormData();
  formData.set('file', file);
  const response = await fetch('/api/admin/media', {method: 'POST', body: formData});
  const result = await response.json() as {asset?: {url?: string}; error?: string};
  if (!response.ok || !result.asset?.url) throw new Error(result.error ?? fallback);
  return result.asset.url;
}

export function AdminBookEditor({locale, book, appwrite, labels}: Props) {
  const router = useRouter();
  const contentEditorRef = useRef<HTMLDivElement>(null);
  const aPlusEditorRef = useRef<HTMLDivElement>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [galleryFileIds, setGalleryFileIds] = useState(book?.galleryFileIds ?? []);
  const isEditing = Boolean(book);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setNotice('');
    setIsSaving(true);
    const form = event.currentTarget;
    const data = new FormData(form);

    try {
      const cover = data.get('cover');
      const ebookFile = data.get('ebookFile');
      const galleryFiles = data.getAll('galleryImages').filter(
        (file): file is File => file instanceof File && file.size > 0
      );
      if (galleryFiles.length + galleryFileIds.length > 8) throw new Error(labels.galleryLimit);
      const coverUrl = cover instanceof File && cover.size > 0
        ? await uploadCover(cover, labels.fileError)
        : undefined;
      const ebookFileId = ebookFile instanceof File && ebookFile.size > 0
        ? await uploadFile(ebookFile, 'ebook', labels.fileError)
        : undefined;
      if (
        data.get('format') === 'ebook' &&
        data.get('status') === 'published' &&
        !ebookFileId &&
        !book?.ebookFileId
      ) {
        throw new Error(labels.ebookRequired);
      }
      const uploadedGalleryIds: string[] = [];
      for (const file of galleryFiles) uploadedGalleryIds.push(await uploadFile(file, 'cover', labels.fileError));
      const retailerLinks = buildPaperbackRetailerLinks({
        luluUrl: String(data.get('paperbackLuluUrl') ?? ''),
        koboUrl: String(data.get('paperbackKoboUrl') ?? ''),
        amazonUrl: String(data.get('paperbackAmazonUrl') ?? ''),
        otherLines: String(data.get('paperbackOtherRetailers') ?? '')
      });
      if (retailerLinks === null) {
        throw new Error(labels.retailerOptionsHint);
      }
      const richDescriptionHtml = contentEditorRef.current?.innerHTML ?? '';
      const aPlusHtml = aPlusEditorRef.current?.innerHTML ?? '';
      const description = String(data.get('description') ?? '').trim() ||
        (contentEditorRef.current?.innerText ?? '').replace(/\s+/g, ' ').trim();
      if (!description || description.length > 4000) {
        throw new Error(labels.descriptionRequired);
      }
      const payload = {
        title: data.get('title'),
        author: data.get('author'),
        format: data.get('format'),
        description,
        richDescriptionHtml,
        aPlusHtml,
        price: data.get('price'),
        priceMinor: Math.round(Number(data.get('price') || 0) * 100),
        isbn: data.get('isbn'),
        pageCount: data.get('pageCount'),
        videoUrl: data.get('videoUrl'),
        language: data.get('language'),
        categories: categoriesForType(
          String(data.get('bookType') ?? 'books'),
          String(data.get('categories') ?? '')
        ).join(','),
        stockQuantity: data.get('stockQuantity'),
        retailerLinks,
        galleryFileIds: [...galleryFileIds, ...uploadedGalleryIds],
        ...(coverUrl ? {coverUrl} : {}),
        ...(ebookFileId ? {ebookFileId} : {}),
        status: data.get('status'),
        featured: data.get('featured') === 'on'
      };
      const response = await fetch(
        isEditing ? `/api/admin/books/${encodeURIComponent(book!.$id)}` : '/api/admin/books',
        {
          method: isEditing ? 'PATCH' : 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify(payload)
        }
      );
      const result = await response.json() as {book?: BookDocument; error?: string};
      if (!response.ok || !result.book) throw new Error(result.error ?? labels.tryAgain);
      if (isEditing) {
        setNotice(labels.bookUpdated);
        setGalleryFileIds(result.book.galleryFileIds ?? []);
        form.querySelectorAll<HTMLInputElement>('input[type="file"]').forEach((input) => {
          input.value = '';
        });
      } else {
        router.push(`/${locale}/admin/books/${encodeURIComponent(result.book.$id)}`);
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : labels.tryAgain);
    } finally {
      setIsSaving(false);
    }
  }

  function removeGalleryImage(fileId: string) {
    setGalleryFileIds((current) => current.filter((item) => item !== fileId));
  }

  return (
    <section className="admin-book-editor-page" aria-labelledby="admin-book-editor-title">
      <div className="admin-book-editor-heading">
        <div>
          <h1 id="admin-book-editor-title">{isEditing ? labels.editBook : labels.addBook}</h1>
          {book && <p>{book.title}</p>}
        </div>
        <div className="admin-book-editor-heading-actions">
          <Link className="portal-secondary-button" href={`/${locale}/admin/media`}>{labels.mediaLibrary}</Link>
          <Link className="portal-secondary-button" href={`/${locale}/admin/books`}>{labels.backToInventory}</Link>
        </div>
      </div>
      {error && <p className="portal-error" role="alert">{error}</p>}
      {notice && <p className="dashboard-notice" role="status">{notice}</p>}
      <form className="book-admin-form" onSubmit={submit}>
        <div className="form-grid">
          <label>
            <span>{labels.bookTitle}</span>
            <input name="title" maxLength={256} defaultValue={book?.title ?? ''} required />
          </label>
          <label>
            <span>{labels.author}</span>
            <input name="author" maxLength={160} defaultValue={book?.author ?? ''} required />
          </label>
          <label>
            <span>{labels.format}</span>
            <select name="format" defaultValue={book?.format ?? 'ebook'}>
              <option value="ebook">{labels.ebook}</option>
              <option value="paperback">{labels.paperback}</option>
            </select>
          </label>
          <label>
            <span>{labels.bookType}</span>
            <select
              name="bookType"
              defaultValue={book ? bookTypes.find((type) => book.categories.includes(type)) ?? 'other' : 'books'}
            >
              <option value="books">{labels.book}</option>
              <option value="notebook">{labels.notebook}</option>
              <option value="coloring-books">{labels.coloringBook}</option>
              <option value="practical-books">{labels.practicalBook}</option>
              <option value="activity-books">{labels.activityBook}</option>
              <option value="other">{labels.other}</option>
            </select>
          </label>
          <label>
            <span>{labels.price}</span>
            <input
              name="price"
              type="number"
              min="0"
              step="0.01"
              defaultValue={book ? (book.priceMinor / 100).toFixed(2) : ''}
            />
            <small className="form-hint">{labels.retailerPriceHint}</small>
          </label>
          <label>
            <span>{labels.language}</span>
            <input name="language" maxLength={16} defaultValue={book?.language ?? 'en'} required />
          </label>
          <label>
            <span>{labels.stock}</span>
            <input name="stockQuantity" type="number" min="0" step="1" defaultValue={book?.stockQuantity ?? 0} required />
          </label>
          <label>
            <span>{labels.isbn}</span>
            <input name="isbn" maxLength={20} defaultValue={book?.isbn ?? ''} />
          </label>
          <label>
            <span>{labels.pageCount}</span>
            <input name="pageCount" type="number" min="1" max="1000000" step="1" defaultValue={book?.pageCount ?? ''} />
          </label>
          <label>
            <span>{labels.categories}</span>
            <input name="categories" maxLength={960} defaultValue={extraCategories(book?.categories)} />
          </label>
          <label className="wide-field">
            <span>{labels.videoUrl}</span>
            <input name="videoUrl" type="url" maxLength={2048} defaultValue={book?.videoUrl ?? ''} />
            <small className="form-hint">{labels.videoUrlHint}</small>
          </label>
          <label className="wide-field">
            <span>{labels.description}</span>
            <textarea name="description" rows={5} maxLength={4000} defaultValue={book?.description ?? ''} />
          </label>
          <div className="wide-field admin-rich-editor admin-book-rich-editor">
            <RichTextEditor
              id="book-rich-content"
              label={labels.richDescription}
              hint={labels.richDescriptionHint}
              dir={locale === 'ar' ? 'rtl' : 'ltr'}
              initialHtml={book?.richDescriptionHtml ?? ''}
              labels={labels}
              editorRef={contentEditorRef}
              onError={setError}
            />
          </div>
          <div className="wide-field admin-rich-editor admin-book-rich-editor">
            <RichTextEditor
              id="book-aplus-content"
              label={labels.aPlusContent}
              hint={labels.aPlusContentHint}
              dir={locale === 'ar' ? 'rtl' : 'ltr'}
              initialHtml={book?.aPlusHtml ?? ''}
              labels={labels}
              editorRef={aPlusEditorRef}
              onError={setError}
              modules={{
                label: labels.aPlusModules,
                items: labels.aplusModuleNames.map(({id, name}) => ({
                  id,
                  name,
                  html: aplusModuleHtml(id as AplusModuleId)
                }))
              }}
            />
          </div>
          <AdminPaperbackRetailers
            locale={locale}
            bookId={book?.$id}
            retailerLinks={book?.retailerLinks}
            labels={{
              title: labels.paperbackRetailersTitle,
              hint: labels.paperbackRetailersHint,
              lulu: labels.paperbackLulu,
              luluHint: labels.paperbackLuluHint,
              kobo: labels.paperbackKobo,
              koboHint: labels.paperbackKoboHint,
              amazon: labels.paperbackAmazon,
              other: labels.paperbackOtherRetailers,
              otherHint: labels.paperbackOtherHint,
              discoveryLink: labels.paperbackDiscoveryLink
            }}
          />
          <label>
            <span>{labels.cover}</span>
            <input name="cover" type="file" accept=".jpg,.jpeg,.png,.webp" />
            <small className="form-hint">{labels.collectionCoverHint}</small>
          </label>
          <label>
            <span>{labels.ebookFile}</span>
            <input name="ebookFile" type="file" accept=".pdf,.epub" />
            {book?.ebookFileId && <small className="form-hint">{labels.ebookFileAttached}</small>}
          </label>
          <label className="wide-field">
            <span>{labels.galleryImages}</span>
            <input
              name="galleryImages"
              type="file"
              accept=".jpg,.jpeg,.png,.webp"
              multiple
              disabled={galleryFileIds.length >= 8}
            />
            <small className="form-hint">{labels.galleryImagesHint}</small>
          </label>
          <label>
            <span>{labels.publishing}</span>
            <select name="status" defaultValue={book?.status ?? 'draft'}>
              <option value="draft">{labels.draft}</option>
              <option value="published">{labels.published}</option>
            </select>
          </label>
          <label className="checkbox-field">
            <input name="featured" type="checkbox" defaultChecked={book?.featured ?? false} />
            <span>{labels.featured}</span>
          </label>
        </div>
        {galleryFileIds.length > 0 && (
          <div className="admin-book-editor-gallery" aria-label={labels.galleryImages}>
            {galleryFileIds.map((fileId, index) => (
              <div className="admin-book-editor-gallery-item" key={fileId}>
                <Image
                  src={coverImageUrl(fileId, appwrite.endpoint, appwrite.projectId, appwrite.bookCoversBucketId)}
                  alt={`${book?.title} ${labels.galleryImages} ${index + 1}`}
                  width={72}
                  height={96}
                  unoptimized
                />
                <button type="button" onClick={() => removeGalleryImage(fileId)}>
                  {labels.removeImage}
                </button>
              </div>
            ))}
          </div>
        )}
        <button className="portal-primary-button form-submit" disabled={isSaving} type="submit">
          {isSaving ? labels.savingBook : labels.saveBook}
        </button>
      </form>
    </section>
  );
}
