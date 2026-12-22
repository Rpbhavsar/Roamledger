import app from './app.js';
import { pool, testDatabaseConnection } from './config/db.js';
import { validateEnvironment } from './config/env.js';

const env = validateEnvironment();
let server;

async function startServer() {
  try {
    await testDatabaseConnection();
    server = app.listen(env.serverPort, () => {
      console.log(`RoamLedger backend listening on port ${env.serverPort}`);
    });
  } catch (error) {
    console.error('Unable to start backend', {
      name: error.name,
      code: error.code,
    });
    await pool.end();
    process.exitCode = 1;
  }
}

async function shutdown(signal) {
  console.log(`Received ${signal}; shutting down`);

  if (!server) {
    await pool.end();
    return;
  }

  server.close(async () => {
    await pool.end();
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
