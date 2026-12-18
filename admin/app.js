// Zakaria Foundation admin — installable app for donations, events, messages and site content.
const $ = (s, r = document) => r.querySelector(s);

/** Build DOM safely: strings become text, never HTML. */
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v; // only used with constants in this file
    else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = Boolean(v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid === null || kid === undefined || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

const ICONS = {
  home: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M4 11l8-6.5 8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  money: '<svg viewBox="0 0 24 24" width="22" height="22"><rect x="3" y="6" width="18" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="2.6" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>',
  cal: '<svg viewBox="0 0 24 24" width="22" height="22"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.5 10h17M8 3v4M16 3v4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  leaf: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14zM5 19l7-7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  page: '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M6 3.5h8l4 4V20a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 20z M14 3.5V8h4M9 12.5h6M9 16h6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  mail: '<svg viewBox="0 0 24 24" width="22" height="22"><rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>',
  gear: '<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  more: '<svg viewBox="0 0 24 24" width="22" height="22"><circle cx="5" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="19" cy="12" r="1.8" fill="currentColor"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  up: '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M6 15l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  down: '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  x: '<svg viewBox="0 0 24 24" width="16" height="16"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
};
const appendAll = (el, ...kids) => el.append(...kids.filter((k) => k !== null && k !== undefined && k !== false));
const icon = (name) => h('span', { html: ICONS[name], 'aria-hidden': 'true', style: 'display:inline-grid' });

// ---------------------------------------------------------------- api

class AuthError extends Error {}
async function api(method, url, body) {
  const opts = { method, credentials: 'same-origin', headers: { 'X-Requested-With': 'zf-admin' } };
  if (body instanceof FormData) opts.body = body;
  else if (body !== undefined) { opts.body = JSON.stringify(body); opts.headers['Content-Type'] = 'application/json'; }
  let res;
  try { res = await fetch(url, opts); } catch { throw new Error('You appear to be offline. Check the connection and try again.'); }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !url.endsWith('/login')) { state.user = null; render(); throw new AuthError('Signed out'); }
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

async function uploadFiles(files) {
  const fd = new FormData();
  [...files].forEach((f) => fd.append('files', f));
  toast(`Uploading ${files.length} image${files.length > 1 ? 's' : ''}…`);
  const { urls } = await api('POST', '/api/admin/upload', fd);
  return urls;
}

function pickFiles(multiple = true) {
  return new Promise((resolve) => {
    const inp = h('input', { type: 'file', accept: 'image/*', multiple: multiple || undefined, style: 'display:none' });
    inp.addEventListener('change', () => { resolve(inp.files?.length ? inp.files : null); inp.remove(); });
    document.body.append(inp);
    inp.click();
  });
}

// ---------------------------------------------------------------- ui helpers

function toast(msg, kind = 'ok') {
  const t = h('div', { class: `toast${kind === 'error' ? ' toast-error' : ''}` }, msg);
  $('#toast').append(t);
  setTimeout(() => t.remove(), kind === 'error' ? 6000 : 3200);
}
const fail = (e) => { if (!(e instanceof AuthError)) toast(e.message, 'error'); };

function confirmBox(title, text, ok = 'Confirm', danger = false) {
  return new Promise((resolve) => {
    const d = h('dialog', { class: 'confirm' },
      h('h2', {}, title), h('p', { class: 'muted' }, text),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn btn-outline', onclick: () => { d.close(); resolve(false); } }, 'Cancel'),
        h('button', { class: `btn ${danger ? 'btn-danger' : 'btn-primary'}`, onclick: () => { d.close(); resolve(true); } }, ok)));
    d.addEventListener('close', () => setTimeout(() => d.remove(), 50));
    d.addEventListener('cancel', () => resolve(false));
    document.body.append(d);
    d.showModal();
  });
}

const dt = (iso, withTime = true) => iso ? new Date(iso).toLocaleString(undefined, withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }) : '—';
const day = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString(undefined, { dateStyle: 'medium', timeZone: 'UTC' });
const STATUS = { pending: 'To verify', approved: 'Approved', rejected: 'Rejected', incomplete: 'Not paid', failed: 'Payment failed' };
const badge = (status) => h('span', { class: `badge badge-${status}` }, STATUS[status] || status);
const field = (label, input, help) => h('label', { class: 'field' }, h('span', {}, label), input, help ? h('small', {}, help) : null);
const pageTop = (title, sub, ...actions) => h('div', { class: 'page-top' }, h('div', {}, h('h1', {}, title), sub ? h('p', {}, sub) : null), actions.length ? h('div', { class: 'btn-row' }, actions) : null);
const crumb = (href, label) => h('a', { class: 'crumb', href }, icon('back'), label);
const debounce = (fn, ms = 300) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

// ---------------------------------------------------------------- state + router

const state = { user: undefined, counts: { pending: 0, messages: 0 }, content: null, installPrompt: null };

function route() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = raw.split('?');
  return { parts: path.split('/').filter(Boolean), query: new URLSearchParams(qs || ''), path };
}

const NAV = [
  { key: '', label: 'Home', icon: 'home', href: '#/' },
  { key: 'donations', label: 'Donations', icon: 'money', href: '#/donations', count: 'pending' },
  { key: 'events', label: 'Events', icon: 'cal', href: '#/events' },
  { key: 'programs', label: 'Programs', icon: 'leaf', href: '#/programs' },
  { key: 'content', label: 'Site content', icon: 'page', href: '#/content' },
  { key: 'messages', label: 'Messages', icon: 'mail', href: '#/messages', count: 'messages' },
  { key: 'settings', label: 'Settings', icon: 'gear', href: '#/settings' },
];
const TABS = ['', 'donations', 'events', 'messages', 'more'];

function shell(active, content) {
  const counts = (n) => (n.count && state.counts[n.count] ? h('span', { class: 'count' }, state.counts[n.count]) : null);
  const side = h('nav', { class: 'side', 'aria-label': 'Admin' },
    h('a', { class: 'side-brand', href: '#/' }, h('img', { src: '/img/logo-round.png', alt: '' }), h('span', {}, h('strong', {}, 'Zakaria Foundation'), h('small', {}, 'Admin'))),
    NAV.map((n) => h('a', { class: 'nav-item', href: n.href, 'aria-current': active === n.key ? 'page' : null }, icon(n.icon), n.label, counts(n))),
    h('div', { class: 'side-foot' },
      h('a', { href: '/', target: '_blank', rel: 'noopener' }, 'View website ↗'),
      h('span', {}, state.user?.email || '')));
  const moreKeys = ['programs', 'content', 'settings', 'more'];
  const tabbar = h('nav', { class: 'tabbar', 'aria-label': 'Admin' },
    TABS.map((k) => {
      const n = k === 'more' ? { key: 'more', label: 'More', icon: 'more', href: '#/more' } : NAV.find((x) => x.key === k);
      const on = k === 'more' ? moreKeys.includes(active) : active === k;
      return h('a', { href: n.href, 'aria-current': on ? 'page' : null }, icon(n.icon), n.label, n.count && state.counts[n.count] ? h('span', { class: 'count' }, state.counts[n.count]) : null);
    }));
  return h('div', { class: 'shell' }, side, h('main', { class: 'main', id: 'main' }, content), tabbar);
}

let renderId = 0;
let lastView = null;
async function render() {
  const app = $('#app');
  if (state.user === undefined) {
    try { state.user = (await api('GET', '/api/auth/me')).user; } catch { state.user = null; }
  }
  if (!state.user) { app.replaceChildren(loginView()); return; }
  const r = route();
  const key = r.parts[0] || '';
  const views = { '': dashboard, donations: donationsView, events: eventsView, programs: programsView, content: contentView, messages: messagesView, settings: settingsView, more: moreView };
  const view = views[key] || dashboard;
  const id = ++renderId;
  const holder = h('div', {}, h('p', { class: 'muted' }, 'Loading…'));
  app.replaceChildren(shell(key, holder));
  try {
    const node = await view(r);
    if (id === renderId) {
      // Animate only when moving to another page, not when the same page redraws after an action.
      if (location.hash !== lastView && node instanceof Element) node.classList.add('view-enter');
      lastView = location.hash;
      holder.replaceWith(node);
    }
  } catch (e) {
    if (id === renderId && !(e instanceof AuthError)) holder.replaceWith(h('div', { class: 'card' }, h('h2', {}, 'This page could not load'), h('p', { class: 'muted' }, e.message), h('button', { class: 'btn', onclick: render }, 'Try again')));
  }
  window.scrollTo(0, 0);
}

let leaveGuard = null; // returns true if navigation should be blocked
window.addEventListener('hashchange', async (e) => {
  if (leaveGuard && leaveGuard()) {
    const ok = await confirmBox('Leave without saving?', 'Your changes on this page have not been saved.', 'Leave', true);
    if (!ok) { history.replaceState(null, '', new URL(e.oldURL).hash); return; }
  }
  leaveGuard = null;
  render();
});
window.addEventListener('beforeunload', (e) => { if (leaveGuard && leaveGuard()) e.preventDefault(); });

async function refreshCounts() {
  if (!state.user) return;
  try {
    const s = await api('GET', '/api/admin/summary');
    const changed = s.pendingCount !== state.counts.pending || s.unreadMessages !== state.counts.messages;
    state.counts = { pending: s.pendingCount, messages: s.unreadMessages };
    navigator.setAppBadge?.(s.pendingCount + s.unreadMessages).catch(() => {});
    if (changed) {
      document.querySelectorAll('.side .count, .tabbar .count').forEach((n) => n.remove());
      document.querySelectorAll('.side a.nav-item, .tabbar a').forEach((a) => {
        const n = NAV.find((x) => x.href === a.getAttribute('href'));
        if (n?.count && state.counts[n.count]) a.append(h('span', { class: 'count' }, state.counts[n.count]));
      });
    }
    return s;
  } catch { return null; }
}

// ---------------------------------------------------------------- login

function loginView() {
  const err = h('p', { class: 'form-error', hidden: true });
  const email = h('input', { type: 'email', name: 'email', autocomplete: 'username', required: true });
  const pass = h('input', { type: 'password', name: 'password', autocomplete: 'current-password', required: true });
  const btn = h('button', { class: 'btn btn-primary', type: 'submit' }, 'Sign in');
  const form = h('form', { class: 'form', onsubmit: async (e) => {
    e.preventDefault();
    err.hidden = true;
    btn.disabled = true;
    try {
      state.user = (await api('POST', '/api/auth/login', { email: email.value, password: pass.value })).user;
      await refreshCounts();
      render();
    } catch (ex) { err.textContent = ex.message; err.hidden = false; btn.disabled = false; }
  } }, field('Email address', email), field('Password', pass), err, btn);
  return h('div', { class: 'login' }, h('div', { class: 'login-card' },
    h('img', { src: '/img/logo-round.png', alt: '' }),
    h('h1', {}, 'Admin Portal'),
    h('p', { class: 'muted' }, 'Sign in to manage Zakaria Foundation, USA'),
    form,
    h('p', { class: 'muted small', style: 'margin-top:18px' }, 'Contact your administrator for account access')));
}

// ---------------------------------------------------------------- device: install + push

const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); state.installPrompt = e; });

function b64ToBytes(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

async function currentSubscription() {
  if (!pushSupported()) return null;
  const reg = await navigator.serviceWorker.ready;
  return reg.pushManager.getSubscription();
}

async function enablePush() {
  if (!pushSupported()) {
    throw new Error(isIOS() && !isStandalone() ? 'On iPhone and iPad, first add this app to your Home Screen, then open it from there to turn on notifications.' : 'This browser does not support notifications.');
  }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Notifications are blocked. Allow them for this site in your browser or phone settings.');
  const reg = await navigator.serviceWorker.ready;
  const { publicKey } = await api('GET', '/api/admin/push/key');
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) });
  const label = `${/android/i.test(navigator.userAgent) ? 'Android' : isIOS() ? 'iPhone/iPad' : /mac/i.test(navigator.userAgent) ? 'Mac' : /win/i.test(navigator.userAgent) ? 'Windows' : 'Device'} · ${isStandalone() ? 'app' : 'browser'}`;
  await api('POST', '/api/admin/push/subscribe', { subscription: sub.toJSON(), label });
}

async function disablePush() {
  const sub = await currentSubscription();
  if (sub) {
    await api('POST', '/api/admin/push/unsubscribe', { endpoint: sub.endpoint });
    await sub.unsubscribe();
  }
}

function installHelp() {
  if (isStandalone()) return null;
  if (state.installPrompt) {
    return h('button', { class: 'btn btn-primary', onclick: async () => {
      state.installPrompt.prompt();
      const { outcome } = await state.installPrompt.userChoice;
      state.installPrompt = null;
      if (outcome === 'accepted') toast('Installed. Open “ZF Admin” from your home screen or apps.');
      render();
    } }, 'Install the admin app');
  }
  if (isIOS()) return h('p', { class: 'small' }, 'To install: tap the Share button in Safari, then “Add to Home Screen”.');
  return h('p', { class: 'small' }, 'To install: open your browser menu and choose “Install app” or “Add to Home screen”.');
}

// ---------------------------------------------------------------- dashboard

async function dashboard() {
  const s = await refreshCounts() || await api('GET', '/api/admin/summary');
  const sub = await currentSubscription().catch(() => null);
  const notices = [];
  if (!sub) {
    notices.push(h('div', { class: 'notice' },
      h('p', {}, h('strong', {}, 'Get notified about new donations and messages on this device. '), isIOS() && !isStandalone() ? 'On iPhone, add the app to your Home Screen first.' : ''),
      h('button', { class: 'btn btn-primary', onclick: async (e) => { e.target.disabled = true; try { await enablePush(); toast('Notifications are on for this device.'); render(); } catch (ex) { fail(ex); e.target.disabled = false; } } }, 'Turn on notifications')));
  }
  const missing = [];
  if (!s.setup.email) missing.push('Email sending (SMTP) is not set up, so donation alerts and donor receipts are not being sent.');
  if (!s.setup.stripe) missing.push('Card payments (Stripe keys) are not set up, so the card option on the Donate page is unavailable.');
  else if (!s.setup.stripeWebhook) missing.push('Stripe webhook is not set up. Card donations still work; the webhook also catches payments where the donor closes the page early.');
  if (missing.length) notices.push(h('div', { class: 'notice notice-warn' }, h('div', {}, h('strong', {}, 'Finish setup'), h('ul', { style: 'margin:6px 0 0;padding-left:18px' }, missing.map((m) => h('li', {}, m)))), h('a', { class: 'btn', href: '#/settings' }, 'Open settings')));

  const stat = (label, value, sub2, href, tone) => h(href ? 'a' : 'div', { class: `stat ${tone ? 'stat-' + tone : ''}`, href }, h('dt', {}, label), h('dd', {}, value), sub2 ? h('small', {}, sub2) : null);
  return h('div', {},
    pageTop(`Assalamu alaikum${state.user?.name && state.user.name !== 'Administrator' ? ', ' + state.user.name : ''}`, 'Here is what needs your attention.',
      h('a', { class: 'btn btn-primary', href: '#/events/new' }, 'New event'),
      h('a', { class: 'btn btn-outline', href: '/', target: '_blank', rel: 'noopener' }, 'View website')),
    notices,
    h('dl', { class: 'stats' },
      stat('Donations to verify', String(s.pendingCount), 'bKash, Nagad and Zelle', '#/donations?status=pending', 'sand'),
      stat('Messages to answer', String(s.unreadMessages), 'From the contact form', '#/messages', 'sky'),
      stat('Received this month (USD)', s.monthUSD, 'Card and Zelle', '#/donations?status=approved', 'leaf'),
      stat('Received this month (BDT)', s.monthBDT, 'bKash and Nagad', '#/donations?status=approved', 'leaf')),
    h('dl', { class: 'stats' },
      stat('All approved (USD)', s.approvedUSD),
      stat('All approved (BDT)', s.approvedBDT),
      stat('Approved donations', String(s.approvedCount)),
      stat('Upcoming events', String(s.activeEvents), null, '#/events')),
    h('div', { class: 'card' },
      h('div', { class: 'page-top', style: 'margin-bottom:12px' }, h('h2', {}, 'Latest donations'), h('a', { class: 'btn btn-sm btn-outline', href: '#/donations' }, 'See all')),
      s.recent.length ? h('div', { class: 'rows' }, s.recent.map(donationRow)) : h('p', { class: 'empty' }, 'No donations yet')));
}

function donationRow(d) {
  return h('a', { class: 'row', href: `#/donations/${d.id}` },
    h('div', { class: 'row-main' }, h('strong', {}, d.donor_name), h('span', {}, `${d.methodLabel} · ${d.sectorLabel} · ${dt(d.created_at)}`)),
    h('div', { class: 'row-side' }, h('strong', {}, d.amount), badge(d.status)));
}

// ---------------------------------------------------------------- donations

async function donationsView(r) {
  if (r.parts[1]) return donationDetail(r.parts[1]);
  const q = r.query;
  const status = q.get('status') || 'pending';
  const method = q.get('method') || '';
  const search = q.get('q') || '';
  const offset = Number(q.get('offset') || 0);
  const params = new URLSearchParams({ status, method, q: search, offset, limit: 50 });
  const { donations, total } = await api('GET', `/api/admin/donations?${params}`);
  const go = (changes) => {
    const p = new URLSearchParams({ status, method, q: search, ...changes });
    if (!('offset' in changes)) p.delete('offset');
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    location.hash = `#/donations?${p}`;
  };
  const statuses = [['pending', 'To verify'], ['approved', 'Approved'], ['rejected', 'Rejected'], ['all', 'All'], ['unpaid', 'Unfinished card payments']];
  const searchInput = h('input', { type: 'search', placeholder: 'Search name, email, phone, transaction ID or receipt', value: search, 'aria-label': 'Search donations' });
  searchInput.addEventListener('input', debounce(() => go({ q: searchInput.value.trim() }), 450));
  const csv = `/api/admin/donations.csv?${new URLSearchParams({ status, method, q: search })}`;

  const table = h('div', { class: 'table-wrap only-desktop' }, h('table', { class: 'table' },
    h('thead', {}, h('tr', {}, ['Date', 'Donor', 'Program', 'Method', 'Transaction ID', 'Amount', 'Status'].map((t, i) => h('th', { class: i === 5 ? 'num' : null }, t)))),
    h('tbody', {}, donations.map((d) => h('tr', { class: 'row-link', onclick: () => { location.hash = `#/donations/${d.id}`; } },
      h('td', {}, dt(d.created_at)),
      h('td', {}, h('a', { href: `#/donations/${d.id}`, style: 'font-weight:600;text-decoration:none' }, d.donor_name), h('div', { class: 'muted small' }, d.email)),
      h('td', {}, d.sectorLabel),
      h('td', {}, d.methodLabel),
      h('td', {}, d.transaction_id || '—', d.duplicateTx ? h('div', {}, h('span', { class: 'badge badge-warn' }, 'Used twice')) : null),
      h('td', { class: 'num' }, d.amount),
      h('td', {}, badge(d.status)))))));

  return h('div', {},
    pageTop('Donations', status === 'pending' ? 'Check each transaction ID in your bKash, Nagad or bank app, then approve it. Approving emails the donor their receipt.' : `${total} donation${total === 1 ? '' : 's'}`,
      h('a', { class: 'btn btn-outline', href: csv, download: '' }, 'Download spreadsheet (CSV)')),
    h('div', { class: 'toolbar' },
      h('div', { class: 'seg', role: 'group', 'aria-label': 'Status' }, statuses.map(([k, l]) => h('button', { 'aria-pressed': String(k === status), onclick: () => go({ status: k }) }, l, k === 'pending' && state.counts.pending ? ` (${state.counts.pending})` : '')))),
    h('div', { class: 'toolbar' },
      h('div', { class: 'search' }, searchInput),
      h('select', { 'aria-label': 'Payment method', style: 'width:auto', onchange: (e) => go({ method: e.target.value }) },
        [['', 'All methods'], ['card', 'Card (Stripe)'], ['zelle', 'Zelle'], ['bkash', 'bKash'], ['nagad', 'Nagad']].map(([v, l]) => h('option', { value: v, selected: v === method || undefined }, l)))),
    donations.length ? [table, h('div', { class: 'rows only-mobile' }, donations.map(donationRow))] : h('div', { class: 'card empty' }, status === 'pending' ? 'Nothing to verify right now.' : 'No donations found.'),
    total > 50 ? h('div', { class: 'pager' },
      h('span', {}, `${offset + 1}–${Math.min(offset + 50, total)} of ${total}`),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn btn-sm', disabled: offset === 0 || undefined, onclick: () => go({ offset: Math.max(0, offset - 50) }) }, 'Previous'),
        h('button', { class: 'btn btn-sm', disabled: offset + 50 >= total || undefined, onclick: () => go({ offset: offset + 50 }) }, 'Next'))) : null);
}

async function donationDetail(id) {
  const { donation: d } = await api('GET', `/api/admin/donations/${id}`);
  const note = h('textarea', { rows: 3, placeholder: 'Private note, for example who checked this payment' }, d.admin_note || '');
  const act = async (status, btn) => {
    if (status === 'rejected' && !(await confirmBox('Reject this donation?', 'Use this when the transaction ID cannot be found. The donor is not emailed.', 'Reject', true))) return;
    btn.disabled = true;
    try {
      const r = await api('PUT', `/api/admin/donations/${id}`, { status, note: note.value });
      toast(status === 'approved' ? (r.receiptSent ? 'Approved. The receipt was emailed to the donor.' : r.donation.receipt_sent_at ? 'Approved.' : 'Approved. The receipt email could not be sent — see Settings > Email log.') : `Marked as ${STATUS[status].toLowerCase()}.`);
      refreshCounts();
      render();
    } catch (e) { fail(e); btn.disabled = false; }
  };
  const actions = [];
  if (d.status !== 'approved' && d.status !== 'incomplete' && d.status !== 'failed') actions.push(h('button', { class: 'btn btn-approve', onclick: (e) => act('approved', e.currentTarget) }, 'Approve and email receipt'));
  if (d.status === 'pending') actions.push(h('button', { class: 'btn btn-danger', onclick: (e) => act('rejected', e.currentTarget) }, 'Reject'));
  if (d.status === 'rejected' || (d.status === 'approved' && d.method !== 'card')) actions.push(h('button', { class: 'btn btn-outline', onclick: (e) => act('pending', e.currentTarget) }, 'Move back to “To verify”'));
  if (d.status === 'approved') actions.push(h('button', { class: 'btn btn-outline', onclick: async (e) => {
    e.currentTarget.disabled = true;
    try { const r = await api('POST', `/api/admin/donations/${id}/receipt`); toast(r.ok ? 'Receipt sent again.' : 'The receipt could not be sent — see Settings > Email log.', r.ok ? 'ok' : 'error'); render(); } catch (ex) { fail(ex); }
  } }, d.receipt_sent_at ? 'Send receipt again' : 'Send receipt'));

  const rows = [
    ['Receipt number', d.receipt_no], ['Donor', d.donor_name], ['Email', h('a', { href: `mailto:${d.email}` }, d.email)], ['Mobile', d.mobile ? h('a', { href: `tel:${d.mobile}` }, d.mobile) : '—'],
    ['Program', d.sectorLabel], ['Payment method', d.methodLabel], ['Transaction ID', d.transaction_id || '—'],
    d.stripe_payment_intent ? ['Stripe payment', h('a', { href: `https://dashboard.stripe.com/payments/${d.stripe_payment_intent}`, target: '_blank', rel: 'noopener' }, d.stripe_payment_intent)] : null,
    ['Submitted', dt(d.created_at)], ['Approved', dt(d.approved_at)],
    ['Alert to team', d.admin_notified_at ? `Sent ${dt(d.admin_notified_at)}` : 'Not sent'],
    d.method !== 'card' ? ['“We received it” email to donor', d.donor_ack_sent_at ? `Sent ${dt(d.donor_ack_sent_at)}` : 'Not sent'] : null,
    ['Receipt to donor', d.receipt_sent_at ? `Sent ${dt(d.receipt_sent_at)}` : 'Not sent yet'],
  ].filter(Boolean);

  return h('div', {},
    crumb('#/donations', 'Donations'),
    h('div', { class: 'page-top' }, h('div', {}, h('p', { class: 'big-amount' }, d.amount), h('p', { style: 'margin-top:8px' }, badge(d.status), ' ', d.methodLabel, ' · ', d.sectorLabel))),
    d.duplicateTx ? h('div', { class: 'notice notice-warn' }, h('p', {}, h('strong', {}, 'This transaction ID was also used on another donation. '), 'Check that it is not the same payment submitted twice.')) : null,
    d.status === 'pending' ? h('div', { class: 'notice' }, h('p', {}, `Open your ${d.methodLabel} account and look for a payment of ${d.amount} with transaction ID `, h('strong', {}, d.transaction_id), '. If you find it, approve this donation.')) : null,
    h('div', { class: 'grid-2' },
      h('div', { class: 'card' }, h('dl', { class: 'details' }, rows.map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]))),
      h('div', { class: 'stack' },
        actions.length ? h('div', { class: 'card' }, h('h2', {}, 'Actions'), h('div', { class: 'btn-row', style: 'margin-top:12px' }, actions)) : null,
        h('div', { class: 'card' }, field('Private note', note),
          h('div', { class: 'btn-row', style: 'margin-top:10px' },
            h('button', { class: 'btn btn-sm', onclick: async () => { try { await api('PUT', `/api/admin/donations/${id}`, { status: d.status === 'incomplete' || d.status === 'failed' ? 'pending' : d.status, note: note.value }); toast('Note saved.'); } catch (e) { fail(e); } }, hidden: d.status === 'incomplete' || d.status === 'failed' || undefined }, 'Save note'))),
        h('div', { class: 'card' }, h('h2', {}, 'Delete'), h('p', { class: 'muted small', style: 'margin:4px 0 12px' }, 'Only for test or spam entries. This cannot be undone.'),
          h('button', { class: 'btn btn-danger btn-sm', onclick: async () => {
            if (!(await confirmBox('Delete this donation?', `${d.amount} from ${d.donor_name} will be removed permanently.`, 'Delete', true))) return;
            try { await api('DELETE', `/api/admin/donations/${id}`); toast('Deleted.'); refreshCounts(); location.hash = '#/donations'; } catch (e) { fail(e); }
          } }, 'Delete donation')))));
}

// ---------------------------------------------------------------- events

async function eventsView(r) {
  if (r.parts[1]) return eventEditor(r.parts[1]);
  const { events } = await api('GET', '/api/admin/events');
  const today = new Date().toISOString().slice(0, 10);
  return h('div', {},
    pageTop('Events', 'Projects and activities shown on the Active Events and Past Events pages. Events dated today or later count as active.', h('a', { class: 'btn btn-primary', href: '#/events/new' }, 'New event')),
    events.length ? h('div', { class: 'rows' }, events.map((e) => h('a', { class: 'row', href: `#/events/${e.id}` },
      e.images[0] ? h('img', { class: 'thumb', src: e.images[0], alt: '' }) : h('span', { class: 'thumb', style: 'width:64px;height:52px;border-radius:10px;background:#f2ece0;flex:none' }),
      h('div', { class: 'row-main' }, h('strong', {}, e.title), h('span', {}, `${day(e.date)}${e.location ? ' · ' + e.location : ''}`)),
      h('div', { class: 'row-side' }, !e.published ? h('span', { class: 'badge badge-draft' }, 'Hidden') : e.date >= today ? h('span', { class: 'badge badge-active' }, 'Active') : h('span', { class: 'badge' }, 'Past')))))
      : h('div', { class: 'card empty' }, 'No events yet.'));
}

function imagesManager(images, onChange, { coverLabel = 'Cover' } = {}) {
  const wrap = h('div', { class: 'images' });
  const draw = () => {
    wrap.replaceChildren(
      ...images.map((src, i) => h('div', { class: 'img-tile' },
        h('img', { src, alt: '' }),
        i === 0 && coverLabel ? h('span', { class: 'badge cover' }, coverLabel) : null,
        h('div', { class: 'tools' },
          i > 0 ? h('button', { type: 'button', title: 'Move earlier', 'aria-label': 'Move earlier', onclick: () => { [images[i - 1], images[i]] = [images[i], images[i - 1]]; onChange(); draw(); } }, '‹') : null,
          i < images.length - 1 ? h('button', { type: 'button', title: 'Move later', 'aria-label': 'Move later', onclick: () => { [images[i + 1], images[i]] = [images[i], images[i + 1]]; onChange(); draw(); } }, '›') : null,
          h('button', { type: 'button', title: 'Remove', 'aria-label': 'Remove image', onclick: () => { images.splice(i, 1); onChange(); draw(); } }, '✕')))),
      dropZone());
  };
  const add = async (files) => {
    if (!files?.length) return;
    try { images.push(...await uploadFiles(files)); onChange(); draw(); toast('Images added. Remember to save.'); } catch (e) { fail(e); }
  };
  const dropZone = () => {
    const z = h('button', { type: 'button', class: 'drop', onclick: async () => add(await pickFiles(true)) }, h('span', {}, h('strong', {}, '+ Add photos'), h('br'), h('small', {}, 'or drop them here')));
    z.addEventListener('dragover', (e) => { e.preventDefault(); z.classList.add('over'); });
    z.addEventListener('dragleave', () => z.classList.remove('over'));
    z.addEventListener('drop', (e) => { e.preventDefault(); z.classList.remove('over'); add(e.dataTransfer.files); });
    return z;
  };
  draw();
  return wrap;
}

async function eventEditor(id) {
  const isNew = id === 'new';
  const e = isNew ? { title: '', description: '', content: '', date: new Date().toISOString().slice(0, 10), location: 'Joynagar, Ishwardi, Pabna, Bangladesh', map_url: '', images: [], sector: '', published: true } : (await api('GET', `/api/admin/events/${id}`)).event;
  if (!state.content) state.content = await api('GET', '/api/admin/content');
  let dirty = false;
  const mark = () => { dirty = true; };
  leaveGuard = () => dirty;

  const title = h('input', { value: e.title, required: true, maxlength: 200, oninput: mark });
  const desc = h('textarea', { rows: 2, maxlength: 600, oninput: mark }, e.description);
  const date = h('input', { type: 'date', value: e.date, required: true, onchange: mark });
  const loc = h('input', { value: e.location, maxlength: 200, oninput: mark });
  const map = h('input', { type: 'url', value: e.map_url, placeholder: 'https://maps.google.com/…', oninput: mark });
  const sector = h('select', { onchange: mark }, h('option', { value: '' }, 'Not linked to a program'), state.content.programs.map((p) => h('option', { value: p.value, selected: p.value === e.sector || undefined }, p.label)));
  const pub = h('input', { type: 'checkbox', checked: e.published, onchange: mark });
  const images = [...e.images];

  const editorBox = h('div', { class: 'editor' });
  let quill = null;
  let fallback = null;
  queueMicrotask(() => {
    if (window.Quill) {
      quill = new window.Quill(editorBox, {
        theme: 'snow',
        placeholder: 'Describe the project: who it helps, what is being done and how donations are used.',
        modules: { toolbar: { container: [[{ header: [2, 3, false] }], ['bold', 'italic', 'underline'], [{ list: 'ordered' }, { list: 'bullet' }], ['link', 'image'], ['clean']], handlers: {
          image: async () => {
            const files = await pickFiles(false);
            if (!files) return;
            try { const [url] = await uploadFiles(files); const range = quill.getSelection(true); quill.insertEmbed(range.index, 'image', url); } catch (ex) { fail(ex); }
          },
        } } },
      });
      if (e.content) quill.clipboard.dangerouslyPasteHTML(e.content); // content is cleaned on the server when saved
      quill.on('text-change', mark);
    } else {
      fallback = h('textarea', { rows: 10, oninput: mark }, e.content.replace(/<[^>]+>/g, '\n').replace(/\n{2,}/g, '\n\n').trim());
      editorBox.replaceWith(fallback);
    }
  });

  const save = async (btn) => {
    btn.disabled = true;
    const content = quill ? (quill.getText().trim() || quill.root.querySelector('img') ? quill.root.innerHTML : '') : fallback ? fallback.value.split(/\n\s*\n/).map((p) => `<p>${p.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])}</p>`).join('') : e.content;
    const body = { title: title.value, description: desc.value, date: date.value, location: loc.value, map_url: map.value, sector: sector.value, published: pub.checked, images, content };
    try {
      const r = isNew ? await api('POST', '/api/admin/events', body) : await api('PUT', `/api/admin/events/${id}`, body);
      dirty = false;
      toast('Event saved.');
      if (isNew) location.hash = `#/events/${r.event.id}`; else render();
    } catch (ex) { fail(ex); btn.disabled = false; }
  };

  return h('div', {},
    crumb('#/events', 'Events'),
    pageTop(isNew ? 'New event' : 'Edit event', null, !isNew && e.published ? h('a', { class: 'btn btn-outline', href: `/event/${e.slug}`, target: '_blank', rel: 'noopener' }, 'View on website') : null),
    h('form', { class: 'stack', onsubmit: (ev) => { ev.preventDefault(); save(ev.submitter || $('[type=submit]', ev.target)); } },
      h('div', { class: 'card form' },
        field('Title', title),
        field('Short description', desc, 'Shown on the event card. One or two sentences.'),
        h('div', { class: 'grid-2' }, field('Date', date, 'Today or later shows under Active Events; earlier dates show under Past Events.'), field('Program', sector, 'The Donate button on the event page will go to this program.')),
        h('div', { class: 'grid-2' }, field('Location', loc), field('Map link (optional)', map)),
        h('label', { class: 'check' }, pub, 'Show on the website')),
      h('div', { class: 'card' }, h('h2', {}, 'Photos'), h('p', { class: 'muted small', style: 'margin-bottom:14px' }, 'The first photo is the cover. Large photos are resized automatically.'), imagesManager(images, mark)),
      h('div', { class: 'card' }, h('h2', { style: 'margin-bottom:12px' }, 'Full story'), editorBox),
      h('div', { class: 'savebar' }, h('span', {}, isNew ? 'New event' : 'Save your changes'), h('div', { class: 'btn-row' },
        !isNew ? h('button', { type: 'button', class: 'btn btn-sm', style: 'background:transparent;color:#fff;border-color:rgba(255,255,255,.3)', onclick: async () => {
          if (!(await confirmBox('Delete this event?', `“${e.title}” and its page will be removed.`, 'Delete', true))) return;
          try { await api('DELETE', `/api/admin/events/${id}`); dirty = false; toast('Event deleted.'); location.hash = '#/events'; } catch (ex) { fail(ex); }
        } }, 'Delete') : null,
        h('button', { type: 'submit', class: 'btn btn-sm', style: 'background:#fbf8f1;color:#1b2620' }, isNew ? 'Create event' : 'Save')))));
}

// ---------------------------------------------------------------- content editor (programs + site content)

async function loadContent(force = false) {
  if (!state.content || force) state.content = await api('GET', '/api/admin/content');
  return state.content;
}

const GROUP_URL = { site: '/', home: '/', about: '/about', programs: '/programs', events: '/events', donate: '/donate', contact: '/contact', messages: '/contact-success' };

async function programsView(r) {
  const data = await loadContent();
  const groups = data.groups.filter((g) => g.kind === 'program');
  if (r.parts[1]) {
    const g = groups.find((x) => x.programId === r.parts[1]);
    if (!g) throw new Error('Program not found');
    const { galleries } = await api('GET', '/api/admin/galleries');
    const gal = galleries.find((x) => x.sector_id === g.programId);
    const imgs = [...gal.images];
    let galDirty = false;
    const galleryCard = h('div', { class: 'card' },
      h('h2', {}, 'Program gallery'),
      h('p', { class: 'muted small', style: 'margin-bottom:14px' }, 'Photos shown under “Program Gallery” on this program’s page.'),
      imagesManager(imgs, () => { galDirty = true; }, { coverLabel: null }),
      h('div', { class: 'btn-row', style: 'margin-top:14px' }, h('button', { class: 'btn btn-primary btn-sm', onclick: async () => {
        try { await api('PUT', `/api/admin/galleries/${g.programId}`, { images: imgs }); galDirty = false; toast('Gallery saved.'); } catch (e) { fail(e); }
      } }, 'Save gallery')));
    return groupEditor(g, data, { back: ['#/programs', 'Programs'], viewUrl: `/program/${g.programId}`, extra: galleryCard, extraDirty: () => galDirty });
  }
  return h('div', {},
    pageTop('Programs', 'Edit each program’s text, photos, numbers and gallery.'),
    h('div', { class: 'groups' }, groups.map((g) => h('a', { class: 'group-link', href: `#/programs/${g.programId}` },
      h('img', { src: data.values[`program.${g.programId}.image`], alt: '' }),
      h('strong', {}, data.values[`program.${g.programId}.title`]),
      h('span', {}, data.values[`program.${g.programId}.description`])))));
}

async function contentView(r) {
  const data = await loadContent();
  const groups = data.groups.filter((g) => g.kind !== 'program');
  if (r.parts[1]) {
    const g = groups.find((x) => x.id === r.parts[1]);
    if (!g) throw new Error('Section not found');
    return groupEditor(g, data, { back: ['#/content', 'Site content'], viewUrl: GROUP_URL[g.id] });
  }
  const desc = { site: 'Name, logo, menu, contact details and footer', home: 'Slides, about, numbers and invitation', about: 'Story, values and milestones', programs: 'Programs page and labels on every program page', events: 'Headings and labels on event pages', donate: 'Payment instructions, account numbers and form text', contact: 'Contact page text and offices', messages: 'Thank-you pages and page not found' };
  return h('div', {},
    pageTop('Site content', 'Change any text or picture on the website. The layout stays the same.'),
    h('div', { class: 'groups' }, groups.map((g) => h('a', { class: 'group-link', href: `#/content/${g.id}` }, h('strong', {}, g.label), h('span', {}, desc[g.id] || '')))),
    h('p', { class: 'muted small', style: 'margin-top:16px' }, 'Program text and galleries are under ', h('a', { href: '#/programs' }, 'Programs'), '. Events are under ', h('a', { href: '#/events' }, 'Events'), '.'));
}

function groupEditor(group, data, { back, viewUrl, extra, extraDirty }) {
  const values = data.values;
  const draft = {}; // key -> new value, or null to restore the original
  const counter = h('span', {}, 'No changes');
  const saveBtn = h('button', { class: 'btn btn-sm', style: 'background:#fbf8f1;color:#1b2620', disabled: true }, 'Save changes');
  const discardBtn = h('button', { class: 'btn btn-sm', style: 'background:transparent;color:#fff;border-color:rgba(255,255,255,.3)', disabled: true, onclick: async () => {
    if (await confirmBox('Discard changes?', 'Your unsaved edits on this page will be lost.', 'Discard', true)) render();
  } }, 'Discard');
  const update = () => {
    const n = Object.keys(draft).length;
    counter.textContent = n ? `${n} unsaved change${n > 1 ? 's' : ''}` : 'No changes';
    saveBtn.disabled = !n;
    discardBtn.disabled = !n;
  };
  leaveGuard = () => Object.keys(draft).length > 0 || (extraDirty ? extraDirty() : false);

  const set = (f, value, wrap) => {
    const same = JSON.stringify(value) === JSON.stringify(values[f.key]);
    if (same) delete draft[f.key]; else draft[f.key] = value;
    wrap?.classList.toggle('changed', !same);
    update();
  };

  const resetLink = (f, wrap, apply) => (JSON.stringify(values[f.key]) !== JSON.stringify(f.default)
    ? h('button', { type: 'button', class: 'reset', onclick: () => { draft[f.key] = null; apply(structuredClone(f.default)); wrap.classList.add('changed'); update(); } }, 'Restore original')
    : null);

  function inputFor(f) {
    const v = values[f.key];
    if (f.type === 'text' || f.type === 'textarea') {
      const wrap = h('label', { class: 'field' });
      const inp = f.type === 'text' ? h('input', { value: v }) : h('textarea', { rows: f.rows || Math.min(8, Math.max(2, Math.ceil(String(v).length / 90))) }, v);
      inp.addEventListener('input', () => set(f, inp.value, wrap));
      appendAll(wrap, h('div', { class: 'field-top' }, h('span', {}, f.label), resetLink(f, wrap, (d) => { inp.value = d; })), inp, f.help ? h('small', {}, f.help) : null);
      return wrap;
    }
    if (f.type === 'image') {
      const wrap = h('div', { class: 'field' });
      const im = h('img', { src: v, alt: '' });
      let cur = v;
      const apply = (url) => { cur = url; im.src = url; };
      appendAll(wrap, h('div', { class: 'field-top' }, h('span', { class: 'field-label' }, f.label), resetLink(f, wrap, apply)),
        h('div', { class: 'image-field' }, im, h('div', { class: 'btn-row' },
          h('button', { type: 'button', class: 'btn btn-sm', onclick: async () => {
            const files = await pickFiles(false);
            if (!files) return;
            try { const [url] = await uploadFiles(files); apply(url); set(f, url, wrap); } catch (e) { fail(e); }
          } }, 'Replace image'),
          h('a', { class: 'btn btn-sm btn-outline', href: cur, target: '_blank', rel: 'noopener', onclick: (e) => { e.currentTarget.href = cur; } }, 'Open'))),
        f.help ? h('small', {}, f.help) : null);
      return wrap;
    }
    if (f.type === 'list') {
      const wrap = h('div', { class: 'field' });
      let items = structuredClone(v);
      const listBox = h('div', { class: 'list-field' });
      const changed = () => set(f, structuredClone(items), wrap);
      const draw = () => {
        listBox.replaceChildren(...items.map((item, i) => h('div', { class: 'list-item' },
          h('div', { class: 'list-item-fields' }, f.item.map((sub) => {
            let inp;
            if (sub.type === 'program') {
              inp = h('select', {}, data.programs.map((p) => h('option', { value: p.value, selected: p.value === item[sub.name] || undefined }, p.label)));
              inp.addEventListener('change', () => { item[sub.name] = inp.value; changed(); });
            } else if (sub.type === 'textarea') {
              inp = h('textarea', { rows: 2, 'aria-label': sub.label }, item[sub.name] || '');
              inp.addEventListener('input', () => { item[sub.name] = inp.value; changed(); });
            } else {
              inp = h('input', { value: item[sub.name] || '', placeholder: sub.label, 'aria-label': sub.label });
              inp.addEventListener('input', () => { item[sub.name] = inp.value; changed(); });
            }
            return f.item.length > 1 ? h('label', { class: 'field' }, h('small', {}, sub.label), inp) : inp;
          })),
          h('div', { class: 'list-item-actions' },
            h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Move up', disabled: i === 0 || undefined, onclick: () => { [items[i - 1], items[i]] = [items[i], items[i - 1]]; changed(); draw(); } }, icon('up')),
            h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Move down', disabled: i === items.length - 1 || undefined, onclick: () => { [items[i + 1], items[i]] = [items[i], items[i + 1]]; changed(); draw(); } }, icon('down')),
            h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Remove', onclick: () => { items.splice(i, 1); changed(); draw(); } }, icon('x'))))),
        h('div', {}, h('button', { type: 'button', class: 'btn btn-sm btn-outline', onclick: () => {
          const blank = Object.fromEntries(f.item.map((s) => [s.name, s.type === 'program' ? data.programs[0].value : '']));
          items.push(blank); changed(); draw();
        } }, '+ Add')));
      };
      draw();
      appendAll(wrap, h('div', { class: 'field-top' }, h('span', { class: 'field-label' }, f.label), resetLink(f, wrap, (d) => { items = d; draw(); })), listBox);
      return wrap;
    }
    return h('p', {}, f.label);
  }

  saveBtn.addEventListener('click', async () => {
    saveBtn.disabled = true;
    try {
      const r = await api('PUT', '/api/admin/content', { values: draft });
      state.content.values = r.values;
      for (const k of Object.keys(draft)) delete draft[k];
      toast('Saved. The website is updated.');
      render();
    } catch (e) { fail(e); update(); }
  });

  return h('div', {},
    crumb(back[0], back[1]),
    pageTop(group.label, null, viewUrl ? h('a', { class: 'btn btn-outline', href: viewUrl, target: '_blank', rel: 'noopener' }, 'View on website') : null),
    h('div', { class: 'stack' },
      group.sections.map((s) => h('section', { class: 'card section-card' },
        h('h2', {}, s.label),
        s.help ? h('p', { class: 'help' }, s.help) : null,
        h('div', { class: 'form' }, s.fields.map(inputFor)))),
      extra || null),
    h('div', { class: 'savebar' }, counter, h('div', { class: 'btn-row' }, discardBtn, saveBtn)));
}

// ---------------------------------------------------------------- messages

async function messagesView(r) {
  const { contacts } = await api('GET', '/api/admin/contacts');
  if (r.parts[1]) {
    const m = contacts.find((x) => x.id === r.parts[1]);
    if (!m) throw new Error('Message not found');
    const name = `${m.first_name} ${m.last_name}`.trim();
    const toggle = async (responded) => {
      try { await api('PUT', `/api/admin/contacts/${m.id}`, { responded }); toast(responded ? 'Marked as answered.' : 'Marked as not answered.'); refreshCounts(); render(); } catch (e) { fail(e); }
    };
    return h('div', {},
      crumb('#/messages', 'Messages'),
      pageTop(m.subject || '(No subject)', `From ${name} · ${dt(m.created_at)}`),
      h('div', { class: 'grid-2' },
        h('div', { class: 'card' }, h('p', { class: 'message-body' }, m.message)),
        h('div', { class: 'stack' },
          h('div', { class: 'card' }, h('dl', { class: 'details' },
            h('dt', {}, 'Name'), h('dd', {}, name),
            h('dt', {}, 'Email'), h('dd', {}, h('a', { href: `mailto:${m.email}` }, m.email)),
            h('dt', {}, 'Phone'), h('dd', {}, m.phone ? h('a', { href: `tel:${m.phone}` }, m.phone) : '—'),
            h('dt', {}, 'Status'), h('dd', {}, m.responded ? h('span', { class: 'badge badge-approved' }, 'Answered') : h('span', { class: 'badge badge-pending' }, 'Not answered')))),
          h('div', { class: 'card' }, h('div', { class: 'btn-row' },
            h('a', { class: 'btn btn-primary', href: `mailto:${m.email}?subject=${encodeURIComponent('Re: ' + (m.subject || 'Your message to Zakaria Foundation, USA'))}`, onclick: () => { if (!m.responded) setTimeout(() => toggle(true), 800); } }, 'Reply by email'),
            m.phone ? h('a', { class: 'btn btn-outline', href: `tel:${m.phone}` }, 'Call') : null,
            h('button', { class: 'btn btn-outline', onclick: () => toggle(!m.responded) }, m.responded ? 'Mark as not answered' : 'Mark as answered'),
            h('button', { class: 'btn btn-danger', onclick: async () => {
              if (!(await confirmBox('Delete this message?', 'It will be removed permanently.', 'Delete', true))) return;
              try { await api('DELETE', `/api/admin/contacts/${m.id}`); toast('Deleted.'); refreshCounts(); location.hash = '#/messages'; } catch (e) { fail(e); }
            } }, 'Delete'))))));
  }
  const filter = r.query.get('show') || 'open';
  const list = contacts.filter((m) => (filter === 'open' ? !m.responded : filter === 'done' ? m.responded : true));
  return h('div', {},
    pageTop('Messages', 'From the Contact page of the website.'),
    h('div', { class: 'toolbar' }, h('div', { class: 'seg' }, [['open', 'Not answered'], ['done', 'Answered'], ['all', 'All']].map(([k, l]) => h('a', { href: `#/messages?show=${k}`, 'aria-current': String(k === filter) }, l)))),
    list.length ? h('div', { class: 'rows' }, list.map((m) => h('a', { class: 'row', href: `#/messages/${m.id}` },
      !m.responded ? h('span', { class: 'unread', title: 'Not answered' }) : null,
      h('div', { class: 'row-main' }, h('strong', {}, `${m.first_name} ${m.last_name}`.trim() + (m.subject ? ` — ${m.subject}` : '')), h('span', {}, m.message)),
      h('div', { class: 'row-side muted small' }, dt(m.created_at, false)))))
      : h('div', { class: 'card empty' }, filter === 'open' ? 'All messages are answered.' : 'No messages.'));
}

// ---------------------------------------------------------------- settings

async function settingsView() {
  const s = await api('GET', '/api/admin/settings');
  const sub = await currentSubscription().catch(() => null);
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';

  const deviceCard = h('div', { class: 'card' },
    h('h2', {}, 'This device'),
    h('p', { class: 'muted' }, isStandalone() ? 'You are using the installed admin app.' : 'Install the admin app to open it like any other app on your phone or computer.'),
    h('div', { class: 'stack' },
      installHelp(),
      h('div', {},
        h('p', { style: 'margin-bottom:10px' }, h('strong', {}, 'Notifications: '), sub ? 'on for this device' : perm === 'denied' ? 'blocked in browser settings' : 'off'),
        h('div', { class: 'btn-row' },
          sub
            ? [h('button', { class: 'btn btn-outline btn-sm', onclick: async () => { try { const r = await api('POST', '/api/admin/push/test'); toast(`Test sent to ${r.devices} device${r.devices === 1 ? '' : 's'}.`); } catch (e) { fail(e); } } }, 'Send a test notification'),
               h('button', { class: 'btn btn-danger btn-sm', onclick: async () => { try { await disablePush(); toast('Notifications turned off for this device.'); render(); } catch (e) { fail(e); } } }, 'Turn off')]
            : h('button', { class: 'btn btn-primary btn-sm', onclick: async (e) => { e.currentTarget.disabled = true; try { await enablePush(); toast('Notifications are on for this device.'); render(); } catch (ex) { fail(ex); render(); } } }, 'Turn on notifications')),
        s.devices.length ? h('p', { class: 'muted small', style: 'margin-top:10px' }, `Devices receiving notifications: ${s.devices.map((d) => d.label || 'device').join(', ')}`) : null)));

  const emails = h('textarea', { rows: 3 }, s.notifyEmails.join('\n'));
  const note = h('textarea', { rows: 4 }, s.receiptNote);
  const testTo = h('input', { type: 'email', placeholder: 'Leave empty to send to the addresses above' });
  const emailCard = h('div', { class: 'card' },
    h('h2', {}, 'Email'),
    h('ul', { class: 'checks', style: 'margin:10px 0 18px' },
      h('li', {}, h('span', { class: `dot ${s.smtpReady ? 'dot-ok' : 'dot-warn'}` }), s.smtpReady ? `Sending from ${s.mailFrom}` : 'Email sending is not set up. Add the SMTP settings to the .env file on the server, then restart it.')),
    h('div', { class: 'form' },
      field('Send donation and message alerts to', emails, 'One address per line. Every new donation and every contact message is emailed here.'),
      field('Note at the bottom of every donor receipt', note, 'Tax wording printed on receipts. Check it with your accountant.'),
      h('div', { class: 'btn-row' }, h('button', { class: 'btn btn-primary btn-sm', onclick: async () => {
        try { await api('PUT', '/api/admin/settings', { notifyEmails: emails.value, receiptNote: note.value }); toast('Email settings saved.'); } catch (e) { fail(e); }
      } }, 'Save email settings')),
      h('hr', { style: 'border:0;border-top:1px solid var(--line);margin:6px 0' }),
      field('Send a test email', testTo),
      h('div', { class: 'btn-row' }, h('button', { class: 'btn btn-sm', onclick: async (e) => {
        e.currentTarget.disabled = true;
        try { await api('POST', '/api/admin/settings/test-email', { to: testTo.value || undefined }); toast('Test email sent.'); } catch (ex) { fail(ex); }
        render();
      } }, 'Send test email'))));

  const stripeCard = h('div', { class: 'card' },
    h('h2', {}, 'Card payments (Stripe)'),
    h('ul', { class: 'checks', style: 'margin-top:10px' },
      h('li', {}, h('span', { class: `dot ${s.stripeReady ? 'dot-ok' : 'dot-warn'}` }), s.stripeReady ? `Connected in ${s.stripeMode} mode${s.stripeMode === 'test' ? ' — no real money is charged' : ''}` : 'Not connected. Add the Stripe keys to the .env file on the server.'),
      h('li', {}, h('span', { class: `dot ${s.stripeWebhook ? 'dot-ok' : 'dot-warn'}` }), s.stripeWebhook ? 'Webhook connected' : h('span', {}, 'Webhook not set up. In Stripe, add an endpoint for ', h('code', {}, s.webhookUrl), ' with the payment_intent events.'))));

  const logCard = h('div', { class: 'card' },
    h('h2', {}, 'Email log'),
    h('p', { class: 'muted small', style: 'margin-bottom:10px' }, 'The last 30 emails the website tried to send.'),
    s.emailLog.length ? h('div', { class: 'table-wrap' }, h('table', { class: 'table' },
      h('thead', {}, h('tr', {}, h('th', {}, 'When'), h('th', {}, 'To'), h('th', {}, 'Subject'), h('th', {}, 'Result'))),
      h('tbody', {}, s.emailLog.map((l) => h('tr', {}, h('td', {}, dt(l.created_at)), h('td', {}, l.recipients), h('td', {}, l.subject), h('td', {}, h('span', { class: `badge ${l.status === 'sent' ? 'badge-approved' : l.status === 'failed' ? 'badge-rejected' : 'badge-pending'}`, title: l.error }, l.status), l.error ? h('div', { class: 'muted small' }, l.error) : null))))))
      : h('p', { class: 'muted' }, 'No emails yet.'));

  const cur = h('input', { type: 'password', autocomplete: 'current-password' });
  const next = h('input', { type: 'password', autocomplete: 'new-password', minlength: 10 });
  const passCard = h('div', { class: 'card' },
    h('h2', {}, 'Your account'),
    h('p', { class: 'muted' }, `Signed in as ${s.user.email}`),
    h('div', { class: 'form' }, h('div', { class: 'grid-2' }, field('Current password', cur), field('New password', next, 'At least 10 characters.')),
      h('div', { class: 'btn-row' },
        h('button', { class: 'btn btn-primary btn-sm', onclick: async () => { try { await api('POST', '/api/admin/password', { current: cur.value, next: next.value }); cur.value = next.value = ''; toast('Password changed. Other devices were signed out.'); } catch (e) { fail(e); } } }, 'Change password'),
        h('button', { class: 'btn btn-outline btn-sm', onclick: async () => { await api('POST', '/api/auth/logout').catch(() => {}); await disablePush().catch(() => {}); state.user = null; location.hash = '#/'; render(); } }, 'Sign out'))));

  return h('div', {}, pageTop('Settings'), h('div', { class: 'stack' }, deviceCard, h('div', { class: 'grid-2' }, emailCard, h('div', { class: 'stack' }, stripeCard, passCard)), logCard));
}

function moreView() {
  return h('div', {},
    pageTop('More'),
    h('div', { class: 'rows' },
      [['#/programs', 'Programs', 'Program text, numbers and galleries'], ['#/content', 'Site content', 'Any text or picture on the website'], ['#/settings', 'Settings', 'Notifications, email, payments, password'], ['/', 'View website', 'Opens in a new tab']]
        .map(([href, t, sub]) => h('a', { class: 'row', href, target: href === '/' ? '_blank' : null }, h('div', { class: 'row-main' }, h('strong', {}, t), h('span', {}, sub))))));
}

// ---------------------------------------------------------------- start

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/admin/sw.js', { scope: '/admin/' }).catch(() => {});
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type === 'navigate') { const u = new URL(e.data.url); location.hash = u.hash || '#/'; }
    if (e.data?.type === 'refresh') { refreshCounts(); const k = route().parts[0] || ''; if (['', 'donations', 'messages'].includes(k) && !(leaveGuard && leaveGuard())) render(); }
  });
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshCounts(); });
setInterval(() => { if (!document.hidden) refreshCounts(); }, 60000);
render();
