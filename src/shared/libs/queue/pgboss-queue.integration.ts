import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PgBoss } from 'pg-boss';
import * as Sentry from '@sentry/nestjs';
import type {
  TQueueDriverEnqueueOptions,
  TQueueJobHandlers,
} from '@modules/Global/types/queue-options.type';

@Injectable()
export class PgBossQueueIntegration {
  private readonly logger = new Logger(PgBossQueueIntegration.name);
  private boss?: PgBoss;

  constructor(private readonly configService: ConfigService) {}

  async start(handlers: TQueueJobHandlers): Promise<void> {
    const boss = new PgBoss({
      host: this.configService.get<string>('MAIN_DB_HOST'),
      port: Number(this.configService.get<string>('MAIN_DB_PORT', '5432')),
      user: this.configService.get<string>('MAIN_DB_USERNAME'),
      password: this.configService.get<string>('MAIN_DB_PASSWORD'),
      database: this.configService.get<string>('MAIN_DB_DATABASE'),
    });

    boss.on('error', (error) => this.reportError('pg-boss error', error));

    await boss.start();
    this.boss = boss;

    const jobNames = [...handlers.keys()];

    // 'exclusive' policy: only one job per queue + singletonKey can be queued or
    // active at a time, so duplicate triggers are skipped until the job finishes.
    await Promise.all(
      jobNames.map((jobName) =>
        boss.createQueue(jobName, { policy: 'exclusive' }),
      ),
    );

    await Promise.all(
      jobNames.map((jobName) =>
        boss.work<Record<string, unknown>>(jobName, async (jobs) => {
          const handler = handlers.get(jobName);

          try {
            await Promise.all(jobs.map((job) => handler?.(job.data ?? {})));
          } catch (error) {
            this.reportError(`Queue job '${jobName}' failed`, error);
            throw error;
          }
        }),
      ),
    );

    this.logger.log(
      `pg-boss queue started with ${jobNames.length} registered job(s)`,
    );
  }

  async enqueue<TPayload = Record<string, unknown>>(
    jobName: string,
    payload?: TPayload,
    options?: TQueueDriverEnqueueOptions,
  ): Promise<void> {
    if (!this.boss) {
      throw new Error('pg-boss queue is not started');
    }

    const jobId = await this.boss.send(jobName, (payload ?? {}) as object, {
      singletonKey: options?.singletonKey,
      retryLimit: options?.retryLimit,
    });

    if (jobId === null) {
      this.logger.debug(
        `Queue job '${jobName}' is already queued or running, skipping duplicate trigger`,
      );
    }
  }

  async stop(): Promise<void> {
    if (!this.boss) {
      return;
    }

    await this.boss.stop({ graceful: true });
    this.boss = undefined;
  }

  private reportError(message: string, error: unknown): void {
    this.logger.error(message, error);
    Sentry.captureException(error);
  }
}
