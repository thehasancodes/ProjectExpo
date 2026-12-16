import postgres from 'postgres';
import { drizzle } from 'drizzle-orm/postgres-js';
import { config } from '../config/env.js';
import * as schema from './schema.js';

let database;
let client;

export function getDatabase() {
  if (!config.databaseUrl) {
    throw new Error('DATABASE_URL is required to use the database');
  }

  if (!database) {
    client = postgres(config.databaseUrl);
    database = drizzle(client, { schema });
  }

  return database;
}

export async function closeDatabase() {
  if (client) {
    await client.end();
    client = undefined;
    database = undefined;
  }
}
