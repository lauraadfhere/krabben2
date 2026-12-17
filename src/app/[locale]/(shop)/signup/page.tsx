import { redirect } from "next/navigation";

type Props = { params: Promise<{ locale: string }> };

export default async function SignupRedirect({ params }: Props) {
  const { locale } = await params;
  redirect(`/${locale}/account/signup`);
}