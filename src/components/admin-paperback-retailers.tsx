'use client';

import Link from 'next/link';
import {
  parseStoredRetailerLinks,
  splitPaperbackRetailers
} from '@/lib/paperback-retailers';

type Labels = {
  title: string;
  hint: string;
  lulu: string;
  luluHint: string;
  kobo: string;
  koboHint: string;
  amazon: string;
  other: string;
  otherHint: string;
  discoveryLink: string;
};

export function AdminPaperbackRetailers({
  locale,
  bookId,
  retailerLinks,
  labels
}: {
  locale: string;
  bookId?: string;
  retailerLinks?: string[];
  labels: Labels;
}) {
  const split = splitPaperbackRetailers(parseStoredRetailerLinks(retailerLinks));

  return (
    <fieldset className="wide-field admin-paperback-retailers">
      <legend>{labels.title}</legend>
      <p className="form-hint admin-paperback-retailers-intro">{labels.hint}</p>
      {bookId && (
        <p className="admin-paperback-discovery-link">
          <Link href={`/${locale}/admin/books/${encodeURIComponent(bookId)}/discovery#provider-links`}>
            {labels.discoveryLink}
          </Link>
        </p>
      )}
      <div className="admin-paperback-retailer-grid">
        <label>
          <span>{labels.lulu}</span>
          <input
            name="paperbackLuluUrl"
            type="url"
            inputMode="url"
            placeholder="https://www.lulu.com/…"
            defaultValue={split.luluUrl}
            maxLength={2048}
          />
          <small className="form-hint">{labels.luluHint}</small>
        </label>
        <label>
          <span>{labels.kobo}</span>
          <input
            name="paperbackKoboUrl"
            type="url"
            inputMode="url"
            placeholder="https://www.kobo.com/…"
            defaultValue={split.koboUrl}
            maxLength={2048}
          />
          <small className="form-hint">{labels.koboHint}</small>
        </label>
        <label>
          <span>{labels.amazon}</span>
          <input
            name="paperbackAmazonUrl"
            type="url"
            inputMode="url"
            placeholder="https://www.amazon.com/dp/…"
            defaultValue={split.amazonUrl}
            maxLength={2048}
          />
        </label>
        <label className="wide-field">
          <span>{labels.other}</span>
          <textarea
            name="paperbackOtherRetailers"
            rows={3}
            maxLength={16384}
            placeholder="Retailer name | https://…"
            defaultValue={split.otherLines}
          />
          <small className="form-hint">{labels.otherHint}</small>
        </label>
      </div>
    </fieldset>
  );
}