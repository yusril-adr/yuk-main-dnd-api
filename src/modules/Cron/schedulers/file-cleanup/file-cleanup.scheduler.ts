import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { QueueService } from '@modules/Global/services/queue.service';
import { CronKeyEnum } from '../../enums/cron-key.enum';
import { FILE_CLEANUP_CRON_CONFIG } from './file-cleanup.config';

@Injectable()
export class FileCleanupScheduler {
  private readonly logger = new Logger(FileCleanupScheduler.name);

  constructor(private readonly queueService: QueueService) {}

  @Cron(FILE_CLEANUP_CRON_CONFIG.cronExpression, {
    name: FILE_CLEANUP_CRON_CONFIG.key,
    timeZone: FILE_CLEANUP_CRON_CONFIG.timeZone,
  })
  async handleCron(): Promise<void> {
    try {
      await this.queueService.enqueue(
        CronKeyEnum.CLEANUP_FILES,
        {},
        { singletonKey: CronKeyEnum.CLEANUP_FILES },
      );
    } catch (error) {
      this.logger.error('Failed to cleanup files', error);
    }
  }
}
