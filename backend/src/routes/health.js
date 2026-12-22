import { Router } from 'express';
import { testDatabaseConnection } from '../config/db.js';
import { validateEnvironment } from '../config/env.js';

const router = Router();
const env = validateEnvironment();

router.get('/', (_req, res) => {
  res.status(200).json({
    apiStatus: 'ok',
    serverStatus: 'running',
    environment: env.nodeEnv,
  });
});

router.get('/db', async (_req, res, next) => {
  try {
    await testDatabaseConnection();
    res.status(200).json({
      status: 'ok',
      database: 'connected',
    });
  } catch (error) {
    error.status = 503;
    next(error);
  }
});

export default router;
