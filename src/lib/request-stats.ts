import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);
const LOG_PATH = process.env.NGINX_ACCESS_LOG || "/var/log/nginx/access.log";
const MAX_LINES = 50_000;

export type RequestHour = { key: string; label: string; count: number };
export type RequestPath = { path: string; count: number };

export type RequestStats = {
  total: number;
  ok: number;
  clientError: number;
  serverError: number;
  uniqueIps: number;
  byHour: RequestHour[];
  topPaths: RequestPath[];
  truncated: boolean;
};

export async function getRequestStats(): Promise<RequestStats | null> {
  try {
    const { stdout } = await execFileAsync(
      "tail",
      ["-n", String(MAX_LINES), LOG_PATH],
      { maxBuffer: 20 * 1024 * 1024 },
    );

    const lines = stdout.split("\n").filter(Boolean);
    const byHourMap = new Map<string, RequestHour>();
    const pathMap = new Map<string, number>();
    const ips = new Set<string>();

    let total = 0;
    let ok = 0;
    let clientError = 0;
    let serverError = 0;

    for (const line of lines) {
      const match = line.match(
        /^(\S+) \S+ \S+ \[([^\]]+)\] "(\S+) (\S+)[^"]*" (\d{3})/,
      );
      if (!match) continue;

      const [, ip, date, , path, statusString] = match;
      const status = Number(statusString);

      total += 1;
      ips.add(ip);
      if (status >= 500) {
        serverError += 1;
      } else if (status >= 400) {
        clientError += 1;
      } else {
        ok += 1;
      }

      const hour = date.slice(12, 14);
      const day = date.slice(0, 11);
      const key = `${day} ${hour}`;
      const existing = byHourMap.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        byHourMap.set(key, { key, label: `${hour}:00`, count: 1 });
      }

      if (!path.startsWith("/_next") && !path.includes(".")) {
        const clean = path.split("?")[0];
        pathMap.set(clean, (pathMap.get(clean) ?? 0) + 1);
      }
    }

    const byHour = [...byHourMap.values()].slice(-12);
    const topPaths = [...pathMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([path, count]) => ({ path, count }));

    return {
      total,
      ok,
      clientError,
      serverError,
      uniqueIps: ips.size,
      byHour,
      topPaths,
      truncated: lines.length >= MAX_LINES,
    };
  } catch {
    return null;
  }
}
