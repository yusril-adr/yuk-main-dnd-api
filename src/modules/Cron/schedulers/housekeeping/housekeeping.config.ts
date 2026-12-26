import { CronKeyEnum } from '../../enums/cron-key.enum';
import type { TCronJobConfig } from '../../types/cron-job.type';

export const HOUSEKEEPING_CRON_CONFIG: TCronJobConfig = {
  key: CronKeyEnum.HOUSEKEEPING,
  name: 'Housekeeping',
  description:
    'Hard deletes rows soft-deleted more than 1 year ago, excluding the files and refresh tokens tables.',
  cronExpression: '0 4 * * *',
  timeZone: 'Asia/Jakarta',
};

export const HOUSEKEEPING_DEFAULT_EXCLUDED_TABLES = [
  'files',
  'refresh_tokens',
] as const;

export const HOUSEKEEPING_RETENTION_YEARS = 1;
