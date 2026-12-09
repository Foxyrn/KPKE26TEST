import { redirect } from "next/navigation";
import LoginForm from "@/components/auth/LoginForm";
import { isCaptchaVerified } from "@/lib/captcha";
import { getVoterSession } from "@/lib/session";

export const metadata = {
  title: "Masuk",
};

type LoginPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const session = await getVoterSession();
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : "";
  const captchaVerified = await isCaptchaVerified();

  if (session && !error) {
    redirect("/");
  }

  return (
    <LoginForm initialError={error} captchaVerified={captchaVerified} />
  );
}
