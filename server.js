// Zakaria Foundation, USA — website, admin app and donation API.
// Developed and sponsored by Cursor Studios (https://cursorstudios.net).
import express from 'express';
import path from 'node:path';
import { config, ROOT } from './src/config.js';
import { db } from './src/db.js';
import { ensureAdmin } from './src/auth.js';
import { seed } from './src/seed.js';
import { PROGRAM_IDS } from './src/content-schema.js';
import { api, stripeWebhook } from './src/routes/api.js';
import { auth, admin } from './src/routes/admin.js';
import { listEvents, getEvent } from './src/events.js';
import { getDonationByToken, publicDonation } from './src/donations.js';
import * as pages from './src/views/pages.js';

ensureAdmin();
seed();

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  next();
});

// Stripe webhook needs the untouched body.
app.post('/api/stripe/webhook', express.raw({ type: 'application/json' }), stripeWebhook);
app.use(express.json({ limit: '2mb' }));

app.use('/api/auth', auth);
app.use('/api/admin', admin);
app.use('/api', api);

const day = 24 * 3600 * 1000;
app.use('/uploads', express.static(config.uploadsDir, { maxAge: 30 * day, immutable: true }));
app.use('/fonts', express.static(path.join(ROOT, 'public', 'fonts'), { maxAge: 365 * day, immutable: true }));
app.use('/img', express.static(path.join(ROOT, 'public', 'img'), { maxAge: 7 * day }));
app.use('/vendor/lenis', express.static(path.join(ROOT, 'node_modules', 'lenis', 'dist'), { maxAge: 7 * day }));
app.use(express.static(path.join(ROOT, 'public'), { maxAge: '1h', index: false }));

// Admin app (installable PWA). The service worker must not be cached.
app.use('/admin', (req, res, next) => {
  if (req.path === '/sw.js') res.setHeader('Cache-Control', 'no-cache');
  next();
}, express.static(path.join(ROOT, 'admin'), { index: 'index.html', maxAge: 0 }));

// Public pages
const send = (res, htmlStr, status = 200) => res.status(status).type('html').setHeader('Cache-Control', 'no-cache').send(htmlStr);

app.get('/', (req, res) => send(res, pages.home()));
app.get('/about', (req, res) => send(res, pages.about()));
app.get('/programs', (req, res) => send(res, pages.programsPage()));
app.get('/program/:id', (req, res) => {
  if (!PROGRAM_IDS.includes(req.params.id)) return send(res, pages.notFound(), 404);
  const row = db.prepare('SELECT images FROM galleries WHERE sector_id = ?').get(req.params.id);
  send(res, pages.programPage(req.params.id, row ? JSON.parse(row.images) : []));
});
app.get('/events', (req, res) => send(res, pages.eventsPage(listEvents({ status: 'all' }), 'all')));
app.get('/events/active', (req, res) => send(res, pages.eventsPage(listEvents({ status: 'active' }), 'active')));
app.get('/events/past', (req, res) => send(res, pages.eventsPage(listEvents({ status: 'past' }), 'past')));
app.get('/event/:slug', (req, res) => {
  const e = getEvent(req.params.slug);
  if (!e || !e.published) return send(res, pages.notFound(), 404);
  send(res, pages.eventPage(e));
});
app.get('/donate', (req, res) => send(res, pages.donatePage(req.query)));
app.get('/donation-success', (req, res) => {
  // Card payments that needed a bank check come back here with Stripe's parameters.
  if (req.query.payment_intent && !req.query.confirmed) return send(res, pages.processingPage());
  const d = getDonationByToken(req.query.t);
  if (!d || d.status === 'incomplete' || d.status === 'failed') return res.redirect('/donate');
  send(res, pages.donationThanks(publicDonation(d)));
});
app.get('/contact', (req, res) => send(res, pages.contactPage()));
app.get('/contact-success', (req, res) => send(res, pages.contactThanks()));
app.get('/webmail', (req, res) => res.redirect(process.env.WEBMAIL_URL || `https://${req.hostname}:2096`));

app.get('/robots.txt', (req, res) => res.type('text').send(`User-agent: *\nDisallow: /admin/\nDisallow: /api/\nSitemap: ${config.publicUrl}/sitemap.xml\n`));
app.get('/sitemap.xml', (req, res) => {
  const urls = ['/', '/about', '/programs', '/events', '/events/active', '/events/past', '/donate', '/contact',
    ...PROGRAM_IDS.map((id) => `/program/${id}`), ...listEvents().map((e) => `/event/${e.slug}`)];
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${config.publicUrl}${u}</loc></url>`).join('')}</urlset>`);
});

app.use((req, res) => send(res, pages.notFound(), 404));
app.use((err, req, res, next) => {
  console.error(err);
  if (req.path.startsWith('/api/')) return res.status(500).json({ error: 'Something went wrong.' });
  res.status(500).type('text').send('Something went wrong. Please try again.');
});

app.listen(config.port, () => {
  console.log(`Zakaria Foundation site running on http://localhost:${config.port}`);
});
