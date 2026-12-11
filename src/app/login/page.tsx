import { notFound, redirect } from "next/navigation";
import LoginForm from "@/components/auth/LoginForm";
import MaintenancePage from "@/components/MaintenancePage";
import PageStatusGuard from "@/components/PageStatusGuard";
import { isCaptchaVerified } from "@/lib/captcha";
import { getVoterSession } from "@/lib/session";
import { getCloudflareEnabled, getPageStatus } from "@/lib/settings";

export const metadata = {
  title: "Masuk",
};

type LoginPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const pageStatus = await getPageStatus("login");
  if (pageStatus === "hidden") notFound();
  if (pageStatus === "maintenance") {
    return <MaintenancePage title="Halaman Login" page="login" />;
  }

  const session = await getVoterSession();
  const params = await searchParams;
  const error = typeof params.error === "string" ? params.error : "";
  const reason = typeof params.reason === "string" ? params.reason : "";
  const forceLogin = params.force === "1";
  const notice =
    reason === "kicked"
      ? "Sesi Anda berakhir karena akun ini login di perangkat lain."
      : "";
  const cloudflareEnabled = await getCloudflareEnabled();
  const captchaVerified = cloudflareEnabled
    ? await isCaptchaVerified()
    : true;

  if (session && !error && !forceLogin) {
    redirect("/");
  }

  return (
    <>
      <PageStatusGuard page="login" />
      <LoginForm
        initialError={error}
        initialNotice={notice}
        captchaVerified={captchaVerified}
        cloudflareEnabled={cloudflareEnabled}
      />
    </>
  );
}
