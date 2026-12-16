import { randomUUID } from 'node:crypto';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import { config } from './config/env.js';
import { logger } from './config/logger.js';
import authRouter from './modules/auth/auth.routes.js';
import projectRouter from './modules/projects/project.routes.js';
import mediaRouter from './modules/media/media.routes.js';
import adminRouter from './modules/admin/admin.routes.js';
import notificationRouter from './modules/notifications/notifications.routes.js';
import { AppError } from './utils/app-error.js';
import { getReadiness } from './health/readiness.js';

const app = express();

app.disable('x-powered-by');
app.use(pinoHttp({
  logger,
  serializers: {
    req(req) {
      return {
        id: req.id,
        method: req.method,
        url: req.url.split('?')[0],
        remoteAddress: req.remoteAddress,
      };
    },
    res(res) {
      return { statusCode: res.statusCode };
    },
  },
  genReqId(_req, res) {
    const requestId = randomUUID();
    res.setHeader('X-Request-Id', requestId);
    return requestId;
  },
}));
app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || config.corsOrigins.includes(origin)) {
      callback(null, true);
      return;
    }

    callback(null, false);
  },
  credentials: true,
}));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Service is healthy',
    data: { status: 'ok' },
  });
});

app.get('/ready', async (_req, res) => {
  const readiness = await getReadiness();
  res.status(readiness.ready ? 200 : 503).json({
    success: readiness.ready,
    message: readiness.ready ? 'Service is ready' : 'Service dependencies are unavailable',
    data: readiness,
  });
});

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/projects', projectRouter);
app.use('/api/v1', mediaRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1/notifications', notificationRouter);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    errors: [],
  });
});

app.use((error, req, res, _next) => {
  req.log.error({ err: error }, 'Request failed');

  const isExpectedError = error instanceof AppError;
  const status = isExpectedError
    ? error.status
    : Number.isInteger(error.status) && error.status >= 400 && error.status < 500
      ? error.status
      : 500;
  const message = isExpectedError || status < 500 ? error.message : 'Internal server error';

  res.status(status).json({
    success: false,
    message,
    errors: isExpectedError ? [{ code: error.code }] : [],
  });
});

export default app;
