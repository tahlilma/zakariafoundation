// Motion for the public site: smooth scrolling, reveals, counters, pointer effects, page transitions.
// Runs only when the visitor allows motion (the head script sets html.motion).
(() => {
  const d = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const motion = d.classList.contains('motion');
  d.classList.add('motion-ready');

  // ---------- page transitions: carry the clicked photo into the next page's header ----------
  let lastLink = null;
  addEventListener('click', (e) => { lastLink = e.target.closest?.('a') || null; }, true);
  addEventListener('pageswap', (e) => {
    if (!e.viewTransition || !lastLink) return;
    const to = e.activation?.entry?.url;
    if (e.activation?.navigationType === 'traverse' || (to && to !== lastLink.href)) return;
    const tile = lastLink.closest('.tile');
    const src = tile ? $('.tile-media', tile) : lastLink.closest('.slide');
    if (!src) return;
    $$('.page-hero-card').forEach((el) => { el.style.viewTransitionName = 'none'; });
    src.style.viewTransitionName = 'hero';
  });
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    $$('.tile-media, .slide, .page-hero-card').forEach((el) => { el.style.viewTransitionName = ''; });
  });

  if (!motion) {
    $$('.numbers dd').forEach((dd) => dd.classList.add('count'));
    return;
  }

  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const header = $('.site-header');
  const headerH = () => header?.offsetHeight || 0;

  // ---------- smooth scrolling ----------
  let lenis = null;
  if (window.Lenis) {
    lenis = new window.Lenis({ autoRaf: true, lerp: 0.085, wheelMultiplier: 0.95, smoothWheel: true });
    window.zfLenis = lenis;
  }

  // ---------- intro (home, first visit in a session) ----------
  const introOn = d.classList.contains('intro-on');
  const introDelay = introOn ? 1150 : 0;
  if (introOn) {
    lenis?.stop();
    setTimeout(() => d.classList.add('intro-out'), 1000);
    setTimeout(() => { d.classList.remove('intro-on', 'intro-out'); lenis?.start(); }, 2050);
  }

  // ---------- split headings into words ----------
  const SPLIT = '.slide-title, .page-hero-text h1, .section-head h2, .impact-head h2, .split-text h2, .story-text h2, .principles-lead h2, .thanks-card h1, .quote blockquote, .timeline h3, .donate-form > h2, .contact-form > h2, .donate-aside > h2, .checklist-card h3, .office h2';
  const split = (el) => {
    let k = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            const w = document.createElement('span');
            w.className = 'w';
            const inner = document.createElement('span');
            inner.textContent = part;
            inner.style.setProperty('--wi', k++);
            w.append(inner);
            frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR' && n.tagName !== 'SVG') {
          walk(n);
        }
      });
    };
    walk(el);
    el.style.setProperty('--step', `${Math.max(18, Math.min(55, Math.round(700 / Math.max(k, 1))))}ms`);
    el.classList.add('is-split');
  };
  $$(SPLIT).forEach(split);

  // ---------- reveal on scroll ----------
  const RISE = '.panel, .section-head p, .section-head > .btn, .impact-head p, .split-text p, .split-text .actions, .story-text .prose, .story-text .actions, .principles-lead p, .principles-list li, .timeline li, .tile, .numbers > div, .checklist-card, .checklist li, .quote figcaption, .tabs, .empty, .event-body .prose, .event-facts, .donate-form, .donate-aside, .contact-form, .office, .thanks-card, .receipt > div, .thanks-card .steps li, .thanks-card .actions, .page-hero-text p, .page-hero-text .chip, .page-hero-text .actions, .slide-text p, .slide-cta, .slider-controls';
  const MEDIA = '.slider, .page-hero-card, .split-media, .tile-media, .story-mark, .gallery-item';
  const OTHER = '.split-bar';
  const targets = $$(`${RISE}, ${MEDIA}, ${OTHER}, ${SPLIT}`);

  let first = true;
  const reveal = (els, base) => {
    els.sort((a, b) => {
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      return (Math.round(ra.top / 24) - Math.round(rb.top / 24)) || (ra.left - rb.left);
    });
    els.forEach((el, n) => {
      el.style.setProperty('--d', `${base + Math.min(n, 9) * 85}ms`);
      el.classList.add('is-in');
    });
  };
  const io = new IntersectionObserver((entries) => {
    const ins = entries.filter((en) => en.isIntersecting).map((en) => en.target);
    if (!ins.length) return;
    ins.forEach((el) => io.unobserve(el));
    reveal(ins, first ? introDelay + 60 : 0);
    first = false;
  }, { rootMargin: '0px 0px -7% 0px', threshold: 0 });
  targets.forEach((el) => io.observe(el));

  // Re-run the title words each time the home slider changes program.
  document.addEventListener('zf:slide', (e) => {
    const t = $('.slide-title', e.detail);
    if (!t) return;
    t.classList.remove('is-in');
    void t.offsetWidth;
    t.style.setProperty('--d', '320ms');
    t.classList.add('is-in');
  });

  // ---------- numbers count up ----------
  const counters = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (!en.isIntersecting) return;
      counters.unobserve(en.target);
      const dd = en.target;
      const { num, dec, comma } = dd.dataset;
      const out = $('[data-n]', dd);
      const target = parseFloat(num);
      const delay = parseFloat(getComputedStyle(dd.parentElement).getPropertyValue('--d')) || 0;
      const fmt = (v) => (comma
        ? v.toLocaleString('en-US', { minimumFractionDigits: +dec, maximumFractionDigits: +dec })
        : v.toFixed(+dec));
      const t0 = performance.now() + delay + 150;
      const dur = 1900;
      const tick = (now) => {
        const p = Math.min(1, Math.max(0, (now - t0) / dur));
        const eased = p === 1 ? 1 : 1 - 2 ** (-10 * p);
        out.textContent = fmt(target * eased);
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.4 });
  $$('.numbers dd').forEach((dd) => {
    const txt = dd.textContent.trim();
    const m = txt.match(/\d[\d,]*(?:\.\d+)?/);
    dd.classList.add('count');
    if (!m) return;
    const raw = m[0];
    const esc = (s) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
    dd.dataset.num = raw.replace(/,/g, '');
    dd.dataset.dec = String((raw.split('.')[1] || '').length);
    dd.dataset.comma = raw.includes(',') ? '1' : '';
    const zero = (0).toFixed(+dd.dataset.dec);
    dd.innerHTML = `<span class="sr">${esc(txt)}</span><span aria-hidden="true">${esc(txt.slice(0, m.index))}<span data-n>${zero}</span>${esc(txt.slice(m.index + raw.length))}</span>`;
    counters.observe(dd);
  });

  // ---------- header tucks away on the way down ----------
  if (header) {
    let lastY = scrollY;
    let ticking = false;
    const onScroll = () => {
      ticking = false;
      const y = scrollY;
      header.classList.toggle('is-scrolled', y > 8);
      const menuOpen = document.body.classList.contains('menu-open');
      if (y > lastY + 4 && y > headerH() * 3 && !menuOpen && !header.contains(document.activeElement)) header.classList.add('is-hidden');
      else if (y < lastY - 4 || y < headerH()) header.classList.remove('is-hidden');
      lastY = y;
    };
    addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
    onScroll();
  }

  // ---------- small helpers ----------
  $$('.panel ul').forEach((ul) => [...ul.children].forEach((li, n) => li.style.setProperty('--i', n)));

  const total = $('[data-total]');
  if (total) {
    new MutationObserver(() => {
      total.animate([{ transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    }).observe(total, { childList: true, characterData: true, subtree: true });
  }

  petals();

  if (!fine) return;

  // ---------- button fill starts where the pointer enters ----------
  const setXY = (e) => {
    const b = e.currentTarget;
    const r = b.getBoundingClientRect();
    b.style.setProperty('--x', `${e.clientX - r.left}px`);
    b.style.setProperty('--y', `${e.clientY - r.top}px`);
  };
  $$('.btn').forEach((b) => {
    b.addEventListener('pointerenter', setXY);
    b.addEventListener('pointerleave', setXY);
  });

  // ---------- magnetic buttons ----------
  $$('.btn:not(.btn-block), .slider-controls .round, .copy').forEach((el) => {
    const pull = el.classList.contains('round') ? 0.35 : 0.22;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) * pull;
      const y = (e.clientY - (r.top + r.height / 2)) * pull;
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });

  // ---------- cards lean toward the pointer ----------
  const tilts = new Map();
  const loop = () => {
    let busy = false;
    tilts.forEach((s, el) => {
      s.x += (s.tx - s.x) * 0.12;
      s.y += (s.ty - s.y) * 0.12;
      if (Math.abs(s.tx - s.x) > 0.01 || Math.abs(s.ty - s.y) > 0.01) busy = true;
      el.style.transform = `perspective(1100px) rotateX(${s.y.toFixed(2)}deg) rotateY(${s.x.toFixed(2)}deg)`;
      if (!s.on && !busy && Math.abs(s.x) < 0.02 && Math.abs(s.y) < 0.02) { el.style.transform = ''; tilts.delete(el); }
    });
    if (tilts.size) requestAnimationFrame(loop);
  };
  $$('.tile, .panel, .office, .checklist-card').forEach((el) => {
    const max = el.classList.contains('panel') ? 5 : 3.5;
    el.classList.add('tilt');
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      let s = tilts.get(el);
      if (!s) { s = { x: 0, y: 0, tx: 0, ty: 0, on: true }; tilts.set(el, s); if (tilts.size === 1) requestAnimationFrame(loop); }
      s.on = true;
      s.tx = (px - 0.5) * 2 * max;
      s.ty = (0.5 - py) * 2 * max;
      el.classList.add('is-hover');
    });
    el.addEventListener('pointerleave', () => {
      const s = tilts.get(el);
      if (s) { s.on = false; s.tx = 0; s.ty = 0; }
      el.classList.remove('is-hover');
    });
  });

  // ---------- pointer label: "View" on cards, "Drag" on the slider ----------
  const bubble = document.createElement('div');
  bubble.className = 'cursor';
  bubble.setAttribute('aria-hidden', 'true');
  bubble.innerHTML = '<span></span>';
  document.body.append(bubble);
  const label = $('span', bubble);
  $$('.tile').forEach((el) => { el.dataset.cursor = 'View'; });
  $$('.gallery-item').forEach((el) => { el.dataset.cursor = 'Open'; });
  $$('[data-slider]').forEach((el) => { el.dataset.cursor = 'Drag'; el.dataset.cursorLight = ''; });
  let bx = -200;
  let by = -200;
  let tx = -200;
  let ty = -200;
  let running = false;
  const follow = () => {
    bx += (tx - bx) * 0.2;
    by += (ty - by) * 0.2;
    bubble.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0)`;
    if (Math.abs(tx - bx) > 0.1 || Math.abs(ty - by) > 0.1) requestAnimationFrame(follow);
    else running = false;
  };
  const aim = (target) => {
    const host = target?.closest?.('[data-cursor]');
    const blocked = host && host.matches('[data-slider]') && target.closest('a, button');
    if (host && !blocked) {
      if (!bubble.classList.contains('is-on')) { bx = tx; by = ty; }
      label.textContent = host.dataset.cursor;
      bubble.classList.toggle('is-light', host.hasAttribute('data-cursor-light'));
      bubble.classList.add('is-on');
    } else {
      bubble.classList.remove('is-on');
    }
  };
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    tx = e.clientX;
    ty = e.clientY;
    aim(e.target);
    if (!running) { running = true; requestAnimationFrame(follow); }
  }, { passive: true });
  // The page can move under a still pointer while scrolling.
  addEventListener('scroll', () => { if (tx > -100) aim(document.elementFromPoint(tx, ty)); }, { passive: true });
  document.addEventListener('pointerleave', () => bubble.classList.remove('is-on'));

  // ---------- falling petals on the thank-you pages ----------
  function petals() {
    if (!$('.thanks-mark')) return;
    const cv = document.createElement('canvas');
    cv.className = 'petals';
    cv.setAttribute('aria-hidden', 'true');
    document.body.append(cv);
    const ctx = cv.getContext('2d');
    const dpr = Math.min(2, devicePixelRatio || 1);
    const size = () => { cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
    size();
    addEventListener('resize', size);
    const colors = ['#bfe0ad', '#b4daf3', '#f0dcae', '#22543a', '#b8862b', '#6fae6b'];
    const mark = $('.thanks-mark').getBoundingClientRect();
    const ox = mark.left + mark.width / 2;
    const oy = mark.top + mark.height / 2;
    const bits = Array.from({ length: 70 }, () => {
      const a = Math.random() * Math.PI * 2;
      const v = 4 + Math.random() * 9;
      return {
        x: ox, y: oy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 5,
        w: 14 + Math.random() * 12, h: 7 + Math.random() * 6,
        r: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.3,
        sway: Math.random() * Math.PI * 2, c: colors[(Math.random() * colors.length) | 0],
      };
    });
    const t0 = performance.now() + 550;
    const frame = (now) => {
      const t = now - t0;
      ctx.clearRect(0, 0, cv.width, cv.height);
      if (t < 0) { requestAnimationFrame(frame); return; }
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.globalAlpha = Math.max(0, Math.min(1, 1 - (t - 2600) / 900));
      bits.forEach((b) => {
        b.vx *= 0.975;
        b.vy = b.vy * 0.975 + 0.32;
        b.sway += 0.06;
        b.x += b.vx + Math.sin(b.sway) * 0.8;
        b.y += b.vy;
        b.r += b.vr;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.r);
        ctx.scale(1, Math.abs(Math.cos(b.sway)) * 0.7 + 0.3);
        ctx.fillStyle = b.c;
        ctx.beginPath();
        ctx.ellipse(0, 0, b.w / 2, b.h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
      ctx.restore();
      if (t < 3500) requestAnimationFrame(frame);
      else { cv.remove(); removeEventListener('resize', size); }
    };
    requestAnimationFrame(frame);
  }
})();
