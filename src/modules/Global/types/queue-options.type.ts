export type TQueueJobHandler<TPayload = Record<string, unknown>> = (
  payload: TPayload,
) => Promise<void> | void;

export type TQueueEnqueueOptions = {
  singletonKey?: string | null;
  retryLimit?: number;
};

export type TQueueDriverEnqueueOptions = {
  singletonKey?: string;
  retryLimit?: number;
};

export type TQueueJobHandlers = Map<string, TQueueJobHandler<any>>;
