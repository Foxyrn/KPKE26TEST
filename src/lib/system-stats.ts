import os from "os";
import { statfs } from "fs/promises";

export type SystemStats = {
  cpuCores: number;
  load1: number;
  load5: number;
  load15: number;
  cpuPercent: number;
  memTotal: number;
  memUsed: number;
  memPercent: number;
  diskTotal: number;
  diskUsed: number;
  diskPercent: number;
  uptime: number;
};

export async function getSystemStats(): Promise<SystemStats | null> {
  try {
    const cpuCores = os.cpus().length || 1;
    const [load1, load5, load15] = os.loadavg();
    const memTotal = os.totalmem();
    const memFree = os.freemem();
    const memUsed = memTotal - memFree;

    const disk = await statfs("/");
    const diskTotal = disk.blocks * disk.bsize;
    const diskFree = disk.bavail * disk.bsize;
    const diskUsed = diskTotal - diskFree;

    return {
      cpuCores,
      load1,
      load5,
      load15,
      cpuPercent: Math.min(100, (load1 / cpuCores) * 100),
      memTotal,
      memUsed,
      memPercent: memTotal > 0 ? (memUsed / memTotal) * 100 : 0,
      diskTotal,
      diskUsed,
      diskPercent: diskTotal > 0 ? (diskUsed / diskTotal) * 100 : 0,
      uptime: os.uptime(),
    };
  } catch {
    return null;
  }
}
