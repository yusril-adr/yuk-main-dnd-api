import { Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import * as wrapper from '@shared/utils/wrapper';
import { Permissions } from '@shared/decorators/permissions.decorator';
import { PermissionEnum } from '@shared/enums/permission.enum';
import { CronKeyEnum } from '../enums/cron-key.enum';
import { ListCronsQuery } from '../queries/master/list-crons/list-crons.query';
import { CleanupExpiredRefreshTokensCommand } from '../commands/master/cleanup-expired-refresh-tokens/cleanup-expired-refresh-tokens.command';
import { CleanupFilesCommand } from '../commands/master/cleanup-files/cleanup-files.command';

@Controller({
  path: 'master/crons',
  version: '1',
})
export class MasterCronController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get()
  @Permissions([PermissionEnum.CRONS_VIEW])
  async list() {
    const output = await this.queryBus.execute(new ListCronsQuery());
    return wrapper.response({
      data: output.data,
      message: 'Crons retrieved successfully',
    });
  }

  @Post(CronKeyEnum.CLEANUP_EXPIRED_REFRESH_TOKENS)
  @Permissions([PermissionEnum.CRONS_RUN])
  @HttpCode(HttpStatus.OK)
  async cleanupExpiredRefreshTokens() {
    await this.commandBus.execute(new CleanupExpiredRefreshTokensCommand());
    return wrapper.response({
      message: 'Cleanup expired refresh tokens successfully',
    });
  }

  @Post(CronKeyEnum.CLEANUP_FILES)
  @Permissions([PermissionEnum.CRONS_RUN])
  @HttpCode(HttpStatus.OK)
  async cleanupFiles() {
    await this.commandBus.execute(new CleanupFilesCommand());
    return wrapper.response({
      message: 'Cleanup files successfully',
    });
  }
}
