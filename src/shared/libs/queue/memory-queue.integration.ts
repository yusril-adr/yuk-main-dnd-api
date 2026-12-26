import { Injectable, Logger } from '@nestjs/common';
import * as Sentry from '@sentry/nestjs';
import type {
  TQueueDriverEnqueueOptions,
  TQueueJobHandler,
  TQueueJobHandlers,
} from '@modules/Global/types/queue-options.type';

@Injectable()
export class MemoryQueueIntegration {
  private readonly logger = new Logger(MemoryQueueIntegration.name);
  private handlers: TQueueJobHandlers = new Map();
  private readonly activeKeys = new Set<string>();
  private readonly runningJobs = new Set<Promise<void>>();

  start(handlers: TQueueJobHandlers): void {
    this.handlers = handlers;
    this.logger.log(
      `Memory queue started with ${handlers.size} registered job(s)`,
    );
  }

  enqueue<TPayload = Record<string, unknown>>(
    jobName: string,
    payload?: TPayload,
    options?: TQueueDriverEnqueueOptions,
  ): void {
    const singletonKey = options?.singletonKey
      ? `${jobName}:${options.singletonKey}`
      : undefined;

    if (singletonKey && this.activeKeys.has(singletonKey)) {
      this.logger.debug(
        `Queue job '${jobName}' is already queued or running, skipping duplicate trigger`,
      );
      return;
    }

    if (singletonKey) {
      this.activeKeys.add(singletonKey);
    }

    const job = new Promise<void>((resolve) => {
      setImmediate(() => {
        this.run(jobName, payload)
          .catch((error) => this.reportError(jobName, error))
          .finally(() => {
            if (singletonKey) {
              this.activeKeys.delete(singletonKey);
            }
            resolve();
          });
      });
    });

    this.runningJobs.add(job);
    void job.finally(() => this.runningJobs.delete(job));
  }

  async stop(): Promise<void> {
    // Let jobs that are already running finish before shutdown.
    await Promise.all([...this.runningJobs]);
  }

  private async run<TPayload>(
    jobName: string,
    payload?: TPayload,
  ): Promise<void> {
    const handler = this.handlers.get(jobName) as
      | TQueueJobHandler<TPayload>
      | undefined;

    if (!handler) {
      this.logger.warn(`No handler registered for queue job '${jobName}'`);
      return;
    }

    await handler((payload ?? {}) as TPayload);
  }

  private reportError(jobName: string, error: unknown): void {
    this.logger.error(`Queue job '${jobName}' failed`, error);
    Sentry.captureException(error);
  }
}
