// Site settings (theme, text size, effects, account) and the Privacy Policy agreement.
// Load this in <head> on every page so saved preferences apply before the page paints.
(() => {
  // Set the site-wide favicon before the page is painted.
  if (!document.querySelector('link[rel~="icon"]')) {
    const favicon = document.createElement('link');
    favicon.rel = 'icon';
    favicon.type = 'image/svg+xml';
    favicon.href = '/favicon.svg';
    document.head.appendChild(favicon);
  }

  // Missing memorial photos must never be replaced with a fabricated portrait.
  // Leave a respectful text fallback only if the real asset fails to load.
  document.addEventListener('error', event => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement) || !img.getAttribute('src')?.endsWith('images/desmond.png')) return;
    const frame = img.parentElement;
    if (!frame) return;
    frame.classList.add('photo-fallback');
    const label = document.createElement('span');
    label.className = 'mono';
    label.textContent = 'In memory of Desmond Baugh';
    img.replaceWith(label);
  }, true);

  // Change POLICY_VERSION whenever the policy text changes: everyone is asked to agree again.
  const POLICY_VERSION = '2026-12-14';
  const POLICY_DATE = 'December 14, 2026';
  const KEYS = {
    prefs: 'fessy-settings',
    consent: 'fessy-privacy-consent', // agreed when first opening the site
    account: 'fessy-privacy-account', // agreed (checkbox) before signing in / creating an account
  };
  const DEFAULTS = { theme: 'light', text: 'm', effects: true, lines: true };
  const TEXT_SIZES = { s: '90%', m: '100%', l: '112.5%', xl: '125%' };
  const root = document.documentElement;

  const store = {
    get(key) {
      try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
    },
    remove(key) {
      try { localStorage.removeItem(key); } catch (e) {}
    },
  };

  let prefs = { ...DEFAULTS, ...(store.get(KEYS.prefs) || {}) };
  const systemDark = matchMedia('(prefers-color-scheme: dark)');

  function applyPrefs() {
    const dark = prefs.theme === 'dark' || (prefs.theme === 'system' && systemDark.matches);
    root.dataset.theme = dark ? 'dark' : 'light';
    root.dataset.text = prefs.text;
    root.dataset.effects = prefs.effects ? 'on' : 'off';
    root.dataset.lines = prefs.lines && prefs.effects ? 'on' : 'off';
    root.style.fontSize = TEXT_SIZES[prefs.text] || '100%';
  }
  applyPrefs();
  systemDark.addEventListener?.('change', () => prefs.theme === 'system' && applyPrefs());

  const hasAgreed = (key) => {
    const v = store.get(key);
    return !!(v && v.version === POLICY_VERSION);
  };
  const agree = (key) => store.set(key, { version: POLICY_VERSION, at: new Date().toISOString() });

  // Other scripts can ask: window.FessySettings.effectsOff()
  window.FessySettings = {
    effectsOff: () => root.dataset.effects === 'off',
    requireAccountConsent,
    openSettings: () => openSettings(),
    openPolicy: () => openPolicy(),
  };

  injectStyles();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  function boot() {
    mountGear();
    if (!hasAgreed(KEYS.consent)) openPolicy({ gate: true });
  }

  // ---------- Privacy Policy ----------
  // The full policy lives on privacy.html; these prompts only ask for agreement and link to it.
  const POLICY_URL = 'privacy.html';
  const onPolicyPage = () => /privacy\.html$/i.test(location.pathname) || document.body.dataset.page === 'privacy';
  const policyLink = (text = 'Privacy Policy') => `<a class="fs-link" href="${POLICY_URL}" target="_blank" rel="noopener">${text}</a>`;
  const COPYRIGHT = `© ${new Date().getFullYear() < 2026 ? 2026 : new Date().getFullYear()} The Fessy Observer. All rights reserved.`;

  // gate: true = first visit; must press Agree to continue (no close button, Esc does nothing).
  // Without gate it just opens the policy page.
  function openPolicy({ gate = false } = {}) {
    if (!gate) {
      location.href = POLICY_URL;
      return null;
    }
    if (onPolicyPage()) return showPolicyBar();
    const dlg = makeDialog('fs-policy', true);
    dlg.innerHTML = `
      <div class="fs-modal-head">
        <div>
          <span class="mono fs-kicker">Welcome to The Fessy Observer</span>
          <h2 id="fs-policy-title">Before you start</h2>
        </div>
      </div>
      <div class="fs-consent-body">
        <p>Please read our ${policyLink()} and press <b>Agree</b> to continue to the site.</p>
      </div>
      <div class="fs-modal-foot">
        <p class="fs-note fs-copy">${COPYRIGHT}</p>
        <button type="button" class="fs-primary" data-agree>Agree</button>
      </div>`;
    dlg.setAttribute('aria-labelledby', 'fs-policy-title');
    dlg.querySelector('[data-agree]').addEventListener('click', () => {
      agree(KEYS.consent);
      closeDialog(dlg);
      toast('Thanks! Enjoy The Fessy Observer.');
    });
    showDialog(dlg);
    dlg.querySelector('[data-agree]').focus();
    return dlg;
  }

  // On the policy page itself the reader isn't blocked; a bar at the bottom holds the Agree button.
  function showPolicyBar() {
    const bar = document.createElement('div');
    bar.className = 'fs-policy-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Agree to the Privacy Policy');
    bar.innerHTML = `<p>Read the policy below, then press <b>Agree</b> to use the site.</p><button type="button" class="fs-primary" data-agree>Agree</button>`;
    bar.querySelector('[data-agree]').addEventListener('click', () => {
      agree(KEYS.consent);
      bar.remove();
      toast('Thanks! Enjoy The Fessy Observer.');
    });
    document.body.appendChild(bar);
    return bar;
  }

  // Before signing in (which creates the account the first time), require the checkbox.
  // Resolves true when the person agreed, false if they backed out.
  function requireAccountConsent() {
    if (hasAgreed(KEYS.account)) return Promise.resolve(true);
    return new Promise((resolve) => {
      const dlg = makeDialog('fs-consent', false);
      dlg.innerHTML = `
        <div class="fs-modal-head">
          <div>
            <span class="mono fs-kicker">Before you sign in</span>
            <h2 id="fs-consent-title">Create your account</h2>
          </div>
          <button type="button" class="fs-x" aria-label="Cancel" data-cancel>×</button>
        </div>
        <div class="fs-consent-body">
          <label class="fs-check">
            <input type="checkbox" data-check />
            <span>I agree to the ${policyLink()}.</span>
          </label>
        </div>
        <div class="fs-modal-foot">
          <button type="button" class="fs-secondary" data-cancel>Cancel</button>
          <button type="button" class="fs-primary" data-go disabled>Agree</button>
        </div>`;
      dlg.setAttribute('aria-labelledby', 'fs-consent-title');
      const check = dlg.querySelector('[data-check]');
      const go = dlg.querySelector('[data-go]');
      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        closeDialog(dlg);
        resolve(ok);
      };
      check.addEventListener('change', () => { go.disabled = !check.checked; });
      go.addEventListener('click', () => {
        if (!check.checked) return;
        agree(KEYS.account);
        if (!hasAgreed(KEYS.consent)) agree(KEYS.consent);
        document.querySelector('.fs-policy-bar')?.remove();
        finish(true);
      });
      dlg.querySelectorAll('[data-cancel]').forEach((b) => b.addEventListener('click', () => finish(false)));
      dlg.addEventListener('close', () => finish(false));
      showDialog(dlg);
      check.focus();
    });
  }

  // ---------- Settings panel ----------
  function mountGear() {
    const row = document.querySelector('.paper-price-row');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'fs-gear';
    btn.setAttribute('aria-label', 'Settings');
    btn.title = 'Settings';
    btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/></svg><span class="fs-gear-label">Settings</span>`;
    btn.addEventListener('click', openSettings);
    if (row) {
      if (!row.querySelector('.auth-box')) btn.classList.add('fs-push');
      row.appendChild(btn);
    } else {
      btn.classList.add('fs-floating');
      document.body.appendChild(btn);
    }
  }

  function seg(name, label, options) {
    return `
      <fieldset class="fs-seg" data-pref="${name}">
        <legend>${label}</legend>
        <div class="fs-seg-row">
          ${options.map(([value, text, aria]) => `
            <label${aria ? ` title="${aria}"` : ''}>
              <input type="radio" name="fs-${name}" value="${value}"${aria ? ` aria-label="${aria}"` : ''} ${prefs[name] === value ? 'checked' : ''} />
              <span>${text}</span>
            </label>`).join('')}
        </div>
      </fieldset>`;
  }

  function toggle(name, label, hint) {
    return `
      <label class="fs-toggle">
        <span><b>${label}</b><small>${hint}</small></span>
        <input type="checkbox" role="switch" data-toggle="${name}" ${prefs[name] ? 'checked' : ''} />
        <i aria-hidden="true"></i>
      </label>`;
  }

  function openSettings() {
    const existing = document.querySelector('dialog.fs-settings[open]');
    if (existing) return existing;
    const dlg = makeDialog('fs-settings', false);
    dlg.setAttribute('aria-labelledby', 'fs-settings-title');
    dlg.innerHTML = `
      <div class="fs-modal-head">
        <div>
          <span class="mono fs-kicker">The Fessy Observer</span>
          <h2 id="fs-settings-title">Settings</h2>
        </div>
        <button type="button" class="fs-x" aria-label="Close settings" data-close>×</button>
      </div>
      <div class="fs-settings-body">
        <section>
          <h3 class="mono">Appearance</h3>
          ${seg('theme', 'Theme', [['light', '☀ Light'], ['dark', '☾ Dark'], ['system', 'Auto']])}
          ${seg('text', 'Text size', [['s', '<span style="font-size:.8em">A</span>', 'Small'], ['m', 'A', 'Medium'], ['l', '<span style="font-size:1.2em">A</span>', 'Large'], ['xl', '<span style="font-size:1.4em">A</span>', 'Extra large']])}
          <p class="fs-preview">The quick brown bear reads the Fessy Observer.</p>
        </section>
        <section>
          <h3 class="mono">Effects</h3>
          ${toggle('effects', 'Animations &amp; effects', 'Handwriting, falling petals, typing motto, and other motion.')}
          ${toggle('lines', 'Moving background lines', 'The drifting ruled lines behind the page.')}
        </section>
        <section>
          <h3 class="mono">Account</h3>
          <div class="fs-account" data-account></div>
        </section>
        <section>
          <h3 class="mono">Privacy</h3>
          <div class="fs-row">
            <span><b>Privacy Policy</b><small data-consent-note></small></span>
            <a class="fs-secondary fs-btnlink" href="privacy.html">View</a>
          </div>
          <div class="fs-row">
            <span><b>Reset</b><small>Restore default settings on this device.</small></span>
            <button type="button" class="fs-secondary" data-reset>Reset</button>
          </div>
        </section>
        <p class="fs-copy">${COPYRIGHT}</p>
      </div>`;

    dlg.querySelectorAll('.fs-seg').forEach((fs) => {
      fs.addEventListener('change', (e) => {
        setPref(fs.dataset.pref, e.target.value);
      });
    });
    dlg.querySelectorAll('[data-toggle]').forEach((input) => {
      input.addEventListener('change', () => {
        setPref(input.dataset.toggle, input.checked);
        syncToggles(dlg);
      });
    });
    dlg.querySelector('[data-reset]').addEventListener('click', () => {
      prefs = { ...DEFAULTS };
      store.remove(KEYS.prefs);
      applyPrefs();
      dlg.querySelectorAll('.fs-seg').forEach((fs) => {
        fs.querySelectorAll('input').forEach((i) => { i.checked = i.value === prefs[fs.dataset.pref]; });
      });
      dlg.querySelectorAll('[data-toggle]').forEach((i) => { i.checked = !!prefs[i.dataset.toggle]; });
      syncToggles(dlg);
      toast('Settings reset.');
    });

    const consent = store.get(KEYS.consent);
    dlg.querySelector('[data-consent-note]').textContent =
      consent && consent.version === POLICY_VERSION ? `You agreed on ${fmtDate(consent.at)}.` : 'Read what we collect and why.';

    const paint = () => paintAccount(dlg.querySelector('[data-account]'));
    paint();
    window.addEventListener('fessy-auth', paint);
    dlg.addEventListener('close', () => window.removeEventListener('fessy-auth', paint));

    syncToggles(dlg);
    showDialog(dlg);
    return dlg;
  }

  function syncToggles(dlg) {
    const lines = dlg.querySelector('[data-toggle="lines"]');
    lines.disabled = !prefs.effects;
    lines.closest('.fs-toggle').classList.toggle('is-off', !prefs.effects);
  }

  function setPref(name, value) {
    prefs[name] = value;
    store.set(KEYS.prefs, prefs);
    applyPrefs();
    if (name === 'effects') {
      toast(value ? 'Effects on. Some will start after a reload.' : 'Effects off.');
    }
  }

  function paintAccount(box) {
    const auth = window.FessyAuth;
    box.textContent = '';
    if (!auth || auth.status === 'loading') {
      box.innerHTML = '<p class="fs-muted">Checking your sign-in…</p>';
      return;
    }
    if (auth.status === 'unavailable') {
      box.innerHTML = `<p class="fs-muted"></p>`;
      box.firstChild.textContent = auth.reason || 'Sign-in isn’t available right now.';
      return;
    }
    const u = auth.user;
    if (!u) {
      box.innerHTML = `
        <div class="fs-row">
          <span><b>Not signed in</b><small>Sign in to plant flowers and join the leaderboards.</small></span>
          <button type="button" class="fs-primary" data-signin>Sign in</button>
        </div>`;
      box.querySelector('[data-signin]').addEventListener('click', () => auth.signIn());
      return;
    }
    box.innerHTML = `
      <div class="fs-row">
        <span class="fs-who"><span class="fs-avatar"></span><span><b></b><small></small></span></span>
        <button type="button" class="fs-secondary fs-danger" data-signout>Sign out</button>
      </div>`;
    const av = box.querySelector('.fs-avatar');
    if (u.photoURL) {
      const img = document.createElement('img');
      img.src = u.photoURL;
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      av.appendChild(img);
    } else {
      av.textContent = (u.displayName || u.email || '?').charAt(0).toUpperCase();
    }
    box.querySelector('.fs-who b').textContent = u.displayName || 'Signed in';
    box.querySelector('.fs-who small').textContent = u.email || '';
    box.querySelector('[data-signout]').addEventListener('click', () => auth.signOut());
  }

  // ---------- Dialog helpers ----------
  function makeDialog(kind, gate) {
    const dlg = document.createElement('dialog');
    dlg.className = `fs-modal ${kind}`;
    if (gate) dlg.dataset.gate = '';
    dlg.addEventListener('cancel', (e) => { if (gate) e.preventDefault(); });
    dlg.addEventListener('click', (e) => {
      if (e.target.closest('[data-close]')) closeDialog(dlg);
      else if (!gate && e.target === dlg) closeDialog(dlg); // click on the backdrop
    });
    dlg.addEventListener('close', () => {
      dlg.remove();
      if (!document.querySelector('dialog.fs-modal[open]')) root.classList.remove('fs-locked');
    });
    document.body.appendChild(dlg);
    return dlg;
  }
  function showDialog(dlg) {
    root.classList.add('fs-locked');
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  }
  function closeDialog(dlg) {
    if (typeof dlg.close === 'function' && dlg.open) dlg.close();
    else { dlg.removeAttribute('open'); dlg.dispatchEvent(new Event('close')); }
  }

  function fmtDate(iso) {
    try {
      return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
    } catch (e) { return 'an earlier visit'; }
  }

  let toastTimer;
  // Uses the popover top layer when available so it shows above open dialogs.
  function toast(text) {
    let el = document.querySelector('.fs-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'fs-toast';
      el.setAttribute('role', 'status');
      if ('popover' in el) el.popover = 'manual';
      document.body.appendChild(el);
    }
    el.textContent = text;
    if (el.popover) {
      try { el.hidePopover(); } catch (e) {}
      try { el.showPopover(); } catch (e) {}
    }
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => { if (!el.classList.contains('show') && el.popover) { try { el.hidePopover(); } catch (e) {} } }, 250);
    }, 3200);
  }
  window.FessySettings.toast = toast;

  // ---------- Styles ----------
  function injectStyles() {
    const style = document.createElement('style');
    style.id = 'fessy-settings-css';
    style.textContent = `
/* Effects off: stop motion everywhere; animations jump to their end state. */
html[data-effects="off"] { scroll-behavior: auto; }
html[data-effects="off"] *, html[data-effects="off"] *::before, html[data-effects="off"] *::after {
  animation-duration: 0.001s !important; animation-delay: 0s !important; animation-iteration-count: 1 !important;
  transition-duration: 0.001s !important; transition-delay: 0s !important;
}
html[data-effects="off"] .petal, html[data-effects="off"] .petal-burst, html[data-effects="off"] .flower-float,
html[data-effects="off"] .rose-pencil, html[data-effects="off"] .cursor { display: none !important; }
html[data-effects="off"] .hw-ink, html[data-effects="off"] .hw.hw-go .hw-ink { animation: none !important; clip-path: none !important; }
html[data-lines="off"] .bg-lines .run, html[data-lines="off"] .quote-band::before { display: none; }
html[data-lines="off"] .bg-lines::before, html[data-lines="off"] .bg-lines::after { animation: none !important; }

/* Dark mode */
html[data-theme="dark"] {
  color-scheme: dark;
  --paper: #151413; --paper-2: #1b1918; --card: rgba(38, 35, 33, 0.82);
  --ink: #ede7e1; --muted: #bcb3ab; --soft: #958c85; --line: rgba(237, 231, 225, 0.17);
  --red: #e8596b; --red-deep: #f39ca7; --blush: #3a2529;
  --rose: #ee7aa3; --rose-soft: #3b2430;
}
html[data-theme="dark"] .bg-lines::before { background: repeating-linear-gradient(-7deg, transparent 0 55px, rgba(255, 255, 255, 0.035) 55px 56px); }
html[data-theme="dark"] .bg-lines::after { background: linear-gradient(90deg, transparent 0 22%, rgba(120, 40, 52, 0.18) 22% 34%, transparent 34% 62%, rgba(197, 112, 120, 0.06) 62% 72%, transparent 72%); }
html[data-theme="dark"] .bg-lines .base { stroke: rgba(255, 255, 255, 0.06); }
html[data-theme="dark"] .bg-lines .run.ink { stroke: rgba(255, 255, 255, 0.22); }
html[data-theme="dark"] .bg-lines .run.rd { stroke: rgba(232, 89, 107, 0.5); }
html[data-theme="dark"] .quote-band { background: #0c0b0b; color: #f1ebe5; }
html[data-theme="dark"] .btn:hover { color: #151413; }
html[data-theme="dark"] .photo:not(.has-img), html[data-theme="dark"] .story .thumb {
  background: radial-gradient(120% 80% at 20% 15%, rgba(255, 255, 255, 0.06), transparent 55%), linear-gradient(160deg, #3a3230 0%, #28231f 48%, #3b3431 100%);
}
html[data-theme="dark"] .photo::after, html[data-theme="dark"] .story .thumb::after { background: repeating-linear-gradient(-7deg, transparent 0 22px, rgba(255, 255, 255, 0.05) 22px 23px); }
html[data-theme="dark"] .crossword-grid span, html[data-theme="dark"] .xw-mini i { background: #2a2725; }
html[data-theme="dark"] .memorial {
  background: radial-gradient(90% 70% at 15% 0%, rgba(255, 255, 255, 0.04), transparent 60%), radial-gradient(80% 80% at 100% 100%, rgba(150, 40, 80, 0.25), transparent 65%), rgba(40, 26, 31, 0.8);
  border-color: rgba(238, 122, 163, 0.3);
}
html[data-theme="dark"] .memorial-photo .photo { border-color: #2a2725; }
html[data-theme="dark"] .tribute-btn { background: rgba(255, 255, 255, 0.05); }
html[data-theme="dark"] .tribute-btn:hover { color: #151413; }
html[data-theme="dark"] .garden-scene { filter: brightness(0.88) saturate(0.95); }
html[data-theme="dark"] .garden-card, html[data-theme="dark"] .gc-art { background: #262221; }
html[data-theme="dark"] .pick-flower, html[data-theme="dark"] .garden-form textarea,
html[data-theme="dark"] .madlib-field, html[data-theme="dark"] .madlib-hint kbd, html[data-theme="dark"] .word-chip,
html[data-theme="dark"] .xw-cell input { background: #242120; }
html[data-theme="dark"] .pick-flower:has(input:checked) { background: #35232b; }
html[data-theme="dark"] .g-note { background: rgba(255, 255, 255, 0.04); }
html[data-theme="dark"] .xw-cell input.word { background: #43282d; }
html[data-theme="dark"] .xw-cell input.bad { background: #4b1f26; }
html[data-theme="dark"] .xw-cell input.active { background: var(--red); color: #fff; }
html[data-theme="dark"] .xw-clues li:hover { background: rgba(232, 89, 107, 0.12); }
html[data-theme="dark"] .auth-btn, html[data-theme="dark"] .auth-menu, html[data-theme="dark"] .auth-toast {
  background: #232120; color: var(--ink); border-color: var(--ink); box-shadow: 3px 3px 0 #000;
}
html[data-theme="dark"] .auth-btn:hover { background: #2b2826; box-shadow: 4px 4px 0 #000; }
html[data-theme="dark"] .auth-menu-who small, html[data-theme="dark"] .auth-caret { color: var(--muted); }
html[data-theme="dark"] .auth-menu-who { border-color: var(--line); }

/* Gear button */
.fs-gear {
  display: inline-flex; align-items: center; gap: 8px; margin-left: 10px;
  min-height: 44px; padding: 0 16px 0 12px; flex: none;
  font: 700 0.82rem/1 "IBM Plex Mono", monospace; color: var(--ink); background: var(--paper);
  border: 2px solid var(--ink); border-radius: 999px; box-shadow: 3px 3px 0 var(--ink); cursor: pointer;
  transition: transform .15s ease, box-shadow .15s ease;
}
html[data-theme="dark"] .fs-gear { background: #232120; box-shadow: 3px 3px 0 #000; }
.fs-gear.fs-push { margin-left: auto; }
.fs-gear:hover { transform: translate(-1px, -1px); }
.fs-gear:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--ink); }
.fs-gear:focus-visible { outline: 3px solid var(--red); outline-offset: 3px; }
.fs-gear svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
.fs-gear:hover svg { transform: rotate(45deg); transition: transform .3s ease; }
.fs-gear.fs-floating { position: fixed; right: 16px; bottom: 16px; z-index: 50; }
@media (max-width: 520px) { .fs-gear-label { display: none; } .fs-gear { padding: 0 11px; min-height: 40px; } }

/* Dialogs */
html.fs-locked { overflow: hidden; }
dialog.fs-modal {
  width: min(640px, calc(100vw - 24px)); max-height: min(86vh, 820px); padding: 0;
  display: flex; flex-direction: column; overflow: hidden;
  color: var(--ink); background: var(--paper);
  border: 2px solid var(--ink); border-radius: 18px; box-shadow: 6px 6px 0 var(--ink);
  font-family: "Libre Baskerville", Georgia, serif;
}
dialog.fs-modal:not([open]) { display: none; }
html[data-theme="dark"] dialog.fs-modal { box-shadow: 6px 6px 0 #000; }
dialog.fs-modal[open] { animation: fs-pop .2s ease-out; }
dialog.fs-modal::backdrop { background: rgba(20, 18, 17, 0.55); backdrop-filter: blur(3px); }
dialog.fs-settings { margin-right: max(12px, calc((100vw - 1240px) / 2)); width: min(460px, calc(100vw - 24px)); }
.fs-modal-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; padding: 22px 24px 14px; border-bottom: 2px solid var(--ink); }
.fs-modal-head h2 { margin: 6px 0 0; font: 700 2rem/1 "Cormorant Garamond", serif; }
.fs-kicker { color: var(--red); }
.fs-x { width: 40px; height: 40px; flex: none; border: 2px solid var(--ink); border-radius: 50%; background: transparent; color: var(--ink); font-size: 1.4rem; line-height: 1; cursor: pointer; }
.fs-x:hover { background: var(--blush); }
.fs-modal-foot { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 10px 14px; padding: 14px 24px 18px; border-top: 1px solid var(--line); }
.fs-note { margin: 0 auto 0 0; font-size: .85rem; color: var(--muted); }
.fs-policy-body, .fs-settings-body, .fs-consent-body { overflow-y: auto; padding: 6px 24px 18px; line-height: 1.7; font-size: .92rem; }
.fs-policy-body:focus-visible { outline: 2px solid var(--red); outline-offset: -2px; }
.fs-policy-body h3 { margin: 20px 0 6px; font: 700 1.25rem/1.2 "Cormorant Garamond", serif; }
.fs-policy-body ul { margin: 0; padding-left: 1.2em; }
.fs-policy-body li { margin: 0 0 6px; }
.fs-policy-body p { margin: 0 0 10px; }
.fs-policy-meta { margin: 14px 0 10px !important; color: var(--soft); }
.fs-check { display: flex; gap: 12px; align-items: flex-start; padding: 14px; border: 2px solid var(--ink); border-radius: 12px; background: var(--card); cursor: pointer; }
.fs-check input { width: 22px; height: 22px; margin: 2px 0 0; flex: none; accent-color: var(--red); cursor: pointer; }
.fs-primary, .fs-secondary {
  min-height: 44px; padding: 0 20px; border-radius: 999px; cursor: pointer; white-space: nowrap;
  font: 700 .74rem/1 "IBM Plex Mono", monospace; letter-spacing: .1rem; text-transform: uppercase;
  border: 2px solid var(--ink); transition: transform .15s ease, opacity .15s ease;
}
.fs-primary { color: #fff; background: var(--red); box-shadow: 3px 3px 0 var(--ink); }
html[data-theme="dark"] .fs-primary { box-shadow: 3px 3px 0 #000; }
.fs-primary:hover:not(:disabled) { transform: translate(-1px, -1px); }
.fs-primary:disabled { opacity: .45; cursor: not-allowed; box-shadow: none; }
.fs-secondary { color: var(--ink); background: transparent; }
.fs-secondary:hover { background: var(--blush); }
.fs-danger { color: var(--red); border-color: var(--red); }
.fs-primary:focus-visible, .fs-secondary:focus-visible, .fs-x:focus-visible { outline: 3px solid var(--red); outline-offset: 2px; }
.fs-settings-body section { padding: 16px 0; border-bottom: 1px solid var(--line); }
.fs-settings-body section:last-child { border-bottom: 0; }
.fs-settings-body h3 { margin: 0 0 12px; color: var(--red); }
.fs-seg { margin: 0 0 14px; padding: 0; border: 0; }
.fs-seg legend { padding: 0; margin-bottom: 8px; font-weight: 700; font-size: .9rem; }
.fs-seg-row { display: flex; border: 2px solid var(--ink); border-radius: 999px; overflow: hidden; }
.fs-seg label { flex: 1; position: relative; cursor: pointer; }
.fs-seg label + label { border-left: 1.5px solid var(--line); }
.fs-seg input { position: absolute; opacity: 0; inset: 0; margin: 0; cursor: pointer; }
.fs-seg span { display: grid; place-items: center; min-height: 42px; font: 700 .82rem/1 "IBM Plex Mono", monospace; }
.fs-seg input:checked + span { background: var(--ink); color: var(--paper); }
.fs-seg input:focus-visible + span { outline: 3px solid var(--red); outline-offset: -4px; }
.fs-preview { margin: 0; padding: 12px 14px; border-left: 3px solid var(--red); background: var(--card); font-size: 1rem; }
.fs-toggle, .fs-row { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 8px 0; }
.fs-toggle { position: relative; cursor: pointer; }
.fs-toggle b, .fs-row b { display: block; font-size: .92rem; }
.fs-toggle small, .fs-row small { display: block; margin-top: 3px; font-size: .78rem; color: var(--muted); line-height: 1.5; word-break: break-word; }
.fs-toggle input { position: absolute; opacity: 0; width: 1px; height: 1px; }
.fs-toggle i { position: relative; width: 50px; height: 28px; flex: none; border: 2px solid var(--ink); border-radius: 99px; background: var(--paper-2); transition: background .2s ease; }
.fs-toggle i::after { content: ""; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%; background: var(--ink); transition: transform .2s ease; }
.fs-toggle input:checked + i { background: var(--red); }
.fs-toggle input:checked + i::after { transform: translateX(22px); background: #fff; }
.fs-toggle input:focus-visible + i { outline: 3px solid var(--red); outline-offset: 2px; }
.fs-toggle.is-off { opacity: .45; cursor: not-allowed; }
.fs-who { display: flex; align-items: center; gap: 12px; min-width: 0; }
.fs-avatar { display: grid; place-items: center; width: 40px; height: 40px; flex: none; overflow: hidden; border-radius: 50%; background: var(--blush); font-weight: 800; }
.fs-avatar img { width: 100%; height: 100%; object-fit: cover; }
.fs-muted { margin: 0; color: var(--muted); font-size: .88rem; }
.fs-toast {
  position: fixed; left: 50%; bottom: 22px; z-index: 100; transform: translate(-50%, 20px); opacity: 0; pointer-events: none;
  padding: 10px 16px; max-width: calc(100vw - 32px); font: 800 .85rem/1.4 ui-rounded, "Arial Rounded MT Bold", sans-serif;
  color: var(--ink); background: var(--paper); border: 2px solid var(--ink); border-radius: 12px; box-shadow: 3px 3px 0 var(--ink);
  transition: opacity .2s ease, transform .2s ease;
}
.fs-link { color: var(--red); font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
.fs-btnlink { display: inline-flex; align-items: center; text-decoration: none; }
.fs-copy { margin: 0; font: 600 .68rem/1.5 "IBM Plex Mono", monospace; letter-spacing: .06rem; color: var(--soft); }
.fs-settings-body > .fs-copy { padding: 4px 0 6px; text-align: center; }
.fs-consent-body { padding-top: 18px; }
.fs-consent-body p { margin: 0; font-size: 1rem; }
.fs-policy-bar {
  position: fixed; left: 50%; bottom: 16px; z-index: 60; transform: translateX(-50%);
  display: flex; align-items: center; gap: 16px; width: min(640px, calc(100vw - 24px)); padding: 12px 12px 12px 20px;
  background: var(--paper); color: var(--ink); border: 2px solid var(--ink); border-radius: 16px; box-shadow: 4px 4px 0 var(--ink);
}
html[data-theme="dark"] .fs-policy-bar { box-shadow: 4px 4px 0 #000; }
.fs-policy-bar p { margin: 0 auto 0 0; font-size: .9rem; }
.fs-toast[popover] { inset: auto; left: 50%; bottom: 22px; margin: 0; overflow: visible; }
.fs-toast.show { opacity: 1; transform: translate(-50%, 0); }
@keyframes fs-pop { from { opacity: 0; transform: translateY(8px) scale(.98); } }
@media (max-width: 520px) {
  .fs-modal-head, .fs-modal-foot { padding-left: 16px; padding-right: 16px; }
  .fs-policy-body, .fs-settings-body, .fs-consent-body { padding-left: 16px; padding-right: 16px; }
  dialog.fs-settings { margin: auto; }
}
`;
    document.head.appendChild(style);
  }
})();
