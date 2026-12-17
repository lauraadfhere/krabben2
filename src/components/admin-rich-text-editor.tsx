'use client';

import {useEffect, useRef, useState, type RefObject} from 'react';
import {useTranslations} from 'next-intl';
import {AdminMediaPicker} from '@/components/admin-media-picker';
import {AplusLayoutGallery} from '@/components/aplus-layout-gallery';
import {aplusClassModules} from '@/lib/aplus-templates';

export type RichEditorLabels = {
  editorBold: string;
  editorItalic: string;
  editorHeading: string;
  editorSubheading: string;
  editorBulletList: string;
  editorNumberedList: string;
  editorQuote: string;
  editorLinkUrl: string;
  editorInsertLink: string;
  insertImage: string;
  uploadingImage: string;
  fileError: string;
};

type EditorIconName = 'bold' | 'italic' | 'heading2' | 'heading3' | 'bulletList' | 'numberedList' | 'quote' | 'link' | 'image';

function EditorIcon({name}: {name: EditorIconName}) {
  const icon = {
    bold: <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zm0 7h7a3.5 3.5 0 0 1 0 7H7z" />,
    italic: <><path d="M10 5h8M6 19h8M15 5 9 19" /></>,
    heading2: <><path d="M4 5v14M12 5v14M4 12h8" /><text x="15" y="18" stroke="none" fill="currentColor" fontSize="11" fontWeight="700">2</text></>,
    heading3: <><path d="M4 5v14M12 5v14M4 12h8" /><text x="15" y="18" stroke="none" fill="currentColor" fontSize="11" fontWeight="700">3</text></>,
    bulletList: <><path d="M9 6h11M9 12h11M9 18h11" /><circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" /></>,
    numberedList: <><path d="M9 6h11M9 12h11M9 18h11" /><path d="M3 5h2v3M3 11h2l-2 2h2M3 17h2v2H3" /></>,
    quote: <path d="M10 11H5V6h6v6l-4 6m12-7h-5V6h6v6l-4 6m12-7h-5V6h6v6l-4 6" />,
    link: <><path d="M10 13.5a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.7 1.7" /><path d="M14 10.5a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 19.2l1.7-1.7" /></>,
    image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9" r="1.5" /><path d="m21 15-5-5L5 20" /></>
  }[name];

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      {icon}
    </svg>
  );
}

async function uploadEditorImage(file: File, fallback: string, endpoint: string): Promise<string> {
  const formData = new FormData();
  formData.set('file', file);
  const response = await fetch(endpoint, {method: 'POST', body: formData});
  const result = await response.json() as {asset?: {url?: string}; error?: string};
  if (!response.ok || !result.asset?.url) throw new Error(result.error ?? fallback);
  return result.asset.url;
}

type OutlineBlock = {label: string; excerpt: string};

function describeBlock(element: Element, t: ReturnType<typeof useTranslations>): OutlineBlock {
  const moduleId = aplusClassModules.find(([className]) => element.classList.contains(className))?.[1];
  const tag = element.tagName.toLowerCase();
  const label = moduleId ? t(`aplusModule_${moduleId}`)
    : tag === 'figure' || tag === 'img' ? t('aplusModule_image')
      : /^h[2-4]$/.test(tag) ? t('aplusBlockHeading')
        : tag === 'ul' || tag === 'ol' ? t('aplusBlockList')
          : t('aplusBlockText');
  const heading = element.matches('h2, h3, h4') ? element : element.querySelector('h2, h3, h4, summary');
  const text = (heading?.textContent || element.textContent || '').replace(/\s+/g, ' ').trim();
  return {label, excerpt: text.length > 64 ? `${text.slice(0, 64)}…` : text};
}

/** Block-level view of an A+ canvas: reorder, duplicate or remove whole modules and preview the result. */
function AplusOutline({editorRef, disabled, onChange}: {
  editorRef: RefObject<HTMLDivElement | null>;
  disabled?: boolean;
  onChange?: (html: string) => void;
}) {
  const t = useTranslations('Admin');
  const [blocks, setBlocks] = useState<OutlineBlock[]>([]);
  const [preview, setPreview] = useState<'off' | 'desktop' | 'mobile'>('desktop');
  const [previewHtml, setPreviewHtml] = useState('');

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    let frame = 0;
    const read = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setBlocks([...editor.children].filter((child) => child.tagName !== 'BR').map((child) => describeBlock(child, t)));
        setPreviewHtml(editor.innerHTML);
      });
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(editor, {childList: true, subtree: true, characterData: true, attributes: true});
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [editorRef, t]);

  function mutate(index: number, action: 'up' | 'down' | 'duplicate' | 'remove') {
    const editor = editorRef.current;
    if (!editor) return;
    const children = [...editor.children].filter((child) => child.tagName !== 'BR');
    const block = children[index];
    if (!block) return;
    if (action === 'up' && children[index - 1]) children[index - 1].before(block);
    if (action === 'down' && children[index + 1]) children[index + 1].after(block);
    if (action === 'duplicate') block.after(block.cloneNode(true));
    if (action === 'remove') block.remove();
    onChange?.(editor.innerHTML);
  }

  return (
    <div className="aplus-outline">
      <div className="aplus-outline-head">
        <p className="aplus-outline-title">{t('aplusOutlineTitle', {count: blocks.length})}</p>
        <div className="aplus-outline-preview-toggle" role="group" aria-label={t('aplusPreview')}>
          {(['off', 'desktop', 'mobile'] as const).map((option) => (
            <button key={option} type="button" aria-pressed={preview === option} onClick={() => setPreview(option)}>
              {t(`aplusPreview_${option}`)}
            </button>
          ))}
        </div>
      </div>
      {blocks.length === 0 ? (
        <p className="aplus-outline-empty">{t('aplusOutlineEmpty')}</p>
      ) : (
        <ol className="aplus-outline-list">
          {blocks.map((block, index) => (
            <li key={index}>
              <span className="aplus-outline-index" aria-hidden="true">{index + 1}</span>
              <span className="aplus-outline-text">
                <strong>{block.label}</strong>
                {block.excerpt && <small>{block.excerpt}</small>}
              </span>
              <span className="aplus-outline-actions">
                <button type="button" disabled={disabled || index === 0} aria-label={t('aplusMoveUp', {block: block.label})} title={t('aplusMoveUp', {block: block.label})}
                  onClick={() => mutate(index, 'up')}>↑</button>
                <button type="button" disabled={disabled || index === blocks.length - 1} aria-label={t('aplusMoveDown', {block: block.label})} title={t('aplusMoveDown', {block: block.label})}
                  onClick={() => mutate(index, 'down')}>↓</button>
                <button type="button" disabled={disabled} aria-label={t('aplusDuplicate', {block: block.label})} title={t('aplusDuplicate', {block: block.label})}
                  onClick={() => mutate(index, 'duplicate')}>⧉</button>
                <button type="button" className="is-danger" disabled={disabled} aria-label={t('aplusRemove', {block: block.label})} title={t('aplusRemove', {block: block.label})}
                  onClick={() => mutate(index, 'remove')}>×</button>
              </span>
            </li>
          ))}
        </ol>
      )}
      {preview !== 'off' && (
        <div className={`aplus-preview-frame aplus-preview-frame--${preview}`}>
          <p className="aplus-preview-label">{t('aplusPreviewNote')}</p>
          <div className="book-rich-description book-aplus-content" dangerouslySetInnerHTML={{__html: previewHtml}} />
        </div>
      )}
    </div>
  );
}

export function RichTextEditor({
  id,
  label,
  hint,
  dir,
  initialHtml,
  labels,
  editorRef,
  disabled,
  modules,
  uploadEndpoint = '/api/admin/media',
  onChange,
  onError
}: {
  id: string;
  label: string;
  hint: string;
  dir: 'ltr' | 'rtl';
  initialHtml: string;
  labels: RichEditorLabels;
  editorRef: RefObject<HTMLDivElement | null>;
  disabled?: boolean;
  modules?: {label: string; items: {id: string; name: string; html: string}[]};
  uploadEndpoint?: string;
  onChange?: (html: string) => void;
  onError?: (message: string) => void;
}) {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const tAdmin = useTranslations('Admin');

  // Keep the canvas in sync when the value is replaced externally
  // (e.g. loading a different record into the same form).
  useEffect(() => {
    const editor = editorRef.current;
    if (editor && initialHtml !== editor.innerHTML) editor.innerHTML = initialHtml;
  }, [initialHtml, editorRef]);

  function rememberSelection() {
    const selection = window.getSelection();
    if (selection?.rangeCount && editorRef.current?.contains(selection.anchorNode)) {
      savedRangeRef.current = selection.getRangeAt(0).cloneRange();
    }
  }

  function runCommand(command: string, value?: string) {
    editorRef.current?.focus();
    const selection = window.getSelection();
    if (savedRangeRef.current && selection) {
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
    }
    document.execCommand(command, false, value);
    rememberSelection();
    onChange?.(editorRef.current?.innerHTML ?? '');
  }

  function insertHtml(html: string) {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const selection = window.getSelection();
    if (savedRangeRef.current && selection) {
      selection.removeAllRanges();
      selection.addRange(savedRangeRef.current);
    } else if (selection) {
      const range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    document.execCommand('insertHTML', false, html);
    rememberSelection();
    onChange?.(editor.innerHTML);
  }

  async function insertImage(file: File) {
    onError?.('');
    setUploadingImage(true);
    try {
      const url = await uploadEditorImage(file, labels.fileError, uploadEndpoint);
      const editor = editorRef.current;
      if (!editor) return;
      editor.focus();
      const selection = window.getSelection();
      if (savedRangeRef.current && selection) {
        selection.removeAllRanges();
        selection.addRange(savedRangeRef.current);
      }
      const image = document.createElement('img');
      image.src = url;
      image.alt = '';
      const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
      if (range && editor.contains(range.commonAncestorContainer)) {
        range.deleteContents();
        range.insertNode(image);
        range.setStartAfter(image);
        range.collapse(true);
        selection?.removeAllRanges();
        selection?.addRange(range);
      } else {
        editor.append(image);
      }
      rememberSelection();
      onChange?.(editor.innerHTML);
    } catch (caught) {
      onError?.(caught instanceof Error ? caught.message : labels.fileError);
    } finally {
      setUploadingImage(false);
    }
  }

  const aplusMode = Boolean(modules);

  const tool = (command: string, value?: string) => () => runCommand(command, value);
  const tools: ReadonlyArray<{command: string; value?: string; icon: EditorIconName; label: string}> = [
    {command: 'bold', icon: 'bold', label: labels.editorBold},
    {command: 'italic', icon: 'italic', label: labels.editorItalic},
    {command: 'formatBlock', value: '<h2>', icon: 'heading2', label: labels.editorHeading},
    {command: 'formatBlock', value: '<h3>', icon: 'heading3', label: labels.editorSubheading},
    {command: 'insertUnorderedList', icon: 'bulletList', label: labels.editorBulletList},
    {command: 'insertOrderedList', icon: 'numberedList', label: labels.editorNumberedList},
    {command: 'formatBlock', value: '<blockquote>', icon: 'quote', label: labels.editorQuote}
  ];

  return (
    <div className={aplusMode ? 'admin-aplus-editor' : undefined}>
      {label && <label className="admin-rich-editor-label" htmlFor={id}>{label}</label>}
      {hint && <small className="form-hint">{hint}</small>}
      {aplusMode && (
        <AplusLayoutGallery disabled={disabled} editorRef={editorRef} onChange={onChange} />
      )}
      <div className="admin-rich-editor-toolbar" role="group" aria-label={label || id}>
        {tools.map(({command, value, icon, label: toolLabel}) => (
          <button
            key={icon}
            className="admin-rich-editor-tool"
            type="button"
            aria-label={toolLabel}
            title={toolLabel}
            disabled={disabled}
            onMouseDown={(event) => event.preventDefault()}
            onClick={tool(command, value)}
          >
            <EditorIcon name={icon} />
          </button>
        ))}
        <label className="admin-rich-editor-link">
          <span className="visually-hidden">{labels.editorLinkUrl}</span>
          <input
            type="url"
            value={linkUrl}
            onChange={(event) => setLinkUrl(event.target.value)}
            placeholder={labels.editorLinkUrl}
            disabled={disabled}
          />
        </label>
        <button
          className="admin-rich-editor-tool"
          type="button"
          aria-label={labels.editorInsertLink}
          title={labels.editorInsertLink}
          disabled={disabled || !linkUrl.trim()}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            if (!linkUrl.trim()) return;
            runCommand('createLink', linkUrl);
            setLinkUrl('');
          }}
        >
          <EditorIcon name="link" />
        </button>
        <button
          className="admin-rich-editor-tool"
          type="button"
          disabled={disabled || uploadingImage}
          aria-label={uploadingImage ? labels.uploadingImage : labels.insertImage}
          title={uploadingImage ? labels.uploadingImage : labels.insertImage}
          onMouseDown={(event) => {
            rememberSelection();
            event.preventDefault();
          }}
          onClick={() => imageInputRef.current?.click()}
        >
          <EditorIcon name="image" />
        </button>
        <button
          className="admin-rich-editor-tool admin-rich-editor-tool--library"
          type="button"
          disabled={disabled}
          aria-label={tAdmin('insertFromLibrary')}
          title={tAdmin('insertFromLibrary')}
          onMouseDown={(event) => {
            rememberSelection();
            event.preventDefault();
          }}
          onClick={() => setMediaPickerOpen(true)}
        >
          <EditorIcon name="image" />
        </button>
        <input
          ref={imageInputRef}
          className="visually-hidden"
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) void insertImage(file);
            event.currentTarget.value = '';
          }}
        />
        {modules && (
          <details
            className="admin-rich-editor-modules"
            onToggle={(event) => {
              if (event.currentTarget.open) rememberSelection();
            }}
          >
            <summary className="admin-rich-editor-tool admin-rich-editor-modules-toggle" aria-disabled={disabled}>
              {modules.label}
            </summary>
            <div className="admin-rich-editor-modules-menu" role="menu">
              {modules.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  disabled={disabled}
                  onClick={(event) => {
                    event.preventDefault();
                    insertHtml(item.html);
                    event.currentTarget.closest('details')?.removeAttribute('open');
                  }}
                >
                  {item.name}
                </button>
              ))}
            </div>
          </details>
        )}
      </div>
      <div
        id={id}
        ref={editorRef}
        className={[
          'admin-rich-editor-canvas',
          aplusMode ? 'book-aplus-content' : undefined
        ].filter(Boolean).join(' ')}
        contentEditable={!disabled}
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-placeholder={hint}
        dir={dir}
        dangerouslySetInnerHTML={{__html: initialHtml}}
        onInput={() => {
          rememberSelection();
          onChange?.(editorRef.current?.innerHTML ?? '');
        }}
        onKeyUp={rememberSelection}
        onMouseUp={rememberSelection}
      />
      {modules && <AplusOutline editorRef={editorRef} disabled={disabled} onChange={onChange} />}
      <AdminMediaPicker
        open={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        onPick={(url) => {
          const editor = editorRef.current;
          if (!editor) return;
          editor.focus();
          const image = document.createElement('img');
          image.src = url;
          image.alt = '';
          insertHtml(image.outerHTML);
        }}
      />
    </div>
  );
}
