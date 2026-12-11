"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";
import { restartVoterSession } from "@/actions/admin-voters";

export default function RestartSessionButton({
  nim,
  name,
}: {
  nim: string;
  name: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleRestart = async () => {
    if (
      !window.confirm(
        `Tendang sesi aktif ${name} (${nim})? Perangkat yang sedang login harus login ulang.`,
      )
    ) {
      return;
    }

    setLoading(true);
    const result = await restartVoterSession(nim);
    setLoading(false);

    if (!result.success) {
      window.alert(result.message);
      return;
    }

    window.alert(result.message);
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={handleRestart}
      disabled={loading}
      title={`Restart sesi ${name}`}
      className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <LogOut className="h-3.5 w-3.5" />
      )}
      Restart Sesi
    </button>
  );
}
