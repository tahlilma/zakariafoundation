import express from 'express';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { db, now, getSetting, setSetting } from '../db.js';
import { config } from '../config.js';
import { login, logout, sessionUser, setSessionCookie, clearSessionCookie, requireAdmin, rateLimit, checkPassword, setPassword } from '../auth.js';
import { CONTENT_GROUPS, PROGRAM_IDS } from '../content-schema.js';
import { allValues, saveValues, sectorLabel, sectorOptions } from '../content.js';
import { InputError, getDonation, setDonationStatus, resendReceipt, stripe } from '../donations.js';
import { listEvents, getEvent, createEvent, updateEvent, deleteEvent } from '../events.js';
import { notifyRecipients, sendTestEmail, smtpReady, defaultReceiptNote } from '../mail.js';
import { vapidPublicKey, saveSubscription, removeSubscription, listSubscriptions, notify } from '../push.js';
import { formatMoney, METHOD_LABEL } from '../money.js';

let sharp = null;
try { sharp = (await import('sharp')).default; } catch { console.warn('[upload] sharp not available; images are stored as uploaded'); }

export const auth = express.Router();
export const admin = express.Router();

const wrap = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (e) {
    if (e instanceof InputError) return res.status(400).json({ error: e.message });
    console.error(e);
    res.status(500).json({ error: e.message || 'Something went wrong.' });
  }
};

// ---------- sign in ----------

auth.post('/login', rateLimit('login', 8, 15 * 60 * 1000), (req, res) => {
  const r = login(req.body?.email, req.body?.password);
  if (!r) return res.status(401).json({ error: 'That email and password do not match.' });
  setSessionCookie(res, r.token);
  res.json({ user: { email: r.user.email, name: r.user.name } });
});

auth.post('/logout', (req, res) => {
  const u = sessionUser(req);
  if (u) logout(u.token);
  clearSessionCookie(res);
  res.json({ ok: true });
});

auth.get('/me', (req, res) => {
  const u = sessionUser(req);
  if (!u) return res.status(401).json({ error: 'Please sign in.' });
  res.json({ user: { email: u.email, name: u.name } });
});

admin.use(requireAdmin);

// ---------- dashboard ----------

admin.get('/summary', (req, res) => {
  const totals = db.prepare(`SELECT currency, status, COUNT(*) AS n, SUM(amount_minor) AS total FROM donations WHERE status IN ('approved','pending') GROUP BY currency, status`).all();
  const sum = (cur, st) => totals.find((t) => t.currency === cur && t.status === st) || { n: 0, total: 0 };
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const month = db.prepare(`SELECT currency, SUM(amount_minor) AS total, COUNT(*) AS n FROM donations WHERE status = 'approved' AND COALESCE(approved_at, created_at) >= ? GROUP BY currency`).all(monthStart.toISOString());
  const m = (cur) => month.find((x) => x.currency === cur) || { total: 0, n: 0 };
  res.json({
    approvedUSD: formatMoney(sum('USD', 'approved').total || 0, 'USD'),
    approvedBDT: formatMoney(sum('BDT', 'approved').total || 0, 'BDT'),
    monthUSD: formatMoney(m('USD').total || 0, 'USD'),
    monthBDT: formatMoney(m('BDT').total || 0, 'BDT'),
    approvedCount: sum('USD', 'approved').n + sum('BDT', 'approved').n,
    pendingCount: sum('USD', 'pending').n + sum('BDT', 'pending').n,
    unreadMessages: db.prepare('SELECT COUNT(*) AS n FROM contacts WHERE responded = 0').get().n,
    activeEvents: db.prepare('SELECT COUNT(*) AS n FROM events WHERE published = 1 AND date >= ?').get(new Date().toISOString().slice(0, 10)).n,
    recent: db.prepare(`SELECT * FROM donations WHERE status != 'incomplete' AND status != 'failed' ORDER BY created_at DESC LIMIT 6`).all().map(donationOut),
    setup: {
      email: smtpReady(),
      stripe: Boolean(stripe && config.stripe.publishableKey),
      stripeWebhook: Boolean(config.stripe.webhookSecret),
      pushDevices: listSubscriptions().length,
    },
  });
});

// ---------- donations ----------

function donationOut(d) {
  return {
    ...d,
    amount: formatMoney(d.amount_minor, d.currency),
    amountValue: (d.amount_minor / 100).toFixed(2),
    sectorLabel: sectorLabel(d.sector),
    methodLabel: METHOD_LABEL[d.method],
    duplicateTx: d.transaction_id && d.method !== 'card'
      ? db.prepare('SELECT COUNT(*) AS n FROM donations WHERE method = ? AND upper(transaction_id) = upper(?) AND id != ?').get(d.method, d.transaction_id, d.id).n > 0
      : false,
  };
}

function donationQuery(q) {
  const where = [];
  const args = [];
  const status = q.status || 'all';
  if (status === 'all') where.push(`status IN ('pending','approved','rejected')`);
  else if (status === 'unpaid') where.push(`status IN ('incomplete','failed')`);
  else { where.push('status = ?'); args.push(status); }
  if (q.method && METHOD_LABEL[q.method]) { where.push('method = ?'); args.push(q.method); }
  if (q.q) {
    where.push('(donor_name LIKE ? OR email LIKE ? OR mobile LIKE ? OR transaction_id LIKE ? OR receipt_no LIKE ?)');
    const like = `%${String(q.q).trim()}%`;
    args.push(like, like, like, like, like);
  }
  if (q.from) { where.push('created_at >= ?'); args.push(String(q.from)); }
  if (q.to) { where.push('created_at < ?'); args.push(new Date(new Date(String(q.to)).getTime() + 864e5).toISOString()); }
  return { sql: `WHERE ${where.join(' AND ')}`, args };
}

admin.get('/donations', (req, res) => {
  const { sql, args } = donationQuery(req.query);
  const limit = Math.min(Number(req.query.limit) || 50, 200);
  const offset = Math.max(Number(req.query.offset) || 0, 0);
  const rows = db.prepare(`SELECT * FROM donations ${sql} ORDER BY created_at DESC LIMIT ? OFFSET ?`).all(...args, limit, offset);
  const total = db.prepare(`SELECT COUNT(*) AS n FROM donations ${sql}`).get(...args).n;
  res.json({ donations: rows.map(donationOut), total });
});

admin.get('/donations.csv', (req, res) => {
  const { sql, args } = donationQuery(req.query);
  const rows = db.prepare(`SELECT * FROM donations ${sql} ORDER BY created_at DESC`).all(...args);
  const cols = ['receipt_no', 'created_at', 'donor_name', 'email', 'mobile', 'amount', 'currency', 'program', 'method', 'transaction_id', 'status', 'approved_at', 'receipt_sent_at', 'admin_note'];
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=@\t\r]/.test(s) || /^[+-](?![\d\s()-]+$)/.test(s)) s = `'${s}`; // keep spreadsheet formulas from running, allow phone numbers
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [cols.join(',')].concat(rows.map((d) => [d.receipt_no, d.created_at, d.donor_name, d.email, d.mobile, (d.amount_minor / 100).toFixed(2), d.currency, sectorLabel(d.sector), METHOD_LABEL[d.method], d.transaction_id, d.status, d.approved_at, d.receipt_sent_at, d.admin_note].map(cell).join(',')));
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="donations-${new Date().toISOString().slice(0, 10)}.csv"`);
  res.send('\ufeff' + lines.join('\r\n'));
});

admin.get('/donations/:id', (req, res) => {
  const d = getDonation(req.params.id);
  if (!d) return res.status(404).json({ error: 'Not found' });
  res.json({ donation: donationOut(d) });
});

admin.put('/donations/:id', wrap(async (req, res) => {
  const { donation, receiptSent } = await setDonationStatus(req.params.id, req.body?.status, req.body?.note);
  res.json({ donation: donationOut(donation), receiptSent });
}));

admin.post('/donations/:id/receipt', wrap(async (req, res) => {
  const ok = await resendReceipt(req.params.id);
  res.json({ ok, donation: donationOut(getDonation(req.params.id)) });
}));

admin.delete('/donations/:id', (req, res) => {
  db.prepare('DELETE FROM donations WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// ---------- events ----------

admin.get('/events', (req, res) => res.json({ events: listEvents({ includeDrafts: true }) }));
admin.get('/events/:id', (req, res) => {
  const e = getEvent(req.params.id);
  if (!e) return res.status(404).json({ error: 'Not found' });
  res.json({ event: e });
});
admin.post('/events', wrap(async (req, res) => res.status(201).json({ event: createEvent(req.body || {}) })));
admin.put('/events/:id', wrap(async (req, res) => res.json({ event: updateEvent(req.params.id, req.body || {}) })));
admin.delete('/events/:id', (req, res) => { deleteEvent(req.params.id); res.json({ ok: true }); });

// ---------- program galleries ----------

admin.get('/galleries', (req, res) => {
  const rows = Object.fromEntries(db.prepare('SELECT sector_id, images FROM galleries').all().map((r) => [r.sector_id, JSON.parse(r.images)]));
  res.json({ galleries: PROGRAM_IDS.map((id) => ({ sector_id: id, title: sectorLabel(id), images: rows[id] || [] })) });
});

admin.put('/galleries/:sector', (req, res) => {
  if (!PROGRAM_IDS.includes(req.params.sector)) return res.status(404).json({ error: 'Unknown program' });
  const images = (Array.isArray(req.body?.images) ? req.body.images : []).map(String).filter((u) => /^(\/|https?:\/\/)/.test(u)).slice(0, 100);
  db.prepare('INSERT INTO galleries (sector_id, images, updated_at) VALUES (?, ?, ?) ON CONFLICT(sector_id) DO UPDATE SET images = excluded.images, updated_at = excluded.updated_at')
    .run(req.params.sector, JSON.stringify(images), now());
  res.json({ ok: true, images });
});

// ---------- site content ----------

admin.get('/content', (req, res) => {
  res.json({ groups: CONTENT_GROUPS, values: allValues(), programs: sectorOptions().filter((o) => o.value !== 'general') });
});

admin.put('/content', wrap(async (req, res) => {
  const values = req.body?.values;
  if (!values || typeof values !== 'object') throw new InputError('Nothing to save.');
  try { saveValues(values); } catch (e) { throw new InputError(e.message); }
  res.json({ ok: true, values: allValues() });
}));

// ---------- uploads ----------

fs.mkdirSync(config.uploadsDir, { recursive: true });
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024, files: 20 },
  fileFilter: (req, file, cb) => cb(null, /^image\/(jpeg|png|webp|gif|avif|heic|heif)$/.test(file.mimetype)),
});

admin.post('/upload', upload.array('files', 20), wrap(async (req, res) => {
  if (!req.files?.length) throw new InputError('Please choose image files (JPG, PNG or WebP).');
  const urls = [];
  for (const f of req.files) {
    const base = `${Date.now().toString(36)}-${crypto.randomBytes(5).toString('hex')}`;
    let name;
    if (sharp && f.mimetype !== 'image/gif') {
      try {
        name = `${base}.webp`;
        await sharp(f.buffer).rotate().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(path.join(config.uploadsDir, name));
      } catch {
        name = null;
      }
    }
    if (!name) {
      const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' }[f.mimetype];
      if (!ext) throw new InputError(`${f.originalname} could not be read. Please upload JPG, PNG or WebP.`);
      name = base + ext;
      fs.writeFileSync(path.join(config.uploadsDir, name), f.buffer);
    }
    urls.push(`/uploads/${name}`);
  }
  res.status(201).json({ urls });
}));

// ---------- messages ----------

admin.get('/contacts', (req, res) => {
  res.json({ contacts: db.prepare('SELECT * FROM contacts ORDER BY created_at DESC').all().map((c) => ({ ...c, responded: Boolean(c.responded) })) });
});
admin.put('/contacts/:id', (req, res) => {
  db.prepare('UPDATE contacts SET responded = ? WHERE id = ?').run(req.body?.responded ? 1 : 0, req.params.id);
  res.json({ ok: true });
});
admin.delete('/contacts/:id', (req, res) => {
  db.prepare('DELETE FROM contacts WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// ---------- settings ----------

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

admin.get('/settings', (req, res) => {
  res.json({
    notifyEmails: notifyRecipients(),
    receiptNote: getSetting('receiptNote', defaultReceiptNote()),
    smtpReady: smtpReady(),
    mailFrom: config.smtp.from,
    stripeReady: Boolean(stripe && config.stripe.publishableKey),
    stripeWebhook: Boolean(config.stripe.webhookSecret),
    stripeMode: config.stripe.publishableKey.startsWith('pk_live') ? 'live' : config.stripe.publishableKey ? 'test' : 'off',
    webhookUrl: `${config.publicUrl}/api/stripe/webhook`,
    devices: listSubscriptions(),
    emailLog: db.prepare('SELECT * FROM email_log ORDER BY id DESC LIMIT 30').all(),
    user: { email: req.user.email },
  });
});

admin.put('/settings', wrap(async (req, res) => {
  const b = req.body || {};
  if (b.notifyEmails !== undefined) {
    const list = (Array.isArray(b.notifyEmails) ? b.notifyEmails : String(b.notifyEmails).split(/[,\n]/)).map((s) => s.trim()).filter(Boolean);
    const bad = list.find((e) => !EMAIL.test(e));
    if (bad) throw new InputError(`"${bad}" is not a valid email address.`);
    if (!list.length) throw new InputError('Add at least one email address for donation alerts.');
    setSetting('notifyEmails', list.slice(0, 10));
  }
  if (b.receiptNote !== undefined) setSetting('receiptNote', String(b.receiptNote).slice(0, 2000));
  res.json({ ok: true });
}));

admin.post('/settings/test-email', wrap(async (req, res) => {
  const to = req.body?.to ? [String(req.body.to)] : notifyRecipients();
  const ok = await sendTestEmail(to);
  if (!ok) throw new InputError(smtpReady() ? 'The email could not be sent. See the email log below for the reason.' : 'Email is not set up yet. Add the SMTP settings to the .env file on the server.');
  res.json({ ok: true });
}));

admin.post('/password', wrap(async (req, res) => {
  const { current, next } = req.body || {};
  if (!checkPassword(req.user, current)) throw new InputError('Your current password is not correct.');
  if (String(next || '').length < 10) throw new InputError('Use at least 10 characters for the new password.');
  setPassword(req.user.id, String(next));
  db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(req.user.id, crypto.createHash('sha256').update(req.user.token).digest('hex'));
  res.json({ ok: true });
}));

// ---------- push ----------

admin.get('/push/key', (req, res) => res.json({ publicKey: vapidPublicKey() }));
admin.post('/push/subscribe', wrap(async (req, res) => {
  saveSubscription(req.body?.subscription, req.user.id, req.body?.label);
  res.json({ ok: true });
}));
admin.post('/push/unsubscribe', (req, res) => {
  if (req.body?.endpoint) removeSubscription(String(req.body.endpoint));
  res.json({ ok: true });
});
admin.post('/push/test', wrap(async (req, res) => {
  const n = await notify('donation', { title: 'Notifications are on', body: 'You will be told here about new donations and messages.', url: '/admin/#/', tag: 'test' });
  res.json({ ok: true, devices: n });
}));
