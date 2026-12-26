import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, Worker } from 'bullmq';
import type { RedisOptions } from 'bullmq';
import * as Sentry from '@sentry/nestjs';
import type {
  TQueueDriverEnqueueOptions,
  TQueueJobHandlers,
} from '@modules/Global/types/queue-options.type';

// One queue for every job: the BullMQ job name carries the registered job name,
// so only one Queue and one Worker (two Redis connections) are needed.
const BULLMQ_QUEUE_NAME = 'app-jobs';

@Injectable()
export class BullMqQueueIntegration {
  private readonly logger = new Logger(BullMqQueueIntegration.name);
  private queue?: Queue;
  private worker?: Worker;

  constructor(private readonly configService: ConfigService) {}

  start(handlers: TQueueJobHandlers): void {
    const connection = this.getConnectionOptions();

    this.queue = new Queue(BULLMQ_QUEUE_NAME, { connection });
    this.queue.on('error', (error) =>
      this.reportError('BullMQ queue error', error),
    );

    this.worker = new Worker(
      BULLMQ_QUEUE_NAME,
      async (job) => {
        const handler = handlers.get(job.name);

        if (!handler) {
          this.logger.warn(`No handler registered for queue job '${job.name}'`);
          return;
        }

        await handler(job.data ?? {});
      },
      { connection },
    );

    this.worker.on('failed', (job, error) =>
      this.reportError(`Queue job '${job?.name ?? 'unknown'}' failed`, error),
    );
    this.worker.on('error', (error) =>
      this.reportError('BullMQ worker error', error),
    );

    this.logger.log(
      `BullMQ queue started with ${handlers.size} registered job(s)`,
    );
  }

  async enqueue<TPayload = Record<string, unknown>>(
    jobName: string,
    payload?: TPayload,
    options?: TQueueDriverEnqueueOptions,
  ): Promise<void> {
    if (!this.queue) {
      throw new Error('BullMQ queue is not started');
    }

    // A custom jobId is ignored while a job with the same id is still queued or
    // active. Completed/failed jobs are removed so the same id can run again.
    await this.queue.add(jobName, payload ?? {}, {
      jobId: options?.singletonKey,
      attempts:
        options?.retryLimit !== undefined ? options.retryLimit + 1 : undefined,
      removeOnComplete: true,
      removeOnFail: true,
    });
  }

  async stop(): Promise<void> {
    await this.worker?.close();
    await this.queue?.close();
    this.worker = undefined;
    this.queue = undefined;
  }

  private getConnectionOptions(): RedisOptions {
    const username = this.configService.get<string>('REDIS_USERNAME');
    const password = this.configService.get<string>('REDIS_PASSWORD');
    const tls =
      `${this.configService.get<string>('REDIS_TLS', 'false')}`
        .trim()
        .toLowerCase() === 'true';

    return {
      host: this.configService.get<string>('REDIS_HOST', '127.0.0.1'),
      port: Number(this.configService.get<string>('REDIS_PORT', '6379')),
      username: username || undefined,
      password: password || undefined,
      db: Number(this.configService.get<string>('REDIS_DB', '0')),
      tls: tls ? {} : undefined,
      // Required by BullMQ workers.
      maxRetriesPerRequest: null,
    };
  }

  private reportError(message: string, error: unknown): void {
    this.logger.error(message, error);
    Sentry.captureException(error);
  }
}
