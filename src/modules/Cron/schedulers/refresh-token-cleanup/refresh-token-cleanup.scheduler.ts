import { Injectable, Logger } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { Cron } from '@nestjs/schedule';
import { CleanupExpiredRefreshTokensCommand } from '../../commands/master/cleanup-expired-refresh-tokens/cleanup-expired-refresh-tokens.command';
import { REFRESH_TOKEN_CLEANUP_CRON_CONFIG } from './refresh-token-cleanup.config';

@Injectable()
export class RefreshTokenCleanupScheduler {
  private readonly logger = new Logger(RefreshTokenCleanupScheduler.name);

  constructor(private readonly commandBus: CommandBus) {}

  @Cron(REFRESH_TOKEN_CLEANUP_CRON_CONFIG.cronExpression, {
    name: REFRESH_TOKEN_CLEANUP_CRON_CONFIG.key,
    timeZone: REFRESH_TOKEN_CLEANUP_CRON_CONFIG.timeZone,
  })
  async handleCron(): Promise<void> {
    try {
      await this.commandBus.execute(new CleanupExpiredRefreshTokensCommand());
    } catch (error) {
      this.logger.error('Failed to cleanup expired refresh tokens', error);
    }
  }
}
