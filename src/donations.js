import crypto from 'node:crypto';
import Stripe from 'stripe';
import { db, now, uid, tx, getSetting, setSetting } from './db.js';
import { config } from './config.js';
import { PROGRAM_IDS } from './content-schema.js';
import { sectorLabel } from './content.js';
import { parseAmount, checkLimits, formatMoney, CURRENCY_BY_METHOD, COUNTRY_BY_METHOD, METHOD_LABEL } from './money.js';
import { sendAdminDonationAlert, sendDonorAcknowledgement, sendDonorReceipt } from './mail.js';
import { notify } from './push.js';

export const stripe = config.stripe.secretKey ? new Stripe(config.stripe.secretKey) : null;

export class InputError extends Error {}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(input, method) {
  const donorName = String(input.donorName ?? '').trim();
  const email = String(input.email ?? '').trim().toLowerCase();
  const mobile = String(input.mobile ?? '').trim();
  const sector = String(input.sector ?? 'general');
  if (donorName.length < 2 || donorName.length > 120) throw new InputError('Please enter your name.');
  if (!EMAIL.test(email) || email.length > 200) throw new InputError('Please enter a valid email address.');
  if (!/^[+\d][\d\s()-]{5,24}$/.test(mobile)) throw new InputError('Please enter a valid mobile number.');
  if (sector !== 'general' && !PROGRAM_IDS.includes(sector)) throw new InputError('Please choose where your donation should go.');
  const currency = CURRENCY_BY_METHOD[method];
  if (!currency) throw new InputError('Please choose a payment method.');
  const amount = parseAmount(input.amount);
  if (amount === null) throw new InputError('Please enter an amount with up to two decimals, for example 25.00.');
  const limit = checkLimits(amount, currency);
  if (limit) throw new InputError(limit);
  return { donorName, email, mobile, sector, amount, currency };
}

function nextReceiptNo() {
  const year = new Date().getFullYear();
  const counter = getSetting('receiptCounter', { year, n: 0 });
  const n = counter.year === year ? counter.n + 1 : 1;
  setSetting('receiptCounter', { year, n });
  return `ZF-${year}-${String(n).padStart(5, '0')}`;
}

function insert(v, method, status, transactionId = '') {
  return tx(() => {
    const id = uid();
    const ts = now();
    const receipt = nextReceiptNo();
    db.prepare(`INSERT INTO donations (id, receipt_no, public_token, donor_name, email, mobile, amount_minor, currency, sector, method, country, transaction_id, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(id, receipt, crypto.randomBytes(18).toString('base64url'), v.donorName, v.email, v.mobile, v.amount, v.currency, v.sector, method, COUNTRY_BY_METHOD[method], transactionId, status, ts, ts);
    return getDonation(id);
  });
}

export const getDonation = (id) => db.prepare('SELECT * FROM donations WHERE id = ?').get(id);
export const getDonationByToken = (token) => db.prepare('SELECT * FROM donations WHERE public_token = ?').get(String(token || ''));

function pushDonation(d) {
  const amount = formatMoney(d.amount_minor, d.currency);
  return notify('donation', {
    title: d.status === 'approved' ? `Donation received: ${amount}` : `Donation to verify: ${amount}`,
    body: `${d.donor_name} · ${METHOD_LABEL[d.method]} · ${sectorLabel(d.sector)}`,
    url: `/admin/#/donations/${d.id}`,
    tag: `donation-${d.id}`,
  });
}

// Run side effects after the response; never let a mail or push failure surface to the donor.
const later = (fn) => setImmediate(() => Promise.resolve().then(fn).catch((e) => console.error('[donations]', e)));

/** bKash, Nagad or Zelle: donor reports a transaction ID; admin verifies it. */
export function createManualDonation(input) {
  const method = String(input.method || '');
  if (!['bkash', 'nagad', 'zelle'].includes(method)) throw new InputError('Please choose a payment method.');
  const v = validate(input, method);
  const txid = String(input.transactionId ?? '').trim();
  if (!/^[A-Za-z0-9-]{4,64}$/.test(txid)) throw new InputError('Please enter the transaction ID exactly as shown in your app.');
  const dup = db.prepare('SELECT id FROM donations WHERE method = ? AND upper(transaction_id) = upper(?)').get(method, txid);
  if (dup) throw new InputError('This transaction ID has already been submitted. If you made a new payment, please check the ID.');
  const d = insert(v, method, 'pending', txid);
  later(async () => {
    await sendAdminDonationAlert(d);
    db.prepare('UPDATE donations SET admin_notified_at = ? WHERE id = ?').run(now(), d.id);
    await pushDonation(d);
    if (await sendDonorAcknowledgement(d)) db.prepare('UPDATE donations SET donor_ack_sent_at = ? WHERE id = ?').run(now(), d.id);
  });
  return d;
}

/** Card: create the donation as "incomplete" and a Stripe PaymentIntent for it. */
export async function createCardIntent(input) {
  if (!stripe) throw new InputError('Card payments are not available right now. Please use Zelle, or try again later.');
  const v = validate(input, 'card');
  const d = insert(v, 'card', 'incomplete');
  const intent = await stripe.paymentIntents.create({
    amount: v.amount,
    currency: 'usd',
    automatic_payment_methods: { enabled: true },
    description: `Donation to ${sectorLabel(v.sector)} (${d.receipt_no})`,
    metadata: { donation_id: d.id, receipt_no: d.receipt_no, sector: v.sector, donor_name: v.donorName },
  }, { idempotencyKey: `donation-${d.id}` });
  db.prepare('UPDATE donations SET stripe_payment_intent = ?, updated_at = ? WHERE id = ?').run(intent.id, now(), d.id);
  return { donation: getDonation(d.id), clientSecret: intent.client_secret };
}

/** Called from the browser after payment and from the Stripe webhook. Safe to call twice. */
export async function confirmCardPayment(paymentIntentId) {
  if (!stripe) throw new InputError('Card payments are not set up.');
  const intent = await stripe.paymentIntents.retrieve(String(paymentIntentId));
  const id = intent.metadata?.donation_id;
  const d = id && getDonation(id);
  if (!d || d.stripe_payment_intent !== intent.id) throw new InputError('Payment not found.');
  if (intent.status !== 'succeeded') return { donation: d, paid: false, status: intent.status };
  if (intent.amount_received !== d.amount_minor) console.warn('[stripe] amount mismatch', intent.id, intent.amount_received, d.amount_minor);
  const ts = now();
  const changed = db.prepare(`UPDATE donations SET status = 'approved', approved_at = ?, updated_at = ?, transaction_id = ? WHERE id = ? AND status != 'approved'`)
    .run(ts, ts, intent.latest_charge ? String(intent.latest_charge) : intent.id, d.id).changes;
  const fresh = getDonation(d.id);
  if (changed) {
    later(async () => {
      await sendAdminDonationAlert(fresh);
      db.prepare('UPDATE donations SET admin_notified_at = ? WHERE id = ?').run(now(), d.id);
      await pushDonation(fresh);
      if (await sendDonorReceipt(fresh)) db.prepare('UPDATE donations SET receipt_sent_at = ? WHERE id = ?').run(now(), d.id);
    });
  }
  return { donation: fresh, paid: true };
}

export function markCardFailed(paymentIntentId) {
  db.prepare(`UPDATE donations SET status = 'failed', updated_at = ? WHERE stripe_payment_intent = ? AND status = 'incomplete'`).run(now(), paymentIntentId);
}

/** Admin changes a status. Approving a donation emails the donor's receipt once. */
export async function setDonationStatus(id, status, note) {
  if (!['pending', 'approved', 'rejected'].includes(status)) throw new InputError('Unknown status.');
  const d = getDonation(id);
  if (!d) throw new InputError('Donation not found.');
  const ts = now();
  db.prepare('UPDATE donations SET status = ?, updated_at = ?, approved_at = CASE WHEN ? = \'approved\' THEN COALESCE(approved_at, ?) ELSE approved_at END, admin_note = COALESCE(?, admin_note) WHERE id = ?')
    .run(status, ts, status, ts, note ?? null, id);
  const fresh = getDonation(id);
  let receiptSent = false;
  if (status === 'approved' && !fresh.receipt_sent_at) {
    receiptSent = await sendDonorReceipt(fresh);
    if (receiptSent) db.prepare('UPDATE donations SET receipt_sent_at = ? WHERE id = ?').run(now(), id);
  }
  return { donation: getDonation(id), receiptSent };
}

export async function resendReceipt(id) {
  const d = getDonation(id);
  if (!d) throw new InputError('Donation not found.');
  if (d.status !== 'approved') throw new InputError('Approve the donation before sending a receipt.');
  const ok = await sendDonorReceipt(d);
  if (ok) db.prepare('UPDATE donations SET receipt_sent_at = ? WHERE id = ?').run(now(), id);
  return ok;
}

export function publicDonation(d) {
  return {
    receiptNo: d.receipt_no,
    donorName: d.donor_name,
    email: d.email,
    amount: formatMoney(d.amount_minor, d.currency),
    program: sectorLabel(d.sector),
    method: METHOD_LABEL[d.method],
    methodId: d.method,
    transactionId: d.transaction_id,
    status: d.status,
    createdAt: d.created_at,
  };
}
