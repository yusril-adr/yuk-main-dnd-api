import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import type { OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { QueueDriverEnum } from '@modules/Global/enum/queue-driver.enum';
import { MemoryQueueIntegration } from '@shared/libs/queue/memory-queue.integration';
import { PgBossQueueIntegration } from '@shared/libs/queue/pgboss-queue.integration';
import { BullMqQueueIntegration } from '@shared/libs/queue/bullmq-queue.integration';
import type {
  TQueueDriverEnqueueOptions,
  TQueueEnqueueOptions,
  TQueueJobHandler,
  TQueueJobHandlers,
} from '../types/queue-options.type';

@Injectable()
export class QueueService implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  private readonly handlers: TQueueJobHandlers = new Map();
  private driver?: QueueDriverEnum;

  constructor(
    private readonly configService: ConfigService,
    private readonly memoryQueueIntegration: MemoryQueueIntegration,
    private readonly pgBossQueueIntegration: PgBossQueueIntegration,
    private readonly bullMqQueueIntegration: BullMqQueueIntegration,
  ) {}

  // Runs after every module's onModuleInit, so all handlers are registered
  // before the configured driver starts its workers.
  async onApplicationBootstrap(): Promise<void> {
    const driver = this.getConfiguredDriver();
    this.driver = driver;

    switch (driver) {
      case QueueDriverEnum.MEMORY:
        this.memoryQueueIntegration.start(this.handlers);
        return;
      case QueueDriverEnum.PG_BOSS:
        await this.pgBossQueueIntegration.start(this.handlers);
        return;
      case QueueDriverEnum.BULLMQ:
        this.bullMqQueueIntegration.start(this.handlers);
        return;
      default:
        throw this.unsupportedDriverError(driver);
    }
  }

  async onModuleDestroy(): Promise<void> {
    switch (this.driver) {
      case QueueDriverEnum.MEMORY:
        await this.memoryQueueIntegration.stop();
        return;
      case QueueDriverEnum.PG_BOSS:
        await this.pgBossQueueIntegration.stop();
        return;
      case QueueDriverEnum.BULLMQ:
        await this.bullMqQueueIntegration.stop();
        return;
      default:
        return;
    }
  }

  registerHandler<TPayload = Record<string, unknown>>(
    jobName: string,
    handler: TQueueJobHandler<TPayload>,
  ): void {
    if (this.handlers.has(jobName)) {
      this.logger.warn(
        `Queue handler for job '${jobName}' is already registered, replacing it`,
      );
    }

    this.handlers.set(jobName, handler);
  }

  async enqueue<TPayload = Record<string, unknown>>(
    jobName: string,
    payload?: TPayload,
    options?: TQueueEnqueueOptions,
  ): Promise<void> {
    const resolvedOptions: TQueueDriverEnqueueOptions = {
      retryLimit: options?.retryLimit,
      singletonKey:
        options?.singletonKey === undefined
          ? jobName
          : (options.singletonKey ?? undefined),
    };

    switch (this.driver) {
      case QueueDriverEnum.MEMORY:
        this.memoryQueueIntegration.enqueue(jobName, payload, resolvedOptions);
        return;
      case QueueDriverEnum.PG_BOSS:
        await this.pgBossQueueIntegration.enqueue(
          jobName,
          payload,
          resolvedOptions,
        );
        return;
      case QueueDriverEnum.BULLMQ:
        await this.bullMqQueueIntegration.enqueue(
          jobName,
          payload,
          resolvedOptions,
        );
        return;
      default:
        throw new InternalServerErrorException('Queue is not started');
    }
  }

  private getConfiguredDriver(): QueueDriverEnum {
    const driver = `${this.configService.get<string>('QUEUE_DRIVER') ?? ''}`
      .trim()
      .toLowerCase();

    if (!driver) {
      return QueueDriverEnum.MEMORY;
    }

    const map: Record<string, QueueDriverEnum> = {
      memory: QueueDriverEnum.MEMORY,
      pgboss: QueueDriverEnum.PG_BOSS,
      bullmq: QueueDriverEnum.BULLMQ,
    };

    const configuredDriver = map[driver];

    if (!configuredDriver) {
      throw this.unsupportedDriverError(driver);
    }

    return configuredDriver;
  }

  private unsupportedDriverError(driver: string): InternalServerErrorException {
    return new InternalServerErrorException(
      `Queue driver '${driver}' is not supported`,
    );
  }
}
