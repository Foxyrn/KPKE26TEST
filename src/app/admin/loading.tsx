import { Loader2 } from "lucide-react";

export default function AdminLoading() {
  return (
    <div className="flex flex-1 items-center justify-center bg-slate-50 p-10">
      <div className="flex items-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Memuat...
      </div>
    </div>
  );
}
