import { Worker } from 'bullmq';
import IORedis from 'ioredis';
import { config } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { closeDatabase } from '../../database/index.js';
import * as repository from './media.repository.js';
import { closeStorageClient, deleteObject } from './media.storage.js';
import { mediaQueueName } from './media.queue.js';
import { MediaProcessingError, processVideo } from './video.processor.js';

if (!config.redisUrl || !config.objectStorage) {
  throw new Error('REDIS_URL and complete object storage settings are required for the media worker');
}

const connection = new IORedis(config.redisUrl, { maxRetriesPerRequest: null });
const worker = new Worker(mediaQueueName, async (job) => {
  const media = await repository.findMediaById(job.data.mediaId);
  if (!media || !['queued', 'processing'].includes(media.status)) return;

  const processing = await repository.markMediaProcessing(media.id);
  if (!processing) return;

  try {
    const metadata = await processVideo({ ...media, submissionId: media.submissionId });
    await repository.markMediaReady(media.id, metadata);
    logger.info({ event: 'media_processing_succeeded', mediaId: media.id }, 'Media processing completed');
  } catch (error) {
    const attempts = job.opts.attempts ?? 1;
    const finalAttempt = job.attemptsMade + 1 >= attempts;
    const failureCode = error instanceof MediaProcessingError ? error.code : 'VIDEO_PROCESSING_FAILED';
    if (finalAttempt) {
      await repository.markMediaFailed(media.id, failureCode);
      const outputKeys = [
        `preview/${media.submissionId}/${media.id}.mp4`,
        `thumbnail/${media.submissionId}/${media.id}.jpg`,
      ];
      const cleanup = await Promise.allSettled(outputKeys.map((key) => deleteObject(key)));
      if (cleanup.some((result) => result.status === 'rejected')) {
        logger.warn({ event: 'media_failed_output_cleanup_incomplete', mediaId: media.id }, 'Failed media output cleanup was incomplete');
      }
    }
    logger.warn({
      event: 'media_processing_attempt_failed',
      mediaId: media.id,
      failureCode,
      attempt: job.attemptsMade + 1,
      finalAttempt,
    }, 'Media processing attempt failed');
    throw error;
  }
}, {
  connection,
  concurrency: 2,
});

worker.on('error', (error) => {
  logger.error({ err: error }, 'Media worker connection error');
});

logger.info({ concurrency: 2 }, 'Media processing worker started');

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info({ signal }, 'Media worker shutting down');
  await worker.close();
  await connection.quit();
  await closeStorageClient();
  await closeDatabase();
}

process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));
