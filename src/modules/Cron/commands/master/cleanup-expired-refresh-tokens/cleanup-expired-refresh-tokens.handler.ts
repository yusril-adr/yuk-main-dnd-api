import { Logger } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RefreshTokenService } from '@modules/Auth/services/refresh-token.service';
import { CleanupExpiredRefreshTokensCommand } from './cleanup-expired-refresh-tokens.command';

@CommandHandler(CleanupExpiredRefreshTokensCommand)
export class CleanupExpiredRefreshTokensHandler implements ICommandHandler<
  CleanupExpiredRefreshTokensCommand,
  null
> {
  private readonly logger = new Logger(CleanupExpiredRefreshTokensHandler.name);

  constructor(private readonly refreshTokenService: RefreshTokenService) {}

  async execute(): Promise<null> {
    const deletedCount = await this.refreshTokenService.deleteExpired();
    this.logger.log(
      `Cleanup expired refresh tokens successfully: ${deletedCount} deleted`,
    );
    return null;
  }
}
