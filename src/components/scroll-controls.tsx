'use client';

import {useEffect, useState} from 'react';

type ScrollControlsProps = {
  labels: {
    navigation: string;
    toTop: string;
    toBottom: string;
  };
};

export function ScrollControls({labels}: ScrollControlsProps) {
  const [showTop, setShowTop] = useState(false);
  const [showBottom, setShowBottom] = useState(false);

  function scrollTo(top: number) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({top, behavior: reduced ? 'instant' : 'auto'});
  }

  useEffect(() => {
    function updateScrollControls() {
      const scrollPosition = window.scrollY + window.innerHeight;
      const pageHeight = document.documentElement.scrollHeight;
      setShowTop(window.scrollY > 120);
      setShowBottom(pageHeight - scrollPosition > 120);
    }

    updateScrollControls();
    window.addEventListener('scroll', updateScrollControls, {passive: true});
    window.addEventListener('resize', updateScrollControls);
    return () => {
      window.removeEventListener('scroll', updateScrollControls);
      window.removeEventListener('resize', updateScrollControls);
    };
  }, []);

  if (!showTop && !showBottom) return null;

  return (
    <nav className="scroll-controls" aria-label={labels.navigation}>
      {showTop && (
        <button
          className="scroll-control-button"
          aria-label={labels.toTop}
          onClick={() => scrollTo(0)}
          type="button"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="m6 14 6-6 6 6" />
          </svg>
        </button>
      )}
      {showBottom && (
        <button
          className="scroll-control-button"
          aria-label={labels.toBottom}
          onClick={() => scrollTo(document.documentElement.scrollHeight)}
          type="button"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="m6 10 6 6 6-6" />
          </svg>
        </button>
      )}
    </nav>
  );
}
