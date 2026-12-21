import { Logger } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RefreshTokenService } from '../../../services/refresh-token.service';
import { CleanupRefreshTokensCommand } from './cleanup-refresh-tokens.command';

@CommandHandler(CleanupRefreshTokensCommand)
export class CleanupRefreshTokensHandler implements ICommandHandler<
  CleanupRefreshTokensCommand,
  null
> {
  private readonly logger = new Logger(CleanupRefreshTokensHandler.name);

  constructor(private readonly refreshTokenService: RefreshTokenService) {}

  async execute(): Promise<null> {
    const deletedCount = await this.refreshTokenService.deleteExpired();
    this.logger.log(
      `Cleanup expired refresh tokens successfully: ${deletedCount} deleted`,
    );
    return null;
  }
}
