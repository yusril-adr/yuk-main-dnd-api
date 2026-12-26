import { CronKeyEnum } from '../../enums/cron-key.enum';
import type { TCronJobConfig } from '../../types/cron-job.type';

export const REFRESH_TOKEN_CLEANUP_CRON_CONFIG: TCronJobConfig = {
  key: CronKeyEnum.CLEANUP_EXPIRED_REFRESH_TOKENS,
  cronExpression: '0 3 * * *',
  timeZone: 'Asia/Jakarta',
};
