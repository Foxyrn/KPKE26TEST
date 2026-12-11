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
  importVoterBatch,
  prepareImportFromDatabase,
  prepareImportFromFile,
} from "@/actions/admin-voters";

type Message = { type: "success" | "error"; text: string } | null;
type Credential = { nim: string; name?: string; password: string };
type ImportEntry = { nim: string; password?: string };
type Progress = { current: number; total: number } | null;

const BATCH_SIZE = 10;

const inputClass =
  "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100";

export default function VoterImportForms() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const nimRef = useRef<HTMLInputElement>(null);
  const [adding, setAdding] = useState(false);
  const [addMessage, setAddMessage] = useState<Message>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState<Progress>(null);
  const [importMessage, setImportMessage] = useState<Message>(null);
  const [credentials, setCredentials] = useState<Credential[]>([]);

  const downloadCredentials = (list: Credential[]) => {
    const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const header = ["NIM", "Nama", "Password"];
    const lines = [
      header.join(","),
      ...list.map((credential) =>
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

  const runImport = async (
    entries: ImportEntry[],
    existing: number,
    missing: string[],
  ) => {
    setProgress({ current: 0, total: entries.length });
    setImportMessage(null);
    setCredentials([]);

    const collected: Credential[] = [];
    let processed = 0;

    for (let index = 0; index < entries.length; index += BATCH_SIZE) {
      const chunk = entries.slice(index, index + BATCH_SIZE);
      const result = await importVoterBatch(chunk);

      if (!result.success) {
        const end = Math.min(processed + chunk.length, entries.length);
        setImportMessage({
          type: "error",
          text: `Gagal di data ${processed + 1}-${end}: ${result.message}`,
        });
        setProcessing(false);
        setCredentials(collected);
        if (collected.length > 0) downloadCredentials(collected);
        return;
      }

      collected.push(...result.credentials);
      processed += chunk.length;
      setProgress({ current: processed, total: entries.length });
    }

    setCredentials(collected);
    setProcessing(false);

    const parts = [`${entries.length} NIM diproses.`];
    if (existing > 0) {
      parts.push(`${existing} NIM sudah ada dilewati.`);
    }
    if (missing.length > 0) {
      parts.push(`${missing.length} NIM tidak ada di Database.`);
    }

    setImportMessage({ type: "success", text: parts.join(" ") });
    if (collected.length > 0) downloadCredentials(collected);
    if (fileRef.current) fileRef.current.value = "";
    router.refresh();
  };

  const handleImport = async (formData: FormData) => {
    setProcessing(true);
    setProgress(null);
    setImportMessage(null);
    setCredentials([]);

    const prepared = await prepareImportFromFile(formData);
    if (!prepared.success) {
      setImportMessage({ type: "error", text: prepared.message });
      setProcessing(false);
      return;
    }
    if (prepared.entries.length === 0) {
      setImportMessage({ type: "success", text: prepared.message });
      setProcessing(false);
      return;
    }

    await runImport(
      prepared.entries,
      prepared.existing,
      prepared.missing,
    );
  };

  const handleImportAll = async () => {
    if (
      !window.confirm("Import semua mahasiswa dari Database sebagai pemilih?")
    ) {
      return;
    }

    setProcessing(true);
    setProgress(null);
    setImportMessage(null);
    setCredentials([]);

    const prepared = await prepareImportFromDatabase();
    if (!prepared.success) {
      setImportMessage({ type: "error", text: prepared.message });
      setProcessing(false);
      return;
    }
    if (prepared.entries.length === 0) {
      setImportMessage({ type: "success", text: prepared.message });
      setProcessing(false);
      return;
    }

    await runImport(prepared.entries, prepared.existing, []);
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
              Import JSON / CSV
            </h2>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Format: array NIM (JSON) atau CSV dengan kolom NIM, mis. hasil
            export Database. Nama diambil otomatis dari Database; NIM harus
            terdaftar di sana. Password opsional; jika kosong digenerate acak 8
            karakter.
          </p>
          <input
            ref={fileRef}
            type="file"
            name="file"
            accept=".json,.csv,application/json,text/csv"
            required
            disabled={processing}
            className="mt-3 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-600 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-700"
          />
          <button
            type="submit"
            disabled={processing}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {processing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            {processing ? "Memproses..." : "Import"}
          </button>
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

      {(processing || progress || importMessage || credentials.length > 0) && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          {progress ? (
            <div>
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>
                  {processing ? "Memproses import..." : "Import selesai"}
                </span>
                <span>
                  {progress.current}/{progress.total} data
                </span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-blue-500 transition-all"
                  style={{
                    width: `${
                      progress.total > 0
                        ? Math.round(
                            (progress.current / progress.total) * 100,
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          ) : (
            processing && (
              <p className="flex items-center gap-2 text-xs text-slate-600">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Menyiapkan data...
              </p>
            )
          )}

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

          {credentials.length > 0 && (
            <button
              type="button"
              onClick={() => downloadCredentials(credentials)}
              className="mt-3 inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Download className="h-4 w-4" />
              Unduh Kredensial ({credentials.length})
            </button>
          )}
        </div>
      )}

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
            disabled={processing}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {processing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Database className="h-4 w-4" />
            )}
            {processing ? "Memproses..." : "Import Semua"}
          </button>
        </div>
      </div>
    </>
  );
}
