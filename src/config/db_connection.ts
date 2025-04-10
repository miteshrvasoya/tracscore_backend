import { Pool, PoolClient } from 'pg';

const pool = new Pool({
  user: 'mitesh',
  host: 'localhost',
  database: 'tracScore',
  password: 'admin',
  port: 5432,
});

async function getConnection(): Promise<PoolClient> {
  return await pool.connect();
}


export { getConnection };
