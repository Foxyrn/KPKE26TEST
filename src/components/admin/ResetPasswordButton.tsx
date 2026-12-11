"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, KeyRound, Loader2 } from "lucide-react";
import { resetVoterPassword } from "@/actions/admin-voters";

export default function ResetPasswordButton({ nim }: { nim: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleReset = async () => {
    if (
      !window.confirm(
        `Reset password untuk NIM ${nim}? Password baru akan tampil di kolom Password.`,
      )
    ) {
      return;
    }

    setLoading(true);
    setDone(false);
    const result = await resetVoterPassword(nim);
    setLoading(false);

    if (!result.success) {
      window.alert(result.message);
      return;
    }

    setDone(true);
    router.refresh();
    window.setTimeout(() => setDone(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={handleReset}
      disabled={loading}
      className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-blue-200 px-2.5 py-2 text-xs font-medium text-blue-700 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
      ) : done ? (
        <Check className="h-3.5 w-3.5" />
      ) : (
        <KeyRound className="h-3.5 w-3.5" />
      )}
      {loading ? "Mereset..." : done ? "Direset" : "Reset Password"}
    </button>
  );
}
