import { getSupabaseAdmin } from "@/lib/supabase";

export type PageStatus = "active" | "hidden" | "maintenance";

export type PageKey =
  | "privacy"
  | "terms"
  | "landing"
  | "login"
  | "voting"
  | "profile";

export type AnalysisKind = "network" | "system" | "cloudflare";

export async function getSetting(
  key: string,
  fallback: string,
): Promise<string> {
  try {
    const admin = getSupabaseAdmin();
    const { data } = await admin
      .from("settings")
      .select("value")
      .eq("key", key)
      .maybeSingle();

    return data?.value ?? fallback;
  } catch {
    return fallback;
  }
}

export async function setSetting(key: string, value: string): Promise<void> {
  const admin = getSupabaseAdmin();
  const { error } = await admin
    .from("settings")
    .upsert({ key, value }, { onConflict: "key" });

  if (error) {
    throw new Error(error.message);
  }
}

export async function getCloudflareEnabled(): Promise<boolean> {
  const value = await getSetting("cloudflare_enabled", "true");
  return value !== "false";
}

export async function getPageStatus(
  page: PageKey,
): Promise<PageStatus> {
  const value = await getSetting(`page_${page}_status`, "active");
  return value === "hidden" || value === "maintenance" ? value : "active";
}

export async function getAnalysisFlags(): Promise<
  Record<AnalysisKind, boolean>
> {
  const [network, system, cloudflare] = await Promise.all([
    getSetting("analysis_network_enabled", "true"),
    getSetting("analysis_system_enabled", "true"),
    getSetting("analysis_cloudflare_enabled", "true"),
  ]);

  return {
    network: network !== "false",
    system: system !== "false",
    cloudflare: cloudflare !== "false",
  };
}
