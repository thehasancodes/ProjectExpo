import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import { config } from '../../config/env.js';
import { AppError } from '../../utils/app-error.js';

export const mediaQueueName = 'project-media-processing';

let queue;

export function getMediaQueue() {
  if (!config.redisUrl) {
    throw new AppError(503, 'MEDIA_QUEUE_NOT_CONFIGURED', 'Media processing is not configured');
  }
  if (!queue) {
    const connection = new IORedis(config.redisUrl, { maxRetriesPerRequest: null });
    queue = new Queue(mediaQueueName, {
      connection,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 2_000 },
        removeOnComplete: { count: 500 },
        removeOnFail: true,
      },
    });
  }
  return queue;
}

export async function closeMediaQueue() {
  await queue?.close();
  queue = undefined;
}
