import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { CronService } from '../../../services/cron.service';
import { ListCronsQuery } from './list-crons.query';
import { ListCronsOutput } from './list-crons.output';

@QueryHandler(ListCronsQuery)
export class ListCronsHandler implements IQueryHandler<
  ListCronsQuery,
  ListCronsOutput
> {
  constructor(private readonly cronService: CronService) {}

  async execute(): Promise<ListCronsOutput> {
    return new ListCronsOutput(this.cronService.listCrons());
  }
}
