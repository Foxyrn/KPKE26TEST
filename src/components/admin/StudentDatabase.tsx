"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, ExternalLink, Loader2, Plus, Search, X } from "lucide-react";
import type { StudentRecord } from "@/lib/student-data";
import { addStudent } from "@/actions/admin-students";
import DeleteStudentButton from "./DeleteStudentButton";

type Message = { type: "success" | "error"; text: string } | null;

const inputClass =
  "h-9 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-100";

function downloadFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function fileStamp(): string {
  return new Date()
    .toISOString()
    .slice(0, 19)
    .replace(/[:T]/g, "-");
}

export default function StudentDatabase({
  students,
}: {
  students: StudentRecord[];
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (student) =>
        student.name.toLowerCase().includes(q) ||
        student.nim.toLowerCase().includes(q),
    );
  }, [students, query]);

  const handleAdd = async (formData: FormData) => {
    setAdding(true);
    setMessage(null);

    const result = await addStudent(formData);
    setAdding(false);
    setMessage({
      type: result.success ? "success" : "error",
      text: result.message,
    });

    if (result.success) {
      formRef.current?.reset();
      router.refresh();
    }
  };

  const exportCsv = () => {
    const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const header = ["NIM", "Nama", "Universitas", "Program Studi"];
    const lines = [
      header.join(","),
      ...students.map((student) =>
        [
          student.nim,
          student.name,
          student.university,
          student.programStudy,
        ]
          .map(escape)
          .join(","),
      ),
    ];
    downloadFile(
      `kpk26-database-${fileStamp()}.csv`,
      `\uFEFF${lines.join("\r\n")}`,
      "text/csv;charset=utf-8",
    );
  };

  const exportJson = () => {
    const payload = students.map((student) => ({
      nim: student.nim,
      name: student.name,
      university: student.university,
      program_study: student.programStudy,
    }));
    downloadFile(
      `kpk26-database-${fileStamp()}.json`,
      JSON.stringify(payload, null, 2),
      "application/json",
    );
  };

  return (
    <div className="space-y-4">
      <form
        ref={formRef}
        action={handleAdd}
        className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <Plus className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">
            Tambah ke Database
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Data ini menjadi sumber nama saat menambah/import pemilih.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className="text-xs font-medium text-slate-600">NIM</span>
            <input
              name="nim"
              type="text"
              inputMode="numeric"
              required
              placeholder="231910201001"
              className={`mt-1 ${inputClass}`}
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">Nama</span>
            <input
              name="name"
              type="text"
              required
              placeholder="Nama lengkap"
              className={`mt-1 ${inputClass}`}
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">
              Universitas
            </span>
            <input
              name="university"
              type="text"
              defaultValue="UNIVERSITAS JEMBER"
              className={`mt-1 ${inputClass}`}
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-slate-600">
              Program Studi
            </span>
            <input
              name="program_study"
              type="text"
              defaultValue="TEKNIK ELEKTRO"
              className={`mt-1 ${inputClass}`}
            />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={adding}
            aria-busy={adding}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            Tambah
          </button>
          {adding && (
            <span
              aria-live="polite"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600"
            >
              <Loader2 className="h-4 w-4 animate-spin" />
              Menyimpan...
            </span>
          )}
          {message && (
            <p
              className={`text-xs ${
                message.type === "success"
                  ? "text-emerald-600"
                  : "text-red-600"
              }`}
            >
              {message.text}
            </p>
          )}
        </div>
      </form>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama atau NIM..."
              className={`${inputClass} pl-9 pr-9`}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                title="Hapus pencarian"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500">
              {filtered.length} / {students.length} data
            </span>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={exportJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <Download className="h-3.5 w-3.5" />
              JSON
            </button>
          </div>
        </div>

        <div className="max-h-[36rem] overflow-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="sticky top-0 z-10 bg-slate-50 text-slate-500">
              <tr>
                <th className="px-4 py-2 font-medium">NIM</th>
                <th className="px-4 py-2 font-medium">Nama</th>
                <th className="px-4 py-2 font-medium">Universitas</th>
                <th className="px-4 py-2 font-medium">Program Studi</th>
                <th className="px-4 py-2 font-medium">PDDIKTI</th>
                <th className="px-4 py-2 text-right font-medium">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((student) => (
                <tr key={student.nim} className="hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-2 font-mono text-slate-600">
                    {student.nim}
                  </td>
                  <td className="px-4 py-2 text-slate-800">
                    {student.name}
                  </td>
                  <td className="px-4 py-2 text-slate-500">
                    {student.university}
                  </td>
                  <td className="px-4 py-2 text-slate-500">
                    {student.programStudy}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2">
                    <a
                      href={`https://pddikti.kemdiktisaintek.go.id/search/${encodeURIComponent(
                        student.nim,
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      title={`Cari NIM ${student.nim} di PDDIKTI`}
                      className="inline-flex items-center gap-1 font-medium text-blue-600 hover:underline"
                    >
                      Cari
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </td>
                  <td className="whitespace-nowrap px-4 py-2 text-right">
                    <DeleteStudentButton
                      nim={student.nim}
                      name={student.name}
                    />
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    Tidak ada data yang cocok.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
