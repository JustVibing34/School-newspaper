// Desmond's Garden: visitors plant a flower with a message; everyone can read the messages.
// Saved in Firestore at tributes/desmond/garden (see firestore.rules). Planting needs Google sign-in.
(() => {
  const root = document.getElementById('garden');
  if (!root) return;

  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2';
  const LOCAL_KEY = 'fessy-garden-local';
  const MAX_LEN = 240;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.effects === 'off';
  const $ = (sel) => root.querySelector(sel);

  const scene = $('#garden-scene');
  const bed = $('#garden-bed');
  const card = $('#garden-card');
  const form = $('#garden-form');
  const msg = $('#garden-message');
  const counter = $('#garden-counter');
  const who = $('#garden-who');
  const plantBtn = $('#garden-plant');
  const list = $('#garden-list');
  const more = $('#garden-more');
  const total = $('#garden-total');
  const note = $('#garden-note');

  // ---------- Flower drawings ----------
  const PALETTES = {
    red: ['#3d0212', '#7d0a26', '#b8133b', '#e2557a'],
    pink: ['#6a1238', '#c2185b', '#ec6f96', '#f8bbd0'],
    white: ['#8a7f7a', '#cfc4be', '#f4eee9', '#ffffff'],
    yellow: ['#7a4a00', '#d18b00', '#f5c518', '#ffe68a'],
    lavender: ['#3a2463', '#6a4c9c', '#a088d0', '#d9ccf2'],
  };
  const FLOWERS = ['rose', 'tulip', 'daisy', 'cosmos'];
  let uid = 0;
  const R = () => window.FessyRoses || null;

  function bloomInner(type, c) {
    const id = `gf${++uid}`;
    if (type === 'rose' && R()) return `<g transform="scale(.36)">${R().roseInner(c)}</g>`;
    if (type === 'tulip') {
      return `<defs><linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${c[1]}"/><stop offset=".7" stop-color="${c[2]}"/><stop offset="1" stop-color="${c[3]}"/></linearGradient></defs>
        <path d="M-13-2C-16-16-10-25-7-23L0-13 7-23C10-25 16-16 13-2 11 8-11 8-13-2Z" fill="url(#${id})" stroke="${c[0]}" stroke-width=".6" stroke-opacity=".5"/>
        <path d="M-6 4C-10-9-4-24 0-27 4-24 10-9 6 4 3 8-3 8-6 4Z" fill="url(#${id})" stroke="${c[0]}" stroke-width=".6" stroke-opacity=".4"/>
        <path d="M-1-22C1-14 1-4 0 4" stroke="${c[3]}" stroke-width="1.4" fill="none" opacity=".6"/>`;
    }
    if (type === 'daisy') {
      let petals = '';
      for (let i = 0; i < 14; i++) petals += `<ellipse transform="rotate(${i * (360 / 14)}) translate(0 -11)" rx="3.4" ry="10" fill="${c[3]}" stroke="${c[1]}" stroke-width=".5" stroke-opacity=".6"/>`;
      return `<defs><radialGradient id="${id}"><stop offset="0" stop-color="#ffd54a"/><stop offset="1" stop-color="#c98a00"/></radialGradient></defs>
        ${petals}<circle r="6.5" fill="url(#${id})"/><circle r="6.5" fill="none" stroke="#9a6a00" stroke-width=".6" stroke-dasharray="1 1.6"/>`;
    }
    // cosmos: six wide notched petals
    let petals = '';
    for (let i = 0; i < 6; i++) petals += `<path transform="rotate(${i * 60})" d="M0 0C-7-4-9-13-6-17L-2-15 0-18 2-15 6-17C9-13 7-4 0 0Z" fill="url(#${id})" stroke="${c[0]}" stroke-width=".5" stroke-opacity=".4"/>`;
    return `<defs><radialGradient id="${id}" cx="0" cy="0" r="18" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${c[1]}"/><stop offset=".5" stop-color="${c[2]}"/><stop offset="1" stop-color="${c[3]}"/></radialGradient></defs>
      ${petals}<circle r="4.6" fill="#f2c14e"/><circle r="4.6" fill="none" stroke="#b07d12" stroke-width=".8"/>`;
  }

  function leaf(x, y, rot, s) {
    if (R()) return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${R().leafInner()}</g>`;
    return `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0 0C7-9 22-10 34 0C22 10 7 9 0 0Z" fill="#5a8c48"/>`;
  }

  function flowerSvg(type, color, withStem = true) {
    const c = PALETTES[color] || PALETTES.red;
    if (!withStem) return `<svg viewBox="-26 -29 52 52" aria-hidden="true">${bloomInner(type, c)}</svg>`;
    return `<svg viewBox="0 0 60 150" aria-hidden="true">
      <path d="M30 150C27 120 34 90 30 42" fill="none" stroke="#4a7a3c" stroke-width="3" stroke-linecap="round"/>
      ${leaf(30, 108, -32, 0.75)}${leaf(31, 86, 212, 0.62)}
      <g class="gb" transform="translate(30 32)"><g>${bloomInner(type, c)}</g></g>
    </svg>`;
  }

  // ---------- Form pickers ----------
  let chosenFlower = 'rose';
  let chosenColor = 'red';
  const flowerPick = $('#garden-flowers');
  const colorPick = $('#garden-colors');

  FLOWERS.forEach((f) => {
    const label = document.createElement('label');
    label.className = 'pick-flower';
    label.innerHTML = `<input type="radio" name="flower" value="${f}"${f === chosenFlower ? ' checked' : ''} /><span class="pick-art"></span><span class="pick-name">${f[0].toUpperCase() + f.slice(1)}</span>`;
    flowerPick.append(label);
  });
  Object.keys(PALETTES).forEach((col) => {
    const label = document.createElement('label');
    label.className = 'pick-color';
    label.title = col[0].toUpperCase() + col.slice(1);
    label.style.setProperty('--sw', PALETTES[col][2]);
    label.style.setProperty('--sw2', PALETTES[col][1]);
    label.innerHTML = `<input type="radio" name="color" value="${col}"${col === chosenColor ? ' checked' : ''} aria-label="${label.title}" /><span></span>`;
    colorPick.append(label);
  });
  const paintPicker = () => {
    flowerPick.querySelectorAll('.pick-flower').forEach((l) => {
      l.querySelector('.pick-art').innerHTML = flowerSvg(l.querySelector('input').value, chosenColor, false);
    });
    $('#garden-preview').innerHTML = flowerSvg(chosenFlower, chosenColor);
  };
  form.addEventListener('change', (e) => {
    if (e.target.name === 'flower') chosenFlower = e.target.value;
    if (e.target.name === 'color') chosenColor = e.target.value;
    paintPicker();
  });
  msg.maxLength = MAX_LEN;
  msg.addEventListener('input', () => { counter.textContent = `${msg.value.length} / ${MAX_LEN}`; });
  counter.textContent = `0 / ${MAX_LEN}`;

  // ---------- Rendering ----------
  let docs = [];
  let user = null;
  let backend = null; // { plant(data), remove(id), signIn() } once connected
  let firstPaint = true;
  const shown = new Map(); // id -> element
  let listLimit = 8;

  const hash = (s) => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
  const ROWS = [
    { bottom: 31, scale: 0.62, z: 1 },
    { bottom: 16, scale: 0.8, z: 2 },
    { bottom: 2, scale: 1, z: 3 },
  ];
  const dateText = (d) => (d ? d.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }) : 'Just now');

  function render() {
    total.textContent = docs.length === 1 ? '1 flower planted' : `${docs.length.toLocaleString()} flowers planted`;
    bed.classList.toggle('is-empty', docs.length === 0);

    const ids = new Set(docs.map((d) => d.id));
    shown.forEach((el, id) => { if (!ids.has(id)) { el.remove(); shown.delete(id); } });

    docs.forEach((d) => {
      if (shown.has(d.id)) return;
      const h = hash(d.id);
      const row = ROWS[h % 3];
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `g-flower${firstPaint || reduced ? '' : ' grow'}`;
      el.style.left = `${(d.x * 100).toFixed(2)}%`;
      el.style.bottom = `${row.bottom}%`;
      el.style.zIndex = String(row.z * 10 + (h % 10));
      el.style.setProperty('--fs', row.scale.toFixed(2));
      el.style.setProperty('--sd', `${-(h % 50) / 10}s`);
      el.setAttribute('aria-label', `${d.flower} from ${d.name}: read message`);
      el.innerHTML = `<span class="g-sway">${flowerSvg(d.flower, d.color)}</span>`;
      el.addEventListener('click', (ev) => { ev.stopPropagation(); openCard(d.id); });
      bed.append(el);
      shown.set(d.id, el);
    });
    firstPaint = false;
    renderList();
    if (card.dataset.id && !ids.has(card.dataset.id)) closeCard();
  }

  function renderList() {
    list.replaceChildren();
    if (!docs.length) {
      const li = document.createElement('li');
      li.className = 'g-empty';
      li.textContent = 'The garden is waiting for its first flower.';
      list.append(li);
    }
    docs.slice(0, listLimit).forEach((d) => {
      const li = document.createElement('li');
      li.className = 'g-note';
      li.tabIndex = 0;
      li.innerHTML = `<span class="g-note-art">${flowerSvg(d.flower, d.color, false)}</span><span class="g-note-body"><span class="g-note-text"></span><span class="g-note-meta"></span></span>`;
      li.querySelector('.g-note-text').textContent = `“${d.message}”`;
      li.querySelector('.g-note-meta').textContent = `${d.name} · ${dateText(d.date)}`;
      const go = () => { scene.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' }); openCard(d.id); };
      li.addEventListener('click', go);
      li.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      list.append(li);
    });
    more.hidden = docs.length <= listLimit;
  }
  more.addEventListener('click', () => { listLimit += 12; renderList(); });

  function openCard(id) {
    const d = docs.find((x) => x.id === id);
    const el = shown.get(id);
    if (!d || !el) return;
    shown.forEach((f) => f.classList.remove('picked'));
    el.classList.add('picked');
    card.dataset.id = id;
    card.querySelector('.gc-art').innerHTML = flowerSvg(d.flower, d.color, false);
    card.querySelector('.gc-text').textContent = `“${d.message}”`;
    card.querySelector('.gc-name').textContent = d.name;
    card.querySelector('.gc-date').textContent = dateText(d.date);
    const del = card.querySelector('.gc-remove');
    del.hidden = !(user && d.uid === user.uid && backend);
    card.hidden = false;

    // Place the card above the flower, kept inside the scene.
    const s = scene.getBoundingClientRect();
    const f = el.getBoundingClientRect();
    const w = card.offsetWidth;
    const left = Math.min(Math.max(f.left - s.left + f.width / 2 - w / 2, 12), s.width - w - 12);
    const top = Math.max(f.top - s.top - card.offsetHeight + 24, 12);
    card.style.left = `${left}px`;
    card.style.top = `${top}px`;
    card.classList.remove('show'); void card.offsetWidth; card.classList.add('show');
  }
  function closeCard() {
    card.hidden = true;
    delete card.dataset.id;
    shown.forEach((f) => f.classList.remove('picked'));
  }
  card.querySelector('.gc-close').addEventListener('click', closeCard);
  card.addEventListener('click', (e) => e.stopPropagation());
  scene.addEventListener('click', closeCard);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCard(); });
  card.querySelector('.gc-remove').addEventListener('click', async () => {
    const id = card.dataset.id;
    if (!id || !backend || !confirm('Remove your flower from the garden?')) return;
    try { await backend.remove(id); closeCard(); } catch (err) { console.warn(err); alert('Couldn’t remove it. Try again?'); }
  });

  // ---------- Who is planting ----------
  const shortName = (u) => {
    const parts = (u && u.displayName ? u.displayName : 'A friend').trim().split(/\s+/);
    return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0]}.` : parts[0];
  };
  function paintWho() {
    if (!backend) {
      who.textContent = 'Planting on this device (the shared garden works on the live site).';
      plantBtn.textContent = 'Plant my flower';
    } else if (user) {
      who.textContent = `Planting as ${shortName(user)}`;
      plantBtn.textContent = 'Plant my flower';
    } else {
      who.textContent = 'Sign in with Google so your name appears with your flower.';
      plantBtn.textContent = 'Sign in to plant';
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (backend && !user) { backend.signIn(); return; }
    const text = msg.value.trim().replace(/\s+/g, ' ');
    if (!text) { msg.focus(); msg.setCustomValidity('Write a short message first.'); msg.reportValidity(); msg.setCustomValidity(''); return; }
    const data = { message: text.slice(0, MAX_LEN), flower: chosenFlower, color: chosenColor, x: 0.04 + Math.random() * 0.92 };
    plantBtn.disabled = true;
    try {
      if (backend) await backend.plant(data);
      else plantLocal(data);
      form.reset();
      chosenFlower = 'rose'; chosenColor = 'red';
      form.querySelector('input[value="rose"]').checked = true;
      form.querySelector('input[value="red"]').checked = true;
      paintPicker();
      counter.textContent = `0 / ${MAX_LEN}`;
      note.textContent = 'Your flower is planted. Thank you.';
      note.classList.remove('flash'); void note.offsetWidth; note.classList.add('flash');
      scene.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
    } catch (err) {
      console.warn(err);
      note.textContent = 'That didn’t plant. Please try again.';
    } finally {
      plantBtn.disabled = false;
    }
  });

  // ---------- Storage ----------
  function readLocal() {
    try { return JSON.parse(localStorage.getItem(LOCAL_KEY)) || []; } catch (e) { return []; }
  }
  function useLocal() {
    backend = null;
    docs = readLocal().map((d) => ({ ...d, date: new Date(d.t) })).sort((a, b) => b.t - a.t);
    paintWho();
    render();
  }
  function plantLocal(data) {
    const all = readLocal();
    all.push({ ...data, id: `local-${Date.now()}`, name: 'You', uid: 'local', t: Date.now() });
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(all)); } catch (e) {}
    useLocal();
  }

  async function connect() {
    const config = window.FESSY_FIREBASE_CONFIG;
    const usable = config && config.apiKey && !config.apiKey.startsWith('PASTE') && location.protocol !== 'file:';
    if (!usable) return useLocal();
    try {
      const [appSdk, authSdk, fs] = await Promise.all([
        import(`${SDK}/firebase-app.js`),
        import(`${SDK}/firebase-auth.js`),
        import(`${SDK}/firebase-firestore.js`),
      ]);
      // Share auth.js's app so the masthead sign-in and the garden are the same person.
      let app = null;
      for (let i = 0; i < 50 && !app; i++) {
        app = appSdk.getApps().find((a) => a.name === '[DEFAULT]') || null;
        if (!app) await new Promise((r) => setTimeout(r, 200));
      }
      if (!app) app = appSdk.initializeApp(config);
      const auth = authSdk.getAuth(app);
      const db = fs.getFirestore(app);
      const col = fs.collection(db, 'tributes', 'desmond', 'garden');

      backend = {
        signIn: async () => {
          if (!(await (window.FessySettings?.requireAccountConsent?.() ?? true))) return;
          return authSdk.signInWithPopup(auth, new authSdk.GoogleAuthProvider()).catch((err) => console.warn(err));
        },
        plant: (data) => fs.addDoc(col, { ...data, uid: user.uid, name: shortName(user), createdAt: fs.serverTimestamp() }),
        remove: (id) => fs.deleteDoc(fs.doc(col, id)),
      };
      authSdk.onAuthStateChanged(auth, (u) => { user = u; paintWho(); });
      paintWho();

      fs.onSnapshot(fs.query(col, fs.orderBy('createdAt', 'desc'), fs.limit(300)), (snap) => {
        docs = snap.docs.map((s) => {
          const v = s.data({ serverTimestamps: 'estimate' });
          return { id: s.id, ...v, date: v.createdAt ? v.createdAt.toDate() : new Date() };
        }).filter((d) => FLOWERS.includes(d.flower) && typeof d.message === 'string');
        render();
      }, (err) => {
        console.warn('Garden unavailable, using this device only.', err);
        useLocal();
      });
    } catch (err) {
      console.warn(err);
      useLocal();
    }
  }

  paintPicker();
  paintWho();
  render();
  connect();
})();
