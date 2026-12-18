import fs from 'node:fs';
import path from 'node:path';
import { db, now, getSetting, setSetting } from './db.js';
import { ROOT } from './config.js';

/** First run only: bring over the events that were on the previous site. */
export function seed() {
  if (getSetting('seededEvents')) return;
  const file = path.join(ROOT, 'src', 'seed', 'events.json');
  if (fs.existsSync(file)) {
    const events = JSON.parse(fs.readFileSync(file, 'utf8'));
    const stmt = db.prepare(`INSERT OR IGNORE INTO events (id, slug, title, description, content, date, location, map_url, images, sector, published, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
    for (const e of events) {
      const sector = /hous/i.test(e.title) ? 'housing-assistance' : /self|rikshaw/i.test(e.title) ? 'self-reliance' : '';
      stmt.run(e.id, e.slug, e.title, e.description || '', e.content || '', e.date, e.location || '', e.map_url || '', JSON.stringify(e.images || []), sector, e.published ? 1 : 0, e.created_at || now(), e.updated_at || now());
    }
    console.log(`[seed] Imported ${events.length} events from the previous site`);
  }
  setSetting('seededEvents', true);
}
