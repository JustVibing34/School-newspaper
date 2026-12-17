// Google sign-in for the whole site (Firebase Auth). The button mounts in the masthead's price row.
(() => {
  const firebaseConfig = window.FESSY_FIREBASE_CONFIG;
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2';
  const GOOGLE_G = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';

  // Shared sign-in state for other scripts (settings.js reads it for Settings → Account).
  const listeners = new Set();
  const FessyAuth = (window.FessyAuth = {
    status: 'loading',
    reason: '',
    user: null,
    signIn: () => toast('Sign-in is still loading…'),
    signOut: () => {},
    toast: (text) => toast(text),
  });
  const publish = () => window.dispatchEvent(new CustomEvent('fessy-auth', { detail: FessyAuth }));

  injectStyles();
  init();

  async function init() {
    const ui = mountAccountUi();
    if (!ui) return;
    const configured = firebaseConfig && firebaseConfig.apiKey && !firebaseConfig.apiKey.startsWith('PASTE');

    const unavailable = (reason) => {
      ui.setUnavailable(reason);
      Object.assign(FessyAuth, { status: 'unavailable', reason, signIn: () => toast(reason) });
      publish();
    };
    if (!configured) return unavailable('Google sign-in isn’t set up yet (see README).');
    if (location.protocol === 'file:') return unavailable('Open the site from its web address (not as a file) to sign in.');

    try {
    const [{ initializeApp }, authSdk] = await Promise.all([
      import(`${SDK}/firebase-app.js`),
      import(`${SDK}/firebase-auth.js`),
    ]);
    const app = initializeApp(firebaseConfig);
    const auth = authSdk.getAuth(app);

    const actions = {
      signIn: async () => {
        // Signing in creates the account the first time: the Privacy Policy checkbox comes first.
        const ok = await (window.FessySettings?.requireAccountConsent?.() ?? true);
        if (!ok) return;
        try {
          await authSdk.signInWithPopup(auth, new authSdk.GoogleAuthProvider());
        } catch (err) {
          if (err.code !== 'auth/popup-closed-by-user' && err.code !== 'auth/cancelled-popup-request') {
            toast(err.code === 'auth/unauthorized-domain'
              ? 'Google sign-in is not enabled for this website address yet. Please contact the editors.'
              : 'Sign-in didn’t work. Try again?');
          }
          console.warn(err);
        }
      },
      signOut: () => authSdk.signOut(auth).then(() => toast('Signed out. See you soon!')),
    };
    ui?.ready(actions);
    Object.assign(FessyAuth, { status: 'ready', signIn: actions.signIn, signOut: actions.signOut });
    publish();

    authSdk.onAuthStateChanged(auth, (u) => {
      ui?.setUser(u);
      FessyAuth.user = u;
      publish();
    });
    } catch (err) {
      unavailable('Google sign-in is temporarily unavailable. Please try again later.');
      console.warn('Sign-in initialization failed', err);
    }
  }

  // Sign-in button in the masthead; once signed in it becomes an avatar chip with a small account menu.
  function mountAccountUi() {
    const row = document.querySelector('.paper-price-row');
    if (!row) return null;

    const box = document.createElement('div');
    box.className = 'auth-box';
    box.innerHTML = `
      <button type="button" class="auth-btn is-loading" aria-busy="true">
        <span class="auth-g">${GOOGLE_G}</span><span class="auth-label">Sign in with Google</span>
      </button>
      <div class="auth-menu" role="menu" hidden>
        <div class="auth-menu-who"><img alt="" referrerpolicy="no-referrer" hidden /><div><b></b><small></small></div></div>
        <button type="button" class="auth-signout" role="menuitem">Sign out</button>
      </div>`;
    row.appendChild(box);

    const btn = box.querySelector('.auth-btn');
    const menu = box.querySelector('.auth-menu');
    let actions = null;
    let user = null;
    let unavailable = null;

    const closeMenu = () => {
      menu.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
    };

    btn.addEventListener('click', () => {
      if (unavailable) return toast(unavailable);
      if (!actions) return;
      if (!user) return actions.signIn();
      menu.hidden = !menu.hidden;
      btn.setAttribute('aria-expanded', String(!menu.hidden));
    });
    box.querySelector('.auth-signout').addEventListener('click', () => {
      closeMenu();
      actions?.signOut();
    });
    document.addEventListener('click', (e) => {
      if (!box.contains(e.target)) closeMenu();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });

    function showSignedOut() {
      btn.className = 'auth-btn';
      btn.removeAttribute('aria-haspopup');
      btn.removeAttribute('aria-expanded');
      btn.innerHTML = `<span class="auth-g">${GOOGLE_G}</span><span class="auth-label">Sign in with Google</span>`;
    }

    return {
      ready(a) {
        actions = a;
        btn.classList.remove('is-loading');
        btn.removeAttribute('aria-busy');
      },
      setUnavailable(reason) {
        unavailable = reason;
        btn.classList.remove('is-loading');
        btn.classList.add('is-disabled');
        btn.removeAttribute('aria-busy');
        btn.title = reason;
      },
      setUser(u) {
        user = u;
        closeMenu();
        if (!u) return showSignedOut();

        const first = (u.displayName || u.email || 'there').split(' ')[0];
        btn.className = 'auth-btn is-signed-in';
        btn.setAttribute('aria-haspopup', 'menu');
        btn.setAttribute('aria-expanded', 'false');
        btn.textContent = '';
        btn.appendChild(avatar(u, 'auth-avatar'));
        const label = document.createElement('span');
        label.className = 'auth-label';
        label.textContent = `Hi, ${first}`;
        const caret = document.createElement('span');
        caret.className = 'auth-caret';
        caret.setAttribute('aria-hidden', 'true');
        caret.textContent = '▾';
        btn.append(label, caret);

        const img = menu.querySelector('.auth-menu-who img');
        if (u.photoURL) {
          img.src = u.photoURL;
          img.hidden = false;
        } else {
          img.hidden = true;
        }
        menu.querySelector('.auth-menu-who b').textContent = u.displayName || 'Signed in';
        menu.querySelector('.auth-menu-who small').textContent = u.email || '';
      },
    };
  }

  function avatar(u, className) {
    const wrap = document.createElement('span');
    wrap.className = className;
    if (u.photoURL) {
      const img = document.createElement('img');
      img.src = u.photoURL;
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      wrap.appendChild(img);
    } else {
      wrap.textContent = (u.displayName || u.email || '?').charAt(0).toUpperCase();
    }
    return wrap;
  }

  let toastTimer;
  function toast(text) {
    if (window.FessySettings?.toast) return window.FessySettings.toast(text);
    let el = document.querySelector('.auth-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'auth-toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }

  // Styles live here so pages only need to include this one script.
  function injectStyles() {
    const style = document.createElement('style');
    style.textContent = `
      .paper-price-row { align-items: center; padding-top: 12px; }
      /* The menu must be above the newspaper's sticky navigation, including phones. */
      .topbar:has(.auth-menu:not([hidden])) { z-index: 30; }
      .auth-box { position: relative; margin-left: auto; z-index: 20; min-width: 0; }
      .auth-btn.is-signed-in .auth-label { min-width: 0; max-width: min(160px, 35vw); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .auth-btn {
        display: inline-flex; align-items: center; gap: 10px;
        min-height: 44px; padding: 6px 18px 6px 6px;
        font: 700 0.82rem/1 "IBM Plex Mono", monospace; letter-spacing: 0.02rem; text-transform: none;
        color: #1e1e1d; background: #fff;
        border: 2px solid #1e1e1d; border-radius: 999px;
        box-shadow: 3px 3px 0 #1e1e1d;
        cursor: pointer;
        transition: transform .15s ease, box-shadow .15s ease, background .15s ease;
      }
      .auth-btn:hover { transform: translate(-1px, -1px); box-shadow: 4px 4px 0 #1e1e1d; background: #fffdf8; }
      .auth-btn:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 #1e1e1d; }
      .auth-btn:focus-visible { outline: 3px solid #bf1e2e; outline-offset: 3px; }
      .auth-g {
        display: grid; place-items: center; width: 30px; height: 30px; flex: none;
        border-radius: 50%; background: #fff; box-shadow: inset 0 0 0 1.5px rgba(30, 30, 29, 0.15);
      }
      .auth-g svg { width: 18px; height: 18px; }
      .auth-btn.is-loading { opacity: .6; cursor: progress; }
      .auth-btn.is-loading .auth-g { animation: auth-spin 1s linear infinite; }
      .auth-btn.is-disabled { opacity: .5; box-shadow: 2px 2px 0 rgba(30, 30, 29, .4); }
      .auth-btn.is-signed-in { padding-right: 14px; }
      .auth-avatar {
        display: grid; place-items: center; width: 32px; height: 32px; flex: none; overflow: hidden;
        border-radius: 50%; background: #f2e0e1; color: #1e1e1d; font-weight: 800;
        box-shadow: 0 0 0 2px #fff, 0 0 0 4px #f2e0e1;
      }
      .auth-avatar img { width: 100%; height: 100%; object-fit: cover; }
      .auth-caret { font-size: .7rem; color: #585552; transition: transform .15s ease; }
      .auth-btn[aria-expanded="true"] .auth-caret { transform: rotate(180deg); }
      .auth-menu {
        position: absolute; right: 0; top: calc(100% + 10px);
        min-width: 240px; padding: 14px;
        background: #fff; border: 2px solid #1e1e1d; border-radius: 16px; box-shadow: 4px 4px 0 #1e1e1d;
        font-family: "IBM Plex Mono", monospace;
        animation: auth-pop .16s ease-out;
      }
      .auth-menu[hidden] { display: none; }
      .auth-menu-who { display: flex; align-items: center; gap: 10px; padding-bottom: 12px; border-bottom: 1px solid rgba(30,30,29,.15); }
      .auth-menu-who img { width: 40px; height: 40px; border-radius: 50%; }
      .auth-menu-who b { display: block; font-size: .85rem; }
      .auth-menu-who small { display: block; margin-top: 3px; font-size: .7rem; color: #585552; word-break: break-all; }
      .auth-signout {
        width: 100%; margin-top: 12px; padding: 10px;
        font: 700 .75rem/1 "IBM Plex Mono", monospace; letter-spacing: .12rem; text-transform: uppercase;
        color: #fff; background: #bf1e2e; border: 2px solid #1e1e1d; border-radius: 10px; cursor: pointer;
      }
      .auth-signout:hover { background: #a01826; }
      .auth-signout:focus-visible { outline: 3px solid #1e1e1d; outline-offset: 2px; }
      @keyframes auth-spin { to { transform: rotate(360deg); } }
      @keyframes auth-pop { from { opacity: 0; transform: translateY(-6px) scale(.97); } }
      @media (max-width: 520px) {
        .paper-price-row { flex-wrap: wrap; gap: 10px; }
        .auth-btn { min-height: 40px; font-size: .75rem; }
      }
      .auth-toast {
        position: fixed; left: 50%; bottom: 22px; z-index: 100;
        transform: translate(-50%, 20px); opacity: 0; pointer-events: none;
        padding: 10px 16px; max-width: calc(100vw - 32px);
        font: 800 0.85rem/1.4 ui-rounded, "Arial Rounded MT Bold", sans-serif;
        color: #1e1e1d; background: #fff;
        border: 2px solid #1e1e1d; border-radius: 12px; box-shadow: 3px 3px 0 #1e1e1d;
        transition: opacity .2s ease, transform .2s ease;
      }
      .auth-toast.show { opacity: 1; transform: translate(-50%, 0); }
    `;
    document.head.appendChild(style);
  }
})();
