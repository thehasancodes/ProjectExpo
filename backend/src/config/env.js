import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: process.env.NODE_ENV === 'test' ? '.env.test' : '.env' });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().min(1).default('127.0.0.1'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  CORS_ORIGINS: z.string()
    .default('http://localhost:5173')
    .transform((value) => value.split(',').map((origin) => origin.trim()))
    .pipe(z.array(z.url())),
  DATABASE_URL: z.string()
    .regex(/^postgres(ql)?:\/\//, 'must use a PostgreSQL connection URL')
    .optional(),
  AUTH_ACCESS_TOKEN_SECRET: z.string().min(32).optional(),
  FRONTEND_BASE_URL: z.url().default('http://localhost:5173'),
  FRONTEND_AUTH_CALLBACK_URL: z.url().default('http://localhost:5173/auth/callback'),
  GOOGLE_CLIENT_ID: z.string().min(1).optional(),
  GOOGLE_CLIENT_SECRET: z.string().min(1).optional(),
  GOOGLE_REDIRECT_URI: z.url().optional(),
  OBJECT_STORAGE_ENDPOINT: z.url().optional(),
  OBJECT_STORAGE_REGION: z.string().min(1).optional(),
  OBJECT_STORAGE_BUCKET: z.string().min(1).optional(),
  OBJECT_STORAGE_ACCESS_KEY_ID: z.string().min(1).optional(),
  OBJECT_STORAGE_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  OBJECT_STORAGE_FORCE_PATH_STYLE: z.enum(['true', 'false']).default('true').transform((value) => value === 'true'),
  REDIS_URL: z.url().optional(),
  MEDIA_MAX_UPLOAD_BYTES: z.coerce.number().int().min(1).max(2_147_483_647).default(30 * 1024 * 1024),
  FFMPEG_PATH: z.string().min(1).default('ffmpeg'),
  FFPROBE_PATH: z.string().min(1).default('ffprobe'),
  SMTP_HOST: z.string().min(1).optional(),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
  SMTP_FROM: z.string().email().optional(),
  SMTP_SECURE: z.enum(['true', 'false']).default('false').transform((value) => value === 'true'),
  AUTH_COOKIE_SAME_SITE: z.enum(['strict', 'lax', 'none']).default('lax'),
}).superRefine((values, ctx) => {
  const googleValues = [
    values.GOOGLE_CLIENT_ID,
    values.GOOGLE_CLIENT_SECRET,
    values.GOOGLE_REDIRECT_URI,
  ];
  const hasAnyGoogleValue = googleValues.some((value) => value !== undefined);
  const hasAllGoogleValues = googleValues.every((value) => value !== undefined);

  if (hasAnyGoogleValue && !hasAllGoogleValues) {
    ctx.addIssue({
      code: 'custom',
      message: 'GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI must be set together',
      path: ['GOOGLE_CLIENT_ID'],
    });
  }

  if (Boolean(values.SMTP_USER) !== Boolean(values.SMTP_PASSWORD)) {
    ctx.addIssue({
      code: 'custom',
      message: 'SMTP_USER and SMTP_PASSWORD must be set together',
      path: ['SMTP_USER'],
    });
  }

  if (values.AUTH_COOKIE_SAME_SITE === 'none' && values.NODE_ENV !== 'production') {
    ctx.addIssue({
      code: 'custom',
      message: 'AUTH_COOKIE_SAME_SITE=none requires NODE_ENV=production and HTTPS',
      path: ['AUTH_COOKIE_SAME_SITE'],
    });
  }

  const storageValues = [
    values.OBJECT_STORAGE_ENDPOINT,
    values.OBJECT_STORAGE_REGION,
    values.OBJECT_STORAGE_BUCKET,
    values.OBJECT_STORAGE_ACCESS_KEY_ID,
    values.OBJECT_STORAGE_SECRET_ACCESS_KEY,
  ];
  const hasAnyStorageValue = storageValues.some((value) => value !== undefined);
  const hasAllStorageValues = storageValues.every((value) => value !== undefined);
  if (hasAnyStorageValue && !hasAllStorageValues) {
    ctx.addIssue({
      code: 'custom',
      message: 'All OBJECT_STORAGE_* endpoint, region, bucket, and credential values must be set together',
      path: ['OBJECT_STORAGE_ENDPOINT'],
    });
  }

  if (values.NODE_ENV === 'production' && (!hasAllStorageValues || !values.REDIS_URL)) {
    ctx.addIssue({
      code: 'custom',
      message: 'Complete object storage and REDIS_URL settings are required in production',
      path: ['OBJECT_STORAGE_ENDPOINT'],
    });
  }

  if (values.NODE_ENV === 'production') {
    const requiredProductionSettings = [
      ['DATABASE_URL', values.DATABASE_URL],
      ['AUTH_ACCESS_TOKEN_SECRET', values.AUTH_ACCESS_TOKEN_SECRET],
      ['GOOGLE_CLIENT_ID', values.GOOGLE_CLIENT_ID],
      ['GOOGLE_CLIENT_SECRET', values.GOOGLE_CLIENT_SECRET],
      ['GOOGLE_REDIRECT_URI', values.GOOGLE_REDIRECT_URI],
      ['SMTP_HOST', values.SMTP_HOST],
      ['SMTP_FROM', values.SMTP_FROM],
    ];

    for (const [setting, value] of requiredProductionSettings) {
      if (!value) {
        ctx.addIssue({
          code: 'custom',
          message: `${setting} is required in production`,
          path: [setting],
        });
      }
    }
  }
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  const details = result.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ');
  throw new Error(`Invalid environment configuration: ${details}`);
}

export const config = Object.freeze({
  nodeEnv: result.data.NODE_ENV,
  host: result.data.HOST,
  port: result.data.PORT,
  corsOrigins: result.data.CORS_ORIGINS,
  databaseUrl: result.data.DATABASE_URL,
  authAccessTokenSecret: result.data.AUTH_ACCESS_TOKEN_SECRET,
  frontendBaseUrl: result.data.FRONTEND_BASE_URL,
  frontendAuthCallbackUrl: result.data.FRONTEND_AUTH_CALLBACK_URL,
  objectStorage: result.data.OBJECT_STORAGE_ENDPOINT
    ? {
      endpoint: result.data.OBJECT_STORAGE_ENDPOINT,
      region: result.data.OBJECT_STORAGE_REGION,
      bucket: result.data.OBJECT_STORAGE_BUCKET,
      accessKeyId: result.data.OBJECT_STORAGE_ACCESS_KEY_ID,
      secretAccessKey: result.data.OBJECT_STORAGE_SECRET_ACCESS_KEY,
      forcePathStyle: result.data.OBJECT_STORAGE_FORCE_PATH_STYLE,
    }
    : undefined,
  redisUrl: result.data.REDIS_URL,
  mediaMaxUploadBytes: result.data.MEDIA_MAX_UPLOAD_BYTES,
  ffmpegPath: result.data.FFMPEG_PATH,
  ffprobePath: result.data.FFPROBE_PATH,
  authCookieSameSite: result.data.AUTH_COOKIE_SAME_SITE,
  google: result.data.GOOGLE_CLIENT_ID
    ? {
      clientId: result.data.GOOGLE_CLIENT_ID,
      clientSecret: result.data.GOOGLE_CLIENT_SECRET,
      redirectUri: result.data.GOOGLE_REDIRECT_URI,
    }
    : undefined,
  smtp: {
    host: result.data.SMTP_HOST,
    port: result.data.SMTP_PORT,
    user: result.data.SMTP_USER,
    password: result.data.SMTP_PASSWORD,
    from: result.data.SMTP_FROM,
    secure: result.data.SMTP_SECURE,
  },
});
