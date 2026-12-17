"use client";

import Link from "next/link";

import type { ReactNode } from "react";

export function AuthPageChrome({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="auth-page">
      <Link
        href="/catalog"
        className="mb-6 inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent-blue)]"
      >
        ← Back to store
      </Link>
      <p className="text-center text-xs font-bold uppercase tracking-[0.2em] text-neutral-500">
        {title}
      </p>
      <nav className="auth-stepper" aria-label="Progress">
        <div className="auth-step is-active">
          <span />
          Create account / Sign in
        </div>
        <div className="auth-step">
          <span />
          My library
        </div>
        <div className="auth-step">
          <span />
          Reading
        </div>
        <div className="auth-step">
          <span />
          Review
        </div>
      </nav>
      <div className="auth-panel">{children}</div>
    </div>
  );
}

export function AuthSocialButtons({ onEmail }: { onEmail: () => void }) {
  return (
    <>
      <div className="auth-social-stack">
        <button type="button" className="auth-social-btn" onClick={onEmail}>
          Sign in with Apple
        </button>
        <button type="button" className="auth-social-btn" onClick={onEmail}>
          Sign in with Google
        </button>
        <button type="button" className="auth-social-btn" onClick={onEmail}>
          Sign in with LinkedIn
        </button>
      </div>
      <div className="auth-or">OR</div>
      <button
        type="button"
        className="auth-social-btn w-full text-[var(--accent-blue)]"
        onClick={onEmail}
      >
        Sign in with email
      </button>
    </>
  );
}