"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createCandidate } from "@/actions/admin-candidates";

type Message = { type: "success" | "error"; text: string } | null;

const inputClass =
  "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100";
const labelClass = "block text-xs font-medium text-slate-600";

export default function CandidateForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  const handleSubmit = async (formData: FormData) => {
    setLoading(true);
    setMessage(null);
    const result = await createCandidate(formData);
    setLoading(false);
    setMessage({
      type: result.success ? "success" : "error",
      text: result.message,
    });
    if (result.success) {
      formRef.current?.reset();
      router.refresh();
    }
  };

  return (
    <form
      ref={formRef}
      action={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <h2 className="text-sm font-semibold text-slate-900">Tambah Kandidat</h2>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          Nomor Urut
          <input
            name="number"
            type="number"
            min={1}
            placeholder="1"
            required
            className={`mt-1 ${inputClass}`}
          />
        </label>

        <label className={labelClass}>
          Nama Kandidat
          <input
            name="name"
            type="text"
            placeholder="Nama lengkap"
            required
            className={`mt-1 ${inputClass}`}
          />
        </label>

        <label className={labelClass}>
          NIM
          <input
            name="nim"
            type="text"
            placeholder="NIM kandidat"
            className={`mt-1 ${inputClass}`}
          />
        </label>

        <label className={labelClass}>
          Foto (PNG/JPEG)
          <input
            name="photo"
            type="file"
            accept="image/png,image/jpeg"
            className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700"
          />
        </label>

        <label className={`${labelClass} sm:col-span-2`}>
          Visi
          <textarea
            name="vision"
            rows={3}
            placeholder="Visi kandidat"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </label>

        <label className={`${labelClass} sm:col-span-2`}>
          Misi
          <textarea
            name="mission"
            rows={4}
            placeholder="Misi kandidat"
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
        </label>
      </div>

      <p className="mt-2 text-xs text-slate-500">
        Foto otomatis dikompres ke maksimal 5 MB jika lebih besar.
      </p>

      <button
        type="submit"
        disabled={loading}
        className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
        {loading ? "Menyimpan..." : "Simpan Kandidat"}
      </button>

      {message && (
        <p
          className={`mt-2 text-xs ${
            message.type === "success" ? "text-emerald-600" : "text-red-600"
          }`}
        >
          {message.text}
        </p>
      )}
    </form>
  );
}
