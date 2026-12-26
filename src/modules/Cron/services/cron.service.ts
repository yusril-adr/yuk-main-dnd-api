import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CRON_JOBS } from '../constants/cron.constant';
import type { ICronJob } from '../types/cron-job.type';

@Injectable()
export class CronService {
  constructor(@Inject(CRON_JOBS) private readonly jobs: ICronJob[]) {}

  async runCron(key: string): Promise<void> {
    const job = this.jobs.find((item) => item.config.key === key);
    if (!job) {
      throw new NotFoundException('Cron job not found');
    }
    await job.run();
  }
}
