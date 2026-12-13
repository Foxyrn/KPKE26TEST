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
  // Lokal (npm run dev): captcha otomatis mati. Set CAPTCHA_IN_DEV=true untuk menyalakan.
  // Build production tidak terpengaruh, tetap memakai pengaturan di database.
  if (process.env.NODE_ENV !== "production" && process.env.CAPTCHA_IN_DEV !== "true") {
    return false;
  }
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

export type RateLimitSettings = {
  enabled: boolean;
  paths: string[];
  threshold: number;
  period: number;
  mitigationTimeout: number;
};

export const RATE_LIMIT_PERIOD = 10;
export const RATE_LIMIT_MITIGATION_TIMEOUT = 10;

export async function getRateLimitSettings(): Promise<RateLimitSettings> {
  const [enabled, paths, threshold] = await Promise.all([
    getSetting("rate_limit_enabled", "true"),
    getSetting("rate_limit_paths", "/login,/admin/login"),
    getSetting("rate_limit_threshold", "60"),
  ]);

  const parsedThreshold = Number(threshold);
  const parsedPaths = paths
    .split(",")
    .map((path) => path.trim())
    .filter(Boolean);

  return {
    enabled: enabled !== "false",
    paths: parsedPaths.length > 0 ? parsedPaths : ["/login", "/admin/login"],
    threshold:
      Number.isFinite(parsedThreshold) && parsedThreshold >= 1
        ? Math.round(parsedThreshold)
        : 60,
    period: RATE_LIMIT_PERIOD,
    mitigationTimeout: RATE_LIMIT_MITIGATION_TIMEOUT,
  };
}
