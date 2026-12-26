import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CronService } from '../../../services/cron.service';
import { RunCronCommand } from './run-cron.command';

@CommandHandler(RunCronCommand)
export class RunCronHandler implements ICommandHandler<RunCronCommand, null> {
  constructor(private readonly cronService: CronService) {}

  async execute(command: RunCronCommand): Promise<null> {
    await this.cronService.runCron(command.key);
    return null;
  }
}
