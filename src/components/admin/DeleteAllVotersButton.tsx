"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { deleteAllVoters } from "@/actions/admin-voters";

export default function DeleteAllVotersButton({ count }: { count: number }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleDeleteAll = async () => {
    if (count === 0) return;

    if (
      !window.confirm(
        `Hapus SEMUA ${count} pemilih? Semua token voting dan suara kandidat juga direset. Tindakan ini tidak bisa dibatalkan.`,
      )
    ) {
      return;
    }

    setLoading(true);
    const result = await deleteAllVoters();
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
      onClick={handleDeleteAll}
      disabled={loading || count === 0}
      className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Trash2 className="h-4 w-4" />
      )}
      Hapus Semua
    </button>
  );
}
