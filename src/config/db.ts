import { Pool, PoolConfig } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL;
const isPlaceholder = !connectionString || connectionString.includes('YOUR_RESETTED_PASSWORD');

const poolConfig: PoolConfig = {
  connectionString: isPlaceholder ? undefined : connectionString,
  ssl: connectionString && !connectionString.includes('localhost') ? { rejectUnauthorized: false } : undefined,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
};

export const pool = new Pool(poolConfig);

pool.on('connect', () => {
  console.log('✅ Connected to Neon PostgreSQL Database');
});

pool.on('error', (err) => {
  console.error('❌ Unexpected database error:', err);
});

export const query = (text: string, params?: any[]) => pool.query(text, params);
export default pool;
