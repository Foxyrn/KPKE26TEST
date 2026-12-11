"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-session";
import {
  setSetting,
  type AnalysisKind,
  type PageKey,
  type PageStatus,
} from "@/lib/settings";

const PAGE_KEYS: PageKey[] = [
  "privacy",
  "terms",
  "landing",
  "login",
  "voting",
  "profile",
];

export async function setCloudflareEnabled(enabled: boolean) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  try {
    await setSetting("cloudflare_enabled", enabled ? "true" : "false");
    revalidatePath("/login");
    revalidatePath("/admin/login");
    revalidatePath("/admin/settings");
    return {
      success: true,
      message: enabled ? "Cloudflare diaktifkan." : "Cloudflare dinonaktifkan.",
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Gagal mengubah pengaturan.",
    };
  }
}

export async function setPageStatus(
  page: PageKey,
  status: PageStatus,
) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }
  if (!PAGE_KEYS.includes(page)) {
    return { success: false, message: "Halaman tidak valid." };
  }
  if (
    status !== "active" &&
    status !== "hidden" &&
    status !== "maintenance"
  ) {
    return { success: false, message: "Status tidak valid." };
  }

  try {
    await setSetting(`page_${page}_status`, status);
    revalidatePath(`/${page}`);
    revalidatePath("/admin/settings");
    return {
      success: true,
      message: `Status halaman /${page} diperbarui.`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Gagal mengubah pengaturan.",
    };
  }
}

export async function setAnalysisEnabled(
  kind: AnalysisKind,
  enabled: boolean,
) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }
  if (kind !== "network" && kind !== "system" && kind !== "cloudflare") {
    return { success: false, message: "Jenis analisis tidak valid." };
  }

  try {
    await setSetting(`analysis_${kind}_enabled`, enabled ? "true" : "false");
    revalidatePath("/admin/settings");
    return {
      success: true,
      message: enabled ? "Analisis diaktifkan." : "Analisis dinonaktifkan.",
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Gagal mengubah pengaturan.",
    };
  }
}
