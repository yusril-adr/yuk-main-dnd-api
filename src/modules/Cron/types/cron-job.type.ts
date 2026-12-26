import type { CronKeyEnum } from '../enums/cron-key.enum';

export type TCronJobConfig = {
  key: CronKeyEnum;
  cronExpression: string;
  timeZone: string;
};

export interface ICronJob {
  readonly config: TCronJobConfig;
  run(): Promise<void>;
}
