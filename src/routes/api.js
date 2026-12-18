import express from 'express';
import { db, now, uid } from '../db.js';
import { config } from '../config.js';
import { rateLimit } from '../auth.js';
import { stripe, InputError, createManualDonation, createCardIntent, confirmCardPayment, markCardFailed, publicDonation, getDonationByToken } from '../donations.js';
import { sendAdminContactAlert } from '../mail.js';
import { notify } from '../push.js';
import { listEvents, getEvent } from '../events.js';

export const api = express.Router();

/** Stripe needs the raw body to check the signature, so this is mounted before express.json(). */
export async function stripeWebhook(req, res) {
  if (!stripe || !config.stripe.webhookSecret) return res.status(400).send('Webhook not configured');
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.get('stripe-signature'), config.stripe.webhookSecret);
  } catch (e) {
    return res.status(400).send(`Webhook error: ${e.message}`);
  }
  try {
    if (event.type === 'payment_intent.succeeded') await confirmCardPayment(event.data.object.id);
    if (event.type === 'payment_intent.payment_failed' || event.type === 'payment_intent.canceled') markCardFailed(event.data.object.id);
  } catch (e) {
    if (!(e instanceof InputError)) { console.error('[stripe webhook]', e); return res.status(500).send('error'); }
  }
  res.json({ received: true });
}

const wrap = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (e) {
    if (e instanceof InputError) return res.status(400).json({ error: e.message });
    if (e?.type?.startsWith?.('Stripe')) { console.error('[stripe]', e.message); return res.status(402).json({ error: e.message }); }
    console.error(e);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
};

api.get('/config', (req, res) => res.json({ stripePublishableKey: config.stripe.publishableKey || null }));

api.get('/events', (req, res) => res.json({ events: listEvents({ status: req.query.status }) }));
api.get('/events/:slug', (req, res) => {
  const e = getEvent(req.params.slug);
  if (!e || !e.published) return res.status(404).json({ error: 'Event not found' });
  res.json({ event: e });
});

api.get('/galleries', (req, res) => {
  const rows = db.prepare('SELECT sector_id, images FROM galleries').all();
  res.json({ galleries: rows.map((r) => ({ sector_id: r.sector_id, images: JSON.parse(r.images) })) });
});

const donationLimit = rateLimit('donate', 12, 10 * 60 * 1000);

api.post('/donations', donationLimit, wrap(async (req, res) => {
  const d = createManualDonation(req.body || {});
  res.status(201).json({ ok: true, token: d.public_token, donation: publicDonation(d) });
}));

api.post('/stripe/intent', donationLimit, wrap(async (req, res) => {
  const { donation, clientSecret } = await createCardIntent(req.body || {});
  res.status(201).json({ clientSecret, token: donation.public_token, donation: publicDonation(donation) });
}));

api.post('/stripe/confirm', wrap(async (req, res) => {
  const { donation, paid, status } = await confirmCardPayment(req.body?.paymentIntentId);
  if (donation.public_token !== req.body?.token) throw new InputError('Payment not found.');
  res.json({ paid, status, token: donation.public_token, donation: publicDonation(donation) });
}));

api.get('/donations/status/:token', (req, res) => {
  const d = getDonationByToken(req.params.token);
  if (!d) return res.status(404).json({ error: 'Not found' });
  res.json({ donation: publicDonation(d) });
});

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
api.post('/contacts', rateLimit('contact', 6, 10 * 60 * 1000), wrap(async (req, res) => {
  const b = req.body || {};
  if (b.website) return res.status(201).json({ ok: true }); // hidden honeypot field
  const m = {
    id: uid(),
    first_name: String(b.firstName ?? '').trim().slice(0, 80),
    last_name: String(b.lastName ?? '').trim().slice(0, 80),
    email: String(b.email ?? '').trim().slice(0, 200),
    phone: String(b.phone ?? '').trim().slice(0, 40),
    subject: String(b.subject ?? '').trim().slice(0, 200),
    message: String(b.message ?? '').trim().slice(0, 5000),
    created_at: now(),
  };
  if (!m.first_name) throw new InputError('Please enter your first name.');
  if (!EMAIL.test(m.email)) throw new InputError('Please enter a valid email address.');
  if (m.message.length < 5) throw new InputError('Please write a short message.');
  db.prepare('INSERT INTO contacts (id, first_name, last_name, email, phone, subject, message, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(m.id, m.first_name, m.last_name, m.email, m.phone, m.subject, m.message, m.created_at);
  setImmediate(async () => {
    try {
      await sendAdminContactAlert(m);
      await notify('contact', { title: `New message from ${m.first_name} ${m.last_name}`.trim(), body: m.subject || m.message.slice(0, 120), url: `/admin/#/messages/${m.id}`, tag: `contact-${m.id}` });
    } catch (e) { console.error('[contact]', e); }
  });
  res.status(201).json({ ok: true });
}));

api.use((req, res) => res.status(404).json({ error: 'Not found' }));
