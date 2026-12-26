import type { CronKeyEnum } from '../enums/cron-key.enum';

export type TCronJobConfig = {
  key: CronKeyEnum;
  name: string;
  description: string;
  cronExpression: string;
  timeZone: string;
};

export interface ICronJob {
  readonly config: TCronJobConfig;
  run(): Promise<void>;
}

export type TCronJobInfo = TCronJobConfig & {
  nextRunAt: string | null;
};
