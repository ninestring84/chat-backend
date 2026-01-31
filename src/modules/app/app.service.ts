import { Injectable } from '@nestjs/common';
import { exec } from 'node:child_process';
import * as os from 'node:os';
import { monitorEventLoopDelay } from 'node:perf_hooks';

import { DatabaseService } from '../database/database.service';
import { LogHealthCheckReply } from './dtos/app.reply';

@Injectable()
export class AppService {
  constructor(private readonly database: DatabaseService) {
    const eventLoopMonitor = monitorEventLoopDelay({ resolution: 10 });
    eventLoopMonitor.enable();

    const observer = new PerformanceObserver((items) => {
      const measurements = items.getEntries();
      measurements.forEach((measurement) => {
        // Each measurement will be logged here. In production, you'd send this
        // to a monitoring service to keep track of performance over time
        console.log(`${measurement.name}: ${measurement.duration}ms`);
        console.log('Event Loop Lag (ms):', eventLoopMonitor.mean / 1e6);
      });
    });

    observer.observe({ entryTypes: ['measure'] });
  }

  #getCpuUsage(): { totalTime: number; totalIdle: number } {
    const cpus = os.cpus();
    let totalTime = 0;
    let totalIdle = 0;

    for (const cpu of cpus) {
      for (const type in cpu.times) {
        totalTime += cpu.times[type as keyof typeof cpu.times];
        if (type === 'idle') {
          totalIdle += cpu.times[type];
        }
      }
    }

    return { totalTime, totalIdle };
  }

  #getMemoryUsage(): {
    osTotalMem: string;
    osFreeMem: string;
    residentSetSize: string;
    heapTotal: string;
    heapUsed: string;
    external: string;
  } {
    const processMemoryUsage = process.memoryUsage();

    return {
      osTotalMem: `${Math.round(os.totalmem() / 1024 / 1024)} MB`,
      osFreeMem: `${Math.round(os.freemem() / 1024 / 1024)} MB`,
      residentSetSize: `${Math.round(processMemoryUsage.rss / 1024 / 1024)} MB`,
      heapTotal: `${Math.round(processMemoryUsage.heapTotal / 1024 / 1024)} MB`,
      heapUsed: `${Math.round(processMemoryUsage.heapUsed / 1024 / 1024)} MB`,
      external: `${Math.round(processMemoryUsage.external / 1024 / 1024)} MB`,
    };
  }

  async healthCheck(): Promise<boolean> {
    performance.mark('db-query-start');

    await this.database.$queryRaw`SELECT 1;`;

    performance.mark('db-query-end');
    performance.measure('db-query', 'db-query-start', 'db-query-end');

    return true;
  }

  logHealthCheck(): LogHealthCheckReply {
    const cpuUsage = this.#getCpuUsage();
    const memoryUsage = this.#getMemoryUsage();

    exec('df -h /', (_, stdout) => {
      const lines = stdout?.trim().split('\n');
      const diskInfo = lines?.at(1)?.split(/\s+/);

      console.log({
        CPU: `${Math.round((1 - cpuUsage.totalIdle / cpuUsage.totalTime) * 100)} %`,
        memory: ':::::::::::::::::::',
        ...memoryUsage,
        disk: ':::::::::::::::::::',
        spaceTotal: diskInfo?.at(1),
        spaceUsed: diskInfo?.at(2),
        spaceAvailable: diskInfo?.at(3),
        spaceUsage: diskInfo?.at(4),
      });
    });

    return {
      cpu: `${Math.round((1 - cpuUsage.totalIdle / cpuUsage.totalTime) * 100)} %`,
      ...memoryUsage,
    };
  }
}
