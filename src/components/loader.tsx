import type {CSSProperties} from 'react';

const BAR_COUNT = 12;

type LoaderProps = {
  size?: number;
  label?: string;
  className?: string;
};

export function Loader({size = 40, label, className}: LoaderProps) {
  const classNames = ['loader-ios', className].filter(Boolean).join(' ');

  return (
    <span
      className={classNames}
      role={label ? 'status' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{'--loader-size': `${size}px`} as CSSProperties}
    >
      {Array.from({length: BAR_COUNT}, (_, index) => (
        <span
          aria-hidden
          className="loader-ios__bar"
          key={index}
          style={{'--bar-index': index} as CSSProperties}
        />
      ))}
    </span>
  );
}

export function LoaderBlock({
  label,
  page = false
}: {
  label?: string;
  /** Full-viewport-friendly placeholder for route `loading.tsx` files. */
  page?: boolean;
}) {
  return (
    <div className={page ? 'loader-overlay loader-overlay--page' : 'loader-overlay'}>
      <Loader size={page ? 44 : 52} label={label} />
      {label ? <p className="loader-overlay__label">{label}</p> : null}
    </div>
  );
}