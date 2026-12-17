"use client";

import { useState } from "react";

import { AuthForm, type AuthMessages } from "@/components/auth-form";
import {
  AuthPageChrome,
  AuthSocialButtons,
} from "@/components/store/AuthPageChrome";

export function LoginPageClient({ messages }: { messages: AuthMessages }) {
  const [showEmail, setShowEmail] = useState(false);

  return (
    <AuthPageChrome title="Sign in">
      {!showEmail ? (
        <AuthSocialButtons onEmail={() => setShowEmail(true)} />
      ) : null}
      {showEmail ? (
        <div id="email-auth">
          <AuthForm
            locale="en"
            audience="account"
            messages={messages}
            returnTo="/catalog"
          />
        </div>
      ) : (
        <p className="mt-4 text-center text-xs leading-relaxed text-neutral-500">
          Choose a provider above or continue with email. Social login connects
          when you enable it in the backend.
        </p>
      )}
    </AuthPageChrome>
  );
}