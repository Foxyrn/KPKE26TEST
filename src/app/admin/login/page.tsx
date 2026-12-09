import { redirect } from "next/navigation";
import AdminLoginForm from "@/components/admin/AdminLoginForm";
import { getAdminSession } from "@/lib/admin-session";
import { isCaptchaVerified } from "@/lib/captcha";

export const metadata = {
  title: "Login Admin",
};

export default async function AdminLoginPage() {
  if (await getAdminSession()) {
    redirect("/admin/dashboard");
  }

  const captchaVerified = await isCaptchaVerified();

  return <AdminLoginForm captchaVerified={captchaVerified} />;
}
