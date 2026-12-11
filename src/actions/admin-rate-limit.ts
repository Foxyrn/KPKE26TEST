"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-session";
import {
  applyCloudflareRateLimit,
  disableCloudflareRateLimit,
} from "@/lib/cloudflare";
import { setSetting } from "@/lib/settings";

export async function saveRateLimitSettings(input: {
  enabled: boolean;
  paths: string;
  threshold: number;
}) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  const paths = String(input.paths ?? "")
    .split(/[\n,]+/)
    .map((path) => path.trim())
    .filter(Boolean);

  if (paths.length === 0) {
    return { success: false, message: "Isi minimal satu path." };
  }

  if (paths.some((path) => !path.startsWith("/"))) {
    return {
      success: false,
      message: "Path harus diawali dengan '/'.",
    };
  }

  const threshold = Math.round(Number(input.threshold));
  if (!Number.isFinite(threshold) || threshold < 1 || threshold > 100000) {
    return {
      success: false,
      message: "Batas request harus antara 1 dan 100000.",
    };
  }

  try {
    const result = input.enabled
      ? await applyCloudflareRateLimit(paths, threshold)
      : await disableCloudflareRateLimit();

    if (!result.success) {
      return result;
    }

    await Promise.all([
      setSetting("rate_limit_enabled", input.enabled ? "true" : "false"),
      setSetting("rate_limit_paths", paths.join(",")),
      setSetting("rate_limit_threshold", String(threshold)),
    ]);

    revalidatePath("/admin/settings");
    return {
      success: true,
      message: input.enabled
        ? `Rate limiter aktif: ${threshold} request / 10 detik.`
        : "Rate limiter dinonaktifkan.",
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Gagal menyimpan pengaturan rate limiter.",
    };
  }
}
