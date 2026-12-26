import { Logger } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { HousekeepingService } from '../../../services/housekeeping.service';
import { HOUSEKEEPING_DEFAULT_EXCLUDED_TABLES } from '../../../schedulers/housekeeping/housekeeping.config';
import { HousekeepingCommand } from './housekeeping.command';

@CommandHandler(HousekeepingCommand)
export class HousekeepingHandler implements ICommandHandler<
  HousekeepingCommand,
  null
> {
  private readonly logger = new Logger(HousekeepingHandler.name);

  constructor(private readonly housekeepingService: HousekeepingService) {}

  async execute(): Promise<null> {
    const { totalDeleted, deletedByTable } =
      await this.housekeepingService.cleanup({
        excludedTables: HOUSEKEEPING_DEFAULT_EXCLUDED_TABLES,
      });

    const detail = totalDeleted > 0 ? ` ${JSON.stringify(deletedByTable)}` : '';
    this.logger.log(
      `Housekeeping successfully: ${totalDeleted} deleted${detail}`,
    );
    return null;
  }
}
