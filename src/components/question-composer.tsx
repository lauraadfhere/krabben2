'use client';

import {useTranslations} from 'next-intl';
import {useEffect, useId, useRef, useState, type ClipboardEvent, type DragEvent, type KeyboardEvent} from 'react';

const MIN_LENGTH = 10;
const MAX_LENGTH = 2000;

type Format = 'bold' | 'italic' | 'insertUnorderedList';

function ComposerIcon({name}: {name: Format | 'link' | 'image'}) {
  const paths = {
    bold: <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zm0 7h7a3.5 3.5 0 0 1 0 7H7z" />,
    italic: <path d="M10 5h8M6 19h8M15 5 9 19" />,
    insertUnorderedList: <><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" /></>,
    link: <><path d="M10 13.5a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.7 1.7" /><path d="M14 10.5a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 19.2l1.7-1.7" /></>,
    image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9" r="1.5" /><path d="m21 15-5-5L5 20" /></>
  }[name];
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      {paths}
    </svg>
  );
}

function normalizeUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const candidate = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const url = new URL(candidate);
    return ['http:', 'https:', 'mailto:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

function plainLength(editor: HTMLElement): number {
  return editor.innerText.replace(/\s+/g, ' ').trim().length;
}

/**
 * Customer-facing composer for product questions. Deliberately lighter than
 * the admin editor: inline formatting, lists, links and images only.
 */
export function QuestionComposer({
  id,
  labelledBy,
  dir,
  uploadEndpoint,
  onChange,
  onError
}: {
  id: string;
  labelledBy: string;
  dir: 'ltr' | 'rtl';
  uploadEndpoint: string;
  onChange: (html: string, length: number) => void;
  onError: (message: string) => void;
}) {
  const t = useTranslations('Community');
  const editorRef = useRef<HTMLDivElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const linkInputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<'write' | 'preview'>('write');
  const [previewHtml, setPreviewHtml] = useState('');
  const [length, setLength] = useState(0);
  const [isEmpty, setIsEmpty] = useState(true);
  const [touched, setTouched] = useState(false);
  const [active, setActive] = useState<Record<Format, boolean>>({bold: false, italic: false, insertUnorderedList: false});
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const hintId = useId();

  useEffect(() => {
    function onSelectionChange() {
      const editor = editorRef.current;
      const selection = window.getSelection();
      if (!editor || !selection?.rangeCount || !editor.contains(selection.anchorNode)) return;
      savedRangeRef.current = selection.getRangeAt(0).cloneRange();
      setActive({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        insertUnorderedList: document.queryCommandState('insertUnorderedList')
      });
    }
    document.addEventListener('selectionchange', onSelectionChange);
    return () => document.removeEventListener('selectionchange', onSelectionChange);
  }, []);

  useEffect(() => {
    if (linkOpen) linkInputRef.current?.focus();
  }, [linkOpen]);

  function emit() {
    const editor = editorRef.current;
    if (!editor) return;
    const nextLength = plainLength(editor);
    const hasMedia = editor.querySelector('img') !== null;
    setLength(nextLength);
    setIsEmpty(nextLength === 0 && !hasMedia);
    onChange(nextLength === 0 && !hasMedia ? '' : editor.innerHTML, nextLength);
  }

  function restoreSelection() {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const selection = window.getSelection();
    if (!selection) return;
    selection.removeAllRanges();
    if (savedRangeRef.current && editor.contains(savedRangeRef.current.commonAncestorContainer)) {
      selection.addRange(savedRangeRef.current);
    } else {
      const range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
      selection.addRange(range);
    }
  }

  function run(command: string, value?: string) {
    restoreSelection();
    document.execCommand(command, false, value);
    emit();
  }

  function applyLink() {
    const url = normalizeUrl(linkUrl);
    if (!url) {
      linkInputRef.current?.focus();
      return;
    }
    restoreSelection();
    const selection = window.getSelection();
    if (selection?.isCollapsed) {
      document.execCommand('insertHTML', false, `<a href="${url.replace(/"/g, '&quot;')}">${url.replace(/</g, '&lt;')}</a>&nbsp;`);
    } else {
      document.execCommand('createLink', false, url);
    }
    setLinkUrl('');
    setLinkOpen(false);
    emit();
  }

  async function uploadImage(file: File) {
    if (!file.type.startsWith('image/')) return;
    onError('');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.set('file', file);
      const response = await fetch(uploadEndpoint, {method: 'POST', body: formData});
      const result = await response.json().catch(() => ({})) as {asset?: {url?: string}; error?: string};
      if (!response.ok || !result.asset?.url) throw new Error(result.error ?? t('fileError'));
      restoreSelection();
      document.execCommand('insertHTML', false, `<p><img src="${result.asset.url.replace(/"/g, '&quot;')}" alt=""></p>`);
      emit();
    } catch (caught) {
      onError(caught instanceof Error ? caught.message : t('fileError'));
    } finally {
      setUploading(false);
    }
  }

  function insertStarter(text: string) {
    const editor = editorRef.current;
    if (!editor) return;
    if (plainLength(editor) === 0) {
      editor.textContent = '';
      savedRangeRef.current = null;
    }
    setMode('write');
    restoreSelection();
    document.execCommand('insertText', false, plainLength(editor) === 0 ? text : ` ${text}`);
    emit();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const modifier = event.metaKey || event.ctrlKey;
    if (modifier && event.key === 'Enter') {
      event.preventDefault();
      editorRef.current?.closest('form')?.requestSubmit();
    } else if (modifier && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      setLinkOpen(true);
    }
  }

  function onPaste(event: ClipboardEvent<HTMLDivElement>) {
    const file = Array.from(event.clipboardData.files).find((item) => item.type.startsWith('image/'));
    event.preventDefault();
    if (file) {
      void uploadImage(file);
      return;
    }
    document.execCommand('insertText', false, event.clipboardData.getData('text/plain'));
    emit();
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    setDragging(false);
    const file = Array.from(event.dataTransfer.files).find((item) => item.type.startsWith('image/'));
    if (!file) return;
    event.preventDefault();
    void uploadImage(file);
  }

  const tooShort = touched && length > 0 && length < MIN_LENGTH;
  const tooLong = length > MAX_LENGTH;
  const status = tooLong ? t('composerTooLong', {max: MAX_LENGTH}) : tooShort ? t('composerTooShort', {min: MIN_LENGTH}) : '';
  const tools: ReadonlyArray<{format: Format; label: string}> = [
    {format: 'bold', label: t('editorBold')},
    {format: 'italic', label: t('editorItalic')},
    {format: 'insertUnorderedList', label: t('editorBulletList')}
  ];

  return (
    <div className="question-composer-field">
      <div className="question-starters-block">
        <p className="question-starters-label" id={`${id}-starters`}>{t('composerStarters')}</p>
        <div className="question-starters" role="group" aria-labelledby={`${id}-starters`}>
          {(['starterFormat', 'starterAudience', 'starterContents'] as const).map((key) => (
            <button key={key} type="button" onClick={() => insertStarter(t(key))}>{t(key)}</button>
          ))}
        </div>
      </div>

      <div
        className="question-composer"
        data-invalid={tooShort || tooLong || undefined}
        data-dragging={dragging || undefined}
      >
        <div className="question-composer-tabs" role="tablist">
          {(['write', 'preview'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={mode === tab}
              onClick={() => {
                if (tab === 'preview') setPreviewHtml(editorRef.current?.innerHTML ?? '');
                setMode(tab);
              }}
            >
              {tab === 'write' ? t('composerWrite') : t('composerPreview')}
            </button>
          ))}
        </div>

        <div
          id={id}
          ref={editorRef}
          className="question-composer-canvas"
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-labelledby={labelledBy}
          aria-describedby={hintId}
          aria-invalid={tooShort || tooLong || undefined}
          data-placeholder={t('composerPlaceholder')}
          data-empty={isEmpty || undefined}
          dir={dir}
          hidden={mode !== 'write'}
          onInput={emit}
          onBlur={() => setTouched(true)}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onDragOver={(event) => {
            if (Array.from(event.dataTransfer.items).some((item) => item.type.startsWith('image/'))) {
              event.preventDefault();
              setDragging(true);
            }
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
        />
        {mode === 'preview' && (
          !isEmpty
            ? <div className="question-composer-preview community-question" dir={dir} dangerouslySetInnerHTML={{__html: previewHtml}} />
            : <p className="question-composer-preview question-composer-preview--empty">{t('composerPreviewEmpty')}</p>
        )}

        {linkOpen && (
          <div className="question-composer-link">
            <label className="visually-hidden" htmlFor={`${id}-link`}>{t('editorLinkUrl')}</label>
            <input
              id={`${id}-link`}
              ref={linkInputRef}
              type="url"
              inputMode="url"
              value={linkUrl}
              placeholder="https://"
              onChange={(event) => setLinkUrl(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  applyLink();
                } else if (event.key === 'Escape') {
                  event.preventDefault();
                  setLinkOpen(false);
                  restoreSelection();
                }
              }}
            />
            <button type="button" onClick={applyLink}>{t('composerLinkApply')}</button>
            <button type="button" className="question-composer-link-cancel" onClick={() => setLinkOpen(false)}>{t('cancel')}</button>
          </div>
        )}

        <div className="question-composer-footer">
          <div className="question-composer-tools" role="toolbar" aria-label={t('yourQuestion')}>
            {tools.map(({format, label}) => (
              <button
                key={format}
                type="button"
                aria-label={label}
                title={label}
                aria-pressed={active[format]}
                disabled={mode !== 'write'}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => run(format)}
              >
                <ComposerIcon name={format} />
              </button>
            ))}
            <span className="question-composer-divider" aria-hidden="true" />
            <button
              type="button"
              aria-label={t('editorInsertLink')}
              title={`${t('editorInsertLink')} (Ctrl + K)`}
              aria-expanded={linkOpen}
              disabled={mode !== 'write'}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setLinkOpen((value) => !value)}
            >
              <ComposerIcon name="link" />
            </button>
            <button
              type="button"
              aria-label={uploading ? t('uploadingImage') : t('composerAttach')}
              title={uploading ? t('uploadingImage') : t('composerAttach')}
              aria-busy={uploading || undefined}
              disabled={mode !== 'write' || uploading}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => imageInputRef.current?.click()}
            >
              {uploading ? <span className="question-composer-spinner" aria-hidden="true" /> : <ComposerIcon name="image" />}
            </button>
            <input
              ref={imageInputRef}
              className="visually-hidden"
              type="file"
              tabIndex={-1}
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) void uploadImage(file);
                event.currentTarget.value = '';
              }}
            />
          </div>
          <div className="question-composer-meta" id={hintId}>
            <span className="question-composer-shortcut">{t('composerShortcut')}</span>
            <span
              className="question-composer-count"
              data-state={tooLong ? 'over' : length >= MIN_LENGTH ? 'ok' : undefined}
            >
              {t('composerCount', {count: length, max: MAX_LENGTH})}
            </span>
          </div>
        </div>
      </div>
      {status && <p className="question-composer-status" role="status">{status}</p>}
    </div>
  );
}

export const QUESTION_LIMITS = {min: MIN_LENGTH, max: MAX_LENGTH};
