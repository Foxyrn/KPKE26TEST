"use server";

import { isIP } from "net";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/admin-session";
import {
  getCloudflareCredentials,
  markIpBlockedInCache,
  markIpUnblockedInCache,
  type CloudflareBlockedIp,
} from "@/lib/cloudflare";

const API_BASE = "https://api.cloudflare.com/client/v4";

type CfRule = {
  id: string;
  mode: string;
  configuration: { target: string; value: string };
  notes?: string;
};

type CfListResponse = {
  success: boolean;
  result?: CfRule[];
  result_info?: { total_pages?: number };
  errors?: { message: string }[];
};

function accessRulesUrl(zoneId: string): string {
  return `${API_BASE}/zones/${zoneId}/firewall/access_rules/rules`;
}

async function findBlockRules(
  auth: Record<string, string>,
  zoneId: string,
  ip: string,
): Promise<{ rules: CfRule[]; error: string | null }> {
  const rules: CfRule[] = [];
  let page = 1;

  for (;;) {
    try {
      const response = await fetch(
        `${accessRulesUrl(zoneId)}?per_page=100&page=${page}`,
        {
          headers: auth,
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        },
      );
      const body = (await response.json().catch(() => null)) as
        | CfListResponse
        | null;

      if (!response.ok || !body?.success) {
        return {
          rules: [],
          error: body?.errors?.[0]?.message ?? `HTTP ${response.status}`,
        };
      }

      const pageRules = body.result ?? [];
      rules.push(
        ...pageRules.filter(
          (rule) =>
            rule.mode === "block" && rule.configuration?.value === ip,
        ),
      );

      const totalPages = body.result_info?.total_pages ?? 1;
      if (page >= totalPages || pageRules.length === 0) break;
      page += 1;
    } catch (error) {
      return {
        rules: [],
        error:
          error instanceof Error
            ? error.message
            : "Gagal mengambil aturan blokir.",
      };
    }
  }

  return { rules, error: null };
}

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
    const response = await fetch(accessRulesUrl(credentials.zoneId), {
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
    });

    const body = (await response.json().catch(() => null)) as {
      success: boolean;
      result?: CfRule;
      errors?: { message: string }[];
    } | null;

    if (!response.ok || !body?.success) {
      const message =
        body?.errors?.[0]?.message ?? `HTTP ${response.status}`;
      if (/duplicate|already exists|sudah ada/i.test(message)) {
        const existing = await findBlockRules(
          credentials.auth,
          credentials.zoneId,
          value,
        );
        const rule = existing.rules[0];
        if (rule) {
          await markIpBlockedInCache({
            id: rule.id,
            value,
            target: rule.configuration.target,
            notes: rule.notes ?? "",
          });
        }
        return { success: true, message: `IP ${value} sudah diblokir.` };
      }
      return { success: false, message };
    }

    if (body.result) {
      const blocked: CloudflareBlockedIp = {
        id: body.result.id,
        value,
        target: body.result.configuration?.target ?? "ip",
        notes: body.result.notes ?? "Blocked from KPK26 admin panel",
      };
      await markIpBlockedInCache(blocked);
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

export async function unblockCloudflareIp(ip: string) {
  if (!(await getAdminSession())) {
    return { success: false, message: "Sesi admin tidak valid." };
  }

  const value = String(ip ?? "").trim();
  if (!isIP(value)) {
    return { success: false, message: "Format IP tidak valid." };
  }

  const credentials = getCloudflareCredentials();
  if (!credentials) {
    return { success: false, message: "Cloudflare belum dikonfigurasi." };
  }

  const { rules, error } = await findBlockRules(
    credentials.auth,
    credentials.zoneId,
    value,
  );
  if (error) {
    return { success: false, message: error };
  }

  if (rules.length === 0) {
    await markIpUnblockedInCache(value);
    return { success: true, message: `IP ${value} tidak sedang diblokir.` };
  }

  try {
    for (const rule of rules) {
      const response = await fetch(
        `${accessRulesUrl(credentials.zoneId)}/${rule.id}`,
        {
          method: "DELETE",
          headers: credentials.auth,
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        },
      );
      const body = (await response.json().catch(() => null)) as {
        success: boolean;
        errors?: { message: string }[];
      } | null;

      if (!response.ok || !body?.success) {
        return {
          success: false,
          message:
            body?.errors?.[0]?.message ?? `HTTP ${response.status}`,
        };
      }
    }

    await markIpUnblockedInCache(value);
    revalidatePath("/admin/settings");
    return {
      success: true,
      message: `Blokir IP ${value} dibuka di Cloudflare.`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Gagal membuka blokir IP.",
    };
  }
}
