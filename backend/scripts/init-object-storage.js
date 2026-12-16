import { config } from '../src/config/env.js';
import { closeStorageClient, initializeStorageBucket } from '../src/modules/media/media.storage.js';

try {
  await initializeStorageBucket(config.corsOrigins);
  console.log(`Object storage bucket '${config.objectStorage.bucket}' is ready with private access and configured CORS.`);
} catch {
  console.error('Object storage initialization failed. Check that Silo is healthy and the configured credentials have bucket permissions.');
  process.exitCode = 1;
} finally {
  await closeStorageClient();
}
