import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { QueueService } from '@modules/Global/services/queue.service';
import { CronKeyEnum } from '../../enums/cron-key.enum';
import { REFRESH_TOKEN_CLEANUP_CRON_CONFIG } from './refresh-token-cleanup.config';

@Injectable()
export class RefreshTokenCleanupScheduler {
  private readonly logger = new Logger(RefreshTokenCleanupScheduler.name);

  constructor(private readonly queueService: QueueService) {}

  @Cron(REFRESH_TOKEN_CLEANUP_CRON_CONFIG.cronExpression, {
    name: REFRESH_TOKEN_CLEANUP_CRON_CONFIG.key,
    timeZone: REFRESH_TOKEN_CLEANUP_CRON_CONFIG.timeZone,
  })
  async handleCron(): Promise<void> {
    try {
      await this.queueService.enqueue(
        CronKeyEnum.CLEANUP_EXPIRED_REFRESH_TOKENS,
        {},
        { singletonKey: CronKeyEnum.CLEANUP_EXPIRED_REFRESH_TOKENS },
      );
    } catch (error) {
      this.logger.error('Failed to cleanup expired refresh tokens', error);
    }
  }
}
