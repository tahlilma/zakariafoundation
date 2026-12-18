import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { db, now, uid } from './db.js';
import { config } from './config.js';

const COOKIE = 'zf_admin';
const DAYS = 30;
const hash = (t) => crypto.createHash('sha256').update(t).digest('hex');

export function ensureAdmin() {
  const count = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (count > 0) return;
  if (!config.adminEmail || !config.adminPassword) {
    console.warn('[auth] No admin user yet. Set ADMIN_EMAIL and ADMIN_PASSWORD in .env and restart to create one.');
    return;
  }
  db.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)')
    .run(uid(), config.adminEmail.toLowerCase(), 'Administrator', bcrypt.hashSync(config.adminPassword, 12), now());
  console.log(`[auth] Created admin user ${config.adminEmail}`);
}

export function setPassword(userId, password) {
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(password, 12), userId);
}

export function checkPassword(user, password) {
  return bcrypt.compareSync(String(password || ''), user.password_hash);
}

export function login(email, password) {
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email || '').trim().toLowerCase());
  if (!user || !checkPassword(user, password)) return null;
  const token = crypto.randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + DAYS * 864e5).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)').run(hash(token), user.id, now(), expires);
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now());
  return { token, user };
}

export function logout(token) {
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hash(token));
}

function readCookie(req, name) {
  const header = req.headers.cookie || '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

export function sessionUser(req) {
  const token = readCookie(req, COOKIE);
  if (!token) return null;
  const row = db.prepare(`SELECT u.id, u.email, u.name, u.password_hash, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`).get(hash(token));
  if (!row || row.expires_at < now()) return null;
  return { ...row, token };
}

export function setSessionCookie(res, token) {
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.production,
    maxAge: DAYS * 864e5,
    path: '/',
  });
}

export function clearSessionCookie(res) {
  res.clearCookie(COOKIE, { path: '/' });
}

/** Express middleware: signed-in admin, and a JSON header on writes (blocks cross-site form posts). */
export function requireAdmin(req, res, next) {
  const user = sessionUser(req);
  if (!user) return res.status(401).json({ error: 'Please sign in.' });
  if (req.method !== 'GET' && req.get('x-requested-with') !== 'zf-admin') {
    return res.status(403).json({ error: 'Request blocked.' });
  }
  req.user = user;
  next();
}

// Small in-memory limiter for login and public forms.
const hits = new Map();
export function rateLimit(name, max, windowMs) {
  return (req, res, next) => {
    const key = `${name}:${req.ip}`;
    const t = Date.now();
    const list = (hits.get(key) || []).filter((x) => t - x < windowMs);
    if (list.length >= max) return res.status(429).json({ error: 'Too many attempts. Please wait a few minutes and try again.' });
    list.push(t);
    hits.set(key, list);
    next();
  };
}
