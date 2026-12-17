'use client';

import {useRef, useState} from 'react';
import {useLocale, useTranslations} from 'next-intl';
import type {FieldDef} from '@/lib/catalog/entities';
import {aplusModuleHtml, aplusModuleIds} from '@/lib/aplus-templates';
import {RichTextEditor} from '@/components/admin-rich-text-editor';

export type RefOption = {id: string; label: string};
export type RefOptions = Partial<Record<string, RefOption[]>>;

export function humanize(value: string) {
  return value.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[-_]/g, ' ').replace(/^./, (char) => char.toUpperCase());
}

export function useCatalogLabels() {
  const t = useTranslations('AdminCatalog');
  return {
    t,
    field: (key: string) => (t.has(`fields.${key}`) ? t(`fields.${key}`) : humanize(key)),
    value: (value: string) => (t.has(`values.${value}`) ? t(`values.${value}`) : humanize(value)),
    hint: (key: string) => (t.has(`hints.${key}`) ? t(`hints.${key}`) : ''),
    error: (code: string) => (t.has(`errors.${code}`) ? t(`errors.${code}`) : t('errors.invalid'))
  };
}

/** Converts a stored value into the string/array form used by form controls. */
export function toFormValue(field: FieldDef, value: unknown): string | string[] | boolean {
  if (field.type === 'boolean') return value === true || (value === undefined && field.default === true);
  if (field.type === 'refs') return Array.isArray(value) ? value as string[] : [];
  if (field.type === 'list') return Array.isArray(value) ? (value as string[]).join('\n') : '';
  if (field.type === 'datetime') {
    if (typeof value !== 'string' || !value) return '';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }
  if (value === undefined || value === null) return field.default !== undefined && field.type === 'select' ? String(field.default) : '';
  return String(value);
}

/** Converts a form control value back into the JSON payload expected by the API. */
export function fromFormValue(field: FieldDef, value: string | string[] | boolean): unknown {
  if (field.type === 'boolean') return value === true;
  if (field.type === 'refs') return value;
  if (field.type === 'list') return String(value).split('\n').map((item) => item.trim()).filter(Boolean);
  if (field.type === 'number') return value === '' ? null : Number(value);
  if (field.type === 'datetime') return value ? new Date(String(value)).toISOString() : null;
  if (field.type === 'select' || field.type === 'ref') return value === '' ? (field.required ? '' : null) : value;
  return value;
}

export function FieldInput({
  field,
  value,
  onChange,
  options,
  error,
  disabled
}: {
  field: FieldDef;
  value: string | string[] | boolean;
  onChange: (value: string | string[] | boolean) => void;
  options?: RefOption[];
  error?: string;
  disabled?: boolean;
}) {
  const labels = useCatalogLabels();
  const editorT = useTranslations('Admin');
  const richRef = useRef<HTMLDivElement>(null);
  const [uploadError, setUploadError] = useState('');
  const dir = useLocale() === 'ar' ? 'rtl' : 'ltr';
  const id = `field-${field.key}`;
  const hint = labels.hint(field.key) ||
    (field.type === 'image' ? labels.t('hints.image') : field.type === 'html' ? labels.t('hints.html') : '');
  const label = (
    <span className="admin-field-label">
      {labels.field(field.key)}{field.required && <span aria-hidden="true"> *</span>}
    </span>
  );
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  const common = {id, disabled: disabled || field.readonly, 'aria-invalid': error ? true : undefined, 'aria-describedby': describedBy};

  let control: React.ReactNode;
  switch (field.type) {
    case 'boolean':
      return (
        <div className="admin-field admin-field--checkbox">
          <label className="checkbox-field">
            <input {...common} type="checkbox" checked={value === true} onChange={(event) => onChange(event.target.checked)} />
            {label}
          </label>
          {hint && <p className="form-hint" id={`${id}-hint`}>{hint}</p>}
        </div>
      );
    case 'textarea':
    case 'list':
      control = (
        <textarea
          {...common}
          rows={4}
          maxLength={field.type === 'list' ? undefined : field.max}
          value={String(value)}
          onChange={(event) => onChange(event.target.value)}
        />
      );
      break;
    case 'html':
      control = (
        <div className="admin-rich-editor">
          <RichTextEditor
            id={id}
            label=""
            hint=""
            dir={dir}
            initialHtml={String(value)}
            editorRef={richRef}
            disabled={disabled || field.readonly}
            onChange={(html) => onChange(html)}
            onError={setUploadError}
            modules={{
              label: editorT('aPlusModules'),
              items: aplusModuleIds.map((id) => ({id, name: editorT(`aplusModule_${id}`), html: aplusModuleHtml(id)}))
            }}
            labels={{
              editorBold: editorT('editorBold'),
              editorItalic: editorT('editorItalic'),
              editorHeading: editorT('editorHeading'),
              editorSubheading: editorT('editorSubheading'),
              editorBulletList: editorT('editorBulletList'),
              editorNumberedList: editorT('editorNumberedList'),
              editorQuote: editorT('editorQuote'),
              editorLinkUrl: editorT('editorLinkUrl'),
              editorInsertLink: editorT('editorInsertLink'),
              insertImage: editorT('insertImage'),
              uploadingImage: editorT('uploadingImage'),
              fileError: editorT('fileError')
            }}
          />
        </div>
      );
      break;
    case 'select':
      control = (
        <select {...common} value={String(value)} onChange={(event) => onChange(event.target.value)}>
          {!field.required && <option value="">{labels.t('none')}</option>}
          {field.options?.map((option) => <option key={option} value={option}>{labels.value(option)}</option>)}
        </select>
      );
      break;
    case 'ref':
      control = (
        <select {...common} value={String(value)} onChange={(event) => onChange(event.target.value)}>
          <option value="">{field.required ? labels.t('choose') : labels.t('none')}</option>
          {options?.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
        </select>
      );
      break;
    case 'refs': {
      const selected = Array.isArray(value) ? value : [];
      control = (
        <div className="admin-refs" role="group" aria-labelledby={`${id}-legend`}>
          {selected.length > 0 && (
            <ol className="admin-refs-selected">
              {selected.map((refId, index) => (
                <li key={refId}>
                  <span>{options?.find((option) => option.id === refId)?.label ?? refId}</span>
                  <button type="button" disabled={index === 0} aria-label={labels.t('moveUp')}
                    onClick={() => onChange(selected.map((item, i) => i === index - 1 ? refId : i === index ? selected[index - 1] : item))}>↑</button>
                  <button type="button" aria-label={labels.t('remove')}
                    onClick={() => onChange(selected.filter((item) => item !== refId))}>×</button>
                </li>
              ))}
            </ol>
          )}
          <select
            {...common}
            value=""
            onChange={(event) => event.target.value && onChange([...selected, event.target.value])}
          >
            <option value="">{labels.t('addItem')}</option>
            {options?.filter((option) => !selected.includes(option.id)).map((option) => (
              <option key={option.id} value={option.id}>{option.label}</option>
            ))}
          </select>
        </div>
      );
      break;
    }
    case 'number':
      control = (
        <input {...common} type="number" inputMode="decimal" step={field.float ? '0.01' : '1'} min={field.min} max={field.max}
          value={String(value)} onChange={(event) => onChange(event.target.value)} />
      );
      break;
    case 'datetime':
      control = <input {...common} type="datetime-local" value={String(value)} onChange={(event) => onChange(event.target.value)} />;
      break;
    default:
      control = (
        <input
          {...common}
          type={field.type === 'url' || field.type === 'image' ? 'url' : field.type === 'email' ? 'email' : 'text'}
          maxLength={field.max ?? (field.type === 'url' || field.type === 'image' ? 2048 : undefined)}
          value={String(value)}
          onChange={(event) => onChange(event.target.value)}
        />
      );
  }

  return (
    <div className={`admin-field admin-field--${field.type}`}>
      {field.type === 'refs'
        ? <span id={`${id}-legend`}>{label}</span>
        : <label htmlFor={id}>{label}</label>}
      {control}
      {field.type === 'image' && typeof value === 'string' && value && (
        // eslint-disable-next-line @next/next/no-img-element -- admin preview of a remote image
        <img className="admin-image-preview" src={value} alt="" width={120} height={80} />
      )}
      {hint && <p className="form-hint" id={`${id}-hint`}>{hint}</p>}
      {uploadError && <p className="portal-error">{uploadError}</p>}
      {error && <p className="portal-error" id={`${id}-error`}>{labels.error(error)}</p>}
    </div>
  );
}
