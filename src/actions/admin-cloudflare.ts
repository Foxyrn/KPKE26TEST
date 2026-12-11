"use server";

import { isIP } from "net";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-session";
import { getCloudflareCredentials } from "@/lib/cloudflare";

export async function blockCloudflareIp(ip: string) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  const value = String(ip ?? "").trim();
  const ipVersion = isIP(value);
  if (!ipVersion) {
    return { success: false, message: "Format IP tidak valid." };
  }

  const credentials = getCloudflareCredentials();
  if (!credentials) {
    return { success: false, message: "Cloudflare belum dikonfigurasi." };
  }

  try {
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/zones/${credentials.zoneId}/firewall/access_rules/rules`,
      {
        method: "POST",
        headers: {
          ...credentials.auth,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          mode: "block",
          configuration: {
            target: ipVersion === 6 ? "ip6" : "ip",
            value,
          },
          notes: "Blocked from KPK26 admin panel",
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      },
    );

    const body = (await response.json().catch(() => null)) as {
      success: boolean;
      errors?: { message: string }[];
    } | null;

    if (!response.ok || !body?.success) {
      const message =
        body?.errors?.[0]?.message ?? `HTTP ${response.status}`;
      if (/duplicate|already exists|sudah ada/i.test(message)) {
        return { success: true, message: `IP ${value} sudah diblokir.` };
      }
      return { success: false, message };
    }

    revalidatePath("/admin/settings");
    return { success: true, message: `IP ${value} diblokir di Cloudflare.` };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Gagal memblokir IP.",
    };
  }
}
