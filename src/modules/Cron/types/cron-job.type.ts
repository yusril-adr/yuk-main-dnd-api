import type { CronKeyEnum } from '../enums/cron-key.enum';

export type TCronJobConfig = {
  key: CronKeyEnum;
  name: string;
  description: string;
  cronExpression: string;
  timeZone: string;
};

export type TCronJobInfo = TCronJobConfig & {
  nextRunAt: string | null;
};
