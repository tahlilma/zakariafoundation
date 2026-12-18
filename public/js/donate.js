(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const post = async (url, body) => {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error || 'Something went wrong. Please try again.');
    return j;
  };

  // ---------- return from a bank check (3-D Secure) ----------
  const processing = $('[data-processing]');
  if (processing) {
    const q = new URLSearchParams(location.search);
    post('/api/stripe/confirm', { paymentIntentId: q.get('payment_intent'), token: q.get('t') })
      .then((r) => {
        if (r.paid) location.replace(`/donation-success?t=${encodeURIComponent(r.token)}&confirmed=1`);
        else processing.innerHTML = '<h1>Payment not completed</h1><p class="lede">Your card was not charged. <a href="/donate">Please try again</a>.</p>';
      })
      .catch((e) => { processing.innerHTML = `<h1>We could not confirm the payment</h1><p class="lede">${e.message}</p>`; });
    return;
  }

  const form = $('[data-donate]');
  if (!form) return;

  const err = $('[data-error]', form);
  const submit = $('[data-submit]', form);
  const total = $('[data-total]', form);
  const amountInput = form.elements.amount;
  const txidWrap = $('[data-txid]', form);
  const txidLabel = $('[data-txid-label]', form);
  const cardBox = $('[data-card-box]', form);
  const cardStatus = $('[data-card-status]', form);
  const TX_LABEL = { zelle: 'Zelle Transaction ID', bkash: 'bKash Transaction ID', nagad: 'Nagad Transaction ID' };

  let stripe = null;
  let elements = null;
  let paymentReady = false;
  let stripeFailed = false;

  const method = () => form.elements.method.value;
  const currency = () => (method() === 'card' || method() === 'zelle' ? 'USD' : 'BDT');
  const symbol = () => (currency() === 'USD' ? '$' : '৳');

  /** Parse to cents, or null. Accepts up to two decimals. */
  const cents = () => {
    const s = amountInput.value.replace(/[,\s]/g, '');
    if (!/^\d{1,9}(\.\d{1,2})?$/.test(s)) return null;
    const [w, f = ''] = s.split('.');
    const v = Number(w) * 100 + Number(f.padEnd(2, '0'));
    return v > 0 ? v : null;
  };
  const fmt = (c) => (c / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function showError(msg, field) {
    err.textContent = msg;
    err.hidden = false;
    if (field) { field.setAttribute('aria-invalid', 'true'); field.focus(); }
    else err.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  form.addEventListener('input', (e) => { e.target.removeAttribute?.('aria-invalid'); err.hidden = true; });

  function refresh() {
    const m = method();
    $$('[data-cur-symbol]', form).forEach((el) => { el.textContent = symbol(); });
    total.textContent = `${symbol()}${fmt(cents() || 0)}`;
    txidWrap.hidden = m === 'card';
    form.elements.transactionId.required = m !== 'card';
    if (TX_LABEL[m]) txidLabel.textContent = TX_LABEL[m];
    cardBox.hidden = m !== 'card';
    $$('[data-info]').forEach((el) => { el.hidden = el.dataset.info !== m; });
    if (m === 'card') setupStripe();
    submit.disabled = m === 'card' && stripeFailed;
    if (elements && cents()) elements.update({ amount: Math.max(cents(), 100) });
  }

  // Keep only digits and one dot with at most two decimals while typing.
  amountInput.addEventListener('input', () => {
    let v = amountInput.value.replace(/[^\d.]/g, '');
    const dot = v.indexOf('.');
    if (dot !== -1) v = v.slice(0, dot + 1) + v.slice(dot + 1).replace(/\./g, '').slice(0, 2);
    if (v !== amountInput.value) amountInput.value = v;
    refresh();
  });
  amountInput.addEventListener('blur', () => { const c = cents(); if (c) amountInput.value = (c / 100).toFixed(2); refresh(); });
  $$('input[name="method"]', form).forEach((r) => r.addEventListener('change', refresh));

  async function setupStripe() {
    if (stripe || stripeFailed) return;
    try {
      const { stripePublishableKey } = await (await fetch('/api/config')).json();
      if (!stripePublishableKey || !window.Stripe) throw new Error('off');
      stripe = window.Stripe(stripePublishableKey);
      elements = stripe.elements({
        mode: 'payment',
        amount: Math.max(cents() || 100, 100),
        currency: 'usd',
        appearance: {
          theme: 'stripe',
          variables: { colorPrimary: '#22543a', colorText: '#1b2620', borderRadius: '14px', fontFamily: 'system-ui, sans-serif', spacingUnit: '4px' },
          rules: { '.Input': { padding: '14px 16px', border: '1.5px solid #e3dccd', boxShadow: 'none' } },
        },
      });
      const pe = elements.create('payment', { layout: 'tabs', fields: { billingDetails: { name: 'never', email: 'never', phone: 'never' } } });
      $('#payment-element').innerHTML = '';
      pe.mount('#payment-element');
      pe.on('ready', () => { paymentReady = true; });
    } catch {
      stripeFailed = true;
      cardStatus.textContent = 'Card payments are not available right now. Please choose Zelle, bKash or Nagad, or try again later.';
      if (method() === 'card') submit.disabled = true;
    }
  }

  function check() {
    const f = form.elements;
    if (f.donorName.value.trim().length < 2) return showError('Please enter your name.', f.donorName), false;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.value.trim())) return showError('Please enter a valid email address.', f.email), false;
    if (!/^[+\d][\d\s()-]{5,24}$/.test(f.mobile.value.trim())) return showError('Please enter a valid mobile number.', f.mobile), false;
    const c = cents();
    if (!c) return showError('Please enter an amount with up to two decimals, for example 25.00.', f.amount), false;
    if (currency() === 'USD' && c < 100) return showError('The smallest card or Zelle donation is $1.00.', f.amount), false;
    if (currency() === 'BDT' && c < 1000) return showError('The smallest bKash or Nagad donation is ৳10.00.', f.amount), false;
    if (method() !== 'card' && !/^[A-Za-z0-9-]{4,64}$/.test(f.transactionId.value.trim())) return showError('Please enter the transaction ID exactly as shown in your app.', f.transactionId), false;
    return true;
  }

  const payload = () => {
    const f = form.elements;
    return { donorName: f.donorName.value.trim(), email: f.email.value.trim(), mobile: f.mobile.value.trim(), sector: f.sector.value, amount: (cents() / 100).toFixed(2), method: method(), transactionId: f.transactionId.value.trim() };
  };

  const label = submit.innerHTML;
  const busy = (on, text = 'Processing…') => {
    submit.disabled = on;
    if (on) submit.innerHTML = `<span>${text}</span>`;
    else { submit.innerHTML = label; refresh(); }
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    err.hidden = true;
    if (!check()) return;
    const data = payload();

    if (method() !== 'card') {
      busy(true, 'Sending…');
      try {
        const r = await post('/api/donations', data);
        location.href = `/donation-success?t=${encodeURIComponent(r.token)}`;
      } catch (ex) { busy(false); showError(ex.message); }
      return;
    }

    if (!stripe || !elements || !paymentReady) return showError('The card form is still loading. Please wait a moment.');
    busy(true);
    try {
      elements.update({ amount: cents() });
      const { error: submitError } = await elements.submit();
      if (submitError) throw new Error(submitError.message);
      const { clientSecret, token } = await post('/api/stripe/intent', data);
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        clientSecret,
        redirect: 'if_required',
        confirmParams: {
          return_url: `${location.origin}/donation-success?t=${encodeURIComponent(token)}`,
          payment_method_data: { billing_details: { name: data.donorName, email: data.email, phone: data.mobile } },
        },
      });
      if (error) throw new Error(error.message);
      const r = await post('/api/stripe/confirm', { paymentIntentId: paymentIntent.id, token });
      if (!r.paid) throw new Error('The payment was not completed. Your card was not charged.');
      location.href = `/donation-success?t=${encodeURIComponent(token)}&confirmed=1`;
    } catch (ex) {
      busy(false);
      showError(ex.message);
    }
  });

  refresh();
})();
