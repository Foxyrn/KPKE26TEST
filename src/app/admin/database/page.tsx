import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import StudentDatabase from "@/components/admin/StudentDatabase";
import { getAdminSession } from "@/lib/admin-session";
import { getStudents } from "@/lib/student-data";

export const metadata = {
  title: "Database",
};

export default async function AdminDatabasePage() {
  if (!(await getAdminSession())) {
    redirect("/admin/login");
  }

  const students = await getStudents();

  return (
    <AdminShell>
      <div className="mx-auto w-full max-w-7xl space-y-6">
        <header>
          <h1 className="text-2xl font-semibold text-slate-900">Database</h1>
          <p className="mt-1 text-sm text-slate-500">
            {students.length} data mahasiswa · sumber nama untuk pemilih.
          </p>
        </header>

        <StudentDatabase students={students} />
      </div>
    </AdminShell>
  );
}
