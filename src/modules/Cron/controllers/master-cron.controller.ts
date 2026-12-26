import { Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { QueueService } from '@modules/Global/services/queue.service';
import * as wrapper from '@shared/utils/wrapper';
import { Permissions } from '@shared/decorators/permissions.decorator';
import { PermissionEnum } from '@shared/enums/permission.enum';
import { CronKeyEnum } from '../enums/cron-key.enum';
import { ListCronsQuery } from '../queries/master/list-crons/list-crons.query';

@Controller({
  path: 'master/crons',
  version: '1',
})
export class MasterCronController {
  constructor(
    private readonly queryBus: QueryBus,
    private readonly queueService: QueueService,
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
    await this.queueService.enqueue(CronKeyEnum.CLEANUP_EXPIRED_REFRESH_TOKENS);
    return wrapper.response({
      message: 'Cleanup expired refresh tokens queued',
    });
  }

  @Post(CronKeyEnum.CLEANUP_FILES)
  @Permissions([PermissionEnum.CRONS_RUN])
  @HttpCode(HttpStatus.OK)
  async cleanupFiles() {
    await this.queueService.enqueue(CronKeyEnum.CLEANUP_FILES);
    return wrapper.response({
      message: 'Cleanup files queued',
    });
  }

  @Post(CronKeyEnum.HOUSEKEEPING)
  @Permissions([PermissionEnum.CRONS_RUN])
  @HttpCode(HttpStatus.OK)
  async housekeeping() {
    await this.queueService.enqueue(CronKeyEnum.HOUSEKEEPING);
    return wrapper.response({
      message: 'Housekeeping queued',
    });
  }
}
