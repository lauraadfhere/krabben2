'use client';

import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {FormEvent, useRef, useState} from 'react';
import {FieldInput, fromFormValue, toFormValue, useCatalogLabels, type RefOptions} from '@/components/admin-catalog/field-input';
import {bookDiscoveryFields, type FieldDef} from '@/lib/catalog/entities';
import type {QualityReport} from '@/lib/catalog/quality';

type Book = Record<string, unknown> & {$id: string; title: string; status: string};

const groups: Array<{key: string; fields: string[]}> = [
  {key: 'identity', fields: ['subtitle', 'productType', 'shortDescription', 'keyFeatures', 'series', 'seriesNumber', 'publicationDate']},
  {key: 'people', fields: ['authorIds', 'publisherId']},
  {key: 'audience', fields: ['audience', 'ageMin', 'ageMax', 'readingLevel', 'learningLanguage']},
  {key: 'taxonomy', fields: ['categoryIds', 'tags', 'editorialBadge', 'sponsored']},
  {key: 'rights', fields: ['coverAlt', 'rightsStatus', 'rightsSource']},
  {key: 'sample', fields: ['samplePermission', 'sampleFileId', 'sampleHtml']},
  {key: 'seo', fields: ['seoTitle', 'seoDescription', 'scheduledPublishAt']}
];

const transitions: Record<string, string[]> = {
  draft: ['pending_review'],
  pending_review: ['approved', 'rejected', 'draft'],
  approved: ['published', 'draft'],
  published: ['draft', 'archived'],
  rejected: ['draft'],
  archived: ['draft']
};
const reviewerOnly = new Set(['approved', 'published', 'rejected', 'archived']);

/** Uploads a small PDF/EPUB sample; the file is stored privately and streamed by the sample reader. */
function SampleFileField({fileId, fileType, error, onChange}: {
  fileId: string;
  fileType: string;
  error?: string;
  onChange: (fileId: string, fileType: string) => void;
}) {
  const labels = useCatalogLabels();
  const {t} = labels;
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [fileName, setFileName] = useState('');

  async function upload(file: File) {
    setUploading(true);
    setUploadError('');
    try {
      const form = new FormData();
      form.set('file', file);
      form.set('kind', 'sample');
      const response = await fetch('/api/admin/files', {method: 'POST', body: form});
      const body = await response.json().catch(() => ({})) as {fileId?: string; fileType?: string; error?: string};
      if (!response.ok || !body.fileId || !body.fileType) throw new Error(body.error ?? t('saveFailed'));
      setFileName(file.name);
      onChange(body.fileId, body.fileType);
    } catch (caught) {
      setUploadError(caught instanceof Error ? caught.message : t('saveFailed'));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="admin-field wide-field sample-file-field">
      <span className="admin-field-label">{t('sampleFile')}</span>
      <small className="form-hint">{t('sampleFileHint')}</small>
      <div className="sample-file-row" data-attached={fileId ? true : undefined}>
        <span className="sample-file-badge" aria-hidden="true">{fileId ? fileType.toUpperCase() : 'PDF · EPUB'}</span>
        <p className="sample-file-name">
          {fileId ? (fileName || t('sampleFileAttached', {type: fileType.toUpperCase()})) : t('sampleFileNone')}
        </p>
        <button type="button" className="community-outline-button" disabled={uploading} onClick={() => inputRef.current?.click()}>
          {uploading ? t('sampleFileUploading') : fileId ? t('sampleFileReplace') : t('sampleFileUpload')}
        </button>
        {fileId && (
          <button type="button" className="community-link-button" disabled={uploading} onClick={() => { setFileName(''); onChange('', ''); }}>
            {t('sampleFileRemove')}
          </button>
        )}
        <input
          ref={inputRef}
          className="visually-hidden"
          type="file"
          tabIndex={-1}
          accept=".pdf,.epub,application/pdf,application/epub+zip"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) void upload(file);
            event.currentTarget.value = '';
          }}
        />
      </div>
      {(uploadError || error) && <p className="portal-error" role="alert">{uploadError || labels.error(error ?? 'invalid')}</p>}
    </div>
  );
}

export function BookDiscoveryEditor({
  locale,
  book,
  refOptions,
  quality,
  duplicates,
  canPublish
}: {
  locale: string;
  book: Book;
  refOptions: RefOptions;
  quality: QualityReport;
  duplicates: Array<{$id: string; title: string; reason: string}>;
  canPublish: boolean;
}) {
  const labels = useCatalogLabels();
  const {t} = labels;
  const router = useRouter();
  const editable = bookDiscoveryFields.filter((field) => !field.readonly);
  const [values, setValues] = useState<Record<string, string | string[] | boolean>>(() =>
    Object.fromEntries(editable.map((field) => [field.key, toFormValue(field, book[field.key])])));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{kind: 'ok' | 'error'; text: string; blocking?: string[]} | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(book.status);

  async function send(payload: Record<string, unknown>) {
    setBusy(true);
    setMessage(null);
    setErrors({});
    try {
      const response = await fetch(`/api/admin/books/${encodeURIComponent(book.$id)}/discovery`, {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(payload)
      });
      const body = await response.json().catch(() => ({})) as {
        book?: Book; error?: string; fields?: Record<string, string>; blocking?: string[];
      };
      if (!response.ok || !body.book) {
        setErrors(body.fields ?? {});
        setMessage({kind: 'error', text: body.error ?? t('saveFailed'), blocking: body.blocking});
        return false;
      }
      setStatus(body.book.status);
      setMessage({kind: 'ok', text: t('saved')});
      router.refresh();
      return true;
    } catch {
      setMessage({kind: 'error', text: t('saveFailed')});
      return false;
    } finally {
      setBusy(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const payload = Object.fromEntries(editable.map((field) => [field.key, fromFormValue(field, values[field.key])]));
    void send(payload);
  }

  async function duplicate() {
    if (!window.confirm(t('confirmDuplicate'))) return;
    setBusy(true);
    const response = await fetch(`/api/admin/books/${encodeURIComponent(book.$id)}/duplicate`, {method: 'POST'});
    const body = await response.json().catch(() => ({})) as {book?: {$id: string}; error?: string};
    setBusy(false);
    if (response.ok && body.book) router.push(`/${locale}/admin/books/${body.book.$id}/discovery`);
    else setMessage({kind: 'error', text: body.error ?? t('saveFailed')});
  }

  const fieldByKey = new Map<string, FieldDef>(editable.map((field) => [field.key, field]));

  return (
    <div className="book-discovery-editor">
      <section className="dashboard-section workflow-panel" aria-labelledby="workflow-title">
        <div className="dashboard-section-heading">
          <h2 id="workflow-title">{t('workflow')}</h2>
          <span className={`status-pill status-pill--${status}`}>{t(`values.${status}`)}</span>
        </div>
        <ol className="workflow-steps" aria-label={t('workflow')}>
          {['draft', 'pending_review', 'approved', 'published'].map((step) => (
            <li key={step} aria-current={status === step ? 'step' : undefined}>{t(`values.${step}`)}</li>
          ))}
        </ol>
        <div className="workflow-actions">
          {(transitions[status] ?? []).map((next) => (
            <button
              key={next}
              type="button"
              className={next === 'published' ? 'portal-primary-button' : 'community-outline-button'}
              disabled={busy || (reviewerOnly.has(next) && !canPublish)}
              title={reviewerOnly.has(next) && !canPublish ? t('reviewerRequired') : undefined}
              onClick={() => void send({status: next})}
            >
              {t(`transition.${next}`)}
            </button>
          ))}
          <button type="button" className="community-outline-button" disabled={busy} onClick={() => void send({markReviewed: true})}>
            {t('markReviewed')}
          </button>
          <button type="button" className="community-link-button" disabled={busy} onClick={duplicate}>{t('duplicateProduct')}</button>
          <Link className="community-link-button" href={`/${locale}/books/${book.$id}`} target="_blank">{t('previewPage')}</Link>
        </div>
        {message && (
          <div className={message.kind === 'ok' ? 'dashboard-notice' : 'portal-error'} role={message.kind === 'ok' ? 'status' : 'alert'}>
            <p>{message.text}</p>
            {message.blocking && (
              <ul>{message.blocking.map((issue) => <li key={issue}>{t(`quality.${issue}`)}</li>)}</ul>
            )}
          </div>
        )}
      </section>

      <section className="dashboard-section quality-panel" aria-labelledby="quality-title">
        <div className="dashboard-section-heading">
          <h2 id="quality-title">{t('qualityChecklist')}</h2>
          <span className="status-pill">{quality.score}%</span>
        </div>
        {quality.blocking.length === 0 && quality.warnings.length === 0 && <p className="dashboard-notice">{t('qualityComplete')}</p>}
        <ul className="quality-list">
          {quality.blocking.map((issue) => <li key={issue} className="is-blocking">{t(`quality.${issue}`)}</li>)}
          {quality.warnings.map((issue) => <li key={issue} className="is-warning">{t(`quality.${issue}`)}</li>)}
        </ul>
        {duplicates.length > 0 && (
          <div className="duplicate-warning" role="note">
            <h3>{t('possibleDuplicates')}</h3>
            <p className="form-hint">{t('duplicatesHint')}</p>
            <ul>
              {duplicates.map((duplicateBook) => (
                <li key={duplicateBook.$id}>
                  <Link href={`/${locale}/admin/books/${duplicateBook.$id}/discovery`}>{duplicateBook.title}</Link>
                  {' '}<small>({t(`duplicateReason.${duplicateBook.reason}`)})</small>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <form className="admin-entity-form" onSubmit={save} noValidate>
        {groups.map((group) => (
          <fieldset className="admin-fieldset" key={group.key}>
            <legend>{t(`groups.${group.key}`)}</legend>
            {group.key === 'sample' && <p className="form-hint">{t('sampleRightsHint')}</p>}
            <div className="admin-entity-fields">
              {group.fields.map((key) => {
                const field = fieldByKey.get(key);
                if (!field) return null;
                if (key === 'sampleFileId') {
                  return (
                    <SampleFileField
                      key={key}
                      fileId={String(values.sampleFileId ?? '')}
                      fileType={String(values.sampleFileType ?? '')}
                      error={errors.sampleFileId}
                      onChange={(fileId, fileType) => setValues((current) => ({...current, sampleFileId: fileId, sampleFileType: fileType}))}
                    />
                  );
                }
                return (
                  <FieldInput
                    key={key}
                    field={field}
                    value={values[key] ?? ''}
                    onChange={(value) => setValues((current) => ({...current, [key]: value}))}
                    options={field.ref ? refOptions[field.ref] : undefined}
                    error={errors[key]}
                  />
                );
              })}
            </div>
          </fieldset>
        ))}
        <div className="admin-entity-form-actions admin-sticky-actions">
          <button className="portal-primary-button" type="submit" disabled={busy}>{busy ? t('saving') : t('saveMetadata')}</button>
          <Link className="community-link-button" href={`/${locale}/admin/books/${book.$id}`}>{t('editCoreDetails')}</Link>
        </div>
      </form>
    </div>
  );
}
