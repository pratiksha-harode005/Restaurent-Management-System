import http from 'node:http';
import { getPool, closePool } from './db.mjs';

const PORT = Number(process.env.API_PORT || 8000);

const sendJson = (res, statusCode, payload) => {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.end(JSON.stringify(payload));
};

const readJsonBody = (req) =>
  new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error('Request payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    });
    res.end();
    return;
  }

  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const limit = Math.min(Math.max(Number(reqUrl.searchParams.get('limit') || 50), 1), 100);
  const offset = Math.max(Number(reqUrl.searchParams.get('offset') || 0), 0);
  const pool = getPool();

  try {
    if (req.method === 'GET' && reqUrl.pathname === '/api/health') {
      const { rows } = await pool.query('SELECT 1 AS ok, current_database() AS database_name');
      sendJson(res, 200, {
        status: 'ok',
        connected: rows[0]?.ok === 1,
        database: rows[0]?.database_name || 'neondb',
        branch: process.env.NEON_BRANCH || 'production'
      });
      return;
    }

    if (req.method === 'GET' && reqUrl.pathname === '/api/reservations') {
      const { rows } = await pool.query(
        `SELECT id, booking_ref, customer_name, email, contact_number, service,
                reservation_date, reservation_time, dining_preference, table_number,
                guests_count, payment_method, payment_status, amount_paid, status, created_at
         FROM lunar_reservations
         ORDER BY created_at DESC
         LIMIT $1 OFFSET $2`,
        [limit, offset]
      );
      sendJson(res, 200, { reservations: rows });
      return;
    }

    if (req.method === 'POST' && reqUrl.pathname === '/api/reservations') {
      const body = await readJsonBody(req);
      const id = String(body.id || `RES-${Date.now()}`);
      const bookingRef = String(body.bookingRef || id);
      const { rows } = await pool.query(
        `INSERT INTO lunar_reservations (
           id, booking_ref, customer_name, email, contact_number, service,
           reservation_date, reservation_time, dining_preference, table_number,
           guests_count, payment_method, payment_status, amount_paid, status
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
         ON CONFLICT (id) DO UPDATE SET
           service = EXCLUDED.service,
           status = EXCLUDED.status,
           payment_status = EXCLUDED.payment_status
         RETURNING id, booking_ref, customer_name, service, reservation_date, reservation_time, table_number, status`,
        [
          id,
          bookingRef,
          String(body.customerName || 'Guest'),
          body.email || null,
          body.contactNumber || null,
          body.experience || body.service || 'Dinner Service',
          String(body.date || ''),
          String(body.time || ''),
          String(body.diningPreference || 'Indoor Hall'),
          String(body.table || body.tableNo || 'T01'),
          Number(body.guests || body.guestsCount || 2),
          body.paymentMethod || 'Online',
          body.paymentStatus || 'Paid',
          Number(body.paidAmount ?? body.bookingDepositAmount ?? 0),
          String(body.status || 'Confirmed')
        ]
      );
      sendJson(res, 201, { reservation: rows[0] });
      return;
    }

    if (req.method === 'GET' && reqUrl.pathname === '/api/orders') {
      const { rows } = await pool.query(
        `SELECT id, kot_id, session_id, table_number, waiter_name, placed_by,
                items, total_amount, status, created_at
         FROM lunar_orders
         ORDER BY created_at DESC
         LIMIT $1 OFFSET $2`,
        [limit, offset]
      );
      sendJson(res, 200, { orders: rows });
      return;
    }

    if (req.method === 'POST' && reqUrl.pathname === '/api/orders') {
      const body = await readJsonBody(req);
      const id = String(body.id || `ORD-${Date.now()}`);
      const { rows } = await pool.query(
        `INSERT INTO lunar_orders (
           id, kot_id, session_id, table_number, waiter_name, placed_by, items, total_amount, status
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9)
         ON CONFLICT (id) DO UPDATE SET
           status = EXCLUDED.status,
           items = EXCLUDED.items,
           total_amount = EXCLUDED.total_amount
         RETURNING id, kot_id, table_number, total_amount, status`,
        [
          id,
          body.kotId || null,
          body.sessionId || null,
          String(body.tableNumber || 'T01'),
          body.waiter || 'Julian Vance',
          body.placedBy || 'Customer',
          JSON.stringify(Array.isArray(body.items) ? body.items : []),
          Number(body.totalAmount ?? body.amount ?? 0),
          String(body.status || 'Pending')
        ]
      );
      sendJson(res, 201, { order: rows[0] });
      return;
    }

    if (req.method === 'GET' && reqUrl.pathname === '/api/stock-issues') {
      const { rows } = await pool.query(
        `SELECT id, ingredient, required_qty, current_stock, priority,
                requested_by, department, status, notes, created_at
         FROM lunar_stock_issues
         ORDER BY created_at DESC
         LIMIT $1 OFFSET $2`,
        [limit, offset]
      );
      sendJson(res, 200, { stockIssues: rows });
      return;
    }

    sendJson(res, 404, { error: 'Endpoint not found' });
  } catch (error) {
    console.error('API request error:', error.message);
    sendJson(res, 500, { error: 'Database operation failed' });
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Lunar Neon Postgres API listening on http://127.0.0.1:${PORT}`);
});

const shutdown = async () => {
  server.close();
  await closePool();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

