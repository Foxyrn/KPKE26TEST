"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2, Upload, UserPlus } from "lucide-react";
import { addVoter, importVoters } from "@/actions/admin-voters";

type Message = { type: "success" | "error"; text: string } | null;
type Credential = { nim: string; password: string };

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
  const [generatedCredentials, setGeneratedCredentials] = useState<
    Credential[]
  >([]);

  const handleImport = async (formData: FormData) => {
    setImporting(true);
    setImportMessage(null);
    setGeneratedCredentials([]);
    const result = await importVoters(formData);
    setImporting(false);
    setImportMessage({
      type: result.success ? "success" : "error",
      text: result.message,
    });
    if (result.success) {
      if ("credentials" in result && Array.isArray(result.credentials)) {
        setGeneratedCredentials(result.credentials);
      }
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    }
  };

  const handleAdd = async (formData: FormData) => {
    setAdding(true);
    setAddMessage(null);
    setGeneratedCredentials([]);
    const result = await addVoter(formData);
    setAdding(false);
    setAddMessage({
      type: result.success ? "success" : "error",
      text: result.message,
    });
    if (result.success) {
      if ("credential" in result && result.credential) {
        setGeneratedCredentials([result.credential]);
      }
      if (nimRef.current) nimRef.current.value = "";
      router.refresh();
    }
  };

  const downloadCsv = () => {
    if (generatedCredentials.length === 0) return;
    const lines = [
      "NIM,Password",
      ...generatedCredentials.map(
        (credential) => `${credential.nim},${credential.password}`,
      ),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "kpk26-password-baru.csv";
    link.click();
    URL.revokeObjectURL(url);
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
            . Password opsional; jika kosong digenerate acak 8 karakter.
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
            Masukkan NIM. Password acak 8 karakter akan tampil di kolom
            Password tabel.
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

      {generatedCredentials.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-5 shadow-sm">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-amber-900">
                Password baru
              </h2>
              <p className="text-xs text-amber-800/80">
                Password juga tampil di kolom Password tabel Data Pemilih.
                Unduh CSV untuk salinan cepat.
              </p>
            </div>
            <button
              type="button"
              onClick={downloadCsv}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-amber-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-amber-800"
            >
              <Download className="h-4 w-4" />
              Download CSV
            </button>
          </div>

          <div className="mt-3 max-h-60 overflow-auto rounded-lg border border-amber-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="bg-amber-100/70 text-amber-900">
                <tr>
                  <th className="p-2 font-medium">NIM</th>
                  <th className="p-2 font-medium">Password</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-100">
                {generatedCredentials.map((credential) => (
                  <tr key={credential.nim}>
                    <td className="p-2 font-mono">{credential.nim}</td>
                    <td className="p-2 font-mono font-bold">
                      {credential.password}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
