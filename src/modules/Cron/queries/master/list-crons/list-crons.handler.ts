import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CRON_CONFIGS } from '../../../constants/cron.constant';
import type { TCronJobInfo } from '../../../types/cron-job.type';
import { ListCronsQuery } from './list-crons.query';
import { ListCronsOutput } from './list-crons.output';

@QueryHandler(ListCronsQuery)
export class ListCronsHandler implements IQueryHandler<
  ListCronsQuery,
  ListCronsOutput
> {
  constructor(private readonly schedulerRegistry: SchedulerRegistry) {}

  async execute(): Promise<ListCronsOutput> {
    const crons: TCronJobInfo[] = CRON_CONFIGS.map((config) => ({
      ...config,
      nextRunAt: this.getNextRunAt(config.key),
    }));
    return new ListCronsOutput(crons);
  }

  private getNextRunAt(key: string): string | null {
    try {
      return this.schedulerRegistry.getCronJob(key).nextDate().toISO();
    } catch {
      return null;
    }
  }
}
