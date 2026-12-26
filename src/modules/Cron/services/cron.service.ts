import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CRON_JOBS } from '../constants/cron.constant';
import type { ICronJob, TCronJobInfo } from '../types/cron-job.type';

@Injectable()
export class CronService {
  constructor(
    private readonly schedulerRegistry: SchedulerRegistry,
    @Inject(CRON_JOBS) private readonly jobs: ICronJob[],
  ) {}

  listCrons(): TCronJobInfo[] {
    return this.jobs.map((job) => ({
      ...job.config,
      nextRunAt: this.getNextRunAt(job.config.key),
    }));
  }

  async runCron(key: string): Promise<void> {
    const job = this.jobs.find((item) => item.config.key === key);
    if (!job) {
      throw new NotFoundException('Cron job not found');
    }
    await job.run();
  }

  private getNextRunAt(key: string): string | null {
    try {
      return this.schedulerRegistry.getCronJob(key).nextDate().toISO();
    } catch {
      return null;
    }
  }
}
