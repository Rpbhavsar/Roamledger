import readline from 'node:readline';
import mysql from 'mysql2/promise';

const input = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

let password = '';

input.on('line', (line) => {
  password = line;
});

input.on('close', async () => {
  const pool = mysql.createPool({
    host: '127.0.0.1',
    port: 3306,
    user: 'roamledger_app',
    password,
    database: 'roamledger',
    allowPublicKeyRetrieval: true,
  });

  try {
    const connection = await pool.getConnection();
    await connection.query('SELECT 1');
    connection.release();
  } catch {
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
});
