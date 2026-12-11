import { readFile, writeFile } from "fs/promises";
import path from "path";
import {
  RATE_LIMIT_MITIGATION_TIMEOUT,
  RATE_LIMIT_PERIOD,
} from "@/lib/settings";

const API_BASE = "https://api.cloudflare.com/client/v4";
const CACHE_TTL = 15 * 1000;
const CACHE_PATH =
  process.env.CLOUDFLARE_CACHE_PATH ||
  path.join(process.cwd(), ".cloudflare-cache.json");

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

type CfTrafficGroup = {
  count: number;
  dimensions: {
    datetimeMinute: string;
    securityAction: string;
    cacheStatus: string;
  };
};

type CfRecentGroup = {
  count: number;
  dimensions: {
    datetime: string;
    clientRequestPath: string;
    clientRequestHTTPMethodName: string;
    edgeResponseStatus: number;
    clientRequestHTTPHost: string;
  };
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

export type CloudflareTrafficPoint = {
  minute: string;
  total: number;
  mitigated: number;
  servedByCloudflare: number;
  servedByOrigin: number;
};

export type CloudflareRecentRequest = {
  datetime: string;
  method: string;
  host: string;
  path: string;
  status: number;
  count: number;
};

export type CloudflareClientIp = {
  ip: string;
  count: number;
};

export type CloudflareBlockedIp = {
  id: string;
  value: string;
  target: string;
  notes: string;
};

type CfAccessRule = {
  id: string;
  mode: string;
  notes?: string;
  configuration: { target: string; value: string };
};

type CfRateLimitRule = {
  id?: string;
  action?: string;
  expression?: string;
  description?: string;
  enabled?: boolean;
  ratelimit?: {
    characteristics?: string[];
    period?: number;
    requests_per_period?: number;
    mitigation_timeout?: number;
  };
};

type CfRateLimitRuleset = {
  id: string;
  name: string;
  phase: string;
  version: string;
  rules?: CfRateLimitRule[];
};

const RATE_LIMIT_DESCRIPTION = "KPK26 rate limiter";

function describeCloudflareError(message: string): string {
  if (
    /not authorized|unauthorized|authentication error|invalid api token|10000|9109/i.test(
      message,
    )
  ) {
    return `${message}. Periksa kredensial Cloudflare: isi CLOUDFLARE_API_EMAIL + CLOUDFLARE_GLOBAL_API_KEY, atau pakai API Token dengan izin Zone.WAF/Rate Limiting Edit.`;
  }
  return message;
}

export type CloudflareTraffic = {
  since: string;
  until: string;
  total: number;
  mitigated: number;
  servedByCloudflare: number;
  servedByOrigin: number;
  performance: { p50: number; p95: number; p99: number } | null;
  protocols: { protocol: string; count: number }[];
  topPaths: { path: string; requests: number; bytes: number }[];
  clientIps: CloudflareClientIp[];
  points: CloudflareTrafficPoint[];
  recent: CloudflareRecentRequest[];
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
  traffic: CloudflareTraffic | null;
  blockedIps: CloudflareBlockedIp[];
  rulesLoaded: boolean;
  warnings: string[];
};

function getConfig() {
  return {
    token: process.env.CLOUDFLARE_API_TOKEN ?? "",
    email: process.env.CLOUDFLARE_API_EMAIL ?? "",
    key:
      process.env.CLOUDFLARE_GLOBAL_API_KEY ??
      process.env.CLOUDFLARE_API_KEY ??
      "",
    zoneId: process.env.CLOUDFLARE_ZONE_ID ?? "",
  };
}

export function getCloudflareCredentials(): {
  auth: Record<string, string>;
  zoneId: string;
} | null {
  const { token, email, key, zoneId } = getConfig();
  const auth = authHeaders(token, email, key);
  if (!auth || !zoneId) return null;
  return { auth, zoneId };
}

function authHeaders(
  token: string,
  email: string,
  key: string,
): Record<string, string> | null {
  if (email && key) {
    return { "X-Auth-Email": email, "X-Auth-Key": key };
  }
  if (token) {
    return { Authorization: `Bearer ${token}` };
  }
  return null;
}

async function apiGet<T>(
  path: string,
  auth: Record<string, string>,
): Promise<{ data: T | null; error: string | null }> {
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      headers: auth,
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
  auth: Record<string, string>,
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
        ...auth,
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

async function cfGraphQL<T>(
  auth: Record<string, string>,
  query: string,
  variables: Record<string, unknown>,
): Promise<{ data: T | null; error: string | null }> {
  try {
    const response = await fetch(`${API_BASE}/graphql`, {
      method: "POST",
      headers: {
        ...auth,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });

    const body = (await response.json().catch(() => null)) as {
      data?: T;
      errors?: { message: string }[];
    } | null;

    if (!response.ok || body?.errors?.length) {
      return {
        data: null,
        error: body?.errors?.[0]?.message ?? `HTTP ${response.status}`,
      };
    }

    return { data: (body?.data ?? null) as T | null, error: null };
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : "Gagal mengambil data HTTP requests.",
    };
  }
}

async function getTraffic(
  auth: Record<string, string>,
  zoneId: string,
): Promise<{ data: CloudflareTraffic | null; error: string | null }> {
  const now = new Date();
  const sinceDate = new Date(now.getTime() - 60 * 60 * 1000);
  const since = sinceDate.toISOString().replace(/\.\d{3}Z$/, "Z");
  const until = now.toISOString().replace(/\.\d{3}Z$/, "Z");

  const outcomesQuery = `query($zone: String!, $since: Time!, $until: Time!) {
    viewer {
      zones(filter: { zoneTag: $zone }) {
        httpRequestsAdaptiveGroups(
          limit: 2000
          filter: { datetime_geq: $since, datetime_leq: $until }
          orderBy: [datetimeMinute_ASC]
        ) {
          count
          dimensions { datetimeMinute securityAction cacheStatus }
        }
      }
    }
  }`;

  const recentQuery = `query($zone: String!, $since: Time!, $until: Time!) {
    viewer {
      zones(filter: { zoneTag: $zone }) {
        httpRequestsAdaptiveGroups(
          limit: 20
          filter: { datetime_geq: $since, datetime_leq: $until }
          orderBy: [datetime_DESC]
        ) {
          count
          dimensions {
            datetime
            clientRequestPath
            clientRequestHTTPMethodName
            edgeResponseStatus
            clientRequestHTTPHost
          }
        }
      }
    }
  }`;

  const statsQuery = `query($zone: String!, $since: Time!, $until: Time!) {
    viewer {
      zones(filter: { zoneTag: $zone }) {
        performance: httpRequestsAdaptiveGroups(
          limit: 1
          filter: { datetime_geq: $since, datetime_leq: $until }
        ) {
          quantiles {
            originResponseDurationMsP50
            originResponseDurationMsP95
            originResponseDurationMsP99
          }
        }
        protocols: httpRequestsAdaptiveGroups(
          limit: 20
          filter: { datetime_geq: $since, datetime_leq: $until }
        ) {
          count
          dimensions { clientRequestHTTPProtocol }
        }
        topPaths: httpRequestsAdaptiveGroups(
          limit: 8
          filter: { datetime_geq: $since, datetime_leq: $until }
          orderBy: [sum_edgeResponseBytes_DESC]
        ) {
          count
          sum { edgeResponseBytes }
          dimensions { clientRequestPath }
        }
        clientIps: httpRequestsAdaptiveGroups(
          limit: 10
          filter: { datetime_geq: $since, datetime_leq: $until }
          orderBy: [count_DESC]
        ) {
          count
          dimensions { clientIP }
        }
      }
    }
  }`;

  const [outcomesResult, recentResult, statsResult] = await Promise.all([
    cfGraphQL<{
      viewer?: {
        zones?: { httpRequestsAdaptiveGroups?: CfTrafficGroup[] }[];
      };
    }>(auth, outcomesQuery, { zone: zoneId, since, until }),
    cfGraphQL<{
      viewer?: {
        zones?: { httpRequestsAdaptiveGroups?: CfRecentGroup[] }[];
      };
    }>(auth, recentQuery, { zone: zoneId, since, until }),
    cfGraphQL<{
      viewer?: {
        zones?: {
          performance?: {
            quantiles?: {
              originResponseDurationMsP50: number;
              originResponseDurationMsP95: number;
              originResponseDurationMsP99: number;
            };
          }[];
          protocols?: {
            count: number;
            dimensions: { clientRequestHTTPProtocol: string };
          }[];
          topPaths?: {
            count: number;
            sum: { edgeResponseBytes: number };
            dimensions: { clientRequestPath: string };
          }[];
          clientIps?: {
            count: number;
            dimensions: { clientIP: string };
          }[];
        }[];
      };
    }>(auth, statsQuery, { zone: zoneId, since, until }),
  ]);

  if (!outcomesResult.data) {
    return { data: null, error: outcomesResult.error };
  }

  const groups =
    outcomesResult.data.viewer?.zones?.[0]?.httpRequestsAdaptiveGroups ?? [];
  const minuteMap = new Map<string, CloudflareTrafficPoint>();
  const cloudflareCache = new Set([
    "hit",
    "revalidated",
    "stale",
    "expired",
    "updating",
  ]);

  let total = 0;
  let mitigated = 0;
  let servedByCloudflare = 0;
  let servedByOrigin = 0;

  for (const group of groups) {
    const count = group.count ?? 0;
    const minute = group.dimensions.datetimeMinute;
    if (!minute) continue;

    const point = minuteMap.get(minute) ?? {
      minute,
      total: 0,
      mitigated: 0,
      servedByCloudflare: 0,
      servedByOrigin: 0,
    };
    const action = group.dimensions.securityAction ?? "";
    const cache = group.dimensions.cacheStatus ?? "";

    point.total += count;
    total += count;

    if (action && !["unknown", "allow", ""].includes(action)) {
      point.mitigated += count;
      mitigated += count;
    } else if (cloudflareCache.has(cache)) {
      point.servedByCloudflare += count;
      servedByCloudflare += count;
    } else {
      point.servedByOrigin += count;
      servedByOrigin += count;
    }

    minuteMap.set(minute, point);
  }

  const start = new Date(sinceDate);
  start.setUTCSeconds(0, 0);
  const points: CloudflareTrafficPoint[] = [];
  for (let index = 0; index < 60; index += 1) {
    const date = new Date(start.getTime() + index * 60000);
    const key = `${date.toISOString().slice(0, 16)}:00Z`;
    points.push(
      minuteMap.get(key) ?? {
        minute: key,
        total: 0,
        mitigated: 0,
        servedByCloudflare: 0,
        servedByOrigin: 0,
      },
    );
  }

  const recent = (
    recentResult.data?.viewer?.zones?.[0]?.httpRequestsAdaptiveGroups ?? []
  ).map((group) => ({
    datetime: group.dimensions.datetime,
    method: group.dimensions.clientRequestHTTPMethodName,
    host: group.dimensions.clientRequestHTTPHost,
    path: group.dimensions.clientRequestPath,
    status: group.dimensions.edgeResponseStatus,
    count: group.count ?? 0,
  }));

  const stats = statsResult.data?.viewer?.zones?.[0];
  const quantiles = stats?.performance?.[0]?.quantiles;
  const performance = quantiles
    ? {
        p50: quantiles.originResponseDurationMsP50,
        p95: quantiles.originResponseDurationMsP95,
        p99: quantiles.originResponseDurationMsP99,
      }
    : null;
  const protocols = (stats?.protocols ?? [])
    .map((group) => ({
      protocol: group.dimensions.clientRequestHTTPProtocol || "Unknown",
      count: group.count ?? 0,
    }))
    .sort((a, b) => b.count - a.count);
  const topPaths = (stats?.topPaths ?? [])
    .map((group) => ({
      path: group.dimensions.clientRequestPath || "/",
      requests: group.count ?? 0,
      bytes: group.sum?.edgeResponseBytes ?? 0,
    }))
    .sort((a, b) => b.bytes - a.bytes);

  const clientIps = (stats?.clientIps ?? [])
    .map((group) => ({
      ip: group.dimensions.clientIP || "unknown",
      count: group.count ?? 0,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    data: {
      since,
      until,
      total,
      mitigated,
      servedByCloudflare,
      servedByOrigin,
      performance,
      protocols,
      topPaths,
      clientIps,
      points,
      recent,
    },
    error: recentResult.error,
  };
}
async function getAccessRules(
  auth: Record<string, string>,
  zoneId: string,
): Promise<{ data: CloudflareBlockedIp[] | null; error: string | null }> {
  const result = await apiGet<CfAccessRule[]>(
    `/zones/${zoneId}/firewall/access_rules/rules?per_page=100`,
    auth,
  );

  if (!result.data) {
    return { data: null, error: result.error };
  }

  return {
    data: result.data
      .filter((rule) => rule.mode === "block")
      .map((rule) => ({
        id: rule.id,
        value: rule.configuration.value,
        target: rule.configuration.target,
        notes: rule.notes ?? "",
      })),
    error: null,
  };
}

async function fetchRateLimitRuleset(
  auth: Record<string, string>,
  zoneId: string,
): Promise<{ data: CfRateLimitRuleset | null; error: string | null }> {
  try {
    const response = await fetch(
      `${API_BASE}/zones/${zoneId}/rulesets/phases/http_ratelimit/entrypoint`,
      {
        headers: auth,
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      },
    );

    if (response.status === 404) {
      return { data: null, error: null };
    }

    const body = (await response.json().catch(() => null)) as
      | CfApiResponse<CfRateLimitRuleset>
      | null;

    if (!response.ok || !body?.success) {
      return {
        data: null,
        error: describeCloudflareError(
          body?.errors?.[0]?.message ?? `HTTP ${response.status}`,
        ),
      };
    }

    return { data: body.result, error: null };
  } catch (error) {
    return {
      data: null,
      error:
        error instanceof Error
          ? error.message
          : "Gagal mengambil rate limit ruleset.",
    };
  }
}

async function putRateLimitRules(
  auth: Record<string, string>,
  zoneId: string,
  rules: CfRateLimitRule[],
): Promise<{ success: boolean; message: string }> {
  try {
    const response = await fetch(
      `${API_BASE}/zones/${zoneId}/rulesets/phases/http_ratelimit/entrypoint`,
      {
        method: "PUT",
        headers: {
          ...auth,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ rules }),
        cache: "no-store",
        signal: AbortSignal.timeout(15000),
      },
    );

    const body = (await response.json().catch(() => null)) as
      | CfApiResponse<CfRateLimitRuleset>
      | null;

    if (!response.ok || !body?.success) {
      return {
        success: false,
        message: describeCloudflareError(
          body?.errors?.[0]?.message ?? `HTTP ${response.status}`,
        ),
      };
    }

    return { success: true, message: "Rate limiter diperbarui di Cloudflare." };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Gagal memperbarui rate limiter.",
    };
  }
}

function buildRateLimitExpression(paths: string[]): string {
  const valid = paths
    .map((value) => value.trim())
    .filter((value) => value.startsWith("/"));

  if (valid.length === 0) return '(http.request.uri.path ne "")';

  return `(${valid
    .map((value) => `http.request.uri.path eq ${JSON.stringify(value)}`)
    .join(" or ")})`;
}

export async function applyCloudflareRateLimit(
  paths: string[],
  threshold: number,
): Promise<{ success: boolean; message: string }> {
  const credentials = getCloudflareCredentials();
  if (!credentials) {
    return { success: false, message: "Cloudflare belum dikonfigurasi." };
  }

  const existing = await fetchRateLimitRuleset(
    credentials.auth,
    credentials.zoneId,
  );
  if (existing.error) {
    return { success: false, message: existing.error };
  }

  const others = (existing.data?.rules ?? []).filter(
    (rule) => rule.description !== RATE_LIMIT_DESCRIPTION,
  );

  const rule: CfRateLimitRule = {
    action: "block",
    expression: buildRateLimitExpression(paths),
    description: RATE_LIMIT_DESCRIPTION,
    enabled: true,
    ratelimit: {
      characteristics: ["cf.colo.id", "ip.src"],
      period: RATE_LIMIT_PERIOD,
      requests_per_period: threshold,
      mitigation_timeout: RATE_LIMIT_MITIGATION_TIMEOUT,
    },
  };

  return putRateLimitRules(credentials.auth, credentials.zoneId, [
    ...others,
    rule,
  ]);
}

export async function disableCloudflareRateLimit(): Promise<{
  success: boolean;
  message: string;
}> {
  const credentials = getCloudflareCredentials();
  if (!credentials) {
    return { success: false, message: "Cloudflare belum dikonfigurasi." };
  }

  const existing = await fetchRateLimitRuleset(
    credentials.auth,
    credentials.zoneId,
  );
  if (existing.error) {
    return { success: false, message: existing.error };
  }

  const others = (existing.data?.rules ?? []).filter(
    (rule) => rule.description !== RATE_LIMIT_DESCRIPTION,
  );

  return putRateLimitRules(credentials.auth, credentials.zoneId, others);
}

async function fetchOverview(): Promise<CloudflareOverview> {
  const fetchedAt = new Date().toISOString();
  const { token, email, key, zoneId } = getConfig();
  const auth = authHeaders(token, email, key);

  if (!auth || !zoneId) {
    return {
      configured: false,
      fetchedAt,
      error: null,
      zone: null,
      analytics: null,
      traffic: null,
      blockedIps: [],
      rulesLoaded: false,
      warnings: [],
    };
  }

  const zoneResult = await apiGet<CfZone>(`/zones/${zoneId}`, auth);
  if (!zoneResult.data) {
    return {
      configured: true,
      fetchedAt,
      error: zoneResult.error ?? "Gagal mengambil data zona Cloudflare.",
      zone: null,
      analytics: null,
      traffic: null,
      blockedIps: [],
      rulesLoaded: false,
      warnings: [],
    };
  }

  const zone = zoneResult.data;
  const [analyticsResult, trafficResult, rulesResult] = await Promise.all([
    getAnalytics(auth, zoneId),
    getTraffic(auth, zoneId),
    getAccessRules(auth, zoneId),
  ]);
  const warnings: string[] = [];

  if (analyticsResult.error) {
    warnings.push(`Analytics: ${analyticsResult.error}`);
  }
  if (trafficResult.error) {
    warnings.push(`HTTP requests: ${trafficResult.error}`);
  }
  if (rulesResult.error) {
    warnings.push(`IP access rules: ${rulesResult.error}`);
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
    traffic: trafficResult.data,
    blockedIps: rulesResult.data ?? [],
    rulesLoaded: rulesResult.data !== null,
    warnings,
  };
}

let cache: { at: number; data: CloudflareOverview } | null = null;
let cacheLoaded = false;

async function loadCloudflareCache(force = false): Promise<void> {
  if (cacheLoaded && !force) return;
  cacheLoaded = true;

  try {
    const raw = await readFile(CACHE_PATH, "utf8");
    const parsed = JSON.parse(raw) as {
      at?: number;
      data?: CloudflareOverview;
    } | null;
    if (parsed?.data && typeof parsed.at === "number") {
      if (!Array.isArray(parsed.data.blockedIps)) {
        cache = null;
        return;
      }
      cache = {
        at: parsed.at,
        data: {
          ...parsed.data,
          rulesLoaded: parsed.data.rulesLoaded === true,
        },
      };
    }
  } catch {
    // belum ada cache
  }
}

async function persistCloudflareCache(): Promise<void> {
  if (!cache) return;
  try {
    await writeFile(CACHE_PATH, JSON.stringify(cache), "utf8");
  } catch {
    // cache file tidak wajib; abaikan jika FS read-only
  }
}

async function ensureBlockedIps(): Promise<void> {
  if (!cache || cache.data.rulesLoaded || !cache.data.configured) return;

  const credentials = getCloudflareCredentials();
  if (!credentials) return;

  const result = await getAccessRules(credentials.auth, credentials.zoneId);
  if (!result.data) return;

  cache = {
    at: cache.at,
    data: {
      ...cache.data,
      blockedIps: result.data,
      rulesLoaded: true,
    },
  };
  await persistCloudflareCache();
}

export async function markIpBlockedInCache(
  rule: CloudflareBlockedIp,
): Promise<void> {
  await loadCloudflareCache();
  if (!cache) return;

  cache = {
    at: cache.at,
    data: {
      ...cache.data,
      blockedIps: [
        ...cache.data.blockedIps.filter((item) => item.value !== rule.value),
        rule,
      ],
      rulesLoaded: true,
    },
  };
  await persistCloudflareCache();
}

export async function markIpUnblockedInCache(ip: string): Promise<void> {
  await loadCloudflareCache();
  if (!cache) return;

  cache = {
    at: cache.at,
    data: {
      ...cache.data,
      blockedIps: cache.data.blockedIps.filter((item) => item.value !== ip),
      rulesLoaded: true,
    },
  };
  await persistCloudflareCache();
}

export async function getCloudflareOverview(): Promise<CloudflareOverview> {
  await loadCloudflareCache();

  if (cache && Date.now() - cache.at < CACHE_TTL) {
    await ensureBlockedIps();
    if (cache) return cache.data;
  }

  const data = await fetchOverview();
  cache = { at: Date.now(), data };
  await persistCloudflareCache();
  return data;
}

export async function getCloudflarePanelData(
  enabled: boolean,
): Promise<CloudflareOverview> {
  await loadCloudflareCache(true);

  if (enabled) {
    return getCloudflareOverview();
  }

  await ensureBlockedIps();

  if (cache) {
    return cache.data;
  }

  const data = await fetchOverview();
  cache = { at: Date.now(), data };
  await persistCloudflareCache();
  return data;
}
