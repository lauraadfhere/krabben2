"use client";

import { useState } from "react";

import { AuthForm, type AuthMessages } from "@/components/auth-form";
import {
  AuthPageChrome,
  AuthSocialButtons,
} from "@/components/store/AuthPageChrome";

export function SignupPageClient({ messages }: { messages: AuthMessages }) {
  const [showEmail, setShowEmail] = useState(true);

  return (
    <AuthPageChrome title="Create account">
      <AuthSocialButtons onEmail={() => setShowEmail(true)} />
      {showEmail ? (
        <div className="mt-4">
          <AuthForm
            locale="en"
            audience="account"
            messages={messages}
            returnTo="/catalog"
            initialMode="register"
          />
        </div>
      ) : null}
    </AuthPageChrome>
  );
}