import { ClipboardList } from "lucide-react";
import type { AuditLog } from "@/lib/stage-data";

const actionLabels: Record<string, string> = {
  "stage.create": "Buat tahap",
  "stage.config": "Ubah konfigurasi",
  "stage.start": "Mulai tahap",
  "stage.resume": "Lanjutkan tahap",
  "stage.pause": "Jeda tahap",
  "stage.end": "Akhiri tahap",
  "stage.delete": "Hapus tahap",
};

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export default function StageAuditLog({ logs }: { logs: AuditLog[] }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <ClipboardList className="h-4 w-4 text-slate-500" />
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Audit Log</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Aktivitas tahap terakhir
          </p>
        </div>
      </div>

      {logs.length === 0 ? (
        <p className="mt-4 rounded-lg bg-slate-50 px-3 py-4 text-xs text-slate-500">
          Belum ada aktivitas.
        </p>
      ) : (
        <ul
          className={`mt-4 divide-y divide-slate-100 ${
            logs.length > 10 ? "max-h-80 overflow-y-auto pr-2" : ""
          }`}
        >
          {logs.map((log) => (
            <li
              key={log.id}
              className="flex flex-col gap-1 py-2.5 text-xs sm:flex-row sm:items-center sm:gap-2"
            >
              <span className="font-medium text-slate-800">
                {actionLabels[log.action] ?? log.action}
              </span>
              <span className="hidden text-slate-300 sm:inline">·</span>
              <span className="text-slate-600">{log.name}</span>
              <span className="hidden text-slate-300 sm:inline">·</span>
              <span className="text-slate-500">{log.actor}</span>
              <time
                dateTime={log.createdAt}
                className="text-slate-400 sm:ml-auto"
              >
                {formatDate(log.createdAt)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
