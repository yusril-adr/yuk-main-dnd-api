import { Module } from '@nestjs/common';
import type { OnModuleInit } from '@nestjs/common';
import { CommandBus, CqrsModule } from '@nestjs/cqrs';
import { AuthModule } from '@modules/Auth/auth.module';
import { FileModule } from '@modules/File/file.module';
import { QueueService } from '@modules/Global/services/queue.service';
import { MasterCronController } from './controllers/master-cron.controller';
import { RefreshTokenCleanupScheduler } from './schedulers/refresh-token-cleanup/refresh-token-cleanup.scheduler';
import { FileCleanupScheduler } from './schedulers/file-cleanup/file-cleanup.scheduler';
import { HousekeepingScheduler } from './schedulers/housekeeping/housekeeping.scheduler';
import { CleanupExpiredRefreshTokensHandler } from './commands/master/cleanup-expired-refresh-tokens/cleanup-expired-refresh-tokens.handler';
import { CleanupFilesHandler } from './commands/master/cleanup-files/cleanup-files.handler';
import { HousekeepingHandler } from './commands/master/housekeeping/housekeeping.handler';
import { HousekeepingCommand } from './commands/master/housekeeping/housekeeping.command';
import { HousekeepingService } from './services/housekeeping.service';
import { CleanupExpiredRefreshTokensCommand } from './commands/master/cleanup-expired-refresh-tokens/cleanup-expired-refresh-tokens.command';
import { CleanupFilesCommand } from './commands/master/cleanup-files/cleanup-files.command';
import { ListCronsHandler } from './queries/master/list-crons/list-crons.handler';
import { CronKeyEnum } from './enums/cron-key.enum';

const commandHandlers = [
  CleanupExpiredRefreshTokensHandler,
  CleanupFilesHandler,
  HousekeepingHandler,
];
const queryHandlers = [ListCronsHandler];

@Module({
  imports: [AuthModule, FileModule, CqrsModule],
  controllers: [MasterCronController],
  providers: [
    RefreshTokenCleanupScheduler,
    FileCleanupScheduler,
    HousekeepingScheduler,
    HousekeepingService,
    ...commandHandlers,
    ...queryHandlers,
  ],
})
export class CronModule implements OnModuleInit {
  constructor(
    private readonly queueService: QueueService,
    private readonly commandBus: CommandBus,
  ) {}

  onModuleInit(): void {
    this.queueService.registerHandler(
      CronKeyEnum.CLEANUP_EXPIRED_REFRESH_TOKENS,
      async () => {
        await this.commandBus.execute(new CleanupExpiredRefreshTokensCommand());
      },
    );

    this.queueService.registerHandler(CronKeyEnum.CLEANUP_FILES, async () => {
      await this.commandBus.execute(new CleanupFilesCommand());
    });

    this.queueService.registerHandler(CronKeyEnum.HOUSEKEEPING, async () => {
      await this.commandBus.execute(new HousekeepingCommand());
    });
  }
}
