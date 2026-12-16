import nodemailer from 'nodemailer';
import { config } from '../../config/env.js';
import { AppError } from '../../utils/app-error.js';

function smtpSettings() {
  const { host, port, user, password, from, secure } = config.smtp;
  if (!host || !from || Boolean(user) !== Boolean(password)) {
    throw new AppError(503, 'EMAIL_NOT_CONFIGURED', 'Verification email delivery is not configured');
  }

  return { host, port, user, password, from, secure };
}

export function assertEmailDeliveryConfigured() {
  smtpSettings();
}

export async function sendVerificationEmail({ email, name, token }) {
  const { host, port, user, password, from, secure } = smtpSettings();
  const transport = nodemailer.createTransport({
    host,
    port,
    secure,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    ...(user ? { auth: { user, pass: password } } : {}),
  });
  const verificationUrl = new URL('/verify-email', config.frontendBaseUrl);
  verificationUrl.hash = new URLSearchParams({ token }).toString();

  try {
    await transport.sendMail({
      from,
      to: email,
      subject: 'Verify your Practice School account',
      text: `Hello ${name}, verify your account using this link: ${verificationUrl.toString()}`,
      html: `<p>Hello ${escapeHtml(name)},</p><p><a href="${escapeHtml(verificationUrl.toString())}">Verify your account</a></p><p>This link expires in 24 hours.</p>`,
    });
  } finally {
    transport.close();
  }
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character]);
}
