"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { saveRateLimitSettings } from "@/actions/admin-rate-limit";

export default function RateLimiterForm({
  initialEnabled,
  initialPaths,
  initialThreshold,
  period,
  mitigationTimeout,
}: {
  initialEnabled: boolean;
  initialPaths: string[];
  initialThreshold: number;
  period: number;
  mitigationTimeout: number;
}) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(initialEnabled);
  const [paths, setPaths] = useState(initialPaths.join(", "));
  const [threshold, setThreshold] = useState(String(initialThreshold));
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const save = async () => {
    setLoading(true);
    setMessage("");
    setError("");

    const result = await saveRateLimitSettings({
      enabled,
      paths,
      threshold: Number(threshold),
    });

    setLoading(false);
    if (!result.success) {
      setError(result.message);
      return;
    }

    setMessage(result.message);
    router.refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-800">
            Aktifkan rate limiter
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Blokir sementara IP yang melebihi batas pada path yang dipilih.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          onClick={() => setEnabled((value) => !value)}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
            enabled ? "bg-blue-600" : "bg-slate-300"
          }`}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition ${
              enabled ? "translate-x-6" : "translate-x-1"
            }`}
          />
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_150px]">
        <label className="block min-w-0">
          <span className="text-xs font-medium text-slate-600">Path</span>
          <input
            type="text"
            value={paths}
            onChange={(event) => setPaths(event.target.value)}
            placeholder="/login, /admin/login"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-800 outline-none transition focus:border-blue-500"
          />
          <span className="mt-1 block text-[10px] text-slate-400">
            Pisahkan dengan koma. Path dicocokkan persis dan harus diawali
            &quot;/&quot;.
          </span>
        </label>
        <label className="block">
          <span className="text-xs font-medium text-slate-600">
            Batas request
          </span>
          <input
            type="number"
            min={1}
            value={threshold}
            onChange={(event) => setThreshold(event.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 outline-none transition focus:border-blue-500"
          />
          <span className="mt-1 block text-[10px] text-slate-400">
            per {period} detik
          </span>
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[10px] text-slate-400">
          Blokir {mitigationTimeout} detik · Plan Free: 1 rule, per IP.
        </p>
        <button
          type="button"
          onClick={save}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          Simpan
        </button>
      </div>

      {message && <p className="text-xs text-emerald-600">{message}</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
