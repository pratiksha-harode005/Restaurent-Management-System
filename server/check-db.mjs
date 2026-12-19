import { getPool, createDirectClient, closePool } from './db.mjs';

const verifyConnections = async () => {
  const pool = getPool();
  const pooledResult = await pool.query(
    'SELECT 1 AS ok, current_database() AS database_name'
  );

  const directClient = await createDirectClient();
  try {
    const directResult = await directClient.query(
      'SELECT 1 AS ok, current_database() AS database_name'
    );
    console.log(
      JSON.stringify({
        branch: process.env.NEON_BRANCH || 'production',
        database: pooledResult.rows[0]?.database_name,
        pooledConnected: pooledResult.rows[0]?.ok === 1,
        directConnected: directResult.rows[0]?.ok === 1
      })
    );
  } finally {
    await directClient.end();
    await closePool();
  }
};

verifyConnections().catch(async (error) => {
  console.error('Database connectivity check failed:', error.message);
  await closePool();
  process.exit(1);
});

