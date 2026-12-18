import { html, raw, esc, lines } from '../html.js';
import { c, programs } from '../content.js';
import { config } from '../config.js';

export const ICON = {
  arrow: raw('<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'),
  back: raw('<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'),
  check: raw('<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'),
  pin: raw('<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="9.5" r="2.4" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>'),
  cal: raw('<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.5 10h17M8 3v4M16 3v4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>'),
  phone: raw('<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M6.6 3.5h3l1.5 4-2 1.3a11 11 0 0 0 6.1 6.1l1.3-2 4 1.5v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>'),
  mail: raw('<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.5 6.5l8.5 6.5 8.5-6.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/></svg>'),
  clock: raw('<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>'),
  lock: raw('<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="1.7"/></svg>'),
  menu: raw('<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 8h16M4 16h11" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'),
  close: raw('<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'),
  prev: raw('<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'),
  next: raw('<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'),
};

/** Image with lazy loading. Full URLs or site paths. */
export const img = (src, alt = '', attrs = '') => raw(`<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async" ${attrs}>`);

export const button = (href, label, kind = 'primary', extra = '') => html`<a class="btn btn-${kind}" href="${href}" ${raw(extra)}><span>${label}</span></a>`;
export const roundArrow = (label) => html`<span class="round" aria-hidden="true">${ICON.arrow}</span><span class="sr">${label}</span>`;

/** Rounded photo card used at the top of inner pages. */
export function pageHero({ title, subtitle, image, back, extra = '', small = false }) {
  return html`<section class="page-hero${small ? ' page-hero-small' : ''}">
    <div class="page-hero-card">
      ${img(image, '', 'fetchpriority="high" loading="eager"')}
      <div class="page-hero-text">
        ${back ? html`<a class="chip chip-light" href="${back.href}">${ICON.back}<span>${back.label}</span></a>` : ''}
        <h1>${title}</h1>
        ${subtitle ? html`<p>${subtitle}</p>` : ''}
        ${extra}
      </div>
    </div>
  </section>`;
}

export const taxChip = () => html`<span class="chip chip-glass">Tax ID: ${c('site.taxId')}</span>`;

function nav(active) {
  const items = [
    ['/', c('nav.home'), 'home'],
    ['/about', c('nav.about'), 'about'],
    ['/programs', c('nav.programs'), 'programs'],
    ['/events/active', c('nav.active'), 'events-active'],
    ['/events/past', c('nav.past'), 'events-past'],
    ['/contact', c('nav.contact'), 'contact'],
  ];
  return items.map(([href, label, key]) => html`<a href="${href}"${active === key ? raw(' aria-current="page"') : ''}>${label}</a>`);
}

function header(active) {
  return html`<header class="site-header">
  <div class="bar">
    <a class="brand" href="/" rel="home">
      <img src="${c('site.logo')}" alt="" width="48" height="48">
      <span><strong>${c('site.name')}</strong><small>${c('site.tagline')}</small></span>
    </a>
    <nav class="nav" aria-label="Main">${nav(active)}</nav>
    <div class="bar-actions">
      <a class="btn btn-primary btn-sm" href="/donate"><span>${c('nav.donate')}</span></a>
      <button class="btn btn-menu btn-sm" type="button" aria-expanded="false" aria-controls="menu-sheet" data-menu-open>${ICON.menu}<span>Menu</span></button>
    </div>
  </div>
</header>
<div class="menu-sheet" id="menu-sheet" hidden>
  <div class="menu-sheet-top">
    <a class="brand" href="/" rel="home"><img src="${c('site.logo')}" alt="" width="44" height="44"><span><strong>${c('site.name')}</strong></span></a>
    <button class="btn btn-menu btn-sm" type="button" data-menu-close>${ICON.close}<span>Close</span></button>
  </div>
  <nav class="menu-links" aria-label="Main">${nav(active)}</nav>
  <div class="menu-foot">
    <a class="btn btn-primary" href="/donate"><span>${c('nav.donate')}</span></a>
    <p>${c('contact.phone')}<br>${c('contact.email')}</p>
  </div>
</div>`;
}

function footer() {
  const year = new Date().getFullYear();
  return html`<footer class="site-footer">
  <div class="footer-card">
    <div class="footer-grid">
      <div class="footer-about">
        <a class="brand brand-light" href="/"><img src="${c('site.logo')}" alt="" width="52" height="52"><span><strong>${c('site.name')}</strong><small>${c('site.tagline')}</small></span></a>
        <p>${c('footer.about')}</p>
        <p class="footer-legal">${c('footer.legal')}</p>
      </div>
      <div>
        <h2>${c('footer.quickLinks')}</h2>
        <ul>
          <li><a href="/">${c('nav.home')}</a></li>
          <li><a href="/donate">${c('nav.donate')}</a></li>
          <li><a href="/contact">${c('nav.contact')}</a></li>
          <li><a href="/about">${c('nav.about')}</a></li>
          <li><a href="/programs">${c('nav.programs')}</a></li>
          <li><a href="/events/active">${c('nav.active')}</a></li>
          <li><a href="/events/past">${c('nav.past')}</a></li>
        </ul>
      </div>
      <div>
        <h2>${c('footer.programsTitle')}</h2>
        <ul>${programs().map((p) => html`<li><a href="/program/${p.id}">${p.title}</a></li>`)}</ul>
      </div>
      <div class="footer-contact">
        <h2>${c('footer.contactTitle')}</h2>
        <p>${ICON.pin}<span>${lines(c('contact.bdAddress'))}</span></p>
        <p>${ICON.phone}<a href="tel:${c('contact.phone').replace(/[^\d+]/g, '')}">${c('contact.phone')}</a></p>
        <p>${ICON.mail}<a href="mailto:${c('contact.email')}">${c('contact.email')}</a></p>
      </div>
    </div>
    <div class="footer-bottom">
      <div>
        <p>© ${year} ${c('footer.rights')}</p>
        <p>Developed &amp; Sponsored by <a href="https://cursorstudios.net/" target="_blank" rel="noopener">Cursor Studios</a></p>
        <p class="footer-note">Cursor Studios partially sponsored the development of this project.</p>
      </div>
      <div class="footer-bottom-actions">
        <a class="btn btn-cream btn-sm" href="/donate"><span>${c('nav.donate')}</span></a>
        <p><a href="/admin/">${c('footer.adminLink')}</a> <span aria-hidden="true">·</span> <a href="${c('footer.webmailUrl')}">${c('footer.webmailLink')}</a></p>
      </div>
    </div>
  </div>
</footer>`;
}

export function layout({ title, description, active, body, path = '/', image, scripts = [], jsonLd, noindex = false }) {
  const site = c('site.name');
  const fullTitle = title ? `${title} | ${site}` : `${site} - ${c('site.tagline')}`;
  const desc = description || c('site.metaDescription');
  const share = image || c('site.shareImage');
  const abs = (u) => (/^https?:/.test(u) ? u : `${config.publicUrl}${u}`);
  const ld = jsonLd || { '@context': 'https://schema.org', '@type': 'NGO', name: site, url: `${config.publicUrl}/`, logo: abs(c('site.logo')), taxID: c('site.taxId'), email: c('contact.email'), telephone: c('contact.phone') };
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<meta name="theme-color" content="#fbf8f1">
<link rel="canonical" href="${esc(config.publicUrl + path)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site)}">
<meta property="og:url" content="${esc(config.publicUrl + path)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(abs(share))}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/img/icons/favicon-64.png">
<link rel="apple-touch-icon" href="/img/icons/apple-touch-icon.png">
<link rel="preload" href="/fonts/newsreader-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/familjen-grotesk-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="expect" href="#main" blocking="render">
<link rel="stylesheet" href="/fonts/fonts.css">
<link rel="stylesheet" href="/css/site.css?v=${ASSET_VERSION}">
<script>(function(d){if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;d.classList.add('motion');addEventListener('pagereveal',function(e){if(e.viewTransition)d.classList.add('vt-arrive')});${active === 'home' ? "try{if(!sessionStorage.getItem('zf-intro')){d.classList.add('intro-on');sessionStorage.setItem('zf-intro','1')}}catch(e){}" : ''}setTimeout(function(){if(!d.classList.contains('motion-ready'))d.classList.remove('motion','intro-on')},3000)})(document.documentElement)</script>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${active === 'home' ? `<div class="intro" aria-hidden="true"><div class="intro-inner"><img src="${esc(c('site.logo'))}" alt="" width="132" height="132"><p>${esc(c('site.name'))}</p></div></div>` : ''}
${header(active)}
<main id="main">
${body}
</main>
${footer()}
<script src="/vendor/lenis/lenis.min.js" defer></script>
<script src="/js/site.js?v=${ASSET_VERSION}" defer></script>
<script src="/js/motion.js?v=${ASSET_VERSION}" defer></script>
${scripts.map((s) => `<script src="${esc(s)}" defer></script>`).join('\n')}
</body>
</html>`;
}

export const ASSET_VERSION = Date.now().toString(36);
