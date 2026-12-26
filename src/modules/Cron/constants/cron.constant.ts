import { REFRESH_TOKEN_CLEANUP_CRON_CONFIG } from '../schedulers/refresh-token-cleanup/refresh-token-cleanup.config';
import type { TCronJobConfig } from '../types/cron-job.type';

// Register new cron job configs here so the list endpoint picks them up.
export const CRON_CONFIGS: TCronJobConfig[] = [
  REFRESH_TOKEN_CLEANUP_CRON_CONFIG,
];
