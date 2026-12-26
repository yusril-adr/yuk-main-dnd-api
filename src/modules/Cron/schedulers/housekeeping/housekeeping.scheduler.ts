import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { QueueService } from '@modules/Global/services/queue.service';
import { CronKeyEnum } from '../../enums/cron-key.enum';
import { HOUSEKEEPING_CRON_CONFIG } from './housekeeping.config';

@Injectable()
export class HousekeepingScheduler {
  private readonly logger = new Logger(HousekeepingScheduler.name);

  constructor(private readonly queueService: QueueService) {}

  @Cron(HOUSEKEEPING_CRON_CONFIG.cronExpression, {
    name: HOUSEKEEPING_CRON_CONFIG.key,
    timeZone: HOUSEKEEPING_CRON_CONFIG.timeZone,
  })
  async handleCron(): Promise<void> {
    try {
      await this.queueService.enqueue(CronKeyEnum.HOUSEKEEPING);
    } catch (error) {
      this.logger.error('Failed to run housekeeping', error);
    }
  }
}
