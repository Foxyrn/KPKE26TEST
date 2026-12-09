"use client";

import { useState } from "react";
import { setPageStatus } from "@/actions/admin-settings";
import type { PageStatus } from "@/lib/settings";

const OPTIONS: { value: PageStatus; label: string }[] = [
  { value: "active", label: "Aktif" },
  { value: "hidden", label: "Sembunyikan (404)" },
  { value: "maintenance", label: "Maintenance" },
];

type Message = { type: "success" | "error"; text: string } | null;

export default function PageStatusControl({
  page,
  initialStatus,
}: {
  page: "privacy" | "terms";
  initialStatus: PageStatus;
}) {
  const [status, setStatus] = useState<PageStatus>(initialStatus);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  const handleChange = async (next: PageStatus) => {
    const previous = status;
    setStatus(next);
    setLoading(true);
    setMessage(null);

    const result = await setPageStatus(page, next);

    setLoading(false);
    if (!result.success) {
      setStatus(previous);
      setMessage({ type: "error", text: result.message });
      return;
    }
    setMessage({ type: "success", text: "Tersimpan." });
  };

  return (
    <div className="flex items-center gap-2">
      <select
        value={status}
        disabled={loading}
        onChange={(event) => handleChange(event.target.value as PageStatus)}
        className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100 disabled:opacity-60"
      >
        {OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {message && (
        <span
          className={`text-xs ${
            message.type === "success" ? "text-emerald-600" : "text-red-600"
          }`}
        >
          {message.text}
        </span>
      )}
    </div>
  );
}
