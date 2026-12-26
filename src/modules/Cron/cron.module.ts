import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { AuthModule } from '@modules/Auth/auth.module';
import { MasterCronController } from './controllers/master-cron.controller';
import { RefreshTokenCleanupScheduler } from './schedulers/refresh-token-cleanup/refresh-token-cleanup.scheduler';
import { CleanupExpiredRefreshTokensHandler } from './commands/master/cleanup-expired-refresh-tokens/cleanup-expired-refresh-tokens.handler';
import { ListCronsHandler } from './queries/master/list-crons/list-crons.handler';

const commandHandlers = [CleanupExpiredRefreshTokensHandler];
const queryHandlers = [ListCronsHandler];

@Module({
  imports: [AuthModule, CqrsModule],
  controllers: [MasterCronController],
  providers: [
    RefreshTokenCleanupScheduler,
    ...commandHandlers,
    ...queryHandlers,
  ],
})
export class CronModule {}
