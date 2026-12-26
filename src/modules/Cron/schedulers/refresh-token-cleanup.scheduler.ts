import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { RefreshTokenService } from '@modules/Auth/services/refresh-token.service';
import { CronKeyEnum } from '../enums/cron-key.enum';

@Injectable()
export class RefreshTokenCleanupScheduler {
  private readonly logger = new Logger(RefreshTokenCleanupScheduler.name);

  constructor(private readonly refreshTokenService: RefreshTokenService) {}

  @Cron('0 3 * * *', {
    name: CronKeyEnum.CLEANUP_EXPIRED_REFRESH_TOKENS,
    timeZone: 'Asia/Jakarta',
  })
  async handleCron(): Promise<void> {
    try {
      const deletedCount = await this.refreshTokenService.deleteExpired();
      this.logger.log(
        `Cleanup expired refresh tokens successfully: ${deletedCount} deleted`,
      );
    } catch (error) {
      this.logger.error('Failed to cleanup expired refresh tokens', error);
    }
  }
}
