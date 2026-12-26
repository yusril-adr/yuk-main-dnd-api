import { Injectable, Logger } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { Cron } from '@nestjs/schedule';
import { CleanupFilesCommand } from '../../commands/master/cleanup-files/cleanup-files.command';
import { FILE_CLEANUP_CRON_CONFIG } from './file-cleanup.config';

@Injectable()
export class FileCleanupScheduler {
  private readonly logger = new Logger(FileCleanupScheduler.name);

  constructor(private readonly commandBus: CommandBus) {}

  @Cron(FILE_CLEANUP_CRON_CONFIG.cronExpression, {
    name: FILE_CLEANUP_CRON_CONFIG.key,
    timeZone: FILE_CLEANUP_CRON_CONFIG.timeZone,
  })
  async handleCron(): Promise<void> {
    try {
      await this.commandBus.execute(new CleanupFilesCommand());
    } catch (error) {
      this.logger.error('Failed to cleanup files', error);
    }
  }
}
