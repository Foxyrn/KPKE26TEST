const API_BASE = "https://api.cloudflare.com/client/v4";
const CACHE_TTL = 5 * 60 * 1000;

type CfApiResponse<T> = {
  success: boolean;
  result: T;
  errors?: { message: string }[];
};

type CfZone = {
  id: string;
  name: string;
  status: string;
  paused: boolean;
  development_mode: number;
  name_servers: string[];
  permissions?: string[];
  account: { id: string; name: string };
  plan: { name: string };
  created_on: string;
  activated_on: string;
  modified_on: string;
};

type CfSetting = { id: string; value: unknown };

type CfDnsRecord = {
  id: string;
  type: string;
  name: string;
  content: string;
  proxied: boolean;
  ttl: number;
};

type CfAnalyticsGroup = {
  dimensions: { date: string };
  sum: {
    requests: number;
    bytes: number;
    threats: number;
    cachedRequests: number;
    pageViews: number;
  };
  uniq: { uniques: number };
};

export type CloudflareAnalytics = {
  date: string;
  requests: number;
  bytes: number;
  threats: number;
  cachedRequests: number;
  pageViews: number;
  uniques: number;
};

export type CloudflareDnsRecord = {
  type: string;
  name: string;
  content: string;
  proxied: boolean;
  ttl: number;
};

export type CloudflareSettings = {
  ssl: string | null;
  alwaysUseHttps: string | null;
  developmentMode: string | null;
  securityLevel: string | null;
  http3: string | null;
  brotli: string | null;
  minTls: string | null;
};

export type CloudflareOverview = {
  configured: boolean;
  fetchedAt: string;
  error: string | null;
  zone: {
    id: string;
    name: string;
    status: string;
    paused: boolean;
    plan: string;
    nameservers: string[];
    accountId: string;
    accountName: string;
    permissions: string[];
    developmentMode: number;
    createdOn: string;
    activatedOn: string;
    modifiedOn: string;
  } | null;
  analytics: CloudflareAnalytics | null;
  dns: CloudflareDnsRecord[] | null;
  settings: CloudflareSettings | null;
  warnings: string[];
};

function getConfig() {
  return {
    token: process.env.CLOUDFLARE_API_TOKEN ?? "",
    zoneId: process.env.CLOUDFLARE_ZONE_ID ?? "",
  };
}

async function apiGet<T>(
  path: string,
  token: string,
): Promise<{ data: T | null; error: string | null }> {
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    const body = (await response.json().catch(() => null)) as
      | CfApiResponse<T>
      | null;

    if (!response.ok || !body?.success) {
      return {
        data: null,
        error: body?.errors?.[0]?.message ?? `HTTP ${response.status}`,
      };
    }

    return { data: body.result, error: null };
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : "Gagal terhubung ke Cloudflare.",
    };
  }
}

async function getAnalytics(
  token: string,
  zoneId: string,
): Promise<{ data: CloudflareAnalytics | null; error: string | null }> {
  const now = new Date();
  const since = new Date(now.getTime() - 2 * 86400000)
    .toISOString()
    .slice(0, 10);
  const until = now.toISOString().slice(0, 10);

  const query = `query($zone: String!, $since: Date!, $until: Date!) {
    viewer {
      zones(filter: { zoneTag: $zone }) {
        httpRequests1dGroups(
          limit: 2
          filter: { date_geq: $since, date_leq: $until }
          orderBy: [date_DESC]
        ) {
          dimensions { date }
          sum { requests bytes threats cachedRequests pageViews }
          uniq { uniques }
        }
      }
    }
  }`;

  try {
    const response = await fetch(`${API_BASE}/graphql`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query,
        variables: { zone: zoneId, since, until },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    const body = (await response.json().catch(() => null)) as {
      data?: {
        viewer?: {
          zones?: { httpRequests1dGroups?: CfAnalyticsGroup[] }[];
        };
      };
      errors?: { message: string }[];
    } | null;

    if (!response.ok || body?.errors?.length) {
      return {
        data: null,
        error: body?.errors?.[0]?.message ?? `HTTP ${response.status}`,
      };
    }

    const group = body?.data?.viewer?.zones?.[0]?.httpRequests1dGroups?.[0];
    if (!group) {
      return { data: null, error: "Belum ada data analytics." };
    }

    return {
      data: {
        date: group.dimensions.date,
        requests: group.sum.requests ?? 0,
        bytes: group.sum.bytes ?? 0,
        threats: group.sum.threats ?? 0,
        cachedRequests: group.sum.cachedRequests ?? 0,
        pageViews: group.sum.pageViews ?? 0,
        uniques: group.uniq.uniques ?? 0,
      },
      error: null,
    };
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : "Gagal mengambil analytics.",
    };
  }
}

function mapSettings(
  items: CfSetting[] | null,
): CloudflareSettings | null {
  if (!items) return null;

  const value = (id: string): string | null => {
    const item = items.find((entry) => entry.id === id);
    return item && item.value !== null && item.value !== undefined
      ? String(item.value)
      : null;
  };

  return {
    ssl: value("ssl"),
    alwaysUseHttps: value("always_use_https"),
    developmentMode: value("development_mode"),
    securityLevel: value("security_level"),
    http3: value("http3"),
    brotli: value("brotli"),
    minTls: value("min_tls_version"),
  };
}

async function fetchOverview(): Promise<CloudflareOverview> {
  const fetchedAt = new Date().toISOString();
  const { token, zoneId } = getConfig();

  if (!token || !zoneId) {
    return {
      configured: false,
      fetchedAt,
      error: null,
      zone: null,
      analytics: null,
      dns: null,
      settings: null,
      warnings: [],
    };
  }

  const zoneResult = await apiGet<CfZone>(`/zones/${zoneId}`, token);
  if (!zoneResult.data) {
    return {
      configured: true,
      fetchedAt,
      error: zoneResult.error ?? "Gagal mengambil data zona Cloudflare.",
      zone: null,
      analytics: null,
      dns: null,
      settings: null,
      warnings: [],
    };
  }

  const zone = zoneResult.data;
  const [settingsResult, dnsResult, analyticsResult] = await Promise.all([
    apiGet<CfSetting[]>(`/zones/${zoneId}/settings`, token),
    apiGet<CfDnsRecord[]>(`/zones/${zoneId}/dns_records?per_page=100`, token),
    getAnalytics(token, zoneId),
  ]);

  const warnings: string[] = [];
  const settings = mapSettings(settingsResult.data);
  const dns = dnsResult.data
    ? dnsResult.data.map((record) => ({
        type: record.type,
        name: record.name,
        content: record.content,
        proxied: Boolean(record.proxied),
        ttl: record.ttl,
      }))
    : null;

  if (!settings) {
    warnings.push(
      `Pengaturan SSL/DNS tidak tersedia: ${settingsResult.error}. Tambahkan izin "Zone Settings:Read" pada token.`,
    );
  }
  if (!dns) {
    warnings.push(
      `DNS records tidak tersedia: ${dnsResult.error}. Tambahkan izin "DNS:Read" pada token.`,
    );
  }
  if (analyticsResult.error) {
    warnings.push(`Analytics: ${analyticsResult.error}`);
  }

  return {
    configured: true,
    fetchedAt,
    error: null,
    zone: {
      id: zone.id,
      name: zone.name,
      status: zone.status,
      paused: Boolean(zone.paused),
      plan: zone.plan?.name ?? "-",
      nameservers: zone.name_servers ?? [],
      accountId: zone.account?.id ?? "",
      accountName: zone.account?.name ?? "-",
      permissions: zone.permissions ?? [],
      developmentMode: zone.development_mode ?? 0,
      createdOn: zone.created_on,
      activatedOn: zone.activated_on,
      modifiedOn: zone.modified_on,
    },
    analytics: analyticsResult.data,
    dns,
    settings,
    warnings,
  };
}

let cache: { at: number; data: CloudflareOverview } | null = null;

export async function getCloudflareOverview(): Promise<CloudflareOverview> {
  if (cache && Date.now() - cache.at < CACHE_TTL) {
    return cache.data;
  }

  const data = await fetchOverview();
  cache = { at: Date.now(), data };
  return data;
}
