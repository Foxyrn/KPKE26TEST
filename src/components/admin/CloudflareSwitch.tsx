"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { setCloudflareEnabled } from "@/actions/admin-settings";

type Message = { type: "success" | "error"; text: string } | null;

export default function CloudflareSwitch({
  initialEnabled,
}: {
  initialEnabled: boolean;
}) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  const toggle = async () => {
    const next = !enabled;
    setEnabled(next);
    setLoading(true);
    setMessage(null);

    const result = await setCloudflareEnabled(next);

    setLoading(false);
    if (!result.success) {
      setEnabled(!next);
      setMessage({ type: "error", text: result.message });
      return;
    }
    setMessage({ type: "success", text: result.message });
  };

  return (
    <div>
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
        {loading && <Loader2 className="h-4 w-4 animate-spin text-slate-400" />}
      </div>
      {message && (
        <p
          className={`mt-2 text-xs ${
            message.type === "success" ? "text-emerald-600" : "text-red-600"
          }`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
