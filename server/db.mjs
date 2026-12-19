import pg from 'pg';
import { parseEnv } from '@neon/env';
import neonConfig from '../neon.ts';

const { Pool, Client } = pg;

let sharedPool = null;

/**
 * Returns a shared pg.Pool backed by Neon's pooled DATABASE_URL
 * (recommended for web app & API traffic via PgBouncer).
 */
export const getPool = () => {
  if (!sharedPool) {
    const { postgres } = parseEnv(neonConfig, ['DATABASE_URL']);
    sharedPool = new Pool({
      connectionString: postgres.databaseUrl,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000
    });
  }
  return sharedPool;
};

/**
 * Creates a single direct (non-pooled) pg.Client backed by DATABASE_URL_UNPOOLED.
 * Use ONLY for schema migrations, pg_dump, or admin DDL tasks.
 */
export const createDirectClient = async () => {
  const { postgres } = parseEnv(neonConfig, ['DATABASE_URL_UNPOOLED']);
  const client = new Client({
    connectionString: postgres.databaseUrlUnpooled,
    connectionTimeoutMillis: 10000
  });
  await client.connect();
  return client;
};

export const closePool = async () => {
  if (sharedPool) {
    await sharedPool.end();
    sharedPool = null;
  }
};

