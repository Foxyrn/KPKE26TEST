import { redirect } from "next/navigation";
import AdminLoginForm from "@/components/admin/AdminLoginForm";
import { getAdminSession } from "@/lib/admin-session";

export const metadata = {
  title: "Login Admin",
};

export default async function AdminLoginPage() {
  if (await getAdminSession()) {
    redirect("/admin/dashboard");
  }

  return <AdminLoginForm />;
}
