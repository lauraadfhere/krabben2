'use client';

import Image from 'next/image';
import {useEffect, useState} from 'react';
import {useTranslations} from 'next-intl';

type MediaAsset = {
  publicId: string;
  url: string;
  width: number;
  height: number;
};

export function AdminMediaPicker({
  open,
  onClose,
  onPick
}: {
  open: boolean;
  onClose: () => void;
  onPick: (url: string) => void;
}) {
  const t = useTranslations('Admin');
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    if (!open) return;
    let active = true;
    setState('loading');
    fetch('/api/admin/media')
      .then(async (response) => {
        if (!response.ok) throw new Error('unavailable');
        return response.json() as Promise<{assets: MediaAsset[]; nextCursor: string | null}>;
      })
      .then((result) => {
        if (!active) return;
        setAssets(result.assets);
        setCursor(result.nextCursor);
        setState('ready');
      })
      .catch(() => {
        if (active) setState('error');
      });
    return () => {
      active = false;
    };
  }, [open]);

  async function loadMore() {
    if (!cursor) return;
    const response = await fetch(`/api/admin/media?cursor=${encodeURIComponent(cursor)}`);
    if (!response.ok) return;
    const result = await response.json() as {assets: MediaAsset[]; nextCursor: string | null};
    setAssets((current) => [...current, ...result.assets]);
    setCursor(result.nextCursor);
  }

  if (!open) return null;

  return (
    <div className="admin-media-picker-backdrop" role="presentation" onClick={onClose}>
      <div
        className="admin-media-picker"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-media-picker-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="admin-media-picker-head">
          <h2 id="admin-media-picker-title">{t('mediaLibrary')}</h2>
          <button type="button" className="portal-text-button" onClick={onClose}>
            {t('closeMediaPicker')}
          </button>
        </header>
        {state === 'loading' && <p className="shelf-message">{t('loadingMedia')}</p>}
        {state === 'error' && <p className="portal-error">{t('mediaPickerError')}</p>}
        {state === 'ready' && assets.length === 0 && (
          <p className="shelf-message">{t('mediaPickerEmpty')}</p>
        )}
        <ul className="admin-media-picker-grid">
          {assets.map((asset) => (
            <li key={asset.publicId}>
              <button
                type="button"
                className="admin-media-picker-tile"
                onClick={() => {
                  onPick(asset.url);
                  onClose();
                }}
              >
                <Image src={asset.url} alt="" width={asset.width} height={asset.height} unoptimized />
              </button>
            </li>
          ))}
        </ul>
        {cursor && (
          <button type="button" className="portal-secondary-button admin-media-picker-more" onClick={() => void loadMore()}>
            {t('loadMoreMedia')}
          </button>
        )}
      </div>
    </div>
  );
}