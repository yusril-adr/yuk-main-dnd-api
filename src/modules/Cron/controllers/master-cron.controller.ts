import { Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import * as wrapper from '@shared/utils/wrapper';
import { Permissions } from '@shared/decorators/permissions.decorator';
import { PermissionEnum } from '@shared/enums/permission.enum';
import { RunCronCommand } from '../commands/master/run-cron/run-cron.command';

@Controller({
  path: 'master/crons',
  version: '1',
})
export class MasterCronController {
  constructor(private readonly commandBus: CommandBus) {}

  @Post(':key/run')
  @Permissions([PermissionEnum.CRONS_RUN])
  @HttpCode(HttpStatus.OK)
  async run(@Param('key') key: string) {
    await this.commandBus.execute(new RunCronCommand(key));
    return wrapper.response({
      message: 'Run cron successfully',
    });
  }
}
