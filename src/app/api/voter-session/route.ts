import { NextResponse } from "next/server";
import { getVoterSessionState } from "@/lib/session";

export async function GET() {
  const state = await getVoterSessionState();

  return NextResponse.json(
    {
      valid: state.reason === "ok",
      reason: state.reason,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
