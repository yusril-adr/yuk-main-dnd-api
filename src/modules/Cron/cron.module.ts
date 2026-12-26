import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { AuthModule } from '@modules/Auth/auth.module';
import { MasterCronController } from './controllers/master-cron.controller';
import { CronService } from './services/cron.service';
import { RefreshTokenCleanupScheduler } from './schedulers/refresh-token-cleanup.scheduler';
import { RunCronHandler } from './commands/master/run-cron/run-cron.handler';
import { ListCronsHandler } from './queries/master/list-crons/list-crons.handler';

const commandHandlers = [RunCronHandler];
const queryHandlers = [ListCronsHandler];

@Module({
  imports: [AuthModule, CqrsModule],
  controllers: [MasterCronController],
  providers: [
    CronService,
    RefreshTokenCleanupScheduler,
    ...commandHandlers,
    ...queryHandlers,
  ],
})
export class CronModule {}
