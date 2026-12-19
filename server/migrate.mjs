import { createDirectClient } from './db.mjs';

const MIGRATION_SQL = `
CREATE TABLE IF NOT EXISTS lunar_reservations (
  id TEXT PRIMARY KEY,
  booking_ref TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  email TEXT,
  contact_number TEXT,
  service TEXT DEFAULT 'Dinner Service',
  reservation_date TEXT NOT NULL,
  reservation_time TEXT NOT NULL,
  dining_preference TEXT DEFAULT 'Indoor Hall',
  table_number TEXT NOT NULL,
  guests_count INTEGER NOT NULL DEFAULT 2,
  payment_method TEXT,
  payment_status TEXT DEFAULT 'Pending',
  amount_paid NUMERIC(10, 2) DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Confirmed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lunar_orders (
  id TEXT PRIMARY KEY,
  kot_id TEXT,
  session_id TEXT,
  table_number TEXT NOT NULL,
  waiter_name TEXT,
  placed_by TEXT DEFAULT 'Customer',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS lunar_stock_issues (
  id TEXT PRIMARY KEY,
  ingredient TEXT NOT NULL,
  required_qty TEXT NOT NULL,
  current_stock TEXT NOT NULL,
  priority TEXT NOT NULL DEFAULT 'Medium',
  requested_by TEXT NOT NULL,
  department TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

const runMigrations = async () => {
  const client = await createDirectClient();
  try {
    await client.query('BEGIN');
    await client.query(MIGRATION_SQL);
    await client.query('COMMIT');
    console.log('Neon Lakebase Postgres schema migration completed successfully.');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Migration failed:', error.message);
    process.exitCode = 1;
  } finally {
    await client.end();
  }
};

runMigrations();

