// Amounts are stored as whole minor units (cents / poisha) to keep two exact decimals.

export const CURRENCY_BY_METHOD = { card: 'USD', zelle: 'USD', bkash: 'BDT', nagad: 'BDT' };
export const COUNTRY_BY_METHOD = { card: 'usa', zelle: 'usa', bkash: 'bangladesh', nagad: 'bangladesh' };
export const METHOD_LABEL = { card: 'Card (Stripe)', zelle: 'Zelle', bkash: 'bKash', nagad: 'Nagad' };

const LIMITS = { USD: { min: 100, max: 100_000_00 }, BDT: { min: 1000, max: 10_000_000_00 } };

/**
 * Parse a user-typed amount like "25", "25.5", "1,250.75" into minor units.
 * Returns null when it is not a positive number with at most two decimals.
 */
export function parseAmount(input) {
  const s = String(input ?? '').trim().replace(/[,\s]/g, '').replace(/^[$৳]/, '');
  const m = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(s);
  if (!m) return null;
  const minor = Number(m[1]) * 100 + Number((m[2] || '0').padEnd(2, '0'));
  return minor > 0 ? minor : null;
}

export function checkLimits(minor, currency) {
  const l = LIMITS[currency];
  if (minor < l.min) return `The smallest donation is ${formatMoney(l.min, currency)}.`;
  if (minor > l.max) return `For gifts above ${formatMoney(l.max, currency)}, please contact us.`;
  return null;
}

export function formatMoney(minor, currency) {
  const n = (minor / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return currency === 'BDT' ? `৳${n}` : `$${n}`;
}
