import type { AuthMessages } from "@/components/auth-form";

type AuthT = (key: string) => string;

export function buildAuthMessages(t: AuthT): AuthMessages {
  return {
    account: t("account"),
    admin: t("admin"),
    name: t("name"),
    email: t("email"),
    password: t("password"),
    showPassword: t("showPassword"),
    hidePassword: t("hidePassword"),
    continue: t("continue"),
    login: t("login"),
    register: t("register"),
    creatingAccount: t("creatingAccount"),
    signingIn: t("signingIn"),
    noAccount: t("noAccount"),
    haveAccount: t("haveAccount"),
    switchToRegister: t("switchToRegister"),
    switchToLogin: t("switchToLogin"),
    noAdminAccess: t("noAdminAccess"),
    tryAgain: t("tryAgain"),
    forgotPassword: t("forgotPassword"),
    forgotTitle: t("forgotTitle"),
    forgotIntro: t("forgotIntro"),
    sendResetLink: t("sendResetLink"),
    sendingReset: t("sendingReset"),
    resetSent: t("resetSent"),
    backToSignIn: t("backToSignIn"),
  };
}