import { redirect } from "next/navigation";
import { getPageStatus, type PageKey } from "@/lib/settings";

const PAGE_PATHS: Record<PageKey, string> = {
  landing: "/",
  login: "/login",
  voting: "/voting",
  profile: "/profile",
  privacy: "/privacy",
  terms: "/terms",
};

export async function assertPageActive(page: PageKey): Promise<void> {
  const status = await getPageStatus(page);
  if (status !== "active") {
    redirect(PAGE_PATHS[page]);
  }
}
