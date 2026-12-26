import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { AuthModule } from '@modules/Auth/auth.module';
import { FileModule } from '@modules/File/file.module';
import { MasterCronController } from './controllers/master-cron.controller';
import { RefreshTokenCleanupScheduler } from './schedulers/refresh-token-cleanup/refresh-token-cleanup.scheduler';
import { FileCleanupScheduler } from './schedulers/file-cleanup/file-cleanup.scheduler';
import { CleanupExpiredRefreshTokensHandler } from './commands/master/cleanup-expired-refresh-tokens/cleanup-expired-refresh-tokens.handler';
import { CleanupFilesHandler } from './commands/master/cleanup-files/cleanup-files.handler';
import { ListCronsHandler } from './queries/master/list-crons/list-crons.handler';

const commandHandlers = [
  CleanupExpiredRefreshTokensHandler,
  CleanupFilesHandler,
];
const queryHandlers = [ListCronsHandler];

@Module({
  imports: [AuthModule, FileModule, CqrsModule],
  controllers: [MasterCronController],
  providers: [
    RefreshTokenCleanupScheduler,
    FileCleanupScheduler,
    ...commandHandlers,
    ...queryHandlers,
  ],
})
export class CronModule {}
