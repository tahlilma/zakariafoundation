import * as webpush from 'web-push';
import { db, now, getSetting, setSetting } from './db.js';
import { config } from './config.js';

let ready = false;

export function vapidPublicKey() {
  let keys = getSetting('vapid');
  if (!keys) {
    keys = webpush.generateVAPIDKeys();
    setSetting('vapid', keys);
  }
  if (!ready) {
    webpush.setVapidDetails(config.vapidSubject, keys.publicKey, keys.privateKey);
    ready = true;
  }
  return keys.publicKey;
}

export function saveSubscription(sub, userId, label) {
  if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth) throw new Error('Invalid subscription');
  db.prepare(`INSERT INTO push_subscriptions (endpoint, keys, user_id, label, created_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(endpoint) DO UPDATE SET keys = excluded.keys, user_id = excluded.user_id, label = excluded.label`)
    .run(sub.endpoint, JSON.stringify(sub.keys), userId, String(label || '').slice(0, 120), now());
}

export function removeSubscription(endpoint) {
  db.prepare('DELETE FROM push_subscriptions WHERE endpoint = ?').run(endpoint);
}

export function listSubscriptions() {
  return db.prepare('SELECT endpoint, label, topics, created_at FROM push_subscriptions ORDER BY created_at DESC').all();
}

/** Send to every admin device that wants this topic. Failures never block the caller. */
export async function notify(topic, payload) {
  vapidPublicKey();
  const subs = db.prepare('SELECT * FROM push_subscriptions').all().filter((s) => {
    try { return JSON.parse(s.topics).includes(topic); } catch { return true; }
  });
  await Promise.all(subs.map(async (s) => {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: JSON.parse(s.keys) }, JSON.stringify(payload), { TTL: 60 * 60 * 24 });
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) removeSubscription(s.endpoint);
      else console.error('[push]', e.statusCode || '', e.message);
    }
  }));
  return subs.length;
}
