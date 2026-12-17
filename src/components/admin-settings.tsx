'use client';

import Image from 'next/image';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {FormEvent, useEffect, useState} from 'react';
import {SignOutButton} from '@/components/auth-form';
import {AdminNav} from '@/components/admin-nav';

type AdminSettingsMessages = {
  dashboardNavigation: string;
  dashboard: string;
  mediaLibrary: string;
  managePages: string;
  settings: string;
  signOut: string;
  settingsTitle: string;
  settingsDescription: string;
  faviconTitle: string;
  faviconHint: string;
  faviconPreview: string;
  faviconUpload: string;
  faviconUploading: string;
  faviconSave: string;
  faviconSaving: string;
  faviconUseDefault: string;
  faviconSaved: string;
  faviconLoading: string;
  faviconError: string;
  brandLogoTitle: string;
  brandLogoHint: string;
  brandLogoPreview: string;
  brandLogoUpload: string;
  brandLogoUploading: string;
  brandLogoSave: string;
  brandLogoSaving: string;
  brandLogoUseDefault: string;
  brandLogoSaved: string;
  brandLogoLoading: string;
  brandLogoError: string;
  fileError: string;
  exportTitle: string;
  exportHint: string;
  exportButton: string;
  exportWorking: string;
  exportDone: string;
  exportError: string;
  socialLinks: string;
  socialLinksHint: string;
  youtubeUrl: string;
  linkedinUrl: string;
  saveSocialLinks: string;
  loadingSocialLinks: string;
  savingSocialLinks: string;
  socialLinksSaved: string;
  socialLinksError: string;
  pagesDescription: string;
  openPagesEditor: string;
  mediaLibraryHint: string;
  openMediaLibrary: string;
};

export function AdminSettings({
  locale,
  messages,
  initialLogoUrl,
  embedded = false
}: {
  locale: string;
  messages: AdminSettingsMessages;
  initialLogoUrl: string;
  embedded?: boolean;
}) {
  const router = useRouter();
  const [faviconUrl, setFaviconUrl] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState<'favicon' | 'logo' | null>(null);
  const [savingImage, setSavingImage] = useState<'favicon' | 'logo' | null>(null);
  const [savedImage, setSavedImage] = useState<'favicon' | 'logo' | null>(null);
  const [settingsState, setSettingsState] = useState<
    'loading' | 'ready' | 'uploading' | 'saving' | 'saved' | 'error'
  >('loading');
  const [error, setError] = useState('');
  const [errorTarget, setErrorTarget] = useState<'settings' | 'favicon' | 'logo' | null>(null);
  const [exportState, setExportState] = useState<'ready' | 'working' | 'done' | 'error'>('ready');
  const [socialLinks, setSocialLinks] = useState({youtubeUrl: '#', linkedinUrl: '#'});
  const [socialLinksState, setSocialLinksState] = useState<'loading' | 'ready' | 'saving' | 'saved' | 'error'>('loading');

  useEffect(() => {
    let active = true;
    fetch('/api/admin/site-settings')
      .then(async (response) => {
        const result = await response.json() as {faviconUrl?: string; logoUrl?: string; error?: string};
        if (
          !response.ok ||
          typeof result.faviconUrl !== 'string' ||
          typeof result.logoUrl !== 'string'
        ) {
          throw new Error(result.error ?? messages.faviconError);
        }
        return {faviconUrl: result.faviconUrl, logoUrl: result.logoUrl};
      })
      .then((settings) => {
        if (!active) return;
        setFaviconUrl(settings.faviconUrl);
        setLogoUrl(settings.logoUrl);
        setSettingsState('ready');
      })
      .catch((caught: unknown) => {
        if (!active) return;
        setError(caught instanceof Error ? caught.message : messages.faviconError);
        setErrorTarget('settings');
        setSettingsState('error');
      });

    fetch('/api/admin/social-links')
      .then(async (response) => {
        if (!response.ok) throw new Error(messages.socialLinksError);
        return response.json() as Promise<{youtubeUrl: string; linkedinUrl: string}>;
      })
      .then((links) => {
        if (!active) return;
        setSocialLinks(links);
        setSocialLinksState('ready');
      })
      .catch(() => {
        if (active) setSocialLinksState('error');
      });

    return () => {
      active = false;
    };
  }, [messages.faviconError, messages.socialLinksError]);

  async function saveSocialLinks(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSocialLinksState('saving');
    try {
      const response = await fetch('/api/admin/social-links', {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(socialLinks)
      });
      if (!response.ok) throw new Error(messages.socialLinksError);
      const result = await response.json() as {youtubeUrl: string; linkedinUrl: string};
      setSocialLinks(result);
      setSocialLinksState('saved');
    } catch {
      setSocialLinksState('error');
    }
  }

  async function uploadImage(file: File, kind: 'favicon' | 'logo') {
    setError('');
    setErrorTarget(null);
    setSavedImage(null);
    setUploadingImage(kind);
    setSettingsState('uploading');
    try {
      const formData = new FormData();
      formData.set('file', file);
      const response = await fetch('/api/admin/media', {method: 'POST', body: formData});
      const result = await response.json() as {asset?: {url?: string}; error?: string};
      if (!response.ok || !result.asset?.url) {
        throw new Error(result.error ?? messages.fileError);
      }
      if (kind === 'favicon') setFaviconUrl(result.asset.url);
      else setLogoUrl(result.asset.url);
      setSettingsState('ready');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : messages.fileError);
      setErrorTarget(kind);
      setSettingsState('error');
    } finally {
      setUploadingImage(null);
    }
  }

  async function downloadExport() {
    setExportState('working');
    try {
      const response = await fetch('/api/admin/export');
      if (!response.ok) throw new Error(messages.exportError);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      const match = /filename="([^"]+)"/.exec(response.headers.get('content-disposition') ?? '');
      anchor.href = url;
      anchor.download = match?.[1] ?? 'krabben-export.json';
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setExportState('done');
    } catch {
      setExportState('error');
    }
  }

  async function saveImage(event: FormEvent<HTMLFormElement>, kind: 'favicon' | 'logo') {
    event.preventDefault();
    setError('');
    setErrorTarget(null);
    setSavedImage(null);
    setSavingImage(kind);
    setSettingsState('saving');
    const key = kind === 'favicon' ? 'faviconUrl' : 'logoUrl';
    const value = kind === 'favicon' ? faviconUrl : logoUrl;
    try {
      const response = await fetch('/api/admin/site-settings', {
        method: 'PATCH',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({[key]: value})
      });
      const result = await response.json() as {faviconUrl?: string; logoUrl?: string; error?: string};
      if (
        !response.ok ||
        typeof result.faviconUrl !== 'string' ||
        typeof result.logoUrl !== 'string'
      ) {
        throw new Error(result.error ?? (kind === 'favicon' ? messages.faviconError : messages.brandLogoError));
      }
      setFaviconUrl(result.faviconUrl);
      setLogoUrl(result.logoUrl);
      setSavedImage(kind);
      setSettingsState('saved');
      if (kind === 'logo') router.refresh();
    } catch (caught) {
      setError(caught instanceof Error
        ? caught.message
        : kind === 'favicon' ? messages.faviconError : messages.brandLogoError);
      setErrorTarget(kind);
      setSettingsState('error');
    } finally {
      setSavingImage(null);
    }
  }

  const isBusy = settingsState === 'loading' ||
    settingsState === 'uploading' ||
    settingsState === 'saving';

  const settingsBody = (
    <>
      {!embedded && (
        <section className="dashboard-intro">
          <h1>{messages.settingsTitle}</h1>
          <p className="shelf-message">{messages.settingsDescription}</p>
        </section>
      )}
      {errorTarget === 'settings' && error && <p className="portal-error" role="alert">{error}</p>}

      <section className="dashboard-section admin-social-settings" id="social-links">
        <h2>{messages.socialLinks}</h2>
        <p>{messages.socialLinksHint}</p>
        <form className="form-grid" onSubmit={saveSocialLinks}>
          <label>
            <span>{messages.youtubeUrl}</span>
            <input
              maxLength={2048}
              name="youtubeUrl"
              onChange={(event) => {
                setSocialLinks((current) => ({...current, youtubeUrl: event.target.value}));
                setSocialLinksState('ready');
              }}
              required
              type="url"
              value={socialLinks.youtubeUrl}
            />
          </label>
          <label>
            <span>{messages.linkedinUrl}</span>
            <input
              maxLength={2048}
              name="linkedinUrl"
              onChange={(event) => {
                setSocialLinks((current) => ({...current, linkedinUrl: event.target.value}));
                setSocialLinksState('ready');
              }}
              required
              type="url"
              value={socialLinks.linkedinUrl}
            />
          </label>
          <div className="admin-social-settings-footer">
            {socialLinksState === 'saved' && (
              <p className="dashboard-notice" role="status">{messages.socialLinksSaved}</p>
            )}
            {socialLinksState === 'error' && (
              <p className="portal-error" role="alert">{messages.socialLinksError}</p>
            )}
            <button
              className="portal-primary-button"
              disabled={socialLinksState === 'loading' || socialLinksState === 'saving'}
              type="submit"
            >
              {socialLinksState === 'loading'
                ? messages.loadingSocialLinks
                : socialLinksState === 'saving'
                  ? messages.savingSocialLinks
                  : messages.saveSocialLinks}
            </button>
          </div>
        </form>
      </section>

      <section className="dashboard-section admin-settings-shortcut">
        <h2>{messages.mediaLibrary}</h2>
        <p>{messages.mediaLibraryHint}</p>
        <Link className="portal-secondary-button" href={`/${locale}/admin/media`}>
          {messages.openMediaLibrary}
        </Link>
      </section>

      <section className="dashboard-section admin-settings-shortcut">
        <h2>{messages.managePages}</h2>
        <p>{messages.pagesDescription}</p>
        <Link className="portal-secondary-button" href={`/${locale}/admin/pages`}>
          {messages.openPagesEditor}
        </Link>
      </section>

      <section className="dashboard-section admin-favicon-settings admin-brand-settings">
        <h2>{messages.brandLogoTitle}</h2>
        <p>{messages.brandLogoHint}</p>

        <div className="admin-favicon-preview-row">
          <Image
            className="admin-brand-logo-preview"
            src={logoUrl || '/krabben-books-horizontal.png'}
            alt={messages.brandLogoPreview}
            width={220}
            height={64}
            unoptimized
          />
          <span>{messages.brandLogoPreview}</span>
        </div>

        {settingsState === 'loading' && (
          <p className="shelf-message" role="status">{messages.brandLogoLoading}</p>
        )}
        {errorTarget === 'logo' && error && <p className="portal-error" role="alert">{error}</p>}
        {savedImage === 'logo' && (
          <p className="dashboard-notice" role="status">{messages.brandLogoSaved}</p>
        )}

        <form className="admin-favicon-form" onSubmit={(event) => void saveImage(event, 'logo')}>
          <label className="portal-primary-button media-upload-button admin-favicon-upload">
            {uploadingImage === 'logo' ? messages.brandLogoUploading : messages.brandLogoUpload}
            <input
              accept="image/png,image/jpeg,image/webp"
              disabled={isBusy}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) void uploadImage(file, 'logo');
                event.currentTarget.value = '';
              }}
              type="file"
            />
          </label>
          <div className="admin-favicon-actions">
            <button
              className="portal-secondary-button"
              disabled={isBusy || !logoUrl}
              onClick={() => {
                setError('');
                setErrorTarget(null);
                setSavedImage(null);
                setLogoUrl('');
                setSettingsState('ready');
              }}
              type="button"
            >
              {messages.brandLogoUseDefault}
            </button>
            <button className="portal-primary-button" disabled={isBusy || savedImage === 'logo'} type="submit">
              {savingImage === 'logo' ? messages.brandLogoSaving : messages.brandLogoSave}
            </button>
          </div>
        </form>
      </section>

      <section className="dashboard-section admin-favicon-settings">
        <h2>{messages.faviconTitle}</h2>
        <p>{messages.faviconHint}</p>

        <div className="admin-favicon-preview-row">
          <Image
            className="admin-favicon-preview"
            src={faviconUrl || '/favicon-default.png'}
            alt={messages.faviconPreview}
            width={64}
            height={64}
            unoptimized
          />
          <span>{messages.faviconPreview}</span>
        </div>

        {settingsState === 'loading' && (
          <p className="shelf-message" role="status">{messages.faviconLoading}</p>
        )}
        {errorTarget === 'favicon' && error && <p className="portal-error" role="alert">{error}</p>}
        {savedImage === 'favicon' && (
          <p className="dashboard-notice" role="status">{messages.faviconSaved}</p>
        )}

        <form className="admin-favicon-form" onSubmit={(event) => void saveImage(event, 'favicon')}>
          <label className="portal-primary-button media-upload-button admin-favicon-upload">
            {uploadingImage === 'favicon' ? messages.faviconUploading : messages.faviconUpload}
            <input
              accept="image/png,image/jpeg,image/webp"
              disabled={isBusy}
              onChange={(event) => {
                const file = event.currentTarget.files?.[0];
                if (file) void uploadImage(file, 'favicon');
                event.currentTarget.value = '';
              }}
              type="file"
            />
          </label>
          <div className="admin-favicon-actions">
            <button
              className="portal-secondary-button"
              disabled={isBusy || !faviconUrl}
              onClick={() => {
                setError('');
                setErrorTarget(null);
                setSavedImage(null);
                setFaviconUrl('');
                setSettingsState('ready');
              }}
              type="button"
            >
              {messages.faviconUseDefault}
            </button>
            <button
              className="portal-primary-button"
              disabled={isBusy || savedImage === 'favicon'}
              type="submit"
            >
              {savingImage === 'favicon' ? messages.faviconSaving : messages.faviconSave}
            </button>
          </div>
        </form>
      </section>

      <section className="dashboard-section admin-export-settings">
        <h2>{messages.exportTitle}</h2>
        <p>{messages.exportHint}</p>
        <div className="admin-export-actions">
          <button
            className="portal-primary-button admin-export-button"
            disabled={exportState === 'working'}
            onClick={() => void downloadExport()}
            type="button"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            {exportState === 'working' ? messages.exportWorking : messages.exportButton}
          </button>
          {exportState === 'done' && <p className="dashboard-notice" role="status">{messages.exportDone}</p>}
          {exportState === 'error' && <p className="portal-error" role="alert">{messages.exportError}</p>}
        </div>
      </section>
    </>
  );

  if (embedded) {
    return <div className="admin-settings-content admin-settings-page">{settingsBody}</div>;
  }

  return (
    <main className="portal-page dashboard-page admin-dashboard-page admin-settings-page">
      <header className="portal-header admin-topbar">
        <Link className="portal-brand-logo admin-brand-logo" href={`/${locale}`} aria-label="Krabben Books">
          <Image
            src={initialLogoUrl}
            alt="Krabben Books"
            width={7880}
            height={1865}
            sizes="(max-width: 760px) 155px, 180px"
          />
        </Link>
        <AdminNav locale={locale} active="settings" />
        <div className="portal-header-actions">
          <SignOutButton label={messages.signOut} iconOnly />
        </div>
      </header>
      {settingsBody}
    </main>
  );
}
