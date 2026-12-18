import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import * as wrapper from '@shared/utils/wrapper';
import { Permissions } from '@shared/decorators/permissions.decorator';
import { PermissionEnum } from '@shared/enums/permission.enum';
import { CleanupRefreshTokensCommand } from '../commands/master/cleanup-refresh-tokens/cleanup-refresh-tokens.command';

@Controller({
  path: 'master/auth',
  version: '1',
})
export class MasterAuthController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post('refresh-tokens/cleanup')
  @Permissions([PermissionEnum.USERS_DELETE])
  @HttpCode(HttpStatus.OK)
  async cleanupRefreshTokens() {
    await this.commandBus.execute(new CleanupRefreshTokensCommand());
    return wrapper.response({
      message: 'Cleanup expired refresh tokens successfully',
    });
  }
}
