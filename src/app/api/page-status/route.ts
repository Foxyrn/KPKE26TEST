import { NextResponse } from "next/server";
import { getPageStatus, type PageKey } from "@/lib/settings";

const PAGES: PageKey[] = [
  "landing",
  "login",
  "voting",
  "profile",
  "privacy",
  "terms",
];

export async function GET(req: Request) {
  const url = new URL(req.url);
  const page = url.searchParams.get("page") as PageKey | null;

  if (!page || !PAGES.includes(page)) {
    return NextResponse.json(
      { error: "Halaman tidak valid." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const status = await getPageStatus(page);
  return NextResponse.json(
    { status },
    { headers: { "Cache-Control": "no-store" } },
  );
}
