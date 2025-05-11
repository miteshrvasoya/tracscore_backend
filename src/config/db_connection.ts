import { Pool, PoolClient } from 'pg';

const pool = new Pool({
  // user: 'mitesh',
  user: 'postgres',
  host: 'localhost',
  database: 'tracScore',
  password: 'admin',
  port: 5432,
});

async function getConnection(): Promise<PoolClient> {
  return await pool.connect();
}


export { getConnection };
