'use client';

import {FormEvent, useMemo, useState} from 'react';
import {
  FieldInput,
  fromFormValue,
  toFormValue,
  useCatalogLabels,
  type RefOptions
} from '@/components/admin-catalog/field-input';
import {catalogEntities, type EntityKey} from '@/lib/catalog/entities';

type Doc = Record<string, unknown> & {$id: string; $updatedAt?: string};

/**
 * Generic CRUD manager driven by the shared catalog schema. Used standalone
 * (authors, providers, collections…) and embedded per product (editions,
 * provider links). All validation is repeated on the server.
 */
export function EntityManager({
  entityKey,
  initialDocuments,
  refOptions,
  parent,
  canDelete,
  compact = false
}: {
  entityKey: EntityKey;
  initialDocuments: Doc[];
  refOptions: RefOptions;
  parent?: {field: 'bookId'; id: string};
  canDelete: boolean;
  compact?: boolean;
}) {
  const entity = catalogEntities[entityKey];
  const labels = useCatalogLabels();
  const {t} = labels;
  const [documents, setDocuments] = useState(initialDocuments);
  const [editing, setEditing] = useState<Doc | 'new' | null>(null);
  const [values, setValues] = useState<Record<string, string | string[] | boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{kind: 'ok' | 'error'; text: string} | null>(null);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState('');

  const editableFields = entity.fields.filter((field) => field.key !== parent?.field && !field.secret);
  const tableFields = entity.fields.filter((field) => field.table && field.key !== parent?.field);

  const visible = useMemo(() => {
    const term = filter.trim().toLocaleLowerCase();
    if (!term) return documents;
    return documents.filter((document) =>
      tableFields.some((field) => String(document[field.key] ?? '').toLocaleLowerCase().includes(term)));
  }, [documents, filter, tableFields]);

  function display(key: string, value: unknown) {
    const field = entity.fields.find((item) => item.key === key)!;
    if (value === undefined || value === null || value === '') return '—';
    if (field.type === 'boolean') return value ? t('yes') : t('no');
    if (field.type === 'select') return labels.value(String(value));
    if (field.type === 'ref') return refOptions[field.ref ?? '']?.find((option) => option.id === value)?.label ?? String(value);
    if (field.type === 'datetime') return new Date(String(value)).toLocaleString();
    if (field.type === 'url') {
      try {
        return new URL(String(value)).hostname;
      } catch {
        return String(value);
      }
    }
    return String(value).length > 80 ? `${String(value).slice(0, 80)}…` : String(value);
  }

  function open(document: Doc | 'new') {
    setEditing(document);
    setErrors({});
    setMessage(null);
    setValues(Object.fromEntries(editableFields.map((field) => [
      field.key,
      toFormValue(field, document === 'new' ? undefined : document[field.key])
    ])));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    setErrors({});
    setMessage(null);
    const payload: Record<string, unknown> = {};
    for (const field of editableFields) {
      if (field.readonly) continue;
      payload[field.key] = fromFormValue(field, values[field.key]);
    }
    if (parent && editing === 'new') payload[parent.field] = parent.id;
    try {
      const response = await fetch(
        editing === 'new'
          ? `/api/admin/catalog/${entityKey}`
          : `/api/admin/catalog/${entityKey}/${encodeURIComponent(editing.$id)}`,
        {method: editing === 'new' ? 'POST' : 'PATCH', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(payload)}
      );
      const body = await response.json().catch(() => ({})) as {document?: Doc; error?: string; fields?: Record<string, string>};
      if (!response.ok || !body.document) {
        setErrors(body.fields ?? {});
        setMessage({kind: 'error', text: body.error ?? t('saveFailed')});
        return;
      }
      setDocuments((current) => editing === 'new'
        ? [...current, body.document!]
        : current.map((document) => document.$id === body.document!.$id ? body.document! : document));
      setEditing(null);
      setMessage({kind: 'ok', text: t('saved')});
    } catch {
      setMessage({kind: 'error', text: t('saveFailed')});
    } finally {
      setSaving(false);
    }
  }

  async function remove(document: Doc) {
    if (!window.confirm(t('confirmDelete', {name: String(document[entity.titleField] ?? document.$id)}))) return;
    const response = await fetch(`/api/admin/catalog/${entityKey}/${encodeURIComponent(document.$id)}`, {method: 'DELETE'});
    const body = await response.json().catch(() => ({})) as {error?: string};
    if (!response.ok) {
      setMessage({kind: 'error', text: body.error ?? t('deleteFailed')});
      return;
    }
    setDocuments((current) => current.filter((item) => item.$id !== document.$id));
    if (editing !== 'new' && editing?.$id === document.$id) setEditing(null);
    setMessage({kind: 'ok', text: t('deleted')});
  }

  return (
    <section className={`admin-entity${compact ? ' admin-entity--compact' : ''}`} aria-labelledby={`entity-${entityKey}`}>
      <div className="admin-entity-heading">
        <h2 id={`entity-${entityKey}`}>{t(`entities.${entityKey}`)} <span className="dashboard-count">{documents.length}</span></h2>
        <div className="admin-entity-actions">
          {documents.length > 8 && (
            <input type="search" value={filter} placeholder={t('filterPlaceholder')} aria-label={t('filterPlaceholder')}
              onChange={(event) => setFilter(event.target.value)} />
          )}
          {entity.creatable && (
            <button className="portal-primary-button" type="button" onClick={() => open('new')}>
              {t('addNew', {entity: t(`entitySingular.${entityKey}`)})}
            </button>
          )}
        </div>
      </div>
      {t.has(`entityHints.${entityKey}`) && <p className="form-hint">{t(`entityHints.${entityKey}`)}</p>}
      {message && <p className={message.kind === 'ok' ? 'dashboard-notice' : 'portal-error'} role={message.kind === 'ok' ? 'status' : 'alert'}>{message.text}</p>}

      {editing && (
        <form className="admin-entity-form" onSubmit={save} noValidate>
          <h3>{editing === 'new'
            ? t('addNew', {entity: t(`entitySingular.${entityKey}`)})
            : t('editing', {name: String(editing[entity.titleField] ?? editing.$id)})}</h3>
          <div className="admin-entity-fields">
            {editableFields.map((field) => (
              <FieldInput
                key={field.key}
                field={field}
                value={values[field.key] ?? ''}
                onChange={(value) => setValues((current) => ({...current, [field.key]: value}))}
                options={field.ref ? refOptions[field.ref] : undefined}
                error={errors[field.key]}
              />
            ))}
          </div>
          <div className="admin-entity-form-actions">
            <button className="portal-primary-button" type="submit" disabled={saving}>{saving ? t('saving') : t('save')}</button>
            <button className="community-link-button" type="button" onClick={() => setEditing(null)}>{t('cancel')}</button>
          </div>
        </form>
      )}

      {documents.length === 0 ? (
        <p className="shelf-message">{t('emptyList')}</p>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                {tableFields.map((field) => <th key={field.key} scope="col">{labels.field(field.key)}</th>)}
                <th scope="col"><span className="visually-hidden">{t('actions')}</span></th>
              </tr>
            </thead>
            <tbody>
              {visible.map((document) => (
                <tr key={document.$id}>
                  {tableFields.map((field, index) => (
                    <td key={field.key}>
                      {index === 0 ? <strong>{display(field.key, document[field.key])}</strong> : display(field.key, document[field.key])}
                      {field.type === 'select' && (field.key === 'status' || field.key === 'linkStatus') && (
                        <span className={`status-dot status-dot--${String(document[field.key])}`} aria-hidden="true" />
                      )}
                    </td>
                  ))}
                  <td className="admin-table-actions">
                    <button type="button" onClick={() => open(document)}>{t('edit')}</button>
                    {canDelete && entity.deletable && (
                      <button type="button" className="is-danger" onClick={() => remove(document)}>{t('delete')}</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
