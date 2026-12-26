import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { RefreshTokenService } from '@modules/Auth/services/refresh-token.service';
import type { ICronJob } from '../../types/cron-job.type';
import { REFRESH_TOKEN_CLEANUP_CRON_CONFIG } from './refresh-token-cleanup.config';

@Injectable()
export class RefreshTokenCleanupScheduler implements ICronJob {
  private readonly logger = new Logger(RefreshTokenCleanupScheduler.name);

  readonly config = REFRESH_TOKEN_CLEANUP_CRON_CONFIG;

  constructor(private readonly refreshTokenService: RefreshTokenService) {}

  @Cron(REFRESH_TOKEN_CLEANUP_CRON_CONFIG.cronExpression, {
    name: REFRESH_TOKEN_CLEANUP_CRON_CONFIG.key,
    timeZone: REFRESH_TOKEN_CLEANUP_CRON_CONFIG.timeZone,
  })
  async handleCron(): Promise<void> {
    try {
      await this.run();
    } catch (error) {
      this.logger.error('Failed to cleanup expired refresh tokens', error);
    }
  }

  async run(): Promise<void> {
    const deletedCount = await this.refreshTokenService.deleteExpired();
    this.logger.log(
      `Cleanup expired refresh tokens successfully: ${deletedCount} deleted`,
    );
  }
}
