import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import * as wrapper from '@shared/utils/wrapper';
import { Permissions } from '@shared/decorators/permissions.decorator';
import { PermissionEnum } from '@shared/enums/permission.enum';
import { ListCronsQuery } from '../queries/master/list-crons/list-crons.query';
import { RunCronCommand } from '../commands/master/run-cron/run-cron.command';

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
