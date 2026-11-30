import { Pool, PoolConfig, QueryResult, QueryResultRow } from 'pg';

let pool: Pool | null = null;
let lastConnectionFailureTime = 0;
const COOLDOWN_MS = 30000; // 30s cooldown before retrying if host resolution or network failed

export function isDatabaseTemporarilyUnavailable(): boolean {
  if (lastConnectionFailureTime > 0) {
    if (Date.now() - lastConnectionFailureTime < COOLDOWN_MS) {
      return true;
    }
    // Cooldown expired, allow retry
    lastConnectionFailureTime = 0;
  }
  return false;
}

export function getPool(): Pool {
  if (!pool) {
    const connectionString =
      process.env.DATABASE_URL ||
      process.env.POSTGRES_URL ||
      process.env.RDS_CONNECTION_STRING;

    const poolConfig: PoolConfig = connectionString
      ? {
          connectionString,
          ssl:
            process.env.PGSSL === 'true' ||
            connectionString.includes('sslmode=require') ||
            connectionString.includes('amazonaws.com') ||
            process.env.NODE_ENV === 'production'
              ? { rejectUnauthorized: false }
              : undefined,
          max: 20,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 5000,
        }
      : {
          host: process.env.PGHOST || 'localhost',
          port: parseInt(process.env.PGPORT || '5432', 10),
          user: process.env.PGUSER || 'postgres',
          password: process.env.PGPASSWORD || '',
          database: process.env.PGDATABASE || 'rudresh_infra',
          ssl:
            process.env.PGSSL === 'true' ||
            (process.env.PGHOST && process.env.PGHOST.includes('amazonaws.com')) ||
            process.env.NODE_ENV === 'production'
              ? { rejectUnauthorized: false }
              : undefined,
          max: 20,
          idleTimeoutMillis: 30000,
          connectionTimeoutMillis: 5000,
        };

    pool = new Pool(poolConfig);

    pool.on('error', (err) => {
      console.error('Unexpected error on idle PostgreSQL RDS client:', err);
    });
  }

  return pool;
}

/**
 * Execute parameterized SQL query against PostgreSQL RDS
 * @param text SQL statement with $1, $2, ... placeholders
 * @param params Parameter values array
 */
export async function query<T extends QueryResultRow = any>(
  text: string,
  params?: any[]
): Promise<QueryResult<T>> {
  if (isDatabaseTemporarilyUnavailable()) {
    throw new Error('Database temporarily marked unavailable (cooldown active)');
  }

  const start = Date.now();
  const clientPool = getPool();
  try {
    const res = await clientPool.query<T>(text, params);
    const duration = Date.now() - start;
    if (process.env.NODE_ENV === 'development') {
      console.log('Executed query', { text, duration, rows: res.rowCount });
    }
    return res;
  } catch (error: any) {
    if (
      error?.code === 'ENOTFOUND' ||
      error?.code === 'ECONNREFUSED' ||
      error?.code === 'EHOSTUNREACH' ||
      error?.code === 'ETIMEDOUT'
    ) {
      lastConnectionFailureTime = Date.now();
      console.warn(`PostgreSQL RDS offline or unresolved host (${error?.code}): entering cooldown, fallback to local CMS`);
    } else {
      console.warn('PostgreSQL query execution warning:', { text, message: error?.message });
    }
    throw error;
  }
}

/**
 * Acquire a dedicated client for multi-statement atomic transactions
 */
export async function getTransactionClient() {
  const clientPool = getPool();
  const client = await clientPool.connect();
  const query = client.query.bind(client);
  const release = client.release.bind(client);

  return { client, query, release };
}

/**
 * Health check to verify active PostgreSQL RDS connection
 */
export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    const res = await query('SELECT 1 AS connected');
    return res.rows.length > 0 && res.rows[0].connected === 1;
  } catch (err) {
    console.warn('PostgreSQL RDS connection check failed:', (err as any)?.message);
    return false;
  }
}
