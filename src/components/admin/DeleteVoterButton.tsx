"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { deleteVoter } from "@/actions/admin-voters";

export default function DeleteVoterButton({
  nim,
  name,
}: {
  nim: string;
  name: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    if (
      !window.confirm(
        `Hapus pemilih ${name} (${nim})? Token voting terkait juga dihapus.`,
      )
    ) {
      return;
    }

    setLoading(true);
    const result = await deleteVoter(nim);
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
      className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-red-200 px-2.5 py-2 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <Trash2 className="h-3.5 w-3.5" />
      )}
      Hapus
    </button>
  );
}
