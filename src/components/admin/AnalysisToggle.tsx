"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { setAnalysisEnabled } from "@/actions/admin-settings";
import type { AnalysisKind } from "@/lib/settings";

export default function AnalysisToggle({
  kind,
  initialEnabled,
}: {
  kind: AnalysisKind;
  initialEnabled: boolean;
}) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(initialEnabled);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const toggle = async () => {
    const next = !enabled;
    setEnabled(next);
    setSaved(false);
    setError("");
    setLoading(true);

    const result = await setAnalysisEnabled(kind, next);

    setLoading(false);
    if (!result.success) {
      setEnabled(!next);
      setError(result.message);
      return;
    }

    setSaved(true);
    router.refresh();
  };

  return (
    <div className="w-full sm:w-auto">
      <div className="flex items-center gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          onClick={toggle}
          disabled={loading}
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition ${
            enabled ? "bg-blue-600" : "bg-slate-300"
          } ${loading ? "opacity-60" : ""}`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
              enabled ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
        <span className="text-sm font-medium text-slate-700">
          {enabled ? "Aktif" : "Nonaktif"}
        </span>
        <span className="flex h-4 w-4 items-center justify-center">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
          ) : saved ? (
            <Check className="h-4 w-4 text-emerald-600" />
          ) : null}
        </span>
      </div>
      {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
    </div>
  );
}
