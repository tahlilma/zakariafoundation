import { db, now } from './db.js';
import { FIELDS, PROGRAM_IDS } from './content-schema.js';

let cache = null;

function load() {
  if (cache) return cache;
  cache = new Map();
  for (const row of db.prepare('SELECT key, value FROM content').all()) {
    try { cache.set(row.key, JSON.parse(row.value)); } catch { /* ignore broken row */ }
  }
  return cache;
}

/** Current value of a content field, or its default. */
export function c(key) {
  const stored = load();
  if (stored.has(key)) return stored.get(key);
  const f = FIELDS.get(key);
  if (!f) throw new Error(`Unknown content key: ${key}`);
  return f.default;
}

export function allValues() {
  const out = {};
  for (const key of FIELDS.keys()) out[key] = c(key);
  return out;
}

function clean(field, value) {
  if (field.type === 'list') {
    if (!Array.isArray(value)) throw new Error(`${field.label}: expected a list`);
    return value.slice(0, 60).map((item) => {
      const o = {};
      for (const sub of field.item) o[sub.name] = String(item?.[sub.name] ?? '').slice(0, 4000);
      return o;
    });
  }
  return String(value ?? '').slice(0, 20000);
}

/** Save several fields at once. Unknown keys are rejected. */
export function saveValues(values) {
  const stmt = db.prepare('INSERT INTO content (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at');
  const reset = db.prepare('DELETE FROM content WHERE key = ?');
  const ts = now();
  for (const [key, value] of Object.entries(values)) {
    const f = FIELDS.get(key);
    if (!f) throw new Error(`Unknown field: ${key}`);
    if (value === null) { reset.run(key); continue; }
    stmt.run(key, JSON.stringify(clean(f, value)), ts);
  }
  cache = null;
}

export function program(id) {
  if (!PROGRAM_IDS.includes(id)) return null;
  const k = (s) => c(`program.${id}.${s}`);
  return {
    id,
    title: k('title'),
    description: k('description'),
    details: k('details'),
    image: k('image'),
    heroImage: k('heroImage'),
    heroText: k('heroText'),
    heroButton: k('heroButton'),
    impact: k('impact'),
    about: k('about'),
    features: k('features').map((f) => f.text),
    quote: k('quote'),
    quoteSource: k('quoteSource'),
  };
}

export const programs = () => PROGRAM_IDS.map(program);

export function sectorLabel(id) {
  if (id === 'general') return c('donate.form.generalFund');
  return program(id)?.title || id;
}

export function sectorOptions() {
  return [{ value: 'general', label: c('donate.form.generalFund') }, ...programs().map((p) => ({ value: p.id, label: p.title }))];
}
