'use client';

import Image from 'next/image';
import Link from 'next/link';
import {useEffect, useState} from 'react';
import type {CatalogBook} from '@/lib/store/types';
import {coverImageUrl} from '@/lib/store/types';

type NotebookHeroProps = {
  locale: string;
  /** Server-loaded notebooks; when present the client fetch is skipped. */
  initialNotebooks?: CatalogBook[];
  appwrite: {
    endpoint: string;
    projectId: string;
    bookCoversBucketId: string;
  };
  labels: {
    titleBefore: string;
    titleHighlight: string;
    description: string;
    browse: string;
    coverOne: string;
    coverTwo: string;
    coverThree: string;
  };
};

export function NotebookHero({locale, appwrite, labels, initialNotebooks}: NotebookHeroProps) {
  const [notebooks, setNotebooks] = useState<CatalogBook[]>(initialNotebooks ?? []);
  const coverLabels = [labels.coverOne, labels.coverTwo, labels.coverThree];

  useEffect(() => {
    if (initialNotebooks) return;
    let active = true;
    fetch('/api/books')
      .then(async (response) => {
        if (!response.ok) throw new Error('Book list is unavailable.');
        return response.json() as Promise<{books: CatalogBook[]}>;
      })
      .then(({books}) => {
        if (!active) return;
        setNotebooks(books.filter((book) =>
          book.categories?.some((category) => ['notebook', 'notebooks'].includes(category))
        ).slice(0, 3));
      })
      .catch((error: unknown) => {
        console.error('Unable to load notebook cover artwork.', error);
      });

    return () => {
      active = false;
    };
  }, [initialNotebooks]);

  return (
    <section className="notebook-hero" aria-labelledby="notebook-hero-title">
      <div className="page-width">
        <div className="notebook-hero-panel">
          <div className="notebook-hero-copy">
            <h1 id="notebook-hero-title">
              {labels.titleBefore} <span>{labels.titleHighlight}</span>
            </h1>
            <p className="notebook-hero-description">{labels.description}</p>
            <Link className="notebook-hero-cta" href={`/${locale}/notebooks#notebook-collection`}>
              {labels.browse}
              <svg aria-hidden="true" viewBox="0 0 20 20">
                <path d="M3 10h13m-5-5 5 5-5 5" />
              </svg>
            </Link>
          </div>

          <div className="notebook-hero-art" aria-hidden="true">
            {[0, 1, 2].map((index) => {
              const book = notebooks[index];
              const imageUrl = book?.coverUrl || (book?.coverFileId
                ? coverImageUrl(
                  book.coverFileId,
                  appwrite.endpoint,
                  appwrite.projectId,
                  appwrite.bookCoversBucketId
                )
                : null);

              return (
                <div className={`notebook-hero-cover notebook-hero-cover--${index + 1}`} key={index}>
                  {imageUrl ? (
                    <Image
                      src={imageUrl}
                      alt=""
                      fill
                      sizes="(max-width: 700px) 34vw, 18vw"
                      unoptimized
                    />
                  ) : (
                    <span>{book?.title ?? coverLabels[index]}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
