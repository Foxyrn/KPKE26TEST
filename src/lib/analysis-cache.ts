import { readFile, writeFile } from "fs/promises";
import path from "path";
import type { RequestStats } from "@/lib/request-stats";
import type { SystemStats } from "@/lib/system-stats";

export type CachedAnalysis<T> = {
  data: T;
  at: string;
};

type CacheFile = {
  network: CachedAnalysis<RequestStats> | null;
  system: CachedAnalysis<SystemStats> | null;
};

const CACHE_PATH =
  process.env.ANALYSIS_CACHE_PATH ||
  path.join(process.cwd(), ".analysis-cache.json");

let networkCache: CachedAnalysis<RequestStats> | null = null;
let systemCache: CachedAnalysis<SystemStats> | null = null;
let loaded = false;

async function persist(): Promise<void> {
  try {
    const payload: CacheFile = { network: networkCache, system: systemCache };
    await writeFile(CACHE_PATH, JSON.stringify(payload), "utf8");
  } catch {
    // cache file tidak wajib; abaikan jika FS read-only
  }
}

export async function loadAnalysisCache(): Promise<void> {
  if (loaded) return;
  loaded = true;

  try {
    const raw = await readFile(CACHE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<CacheFile>;
    if (parsed.network) networkCache = parsed.network;
    if (parsed.system) systemCache = parsed.system;
  } catch {
    // belum ada cache
  }
}

export function getNetworkCache(): CachedAnalysis<RequestStats> | null {
  return networkCache;
}

export function getSystemCache(): CachedAnalysis<SystemStats> | null {
  return systemCache;
}

export async function setNetworkCache(data: RequestStats): Promise<void> {
  networkCache = { data, at: new Date().toISOString() };
  await persist();
}

export async function setSystemCache(data: SystemStats): Promise<void> {
  systemCache = { data, at: new Date().toISOString() };
  await persist();
}
