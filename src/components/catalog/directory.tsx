import Link from 'next/link';

export type DirectoryItem = {
  id: string;
  href: string;
  name: string;
  description?: string;
  imageUrl?: string;
  meta?: string;
  badge?: string;
};

/** Tile directory used by category, author, publisher and collection index pages. */
export function Directory({items, label, variant = 'tiles'}: {items: DirectoryItem[]; label: string; variant?: 'tiles' | 'people'}) {
  return (
    <ul className={`directory directory--${variant}`} aria-label={label}>
      {items.map((item) => (
        <li key={item.id}>
          <Link href={item.href}>
            <span className="directory-media" aria-hidden="true">
              {item.imageUrl
                // eslint-disable-next-line @next/next/no-img-element -- remote Cloudinary media
                ? <img src={item.imageUrl} alt="" width={320} height={200} loading="lazy" />
                : <span className="directory-initial">{item.name.slice(0, 1).toUpperCase()}</span>}
            </span>
            <span className="directory-body">
              <strong>{item.name}</strong>
              {item.badge && <span className="directory-badge">{item.badge}</span>}
              {item.description && <span className="directory-description">{item.description}</span>}
              {item.meta && <small>{item.meta}</small>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
