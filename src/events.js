import { db, now, uid } from './db.js';
import { richText, stripTags } from './html.js';
import { InputError } from './donations.js';
import { PROGRAM_IDS } from './content-schema.js';

const row = (e) => e && ({ ...e, images: JSON.parse(e.images || '[]'), published: Boolean(e.published) });

const today = () => new Date().toISOString().slice(0, 10);

/** Active = today or later; past = before today (event dates are whole days). */
export function listEvents({ status = 'all', includeDrafts = false } = {}) {
  const where = [];
  const args = [];
  if (!includeDrafts) where.push('published = 1');
  if (status === 'active') { where.push('date >= ?'); args.push(today()); }
  if (status === 'past') { where.push('date < ?'); args.push(today()); }
  const order = status === 'active' ? 'date ASC' : 'date DESC';
  const sql = `SELECT * FROM events ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ${order}, created_at DESC`;
  return db.prepare(sql).all(...args).map(row);
}

export const getEvent = (slugOrId) => row(db.prepare('SELECT * FROM events WHERE slug = ? OR id = ?').get(slugOrId, slugOrId));

export const isActive = (e) => e.date >= today();

function slugify(s) {
  return String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'event';
}

function uniqueSlug(base, id) {
  let slug = base;
  for (let i = 2; db.prepare('SELECT 1 FROM events WHERE slug = ? AND id != ?').get(slug, id || ''); i++) slug = `${base}-${i}`;
  return slug;
}

function clean(b) {
  const title = String(b.title ?? '').trim().slice(0, 200);
  if (!title) throw new InputError('Please give the event a title.');
  const date = String(b.date ?? '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new InputError('Please choose a date.');
  const images = Array.isArray(b.images) ? b.images.map(String).filter((u) => /^(\/|https?:\/\/)/.test(u)).slice(0, 40) : [];
  const sector = PROGRAM_IDS.includes(b.sector) ? b.sector : '';
  const mapUrl = String(b.map_url ?? '').trim();
  return {
    title,
    description: String(b.description ?? '').trim().slice(0, 600) || stripTags(b.content).slice(0, 200),
    content: richText(b.content),
    date,
    location: String(b.location ?? '').trim().slice(0, 200),
    map_url: /^https?:\/\//.test(mapUrl) ? mapUrl.slice(0, 1000) : '',
    images: JSON.stringify(images),
    sector,
    published: b.published === false ? 0 : 1,
  };
}

export function createEvent(b) {
  const v = clean(b);
  const id = uid();
  const ts = now();
  db.prepare(`INSERT INTO events (id, slug, title, description, content, date, location, map_url, images, sector, published, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(id, uniqueSlug(slugify(b.slug || v.title), id), v.title, v.description, v.content, v.date, v.location, v.map_url, v.images, v.sector, v.published, ts, ts);
  return getEvent(id);
}

export function updateEvent(id, b) {
  const existing = getEvent(id);
  if (!existing) throw new InputError('Event not found.');
  const v = clean(b);
  const slug = b.slug ? uniqueSlug(slugify(b.slug), id) : existing.slug;
  db.prepare(`UPDATE events SET slug = ?, title = ?, description = ?, content = ?, date = ?, location = ?, map_url = ?, images = ?, sector = ?, published = ?, updated_at = ? WHERE id = ?`)
    .run(slug, v.title, v.description, v.content, v.date, v.location, v.map_url, v.images, v.sector, v.published, now(), id);
  return getEvent(id);
}

export function deleteEvent(id) {
  db.prepare('DELETE FROM events WHERE id = ?').run(id);
}
