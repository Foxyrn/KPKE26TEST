import { redirect } from "next/navigation";
import LoginForm from "@/components/auth/LoginForm";
import { isCaptchaVerified } from "@/lib/captcha";
import { getVoterSession } from "@/lib/session";
import { getCloudflareEnabled } from "@/lib/settings";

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
  const cloudflareEnabled = await getCloudflareEnabled();
  const captchaVerified = cloudflareEnabled
    ? await isCaptchaVerified()
    : true;

  if (session && !error) {
    redirect("/");
  }

  return (
    <LoginForm
      initialError={error}
      captchaVerified={captchaVerified}
      cloudflareEnabled={cloudflareEnabled}
    />
  );
}
