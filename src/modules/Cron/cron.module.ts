import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { AuthModule } from '@modules/Auth/auth.module';
import { MasterCronController } from './controllers/master-cron.controller';
import { CronService } from './services/cron.service';
import { RefreshTokenCleanupScheduler } from './schedulers/refresh-token-cleanup/refresh-token-cleanup.scheduler';
import { RunCronHandler } from './commands/master/run-cron/run-cron.handler';
import { ListCronsHandler } from './queries/master/list-crons/list-crons.handler';
import { CRON_JOBS } from './constants/cron.constant';
import type { ICronJob } from './types/cron-job.type';

const commandHandlers = [RunCronHandler];
const queryHandlers = [ListCronsHandler];

// Register new cron jobs here and add them to the CRON_JOBS factory below.
const cronJobs = [RefreshTokenCleanupScheduler];

@Module({
  imports: [AuthModule, CqrsModule],
  controllers: [MasterCronController],
  providers: [
    CronService,
    ...cronJobs,
    {
      provide: CRON_JOBS,
      useFactory: (
        refreshTokenCleanup: RefreshTokenCleanupScheduler,
      ): ICronJob[] => [refreshTokenCleanup],
      inject: [RefreshTokenCleanupScheduler],
    },
    ...commandHandlers,
    ...queryHandlers,
  ],
})
export class CronModule {}
