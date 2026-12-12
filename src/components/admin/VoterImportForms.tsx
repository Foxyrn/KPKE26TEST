"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  getImportJobStatus,
  getLatestImportJob,
  startDatabaseImportJob,
  startFileImportJob,
} from "@/actions/admin-voters";

type Message = { type: "success" | "error"; text: string } | null;
type Credential = { nim: string; name?: string; password: string };
type ImportJob = {
  id: string;
  status: "running" | "done" | "error";
  total: number;
  processed: number;
  inserted: number;
  skipped: number;
  existing: number;
  missing: string[];
  message: string | null;
  credentials: Credential[];
  createdAt: string;
  updatedAt: string;
};
type Progress = { current: number; total: number } | null;

const inputClass =
  "h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100";

export default function VoterImportForms() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const nimRef = useRef<HTMLInputElement>(null);
  const pollRef = useRef<number | null>(null);
  const autoDownloadJobRef = useRef<string | null>(null);

  const [adding, setAdding] = useState(false);
  const [addMessage, setAddMessage] = useState<Message>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState<Progress>(null);
  const [importMessage, setImportMessage] = useState<Message>(null);
  const [credentials, setCredentials] = useState<Credential[]>([]);

  const downloadCredentials = useCallback((list: Credential[]) => {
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
  }, []);

  const stopPolling = useCallback(() => {
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const applyJob = useCallback(
    (job: ImportJob) => {
      setProgress({ current: job.processed, total: job.total });
      setCredentials(job.credentials ?? []);
      setImportMessage(
        job.message
          ? {
              type: job.status === "error" ? "error" : "success",
              text: job.message,
            }
          : null,
      );

      if (job.status === "running") {
        setProcessing(true);
        return;
      }

      setProcessing(false);

      if (
        job.status === "done" &&
        autoDownloadJobRef.current === job.id &&
        job.credentials.length > 0
      ) {
        autoDownloadJobRef.current = null;
        downloadCredentials(job.credentials);
      }
    },
    [downloadCredentials],
  );

  const startPolling = useCallback(
    (jobId: string) => {
      stopPolling();

      const tick = async () => {
        const job = await getImportJobStatus(jobId);
        if (!job) return;
        applyJob(job);
        if (job.status !== "running") {
          stopPolling();
        }
      };

      pollRef.current = window.setInterval(tick, 1500);
      void tick();
    },
    [applyJob, stopPolling],
  );

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const job = await getLatestImportJob();
      if (cancelled || !job) return;
      applyJob(job);
      if (job.status === "running") {
        startPolling(job.id);
      }
    };

    void load();

    return () => {
      cancelled = true;
      stopPolling();
    };
  }, [applyJob, startPolling, stopPolling]);

  const handleImport = async (formData: FormData) => {
    setProcessing(true);
    setProgress(null);
    setImportMessage(null);
    setCredentials([]);

    const result = await startFileImportJob(formData);
    if (!result.success || !result.jobId) {
      setImportMessage({
        type: result.success ? "success" : "error",
        text: result.message,
      });
      setProcessing(false);
      return;
    }

    autoDownloadJobRef.current = result.jobId;
    setProgress({ current: 0, total: result.total });
    startPolling(result.jobId);
    if (fileRef.current) fileRef.current.value = "";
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

    const result = await startDatabaseImportJob();
    if (!result.success || !result.jobId) {
      setImportMessage({
        type: result.success ? "success" : "error",
        text: result.message,
      });
      setProcessing(false);
      return;
    }

    autoDownloadJobRef.current = result.jobId;
    setProgress({ current: 0, total: result.total });
    startPolling(result.jobId);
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
            aria-busy={adding}
            className="mt-3 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Tambah
          </button>
          {adding && (
            <span
              aria-live="polite"
              className="ml-2 inline-flex items-center gap-1.5 align-middle text-xs font-medium text-blue-600"
            >
              <Loader2 className="h-4 w-4 animate-spin" />
              Menyimpan...
            </span>
          )}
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
                  {processing
                    ? "Import berjalan di background. Anda boleh pindah halaman."
                    : "Import selesai"}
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
          diambil otomatis; password digenerate acak 8 karakter. Proses berjalan
          di background, jadi aman jika Anda pindah halaman.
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
