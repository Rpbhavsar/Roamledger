import mysql from 'mysql2/promise';
import { validateEnvironment } from './env.js';

const env = validateEnvironment();

export const pool = mysql.createPool({
  host: env.host,
  port: env.port,
  user: env.user,
  password: env.password,
  database: env.database,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  allowPublicKeyRetrieval: true,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
});

export async function testDatabaseConnection() {
  const connection = await pool.getConnection();

  try {
    await connection.query('SELECT 1 AS ok');
  } finally {
    connection.release();
  }
}
