'use client';

import {useTranslations} from 'next-intl';
import type {RefObject} from 'react';
import {aplusLayoutHtml, aplusLayoutIds, type AplusLayoutId} from '@/lib/aplus-templates';

export function AplusLayoutGallery({
  editorRef,
  disabled,
  onChange
}: {
  editorRef: RefObject<HTMLDivElement | null>;
  disabled?: boolean;
  onChange?: (html: string) => void;
}) {
  const t = useTranslations('Admin');

  function applyLayout(layoutId: AplusLayoutId) {
    const editor = editorRef.current;
    if (!editor) return;
    if (editor.textContent?.trim() && !window.confirm(t('aplusLayoutReplace'))) return;
    editor.innerHTML = aplusLayoutHtml(layoutId);
    onChange?.(editor.innerHTML);
  }

  return (
    <section aria-labelledby="aplus-layout-gallery-title" className="aplus-layout-gallery">
      <header className="aplus-layout-gallery__head">
        <h3 id="aplus-layout-gallery-title">{t('aplusLayouts')}</h3>
        <p className="shelf-message">{t('aplusLayoutGalleryIntro')}</p>
      </header>
      <ul className="aplus-layout-gallery__grid">
        {aplusLayoutIds.map((layoutId) => (
          <li key={layoutId}>
            <article className="aplus-layout-card">
              <div className="aplus-layout-card__preview-shell" tabIndex={-1}>
                <div
                  className="aplus-layout-card__preview book-aplus-content"
                  dangerouslySetInnerHTML={{__html: aplusLayoutHtml(layoutId)}}
                />
              </div>
              <div className="aplus-layout-card__meta">
                <strong>{t(`aplusLayout_${layoutId}`)}</strong>
                <p>{t(`aplusLayoutHint_${layoutId}`)}</p>
                <button
                  className="portal-secondary-button"
                  disabled={disabled}
                  onClick={() => applyLayout(layoutId)}
                  type="button"
                >
                  {t('aplusLayoutUse')}
                </button>
              </div>
            </article>
          </li>
        ))}
      </ul>
    </section>
  );
}