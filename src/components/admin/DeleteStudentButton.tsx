"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { deleteStudent } from "@/actions/admin-students";

export default function DeleteStudentButton({
  nim,
  name,
}: {
  nim: string;
  name: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (!window.confirm(`Hapus ${name} (${nim}) dari Database?`)) return;

    setLoading(true);
    const result = await deleteStudent(nim);
    setLoading(false);

    if (!result.success) {
      window.alert(result.message);
      return;
    }

    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={loading}
      title={`Hapus ${name} dari Database`}
      className="inline-flex shrink-0 items-center justify-center rounded-md border border-red-200 p-1.5 text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Trash2 className="h-3.5 w-3.5" />
      )}
    </button>
  );
}
