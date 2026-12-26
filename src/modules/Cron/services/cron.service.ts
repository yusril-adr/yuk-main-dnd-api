import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { SchedulerRegistry } from '@nestjs/schedule';
import { RefreshTokenService } from '@modules/Auth/services/refresh-token.service';
import { CronKeyEnum } from '../enums/cron-key.enum';

export type TCronJobDefinition = {
  key: CronKeyEnum;
  name: string;
  description: string;
  cronExpression: string;
  timeZone: string;
  run: () => Promise<void>;
};

export type TCronJobInfo = Omit<TCronJobDefinition, 'run'> & {
  nextRunAt: string | null;
};

@Injectable()
export class CronService {
  private readonly logger = new Logger(CronService.name);
  private readonly jobs: TCronJobDefinition[];

  constructor(
    private readonly schedulerRegistry: SchedulerRegistry,
    private readonly refreshTokenService: RefreshTokenService,
  ) {
    // Register new cron jobs here; the key must match the @Cron name.
    this.jobs = [
      {
        key: CronKeyEnum.CLEANUP_EXPIRED_REFRESH_TOKENS,
        name: 'Cleanup expired refresh tokens',
        description:
          'Delete expired refresh tokens. Revoked but unexpired tokens are kept.',
        cronExpression: '0 3 * * *',
        timeZone: 'Asia/Jakarta',
        run: () => this.cleanupExpiredRefreshTokens(),
      },
    ];
  }

  list(): TCronJobInfo[] {
    return this.jobs.map((job) => ({
      key: job.key,
      name: job.name,
      description: job.description,
      cronExpression: job.cronExpression,
      timeZone: job.timeZone,
      nextRunAt: this.getNextRunAt(job.key),
    }));
  }

  async run(key: string): Promise<void> {
    const job = this.jobs.find((item) => item.key === key);
    if (!job) {
      throw new NotFoundException('Cron job not found');
    }
    await job.run();
  }

  private async cleanupExpiredRefreshTokens(): Promise<void> {
    const deletedCount = await this.refreshTokenService.deleteExpired();
    this.logger.log(
      `Cleanup expired refresh tokens successfully: ${deletedCount} deleted`,
    );
  }

  private getNextRunAt(key: CronKeyEnum): string | null {
    try {
      return this.schedulerRegistry.getCronJob(key).nextDate().toISO();
    } catch {
      return null;
    }
  }
}
