"use client";

import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { setPageStatus } from "@/actions/admin-settings";
import type { PageKey, PageStatus } from "@/lib/settings";

const OPTIONS: { value: PageStatus; label: string }[] = [
  { value: "active", label: "Aktif" },
  { value: "hidden", label: "Sembunyikan (404)" },
  { value: "maintenance", label: "Maintenance" },
];

export default function PageStatusControl({
  page,
  initialStatus,
}: {
  page: PageKey;
  initialStatus: PageStatus;
}) {
  const [status, setStatus] = useState<PageStatus>(initialStatus);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  const handleChange = async (next: PageStatus) => {
    const previous = status;
    setStatus(next);
    setSaved(false);
    setError("");
    setLoading(true);

    const result = await setPageStatus(page, next);

    setLoading(false);
    if (!result.success) {
      setStatus(previous);
      setError(result.message);
      return;
    }
    setSaved(true);
  };

  return (
    <div className="w-full sm:w-auto">
      <div className="flex w-full items-center gap-2 sm:w-auto">
        <span className="flex h-4 w-4 shrink-0 items-center justify-center">
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin text-slate-400" />
          ) : saved ? (
            <Check className="h-4 w-4 text-emerald-600" />
          ) : null}
        </span>
        <select
          value={status}
          disabled={loading}
          onChange={(event) => handleChange(event.target.value as PageStatus)}
          className="h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:opacity-60 sm:w-auto"
        >
          {OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
