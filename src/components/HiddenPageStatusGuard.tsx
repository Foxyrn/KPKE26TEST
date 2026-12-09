"use client";

import { usePathname } from "next/navigation";
import PageStatusGuard from "@/components/PageStatusGuard";
import type { PageKey } from "@/lib/settings";

const PAGE_MAP: Record<string, PageKey> = {
  "/": "landing",
  "/login": "login",
  "/voting": "voting",
  "/profile": "profile",
  "/privacy": "privacy",
  "/terms": "terms",
};

export default function HiddenPageStatusGuard() {
  const pathname = usePathname();
  const page = PAGE_MAP[pathname ?? ""];

  if (!page) return null;

  return <PageStatusGuard page={page} expected="hidden" />;
}
