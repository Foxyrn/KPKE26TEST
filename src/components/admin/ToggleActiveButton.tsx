"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Power, PowerOff } from "lucide-react";
import { setVoterActive } from "@/actions/admin-voters";

export default function ToggleActiveButton({
  nim,
  active,
}: {
  nim: string;
  active: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleToggle = async () => {
    setLoading(true);
    const result = await setVoterActive(nim, !active);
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
      onClick={handleToggle}
      disabled={loading}
      className={`inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-60 ${
        active
          ? "border-amber-200 text-amber-700 hover:bg-amber-50"
          : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
      }`}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : active ? (
        <PowerOff className="h-3.5 w-3.5" />
      ) : (
        <Power className="h-3.5 w-3.5" />
      )}
      {active ? "Nonaktifkan" : "Aktifkan"}
    </button>
  );
}
