import type { TCronJobInfo } from '../../../services/cron.service';
import type { CronKeyEnum } from '../../../enums/cron-key.enum';

export class ListCronsItemOutput {
  key: CronKeyEnum;
  name: string;
  description: string;
  cronExpression: string;
  timeZone: string;
  nextRunAt: string | null;

  constructor(payload: TCronJobInfo) {
    this.key = payload.key;
    this.name = payload.name;
    this.description = payload.description;
    this.cronExpression = payload.cronExpression;
    this.timeZone = payload.timeZone;
    this.nextRunAt = payload.nextRunAt;
  }
}

export class ListCronsOutput {
  public readonly data: ListCronsItemOutput[];

  constructor(data: TCronJobInfo[]) {
    this.data = data.map((item) => new ListCronsItemOutput(item));
  }
}
