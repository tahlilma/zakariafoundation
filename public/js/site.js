(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const motion = document.documentElement.classList.contains('motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lenis = () => window.zfLenis;

  // ---------- menu ----------
  const sheet = $('#menu-sheet');
  const openBtn = $('[data-menu-open]');
  if (sheet && openBtn) {
    sheet.setAttribute('data-lenis-prevent', '');
    $$('.menu-links a', sheet).forEach((a, n) => a.style.setProperty('--i', n));
    let closing = null;
    const close = () => {
      if (sheet.hidden) return;
      document.body.classList.remove('menu-open');
      openBtn.setAttribute('aria-expanded', 'false');
      lenis()?.start();
      openBtn.focus();
      if (!motion) { sheet.hidden = true; return; }
      sheet.classList.remove('is-open');
      clearTimeout(closing);
      closing = setTimeout(() => { sheet.hidden = true; }, 850);
    };
    openBtn.addEventListener('click', () => {
      clearTimeout(closing);
      const r = openBtn.getBoundingClientRect();
      sheet.style.setProperty('--ox', `${r.left + r.width / 2}px`);
      sheet.style.setProperty('--oy', `${r.top + r.height / 2}px`);
      sheet.hidden = false;
      document.body.classList.add('menu-open');
      openBtn.setAttribute('aria-expanded', 'true');
      lenis()?.stop();
      requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('is-open')));
      $('.menu-links a', sheet)?.focus({ preventScroll: true });
    });
    $('[data-menu-close]', sheet)?.addEventListener('click', close);
    sheet.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    matchMedia('(min-width: 1181px)').addEventListener('change', (m) => { if (m.matches) close(); });
  }

  // ---------- home slider ----------
  const slider = $('[data-slider]');
  if (slider) {
    const slides = $$('.slide', slider);
    const count = $('[data-count]', slider);
    const next = $('[data-next]', slider);
    const auto = !reduced && slides.length > 1;
    let i = 0;
    let leaveTimer = null;

    $$('img', slider).forEach((im) => { im.draggable = false; });

    // A ring around "next" fills while the current slide waits; when it closes, the next slide comes in.
    if (auto && next) {
      next.insertAdjacentHTML('beforeend', '<svg class="ring" viewBox="0 0 60 60" aria-hidden="true"><circle class="ring-track" cx="30" cy="30" r="28.5"/><circle class="ring-bar" cx="30" cy="30" r="28.5"/></svg>');
    }
    const bar = $('.ring-bar', slider);
    const restart = () => {
      if (!bar) return;
      bar.style.animation = 'none';
      void bar.getBoundingClientRect();
      bar.style.animation = '';
    };

    const show = (n, dir) => {
      const to = (n + slides.length) % slides.length;
      if (to === i) return;
      const old = slides[i];
      slides.forEach((s) => s !== old && s.classList.remove('is-leaving'));
      old.classList.remove('is-current');
      old.classList.add('is-leaving');
      old.setAttribute('aria-hidden', 'true');
      $('a', old)?.setAttribute('tabindex', '-1');
      slider.dataset.dir = dir > 0 ? 'next' : 'prev';
      i = to;
      const cur = slides[i];
      cur.classList.add('is-current');
      cur.removeAttribute('aria-hidden');
      $('a', cur)?.removeAttribute('tabindex');
      if (count) count.textContent = String(i + 1);
      clearTimeout(leaveTimer);
      leaveTimer = setTimeout(() => old.classList.remove('is-leaving'), 1250);
      document.dispatchEvent(new CustomEvent('zf:slide', { detail: cur }));
      restart();
    };

    const setPaused = (p) => slider.classList.toggle('is-paused', p);
    bar?.addEventListener('animationend', () => show(i + 1, 1));

    next?.addEventListener('click', () => show(i + 1, 1));
    $('[data-prev]', slider)?.addEventListener('click', () => show(i - 1, -1));
    slider.addEventListener('mouseenter', () => setPaused(true));
    slider.addEventListener('mouseleave', () => setPaused(false));
    slider.addEventListener('focusin', () => setPaused(true));
    slider.addEventListener('focusout', (e) => { if (!slider.contains(e.relatedTarget)) setPaused(false); });
    document.addEventListener('visibilitychange', () => setPaused(document.hidden));
    slider.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') show(i + 1, 1);
      if (e.key === 'ArrowLeft') show(i - 1, -1);
    });

    // Drag (mouse) or swipe (touch) sideways to change program.
    let x0 = null;
    let moved = 0;
    slider.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('a, button')) return;
      x0 = e.clientX;
      moved = 0;
      slider.setPointerCapture(e.pointerId);
      slider.classList.add('is-dragging');
    });
    slider.addEventListener('pointermove', (e) => {
      if (x0 === null) return;
      moved = e.clientX - x0;
      slider.style.setProperty('--drag', String(Math.max(-60, Math.min(60, moved * 0.2))));
    });
    const end = () => {
      if (x0 === null) return;
      x0 = null;
      slider.classList.remove('is-dragging');
      slider.style.removeProperty('--drag');
      if (Math.abs(moved) > 50) show(i + (moved < 0 ? 1 : -1), moved < 0 ? 1 : -1);
    };
    slider.addEventListener('pointerup', end);
    slider.addEventListener('pointercancel', end);
  }

  // ---------- gallery lightbox ----------
  $$('[data-gallery]').forEach((gallery) => {
    const items = $$('[data-full]', gallery);
    let dlg = null;
    let at = 0;
    let opener = null;
    const close = () => {
      if (!dlg?.open) return;
      if (!motion) { dlg.close(); return; }
      const thumb = $('img', items[at]);
      const im = $('img', dlg);
      flip(im, thumb, true);
      dlg.classList.add('is-closing');
      setTimeout(() => { dlg.classList.remove('is-closing'); dlg.close(); }, 300);
    };
    const build = () => {
      dlg = document.createElement('dialog');
      dlg.className = 'lightbox';
      dlg.setAttribute('aria-label', 'Photo viewer');
      dlg.setAttribute('data-lenis-prevent', '');
      dlg.innerHTML = `<div class="lightbox-inner"><img alt=""><button class="round round-glass" data-lb-close aria-label="Close">✕</button>${items.length > 1 ? '<button class="round round-glass" data-lb-prev aria-label="Previous photo"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button class="round round-glass" data-lb-next aria-label="Next photo"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' : ''}<p class="lightbox-count"></p></div>`;
      document.body.append(dlg);
      $('[data-lb-close]', dlg).onclick = close;
      $('[data-lb-prev]', dlg) && ($('[data-lb-prev]', dlg).onclick = () => go(at - 1, -1));
      $('[data-lb-next]', dlg) && ($('[data-lb-next]', dlg).onclick = () => go(at + 1, 1));
      dlg.addEventListener('click', (e) => { if (e.target.classList.contains('lightbox-inner')) close(); });
      dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
      dlg.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') go(at - 1, -1);
        if (e.key === 'ArrowRight') go(at + 1, 1);
      });
      dlg.addEventListener('close', () => { lenis()?.start(); opener?.focus(); });
    };
    const go = (n, dir = 0) => {
      at = (n + items.length) % items.length;
      const im = $('img', dlg);
      im.src = items[at].dataset.full;
      im.alt = $('img', items[at])?.alt || '';
      $('.lightbox-count', dlg).textContent = `${at + 1} / ${items.length}`;
      if (motion && dir) {
        im.animate([{ opacity: 0, transform: `translateX(${dir * 60}px) scale(.96)` }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
    };
    items.forEach((b, n) => b.addEventListener('click', async () => {
      if (!dlg) build();
      opener = b;
      go(n);
      dlg.showModal();
      lenis()?.stop();
      if (motion) {
        const im = $('img', dlg);
        try { await im.decode(); } catch { /* shown anyway */ }
        flip(im, $('img', b));
      }
    }));
  });

  // Grow the big photo out of its thumbnail (or shrink back into it).
  function flip(im, thumb, back = false) {
    if (!thumb) return;
    const a = thumb.getBoundingClientRect();
    const b = im.getBoundingClientRect();
    if (!b.width || !a.width) return;
    const from = `translate(${a.left + a.width / 2 - (b.left + b.width / 2)}px, ${a.top + a.height / 2 - (b.top + b.height / 2)}px) scale(${a.width / b.width}, ${a.height / b.height})`;
    const frames = [{ transform: from, borderRadius: '24px' }, { transform: 'none', borderRadius: '12px' }];
    im.animate(back ? frames.reverse() : frames, { duration: back ? 300 : 650, easing: 'cubic-bezier(.77,0,.18,1)', fill: back ? 'forwards' : 'none' });
  }

  // ---------- copy account numbers ----------
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.copy);
      const t = b.dataset.label || b.textContent;
      b.dataset.label = t;
      b.textContent = 'Copied ✓';
      b.classList.add('is-copied');
      setTimeout(() => { b.textContent = t; b.classList.remove('is-copied'); }, 1600);
    } catch { /* clipboard blocked */ }
  }));

  // ---------- contact form ----------
  const contact = $('[data-contact]');
  if (contact) {
    const err = $('[data-error]', contact);
    contact.addEventListener('submit', async (e) => {
      e.preventDefault();
      err.hidden = true;
      const btn = $('button[type="submit"]', contact);
      const data = Object.fromEntries(new FormData(contact));
      btn.disabled = true;
      try {
        const res = await fetch('/api/contacts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(j.error || 'Your message could not be sent. Please try again.');
        location.href = '/contact-success';
      } catch (ex) {
        err.textContent = ex.message;
        err.hidden = false;
        btn.disabled = false;
      }
    });
  }
})();
