import IORedis from 'ioredis';
import { sql } from 'drizzle-orm';
import { config } from '../config/env.js';
import { getDatabase } from '../database/index.js';
import { checkStorageReadiness } from '../modules/media/media.storage.js';

async function checkDatabase() {
  if (!config.databaseUrl) throw new Error('not_configured');
  await getDatabase().execute(sql`SELECT 1`);
}

async function checkRedis() {
  if (!config.redisUrl) throw new Error('not_configured');
  const redis = new IORedis(config.redisUrl, {
    lazyConnect: true,
    connectTimeout: 1_000,
    maxRetriesPerRequest: 0,
    retryStrategy: () => null,
  });
  try {
    await redis.connect();
    await redis.ping();
  } finally {
    redis.disconnect();
  }
}

async function checkWithTimeout(check, timeoutMs = 2_000) {
  let timeout;
  try {
    await Promise.race([
      check(),
      new Promise((_, reject) => { timeout = setTimeout(() => reject(new Error('timeout')), timeoutMs); }),
    ]);
    return 'ready';
  } catch (error) {
    return error.message === 'not_configured' ? 'not_configured' : 'unavailable';
  } finally {
    clearTimeout(timeout);
  }
}

export async function getReadiness() {
  const [database, redis, objectStorage] = await Promise.all([
    checkWithTimeout(checkDatabase),
    checkWithTimeout(checkRedis),
    checkWithTimeout(checkStorageReadiness),
  ]);
  const checks = { database, redis, objectStorage };
  return { ready: Object.values(checks).every((status) => status === 'ready'), checks };
}
