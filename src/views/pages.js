import { html, raw, paras, lines, richText, stripTags } from '../html.js';
import { c, program, programs, sectorOptions } from '../content.js';
import { layout, pageHero, img, button, roundArrow, taxChip, ICON } from './layout.js';
import { isActive } from '../events.js';

const fmtDate = (d, style = 'medium') => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', style === 'long'
  ? { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }
  : { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });

function invite({ title, text, primary, secondary, secondaryHref, image, tone = 'sky' }) {
  return html`<section class="section">
    <div class="split split-${tone}${image ? '' : ' split-solo'}">
      <div class="split-text">
        <h2>${title}</h2>
        <p>${text}</p>
        <div class="actions">
          ${button('/donate', primary, 'primary')}
          ${secondary ? button(secondaryHref, secondary, 'light') : ''}
        </div>
      </div>
      ${image ? html`<div class="split-media">${img(image, '')}</div>` : ''}
    </div>
  </section>`;
}

// ---------------------------------------------------------------- home

export function home() {
  const progs = programs();
  const slides = c('home.slides').map((s) => program(s.program)).filter(Boolean);
  const stats = c('home.impact.stats');
  const body = html`
<section class="opening">
  <div class="slider" data-slider aria-roledescription="carousel" aria-label="Our programs">
    ${slides.map((p, i) => html`<article class="slide${i === 0 ? ' is-current' : ''}" aria-roledescription="slide" aria-label="${i + 1} of ${slides.length}"${i === 0 ? '' : raw(' aria-hidden="true"')}>
      ${img(p.heroImage, '', i === 0 ? 'fetchpriority="high" loading="eager"' : '')}
      <div class="slide-text">
        <h1 class="slide-title">${p.title}</h1>
        <p>${p.heroText}</p>
      </div>
      <a class="btn btn-cream slide-cta" href="/donate?sector=${p.id}"${i === 0 ? '' : raw(' tabindex="-1"')}><span>${p.heroButton}</span></a>
    </article>`)}
    <div class="slider-controls">
      <button type="button" class="round round-glass" data-prev aria-label="Previous program">${ICON.prev}</button>
      <span class="slider-count" aria-live="polite"><span data-count>1</span> / ${slides.length}</span>
      <button type="button" class="round round-glass" data-next aria-label="Next program">${ICON.next}</button>
    </div>
  </div>
  <a class="panel panel-leaf" href="/programs">
    <h2>${c('home.panel1.title')}</h2>
    <ul>${progs.map((p) => html`<li>${p.title}</li>`)}</ul>
    ${roundArrow(c('home.panel1.title'))}
  </a>
  <a class="panel panel-sky" href="/donate">
    <h2>${c('home.panel2.title')}</h2>
    <ul>${c('home.panel2.lines').map((l) => html`<li>${l.text}</li>`)}<li>Tax ID ${c('site.taxId')}</li></ul>
    ${roundArrow(c('home.panel2.title'))}
  </a>
</section>

<section class="section">
  <div class="split split-sand">
    <div class="split-text">
      <h2>${c('home.about.title')}</h2>
      <p>${c('home.about.text')}</p>
      <div class="actions">${button('/about', c('home.about.button'), 'dark')}</div>
    </div>
    <div class="split-media">${img(c('home.about.image'), '')}</div>
  </div>
</section>

<section class="section">
  <div class="section-head">
    <div><h2>${c('home.areas.title')}</h2><p>${c('home.areas.subtitle')}</p></div>
    ${button('/programs', c('home.areas.button'), 'outline')}
  </div>
  <div class="tiles tiles-3">
    ${progs.slice(0, 3).map((p) => programTile(p, c('home.areas.cardButton')))}
  </div>
</section>

<section class="section">
  <div class="impact">
    <div class="impact-head"><h2>${c('home.impact.title')}</h2><p>${c('home.impact.subtitle')}</p></div>
    <dl class="numbers numbers-${Math.min(stats.length, 4)}">
      ${stats.map((s) => html`<div><dt>${s.label}</dt><dd>${s.value}</dd></div>`)}
    </dl>
  </div>
</section>

${invite({ title: c('home.cta.title'), text: c('home.cta.text'), primary: c('home.cta.primary'), secondary: c('home.cta.secondary'), secondaryHref: '/contact', image: c('home.cta.image') })}
`;
  return layout({ active: 'home', body, path: '/' });
}

function programTile(p, linkLabel, long = false) {
  return html`<a class="tile" href="/program/${p.id}">
    <div class="tile-media">${img(p.image, '')}</div>
    <div class="tile-body">
      <h3>${p.title}</h3>
      <p>${p.description}</p>
      ${long ? html`<p class="tile-more">${p.details}</p>` : ''}
      <span class="tile-link"><span>${linkLabel}</span>${roundArrow('')}</span>
    </div>
  </a>`;
}

// ---------------------------------------------------------------- about

export function about() {
  const values = c('about.values.items');
  const milestones = c('about.milestones.items');
  const body = html`
${pageHero({ title: c('about.hero.title'), subtitle: c('about.hero.subtitle'), image: c('about.hero.image'), back: { href: '/', label: 'Back to Home' }, extra: taxChip() })}

<section class="section story">
  <div class="story-text">
    <h2>${c('about.story.title')}</h2>
    <div class="prose">${paras(c('about.story.text'))}</div>
  </div>
  <figure class="story-mark">${img(c('about.story.image'), c('site.name'))}</figure>
</section>

<section class="section">
  <div class="principles">
    <div class="principles-lead">
      <h2>${c('about.values.title')}</h2>
      <p>${c('about.values.subtitle')}</p>
    </div>
    <ul class="principles-list">
      ${values.map((v) => html`<li><span class="tick">${ICON.check}</span><h3>${v.title}</h3><p>${v.text}</p></li>`)}
    </ul>
  </div>
</section>

<section class="section">
  <div class="section-head"><div><h2>${c('about.milestones.title')}</h2><p>${c('about.milestones.subtitle')}</p></div></div>
  <ol class="timeline">
    ${milestones.map((m) => html`<li><h3>${m.date}</h3><p>${m.text}</p></li>`)}
  </ol>
</section>

${invite({ title: c('about.cta.title'), text: c('about.cta.text'), primary: c('about.cta.primary'), secondary: c('about.cta.secondary'), secondaryHref: '/contact', tone: 'leaf' })}
`;
  return layout({ title: c('about.hero.title'), description: c('about.hero.subtitle'), active: 'about', body, path: '/about', image: c('about.hero.image') });
}

// ---------------------------------------------------------------- programs

export function programsPage() {
  const progs = programs();
  const body = html`
${pageHero({ title: c('programs.hero.title'), subtitle: c('programs.hero.subtitle'), image: c('programs.hero.image'), back: { href: '/', label: 'Back to Home' }, extra: taxChip() })}

<section class="section">
  <div class="section-head section-head-wide"><div><h2>${c('programs.intro.title')}</h2></div><p class="lede">${c('programs.intro.text')}</p></div>
  <div class="tiles tiles-programs">
    ${progs.map((p) => programTile(p, c('programs.cardButton'), true))}
  </div>
</section>

${invite({ title: c('programs.cta.title'), text: c('programs.cta.text'), primary: c('programs.cta.primary'), secondary: c('programs.cta.secondary'), secondaryHref: '/contact', image: progs[4]?.image, tone: 'leaf' })}
`;
  return layout({ title: c('programs.hero.title'), description: c('programs.hero.subtitle'), active: 'programs', body, path: '/programs', image: c('programs.hero.image') });
}

function splitBar(items) {
  const nums = items.map((i) => parseFloat(String(i.value).replace(/[^\d.]/g, '')) || 0);
  const total = nums.reduce((a, b) => a + b, 0);
  if (total < 99 || total > 101) return '';
  return html`<div class="split-bar" aria-hidden="true">${items.map((i, n) => html`<span style="flex:${nums[n]}" class="seg seg-${n % 4}"></span>`)}</div>`;
}

export function programPage(id, gallery) {
  const p = program(id);
  const split = c('program.split');
  const body = html`
${pageHero({
    title: p.title,
    subtitle: p.description,
    image: p.image,
    back: { href: '/programs', label: c('program.back') },
    extra: html`<div class="actions">${button(`/donate?sector=${p.id}`, `${c('program.donateButton')} ${p.title}`, 'cream')}</div>`,
  })}

<section class="section">
  <div class="impact impact-compact">
    <div class="impact-head"><h2>${c('program.impactTitle')}</h2><p>${c('program.impactSubtitle')}</p></div>
    <dl class="numbers numbers-${Math.min(p.impact.length, 4)}">${p.impact.map((s) => html`<div><dt>${s.label}</dt><dd>${s.value}</dd></div>`)}</dl>
  </div>
</section>

<section class="section story">
  <div class="story-text">
    <h2>${c('program.aboutTitle')}</h2>
    <div class="prose"><p>${p.details}</p>${paras(p.about)}</div>
    <div class="actions">${button(`/donate?sector=${p.id}`, c('program.supportButton'), 'primary')}</div>
  </div>
  <div class="checklist-card">
    <h3>${c('program.featuresTitle')}</h3>
    <ul class="checklist">${p.features.map((f) => html`<li><span class="tick">${ICON.check}</span>${f}</li>`)}</ul>
  </div>
</section>

${p.quote ? html`<section class="section"><figure class="quote"><blockquote>“${p.quote}”</blockquote><figcaption>${p.quoteSource}</figcaption></figure></section>` : ''}

<section class="section">
  <div class="section-head"><div><h2>${c('program.galleryTitle')}</h2><p>${c('program.gallerySubtitle')}</p></div></div>
  ${gallery.length
    ? galleryGrid(gallery, p.title)
    : html`<div class="empty"><h3>${c('program.galleryEmptyTitle')}</h3><p>${c('program.galleryEmptyText')}</p></div>`}
</section>

<section class="section">
  <div class="breakdown">
    <div class="impact-head"><h2>${c('program.splitTitle')}</h2><p>${c('program.splitSubtitle')}</p></div>
    ${splitBar(split)}
    <dl class="numbers numbers-${Math.min(split.length, 4)}">${split.map((s, n) => html`<div><dt><span class="key seg-${n % 4}"></span>${s.label}</dt><dd>${s.value}</dd></div>`)}</dl>
  </div>
</section>
`;
  return layout({ title: p.title, description: p.description, active: 'programs', body, path: `/program/${id}`, image: p.image });
}

function galleryGrid(images, alt) {
  return html`<div class="gallery" data-gallery>
    ${images.map((src, i) => html`<button type="button" class="gallery-item" data-full="${src}" aria-label="Open photo ${i + 1} of ${images.length}">${img(src, `${alt} – photo ${i + 1}`)}</button>`)}
  </div>`;
}

// ---------------------------------------------------------------- events

export function eventsPage(events, status) {
  const titles = { all: c('events.hero.title'), active: c('events.hero.activeTitle'), past: c('events.hero.pastTitle') };
  const tabs = [['all', '/events', c('events.allTab')], ['active', '/events/active', c('events.activeTab')], ['past', '/events/past', c('events.pastTab')]];
  const body = html`
${pageHero({ title: titles[status], subtitle: c('events.hero.subtitle'), image: c('events.hero.image'), back: { href: '/', label: 'Back to Home' } })}
<section class="section">
  <nav class="tabs" aria-label="Filter events">
    ${tabs.map(([k, href, label]) => html`<a href="${href}"${k === status ? raw(' aria-current="page"') : ''}>${label}</a>`)}
  </nav>
  ${events.length
    ? html`<div class="tiles tiles-events">${events.map(eventTile)}</div>`
    : html`<div class="empty"><h3>${c('events.emptyTitle')}</h3><p>${c('events.emptyText')}</p></div>`}
</section>`;
  const path = status === 'all' ? '/events' : `/events/${status}`;
  return layout({ title: titles[status], description: c('events.hero.subtitle'), active: status === 'all' ? '' : `events-${status}`, body, path });
}

function eventTile(e) {
  const active = isActive(e);
  return html`<a class="tile tile-event" href="/event/${e.slug}">
    <div class="tile-media">${e.images[0] ? img(e.images[0], '') : html`<div class="tile-placeholder">${img(c('site.logo'), '')}</div>`}</div>
    <div class="tile-body">
      <p class="tile-date">${fmtDate(e.date)}</p>
      <h3>${e.title}</h3>
      ${e.description && e.description !== e.title ? html`<p>${e.description}</p>` : ''}
      <div class="tags">
        <span class="tag ${active ? 'tag-sky' : 'tag-sand'}">${active ? c('events.activeTab') : c('events.pastTab')}</span>
        ${e.location ? html`<span class="tag">${e.location.split(',').slice(0, 2).join(',')}</span>` : ''}
      </div>
    </div>
  </a>`;
}

export function eventPage(e) {
  const content = richText(e.content);
  const sector = e.sector ? program(e.sector) : null;
  const body = html`
${pageHero({ title: e.title, subtitle: e.description !== e.title ? e.description : '', image: e.images[0] || c('events.hero.image'), back: { href: isActive(e) ? '/events/active' : '/events/past', label: c('events.back') } })}
<section class="section event-body">
  <div class="prose prose-rich">${raw(content || `<p>${stripTags(e.description)}</p>`)}</div>
  <aside class="event-facts">
    <p>${ICON.cal}<span>${fmtDate(e.date, 'long')}</span></p>
    ${e.location ? html`<p>${ICON.pin}<span><span class="sr">${c('events.locationLabel')}: </span>${e.location}</span></p>` : ''}
    ${e.map_url ? html`<p><a class="text-link" href="${e.map_url}" target="_blank" rel="noopener">${c('events.mapLink')}</a></p>` : ''}
    <div class="event-give">
      <h2>${c('events.donateTitle')}</h2>
      ${button(sector ? `/donate?sector=${sector.id}` : '/donate', sector ? `${c('program.donateButton')} ${sector.title}` : c('events.donateButton'), 'primary')}
    </div>
  </aside>
</section>
${e.images.length ? html`<section class="section"><div class="section-head"><div><h2>${c('events.galleryTitle')}</h2></div></div>${galleryGrid(e.images, e.title)}</section>` : ''}
`;
  return layout({ title: e.title, description: e.description, active: isActive(e) ? 'events-active' : 'events-past', body, path: `/event/${e.slug}`, image: e.images[0] });
}

// ---------------------------------------------------------------- donate

function methodBox(id) {
  const k = (s) => c(`donate.${id}.${s}`);
  const steps = k('steps');
  const numbers = id === 'bkash' || id === 'nagad' ? k('numbers') : null;
  return html`<div class="method-info method-${id}" data-info="${id}" hidden>
    <div class="account">
      <h3>${k('accountTitle')}</h3>
      ${id === 'zelle'
        ? html`<p class="account-number">${k('number')}</p><p>${k('name')}</p>`
        : numbers.length
          ? html`<ul class="account-numbers">${numbers.map((n) => html`<li><span>${n.text}</span><button type="button" class="copy" data-copy="${n.text.replace(/[^\d]/g, '')}">Copy</button></li>`)}</ul>`
          : html`<p>${c('donate.nagad.missing')} <a href="tel:${c('contact.phone').replace(/[^\d+]/g, '')}">${c('contact.phone')}</a></p>`}
    </div>
    <h3>${c('donate.stepsTitle')}</h3>
    <ol class="steps">${steps.map((s) => html`<li>${s.text}</li>`)}</ol>
  </div>`;
}

export function donatePage(query = {}) {
  const sectors = sectorOptions();
  const pre = sectors.some((s) => s.value === query.sector) ? query.sector : 'general';
  const methods = [
    { id: 'card', label: c('donate.card.tab'), cur: 'USD' },
    { id: 'zelle', label: c('donate.zelle.tab'), cur: 'USD' },
    { id: 'bkash', label: c('donate.bkash.tab'), cur: 'BDT' },
    { id: 'nagad', label: c('donate.nagad.tab'), cur: 'BDT' },
  ];
  const start = methods.some((m) => m.id === query.method) ? query.method : 'card';
  const body = html`
${pageHero({ title: c('donate.hero.title'), subtitle: c('donate.hero.subtitle'), image: c('donate.hero.image'), back: { href: '/', label: 'Back to Home' }, extra: taxChip(), small: true })}
<section class="section donate">
  <form class="donate-form" data-donate novalidate>
    <h2>${c('donate.form.title')}</h2>
    <p class="muted">${c('donate.form.subtitle')}</p>

    <fieldset class="methods">
      <legend>${c('donate.form.methodLabel')}</legend>
      ${methods.map((m) => html`<label class="method"><input type="radio" name="method" value="${m.id}" data-currency="${m.cur}"${m.id === start ? raw(' checked') : ''}><span><strong>${m.label}</strong><small>${m.cur === 'USD' ? 'US dollars' : 'Bangladeshi taka'}</small></span></label>`)}
    </fieldset>

    <div class="fields">
      <label class="field"><span>Donor Name *</span><input name="donorName" autocomplete="name" required maxlength="120"></label>
      <label class="field"><span>Field of Donation *</span>
        <select name="sector">${sectors.map((s) => html`<option value="${s.value}"${s.value === pre ? raw(' selected') : ''}>${s.label}</option>`)}</select>
      </label>
      <label class="field"><span>Donor Email *</span><input name="email" type="email" autocomplete="email" required maxlength="200"></label>
      <label class="field"><span>Mobile Number *</span><input name="mobile" type="tel" autocomplete="tel" required maxlength="25"></label>
      <label class="field field-amount"><span>Donation Amount (<span data-cur-symbol>$</span>) *</span>
        <span class="amount"><span class="amount-sign" data-cur-symbol aria-hidden="true">$</span><input name="amount" inputmode="decimal" autocomplete="off" placeholder="0.00" required pattern="^\\d+(\\.\\d{1,2})?$" aria-describedby="amount-hint"></span>
        <small id="amount-hint">Up to two decimals, for example 25.50</small>
      </label>
      <label class="field field-txid" data-txid hidden><span><span data-txid-label>Transaction ID</span> *</span><input name="transactionId" autocomplete="off" maxlength="64" spellcheck="false"></label>
    </div>

    <div class="card-box" data-card-box>
      <span class="field-label">Card details</span>
      <div id="payment-element" class="payment-element"><p class="muted" data-card-status>Loading secure card form…</p></div>
    </div>

    <p class="form-error" role="alert" data-error hidden></p>
    <button class="btn btn-primary btn-block" type="submit" data-submit><span>Donate <span data-total>$0.00</span></span></button>
    <p class="secure-note">${ICON.lock}<span>${c('donate.form.secure')}</span></p>
  </form>

  <aside class="donate-aside">
    <h2>${c('donate.instructionsTitle')}</h2>
    <div class="method-info method-card" data-info="card" hidden>
      <div class="account"><h3>${ICON.lock} ${c('donate.card.secureTitle')}</h3><p>${c('donate.card.secureText')}</p></div>
      <div class="account account-plain"><h3>${c('donate.card.taxTitle')}</h3><p>${c('donate.card.taxText')}</p></div>
    </div>
    ${methodBox('zelle')}
    ${methodBox('bkash')}
    ${methodBox('nagad')}
    <p class="verify-note">${ICON.clock}<span>${c('donate.verifyNote')}</span></p>
  </aside>
</section>`;
  return layout({ title: c('donate.hero.title'), description: c('donate.hero.subtitle'), active: 'donate', body, path: '/donate', scripts: ['https://js.stripe.com/v3/', `/js/donate.js`] });
}

export function donationThanks(d) {
  const pending = d.status !== 'approved';
  const steps = d.methodId === 'card' ? c('thanks.donation.cardSteps') : c('thanks.donation.steps');
  const body = html`
<section class="section thanks">
  <div class="thanks-card">
    <span class="thanks-mark">${ICON.check}</span>
    <h1>${c('thanks.donation.title')}</h1>
    <p class="lede">${c('thanks.donation.text')}</p>
    <dl class="receipt">
      <div><dt>Receipt number</dt><dd>${d.receiptNo}</dd></div>
      <div><dt>Amount</dt><dd>${d.amount}</dd></div>
      <div><dt>Program</dt><dd>${d.program}</dd></div>
      <div><dt>Payment method</dt><dd>${d.method}</dd></div>
      ${d.transactionId ? html`<div><dt>Transaction ID</dt><dd>${d.transactionId}</dd></div>` : ''}
      <div><dt>Status</dt><dd><span class="tag ${pending ? 'tag-sand' : 'tag-leaf'}">${pending ? c('thanks.donation.pendingLabel') : c('thanks.donation.approvedLabel')}</span></dd></div>
    </dl>
    <h2>${c('thanks.donation.nextTitle')}</h2>
    <ol class="steps">${steps.map((s) => html`<li>${s.text}</li>`)}</ol>
    <p class="muted">${c('thanks.donation.help')} <a href="mailto:${c('contact.email')}">${c('contact.email')}</a></p>
    <div class="actions actions-center">${button('/', c('nav.home'), 'primary')}${button('/programs', c('nav.programs'), 'outline')}</div>
  </div>
</section>`;
  return layout({ title: c('thanks.donation.title'), body, path: '/donation-success', noindex: true });
}

export function processingPage() {
  const body = html`<section class="section thanks"><div class="thanks-card" data-processing><h1>Processing Your Donation</h1><p class="lede">Please keep this page open for a moment.</p></div></section>`;
  return layout({ title: 'Processing Your Donation', body, path: '/donation-success', noindex: true, scripts: ['/js/donate.js'] });
}

// ---------------------------------------------------------------- contact

export function contactPage() {
  const tel = c('contact.phone').replace(/[^\d+]/g, '');
  const body = html`
${pageHero({ title: c('contact.hero.title'), subtitle: c('contact.hero.subtitle'), image: c('contact.hero.image'), back: { href: '/', label: 'Back to Home' }, small: true })}
<section class="section contact">
  <form class="contact-form" data-contact novalidate>
    <h2>${c('contact.form.title')}</h2>
    <p class="muted">${c('contact.form.text')}</p>
    <div class="fields">
      <label class="field"><span>First Name *</span><input name="firstName" autocomplete="given-name" required maxlength="80"></label>
      <label class="field"><span>Last Name</span><input name="lastName" autocomplete="family-name" maxlength="80"></label>
      <label class="field"><span>Email Address *</span><input name="email" type="email" autocomplete="email" required maxlength="200"></label>
      <label class="field"><span>Phone Number</span><input name="phone" type="tel" autocomplete="tel" maxlength="40"></label>
      <label class="field field-wide"><span>Subject</span><input name="subject" maxlength="200"></label>
      <label class="field field-wide"><span>Message *</span><textarea name="message" rows="6" required maxlength="5000"></textarea></label>
      <label class="hp" aria-hidden="true">Website<input name="website" tabindex="-1" autocomplete="off"></label>
    </div>
    <p class="form-error" role="alert" data-error hidden></p>
    <button class="btn btn-primary" type="submit"><span>${c('contact.form.button')}</span></button>
  </form>
  <div class="offices">
    <div class="office panel-leaf">
      <h2>${c('contact.bd.title')}</h2>
      <p class="muted">${c('contact.bd.subtitle')}</p>
      <p>${ICON.pin}<span>${lines(c('contact.bdAddress'))}</span></p>
      <p>${ICON.phone}<a href="tel:${tel}">${c('contact.phone')}</a></p>
      <p>${ICON.mail}<a href="mailto:${c('contact.email')}">${c('contact.email')}</a></p>
      <p>${ICON.clock}<span>${c('contact.hours')}</span></p>
    </div>
    <div class="office panel-sky">
      <h2>${c('contact.us.title')}</h2>
      <p class="muted">${c('contact.us.subtitle')}</p>
      <p>${ICON.pin}<span>${lines(c('contact.usAddress'))}</span></p>
      <p>${ICON.mail}<a href="mailto:${c('contact.email')}">${c('contact.email')}</a></p>
    </div>
  </div>
</section>
${invite({ title: c('contact.cta.title'), text: c('contact.cta.text'), primary: c('contact.cta.primary'), secondary: c('contact.cta.secondary'), secondaryHref: '/about', tone: 'sand' })}
`;
  return layout({ title: c('contact.hero.title'), description: c('contact.hero.subtitle'), active: 'contact', body, path: '/contact' });
}

export function contactThanks() {
  const body = html`
<section class="section thanks">
  <div class="thanks-card">
    <span class="thanks-mark">${ICON.check}</span>
    <h1>${c('thanks.contact.title')}</h1>
    <p class="lede">${c('thanks.contact.text')}</p>
    <h2>${c('thanks.contact.subtitle')}</h2>
    <p>${c('thanks.contact.body')}</p>
    <ol class="steps">${c('thanks.contact.steps').map((s) => html`<li>${s.text}</li>`)}</ol>
    <p class="muted">${c('contact.phone')} · ${c('contact.hours')}</p>
    <div class="actions actions-center">${button('/', c('nav.home'), 'primary')}${button('/programs', c('nav.programs'), 'outline')}</div>
  </div>
</section>`;
  return layout({ title: c('thanks.contact.title'), body, path: '/contact-success', noindex: true });
}

export function notFound() {
  const body = html`
<section class="section thanks">
  <div class="thanks-card">
    <p class="big-404">404</p>
    <h1>${c('notfound.title')}</h1>
    <p class="lede">${c('notfound.text')}</p>
    <p>${c('notfound.prompt')}</p>
    <div class="actions actions-center">${button('/programs', c('nav.programs'), 'primary')}${button('/donate', c('donate.hero.title'), 'outline')}${button('/contact', c('nav.contact'), 'outline')}</div>
  </div>
</section>`;
  return layout({ title: c('notfound.title'), body, path: '/404', noindex: true });
}
