import { redirect } from "next/navigation";
import AdminLoginForm from "@/components/admin/AdminLoginForm";
import { getAdminSession } from "@/lib/admin-session";
import { isCaptchaVerified } from "@/lib/captcha";
import { getCloudflareEnabled } from "@/lib/settings";

export const metadata = {
  title: "Login Admin",
};

export default async function AdminLoginPage() {
  if (await getAdminSession()) {
    redirect("/admin/dashboard");
  }

  const cloudflareEnabled = await getCloudflareEnabled();
  const captchaVerified = cloudflareEnabled
    ? await isCaptchaVerified()
    : true;

  return (
    <AdminLoginForm
      captchaVerified={captchaVerified}
      cloudflareEnabled={cloudflareEnabled}
    />
  );
}
