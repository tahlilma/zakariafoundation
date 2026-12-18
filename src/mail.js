import nodemailer from 'nodemailer';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.js';
import { db, now, getSetting } from './db.js';
import { c, sectorLabel } from './content.js';
import { esc } from './html.js';
import { formatMoney, METHOD_LABEL } from './money.js';

let transport = null;
export const smtpReady = () => Boolean(config.smtp.host && config.smtp.user && config.smtp.pass);

function getTransport() {
  if (!smtpReady()) return null;
  transport ??= nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: { user: config.smtp.user, pass: config.smtp.pass },
  });
  return transport;
}

function log(recipients, subject, kind, status, error = '') {
  db.prepare('INSERT INTO email_log (recipients, subject, kind, status, error, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(recipients.join(', '), subject, kind, status, String(error).slice(0, 500), now());
}

export async function send({ to, subject, html, text, kind, replyTo }) {
  const list = (Array.isArray(to) ? to : [to]).filter(Boolean);
  if (!list.length) return false;
  const t = getTransport();
  if (!t) {
    if (process.env.MAIL_PREVIEW_DIR) {
      fs.mkdirSync(process.env.MAIL_PREVIEW_DIR, { recursive: true });
      fs.writeFileSync(path.join(process.env.MAIL_PREVIEW_DIR, `${Date.now()}-${kind}.html`), html);
    }
    log(list, subject, kind, 'skipped', 'Email server is not set up (SMTP settings in .env)');
    console.log(`[mail] (not sent, SMTP not set up) ${kind} to ${list.join(', ')}: ${subject}`);
    return false;
  }
  try {
    await t.sendMail({ from: config.smtp.from, to: list.join(', '), replyTo: replyTo || config.smtp.replyTo, subject, html, text });
    log(list, subject, kind, 'sent');
    return true;
  } catch (e) {
    log(list, subject, kind, 'failed', e.message);
    console.error('[mail] failed', kind, e.message);
    return false;
  }
}

export const notifyRecipients = () => getSetting('notifyEmails', config.notifyEmails);

// ---------- templates ----------

const GREEN = '#24543a';
function layout(title, body) {
  const name = esc(c('site.name'));
  const logo = c('site.logo');
  const logoUrl = logo.startsWith('http') ? logo : `${config.publicUrl}${logo}`;
  return `<!doctype html><html><body style="margin:0;background:#f6f2e9;font-family:Helvetica,Arial,sans-serif;color:#1d2a22">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f2e9;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#fffdf8;border-radius:20px;overflow:hidden">
<tr><td style="padding:28px 32px 8px"><table role="presentation"><tr>
<td><img src="${esc(logoUrl)}" width="52" height="52" alt="" style="border-radius:50%;display:block"></td>
<td style="padding-left:14px;font-size:17px;font-weight:bold;color:${GREEN}">${name}<br><span style="font-weight:normal;font-size:13px;color:#5b6a60">${esc(c('site.tagline'))}</span></td>
</tr></table></td></tr>
<tr><td style="padding:12px 32px 4px"><h1 style="font-family:Georgia,serif;font-weight:normal;font-size:26px;line-height:1.25;margin:0;color:#1d2a22">${esc(title)}</h1></td></tr>
<tr><td style="padding:8px 32px 28px;font-size:15px;line-height:1.6">${body}</td></tr>
<tr><td style="padding:18px 32px;background:#eef3ea;font-size:12px;line-height:1.6;color:#4a5a50">
${esc(c('footer.legal'))}<br>${esc(c('contact.usAddress')).replace(/\n/g, ', ')} · ${esc(c('contact.email'))} · ${esc(c('contact.phone'))}
</td></tr></table></td></tr></table></body></html>`;
}

const row = (k, v) => `<tr><td style="padding:7px 0;color:#5b6a60;width:42%;vertical-align:top">${esc(k)}</td><td style="padding:7px 0;font-weight:bold;vertical-align:top">${esc(v)}</td></tr>`;
const table = (rows) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e3e0d6;border-bottom:1px solid #e3e0d6;margin:16px 0">${rows.join('')}</table>`;
const button = (href, label) => `<p style="margin:22px 0 4px"><a href="${esc(href)}" style="background:${GREEN};color:#fff;text-decoration:none;padding:12px 22px;border-radius:999px;display:inline-block;font-weight:bold">${esc(label)}</a></p>`;
const dateStr = (iso) => new Date(iso).toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short', timeZone: 'America/Los_Angeles' }) + ' (Pacific)';

function donationRows(d) {
  return [
    row('Receipt number', d.receipt_no),
    row('Donor', d.donor_name),
    row('Amount', formatMoney(d.amount_minor, d.currency)),
    row('Program', sectorLabel(d.sector)),
    row('Payment method', METHOD_LABEL[d.method]),
    row('Transaction ID', d.transaction_id || '—'),
    row('Date', dateStr(d.created_at)),
  ];
}

export async function sendAdminDonationAlert(d) {
  const amount = formatMoney(d.amount_minor, d.currency);
  const pending = d.status !== 'approved';
  const subject = `New donation: ${amount} from ${d.donor_name} (${METHOD_LABEL[d.method]})${pending ? ' – needs verification' : ''}`;
  const body = `<p>${pending ? 'A donation was submitted and is waiting for you to check the transaction ID.' : 'A card donation was paid through Stripe.'}</p>
${table([...donationRows(d), row('Email', d.email), row('Mobile', d.mobile || '—'), row('Status', pending ? 'Pending verification' : 'Paid')])}
${button(`${config.publicUrl}/admin/#/donations/${d.id}`, pending ? 'Review in admin' : 'Open in admin')}`;
  return send({ to: notifyRecipients(), subject, html: layout('New donation', body), kind: 'admin-donation', replyTo: d.email });
}

export async function sendDonorAcknowledgement(d) {
  const amount = formatMoney(d.amount_minor, d.currency);
  const subject = `We received your donation details – ${c('site.name')}`;
  const body = `<p>Dear ${esc(d.donor_name)},</p>
<p>Thank you for your gift of <strong>${esc(amount)}</strong> to ${esc(sectorLabel(d.sector))}. We have received your ${esc(METHOD_LABEL[d.method])} transaction details. ${esc(c('donate.verifyNote'))} Your official receipt will be emailed to you once the transaction is confirmed.</p>
${table(donationRows(d))}
<p>${esc(c('thanks.donation.help'))}</p>`;
  return send({ to: d.email, subject, html: layout('Thank you for your donation', body), kind: 'donor-ack' });
}

export async function sendDonorReceipt(d) {
  const amount = formatMoney(d.amount_minor, d.currency);
  const subject = `Your donation receipt ${d.receipt_no} – ${c('site.name')}`;
  const note = getSetting('receiptNote', defaultReceiptNote());
  const body = `<p>Dear ${esc(d.donor_name)},</p>
<p>Thank you for your generous donation of <strong>${esc(amount)}</strong> to ${esc(sectorLabel(d.sector))}. Please keep this email as your official receipt.</p>
${table([...donationRows(d), row('Status', 'Received with thanks'), row('Received on', dateStr(d.approved_at || d.created_at)), row('Organization', `${c('site.name')} · Tax ID ${c('site.taxId')}`)])}
<p style="font-size:13px;color:#4a5a50">${esc(note).replace(/\n/g, '<br>')}</p>
${button(`${config.publicUrl}/programs`, 'See our programs')}`;
  return send({ to: d.email, subject, html: layout('Donation receipt', body), kind: 'donor-receipt' });
}

export function defaultReceiptNote() {
  return `${c('site.name')} is a 501(c)(3) nonprofit organization (Tax ID ${c('site.taxId')}). No goods or services were provided in exchange for this contribution. Your donation is tax-deductible to the extent allowed by law.`;
}

export async function sendAdminContactAlert(m) {
  const subject = `New message: ${m.subject || '(no subject)'} – ${m.first_name} ${m.last_name}`.trim();
  const body = `${table([row('From', `${m.first_name} ${m.last_name}`.trim()), row('Email', m.email), row('Phone', m.phone || '—'), row('Subject', m.subject || '—')])}
<p style="white-space:pre-wrap;background:#f6f2e9;border-radius:12px;padding:14px 16px">${esc(m.message)}</p>
${button(`${config.publicUrl}/admin/#/messages/${m.id}`, 'Open in admin')}`;
  return send({ to: notifyRecipients(), subject, html: layout('New message from the website', body), kind: 'admin-contact', replyTo: m.email });
}

export async function sendTestEmail(to) {
  return send({ to, subject: `Test email – ${c('site.name')}`, html: layout('Email is working', '<p>This test message was sent from the admin panel. Donation alerts and donor receipts will arrive the same way.</p>'), kind: 'test' });
}
