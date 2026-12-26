import { CronKeyEnum } from '../../enums/cron-key.enum';
import type { TCronJobConfig } from '../../types/cron-job.type';

export const FILE_CLEANUP_CRON_CONFIG: TCronJobConfig = {
  key: CronKeyEnum.CLEANUP_FILES,
  name: 'Cleanup Files',
  description:
    'Deletes soft-deleted files and temporary files older than 24 hours from storage and database.',
  cronExpression: '30 3 * * *',
  timeZone: 'Asia/Jakarta',
};
