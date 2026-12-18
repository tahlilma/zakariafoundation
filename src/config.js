import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const envFile = path.join(ROOT, '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

const env = (k, d = '') => (process.env[k] ?? d).trim();

export const config = {
  port: Number(env('PORT', '3000')),
  production: env('NODE_ENV') === 'production',
  // Public address of the site, used in emails and push links. No trailing slash.
  publicUrl: env('PUBLIC_URL', 'http://localhost:3000').replace(/\/$/, ''),
  uploadsDir: env('UPLOADS_DIR') || path.join(ROOT, 'uploads'),

  adminEmail: env('ADMIN_EMAIL'),
  adminPassword: env('ADMIN_PASSWORD'),

  stripe: {
    secretKey: env('STRIPE_SECRET_KEY'),
    publishableKey: env('STRIPE_PUBLISHABLE_KEY'),
    webhookSecret: env('STRIPE_WEBHOOK_SECRET'),
  },

  smtp: {
    host: env('SMTP_HOST'),
    port: Number(env('SMTP_PORT', '465')),
    secure: env('SMTP_SECURE', 'true') !== 'false',
    user: env('SMTP_USER'),
    pass: env('SMTP_PASS'),
    from: env('MAIL_FROM', 'Zakaria Foundation, USA <inquiry@zakariafoundationusa.com>'),
    replyTo: env('MAIL_REPLY_TO', 'inquiry@zakariafoundationusa.com'),
  },

  // Default recipients for "new donation" and "new message" emails. Editable in Admin > Settings.
  notifyEmails: env('NOTIFY_EMAILS', 'inquiry@zakariafoundationusa.com,zakariafoundationusa@gmail.com')
    .split(',').map((s) => s.trim()).filter(Boolean),

  vapidSubject: env('VAPID_SUBJECT', 'mailto:inquiry@zakariafoundationusa.com'),
};
