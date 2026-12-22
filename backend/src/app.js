import cors from 'cors';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import {
  errorHandler,
  notFoundHandler,
} from './middleware/errorHandler.js';
import authRouter from './routes/auth.js';
import dashboardRouter from './routes/dashboard.js';
import budgetRouter from './routes/budgets.js';
import adminRouter from './routes/admin.js';
import healthRouter from './routes/health.js';
import transactionRouter from './routes/transactions.js';
import tripRouter from './routes/trips.js';

const app = express();

const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

app.use(
  cors({
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);
app.use(helmet());
app.use(express.json({ limit: '10kb' }));
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
  }),
);

app.use('/api/health', healthRouter);
app.use('/api/auth', authRouter);
app.use('/api/transactions', transactionRouter);
app.use('/api/trips', tripRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/budgets', budgetRouter);
app.use('/api/admin', adminRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
