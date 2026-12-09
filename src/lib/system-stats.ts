import os from "os";
import { statfs } from "fs/promises";

type CpuTimes = {
  user: number;
  nice: number;
  sys: number;
  idle: number;
  irq: number;
};

export type SystemStats = {
  cpuCores: number;
  cpuUsage: number;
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

function totalCpu(times: CpuTimes): number {
  return times.user + times.nice + times.sys + times.idle + times.irq;
}

async function sampleCpuUsage(): Promise<number> {
  const start = os.cpus().map((cpu) => cpu.times);
  await new Promise((resolve) => setTimeout(resolve, 200));
  const end = os.cpus().map((cpu) => cpu.times);

  let idleDiff = 0;
  let totalDiff = 0;

  for (let index = 0; index < start.length; index += 1) {
    idleDiff += end[index].idle - start[index].idle;
    totalDiff += totalCpu(end[index]) - totalCpu(start[index]);
  }

  return totalDiff > 0 ? ((totalDiff - idleDiff) / totalDiff) * 100 : 0;
}

export async function getSystemStats(): Promise<SystemStats | null> {
  try {
    const cpuCores = os.cpus().length || 1;
    const [load1, load5, load15] = os.loadavg();
    const memTotal = os.totalmem();
    const memFree = os.freemem();
    const memUsed = memTotal - memFree;

    const [cpuUsage, disk] = await Promise.all([
      sampleCpuUsage(),
      statfs("/"),
    ]);

    const diskTotal = disk.blocks * disk.bsize;
    const diskFree = disk.bavail * disk.bsize;
    const diskUsed = diskTotal - diskFree;

    return {
      cpuCores,
      cpuUsage,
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
