"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { getStageResultsForPrint } from "@/actions/admin-stages";
import type { DetailedStageResults } from "@/lib/stage-data";
import ResultsPdfButtons from "./ResultsPdfButtons";

export default function StagePrintActions({ stageId }: { stageId: string }) {
  const [data, setData] = useState<DetailedStageResults>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void getStageResultsForPrint(stageId).then((result) => {
      if (!cancelled) {
        setData(result);
        setLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [stageId]);

  if (loading) {
    return <Loader2 className="h-4 w-4 animate-spin text-slate-400" />;
  }

  return <ResultsPdfButtons data={data} compact />;
}
