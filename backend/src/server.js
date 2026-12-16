import app from './app.js';
import { config } from './config/env.js';
import { logger } from './config/logger.js';
import { closeDatabase } from './database/index.js';
import { closeMediaQueue } from './modules/media/media.queue.js';
import { closeStorageClient } from './modules/media/media.storage.js';

const server = app.listen(config.port, config.host, () => {
  logger.info({ host: config.host, port: config.port }, 'API server started');
});

function shutdown(signal) {
  logger.info({ signal }, 'API server shutting down');
  server.close(async (error) => {
    if (error) {
      logger.error({ err: error }, 'API server shutdown failed');
      process.exitCode = 1;
    }

    try {
      await closeMediaQueue();
      await closeStorageClient();
      await closeDatabase();
    } catch (closeError) {
      logger.error({ err: closeError }, 'Database connection shutdown failed');
      process.exitCode = 1;
    }
  });
}

process.once('SIGINT', () => shutdown('SIGINT'));
process.once('SIGTERM', () => shutdown('SIGTERM'));
