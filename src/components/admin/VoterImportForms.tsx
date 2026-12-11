"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Database,
  Download,
  Loader2,
  Upload,
  UserPlus,
} from "lucide-react";
import {
  addVoter,
  importAllStudents,
  importVoters,
} from "@/actions/admin-voters";

type Message = { type: "success" | "error"; text: string } | null;
type Credential = { nim: string; name?: string; password: string };

const inputClass =
  "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100";

export default function VoterImportForms() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const nimRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [adding, setAdding] = useState(false);
  const [importMessage, setImportMessage] = useState<Message>(null);
  const [addMessage, setAddMessage] = useState<Message>(null);
  const [importingAll, setImportingAll] = useState(false);
  const [allMessage, setAllMessage] = useState<Message>(null);
  const [allCredentials, setAllCredentials] = useState<Credential[]>([]);

  const downloadCredentials = (credentials: Credential[]) => {
    const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const header = ["NIM", "Nama", "Password"];
    const lines = [
      header.join(","),
      ...credentials.map((credential) =>
        [credential.nim, credential.name ?? "", credential.password]
          .map(escape)
          .join(","),
      ),
    ];
    const blob = new Blob([`\uFEFF${lines.join("\r\n")}`], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kpk26-kredensial-${new Date()
      .toISOString()
      .slice(0, 19)
      .replace(/[:T]/g, "-")}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleImportAll = async () => {
    if (
      !window.confirm(
        "Import semua mahasiswa dari Database sebagai pemilih?",
      )
    ) {
      return;
    }

    setImportingAll(true);
    setAllMessage(null);
    setAllCredentials([]);

    const result = await importAllStudents();
    setImportingAll(false);
    setAllMessage({
      type: result.success ? "success" : "error",
      text: result.message,
    });

    if (result.success) {
      const credentials =
        "credentials" in result ? result.credentials : [];
      setAllCredentials(credentials);
      if (credentials.length > 0) {
        downloadCredentials(credentials);
      }
      router.refresh();
    }
  };

  const handleImport = async (formData: FormData) => {
    setImporting(true);
    setImportMessage(null);
    const result = await importVoters(formData);
    setImporting(false);
    setImportMessage({
      type: result.success ? "success" : "error",
      text: result.message,
    });
    if (result.success) {
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    }
  };

  const handleAdd = async (formData: FormData) => {
    setAdding(true);
    setAddMessage(null);
    const result = await addVoter(formData);
    setAdding(false);
    setAddMessage({
      type: result.success ? "success" : "error",
      text: result.message,
    });
    if (result.success) {
      if (nimRef.current) nimRef.current.value = "";
      router.refresh();
    }
  };

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        <form
          action={handleImport}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-900">
              Import JSON
            </h2>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Format: array NIM, mis.{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">
              {`["261910201072","261910201073"]`}
            </code>
            . Nama diambil otomatis dari Database; NIM harus terdaftar di sana.
            Password opsional; jika kosong digenerate acak 8 karakter.
          </p>
          <input
            ref={fileRef}
            type="file"
            name="file"
            accept="application/json,.json"
            required
            className="mt-3 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700"
          />
          <button
            type="submit"
            disabled={importing}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {importing && <Loader2 className="h-4 w-4 animate-spin" />}
            {importing ? "Mengimport..." : "Import"}
          </button>
          {importMessage && (
            <p
              className={`mt-2 text-xs ${
                importMessage.type === "success"
                  ? "text-emerald-600"
                  : "text-red-600"
              }`}
            >
              {importMessage.text}
            </p>
          )}
        </form>

        <form
          action={handleAdd}
          className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-900">
              Tambah Manual
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Masukkan NIM yang terdaftar di Database. Nama diambil otomatis,
            password acak 8 karakter akan tampil di kartu pemilih.
          </p>
          <input
            ref={nimRef}
            name="nim"
            type="text"
            inputMode="numeric"
            placeholder="Contoh: 261910201072"
            required
            className={`mt-3 ${inputClass}`}
          />
          <button
            type="submit"
            disabled={adding}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {adding && <Loader2 className="h-4 w-4 animate-spin" />}
            {adding ? "Menyimpan..." : "Tambah"}
          </button>
          {addMessage && (
            <p
              className={`mt-2 text-xs ${
                addMessage.type === "success"
                  ? "text-emerald-600"
                  : "text-red-600"
              }`}
            >
              {addMessage.text}
            </p>
          )}
        </form>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">
            Import dari Database
          </h2>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          Tambahkan semua mahasiswa yang ada di Database sebagai pemilih. Nama
          diambil otomatis; password digenerate acak 8 karakter.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleImportAll}
            disabled={importingAll}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {importingAll ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Database className="h-4 w-4" />
            )}
            {importingAll ? "Mengimport..." : "Import Semua"}
          </button>
          {allCredentials.length > 0 && (
            <button
              type="button"
              onClick={() => downloadCredentials(allCredentials)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Unduh Kredensial ({allCredentials.length})
            </button>
          )}
        </div>
        {allMessage && (
          <p
            className={`mt-2 text-xs ${
              allMessage.type === "success"
                ? "text-emerald-600"
                : "text-red-600"
            }`}
          >
            {allMessage.text}
          </p>
        )}
      </div>
    </>
  );
}
