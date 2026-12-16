import pino from 'pino';
import { config } from './env.js';

export const logger = pino({
  level: config.nodeEnv === 'test' ? 'silent' : 'info',
  redact: [
    'req.headers.authorization',
    'req.headers.cookie',
    'res.headers.set-cookie',
  ],
});
