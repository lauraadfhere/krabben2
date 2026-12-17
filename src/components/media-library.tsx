'use client';

import Image from 'next/image';
import {useEffect, useState} from 'react';

type MediaAsset = {
  publicId: string;
  url: string;
  format: string;
  bytes: number;
  width: number;
  height: number;
  createdAt: string;
};

type MediaLibraryProps = {
  labels: {
    upload: string;
    uploading: string;
    remove: string;
    removing: string;
    empty: string;
    loading: string;
    loadMore: string;
    error: string;
    uploaded: string;
    fileSize: string;
    fileLabel: string;
  };
};

function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function MediaLibrary({labels}: MediaLibraryProps) {
  const [assets, setAssets] = useState<MediaAsset[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function loadAssets(nextCursor?: string) {
    setError('');
    setIsLoading(true);
    try {
      const query = nextCursor ? `?cursor=${encodeURIComponent(nextCursor)}` : '';
      const response = await fetch(`/api/admin/media${query}`);
      const result = await response.json() as {
        assets?: MediaAsset[];
        nextCursor?: string | null;
        error?: string;
      };
      if (!response.ok || !result.assets) throw new Error(result.error ?? labels.error);

      setAssets((current) => nextCursor ? [...current, ...result.assets!] : result.assets!);
      setCursor(result.nextCursor ?? null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : labels.error);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    let active = true;

    async function initialLoad() {
      setError('');
      setIsLoading(true);
      try {
        const response = await fetch('/api/admin/media');
        const result = await response.json() as {
          assets?: MediaAsset[];
          nextCursor?: string | null;
          error?: string;
        };
        if (!response.ok || !result.assets) throw new Error(result.error ?? labels.error);

        if (active) {
          setAssets(result.assets);
          setCursor(result.nextCursor ?? null);
        }
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : labels.error);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void initialLoad();
    return () => {
      active = false;
    };
  }, [labels.error]);

  async function uploadImage(file: File) {
    setError('');
    setNotice('');
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.set('file', file);
      const response = await fetch('/api/admin/media', {method: 'POST', body: formData});
      const result = await response.json() as {asset?: MediaAsset; error?: string};
      if (!response.ok || !result.asset) throw new Error(result.error ?? labels.error);
      setAssets((current) => [result.asset!, ...current]);
      setNotice(labels.uploaded);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : labels.error);
    } finally {
      setIsUploading(false);
    }
  }

  async function deleteImage(publicId: string) {
    if (!window.confirm(labels.remove)) return;
    setError('');
    setNotice('');
    setDeletingId(publicId);
    try {
      const response = await fetch('/api/admin/media', {
        method: 'DELETE',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({publicId})
      });
      const result = await response.json() as {error?: string};
      if (!response.ok) throw new Error(result.error ?? labels.error);
      setAssets((current) => current.filter((asset) => asset.publicId !== publicId));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : labels.error);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="media-library">
      <div className="media-toolbar">
        <div>
          <h2>{labels.fileLabel}</h2>
          <p>{labels.fileSize}</p>
        </div>
        <label className="portal-primary-button media-upload-button">
          {isUploading ? labels.uploading : labels.upload}
          <input
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif,image/heic"
            disabled={isUploading}
            onChange={(event) => {
              const file = event.currentTarget.files?.[0];
              if (file) void uploadImage(file);
              event.currentTarget.value = '';
            }}
            type="file"
          />
        </label>
      </div>

      {error && <p className="portal-error media-alert" role="alert">{error}</p>}
      {notice && <p className="dashboard-notice" role="status">{notice}</p>}
      {isLoading && assets.length === 0 && <p className="shelf-message">{labels.loading}</p>}
      {!isLoading && assets.length === 0 && !error && <p className="shelf-message">{labels.empty}</p>}

      {assets.length > 0 && (
        <ul className="media-grid">
          {assets.map((asset) => (
            <li className="media-card" key={asset.publicId}>
              <a className="media-preview" href={asset.url} target="_blank" rel="noreferrer">
                <Image
                  alt=""
                  src={asset.url}
                  width={asset.width}
                  height={asset.height}
                  unoptimized
                />
              </a>
              <div className="media-card-info">
                <span>{asset.width} × {asset.height} · {formatBytes(asset.bytes)}</span>
                <button
                  className="portal-text-button"
                  disabled={deletingId === asset.publicId}
                  onClick={() => void deleteImage(asset.publicId)}
                  type="button"
                >
                  {deletingId === asset.publicId ? labels.removing : labels.remove}
                </button>
              </div>
              <a className="media-copy-url" href={asset.url} target="_blank" rel="noreferrer">
                {asset.publicId}
              </a>
            </li>
          ))}
        </ul>
      )}

      {cursor && (
        <button
          className="portal-secondary-button media-more-button"
          disabled={isLoading}
          onClick={() => void loadAssets(cursor)}
          type="button"
        >
          {isLoading ? labels.loading : labels.loadMore}
        </button>
      )}
    </section>
  );
}
