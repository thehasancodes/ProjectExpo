import nodemailer from 'nodemailer';
import { sql, eq } from 'drizzle-orm';
import { config } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { closeDatabase, getDatabase } from '../../database/index.js';
import { emailOutbox } from '../../database/schema.js';

const maxAttempts = 8;
const idleDelayMs = 1_500;
const transport = config.smtp.host && config.smtp.from
  ? nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    ...(config.smtp.user ? { auth: { user: config.smtp.user, pass: config.smtp.password } } : {}),
  })
  : null;

async function claimBatch() {
  return getDatabase().transaction(async (tx) => {
    const rows = await tx.execute(sql`
      WITH picked AS (
        SELECT id FROM email_outbox
        WHERE (status = 'pending' AND available_at <= now())
          OR (status = 'sending' AND locked_until <= now())
        ORDER BY available_at, created_at
        FOR UPDATE SKIP LOCKED
        LIMIT 10
      )
      UPDATE email_outbox AS outbox
      SET status = 'sending', attempts = outbox.attempts + 1,
          locked_until = now() + interval '3 minutes'
      FROM picked
      WHERE outbox.id = picked.id
      RETURNING outbox.id, outbox.recipient, outbox.subject, outbox.text_body, outbox.html_body, outbox.attempts
    `);
    return rows;
  });
}

async function deliver(row) {
  try {
    if (!transport) throw new Error('SMTP_NOT_CONFIGURED');
    await transport.sendMail({
      from: config.smtp.from,
      to: row.recipient,
      subject: row.subject,
      text: row.text_body,
      html: row.html_body,
    });
    await getDatabase().update(emailOutbox).set({
      status: 'sent', sentAt: new Date(), lockedUntil: null, lastError: null,
    }).where(eq(emailOutbox.id, row.id));
    logger.info({ event: 'notification_email_sent', outboxId: row.id }, 'Notification email sent');
  } catch {
    const finalAttempt = row.attempts >= maxAttempts;
    const delaySeconds = Math.min(3600, 15 * (2 ** Math.max(0, row.attempts - 1)));
    await getDatabase().update(emailOutbox).set({
      status: finalAttempt ? 'failed' : 'pending',
      availableAt: new Date(Date.now() + delaySeconds * 1000),
      lockedUntil: null,
      lastError: 'EMAIL_DELIVERY_FAILED',
    }).where(eq(emailOutbox.id, row.id));
    logger.warn({
      event: 'notification_email_attempt_failed',
      outboxId: row.id,
      attempt: row.attempts,
      finalAttempt,
    }, 'Notification email delivery attempt failed');
  }
}

let stopping = false;
process.once('SIGINT', () => { stopping = true; });
process.once('SIGTERM', () => { stopping = true; });

try {
  logger.info({ configured: Boolean(transport) }, 'Notification email worker started');
  while (!stopping) {
    const rows = await claimBatch();
    if (rows.length === 0) {
      await new Promise((resolve) => setTimeout(resolve, idleDelayMs));
      continue;
    }
    for (const row of rows) await deliver(row);
  }
} finally {
  transport?.close();
  await closeDatabase();
}
