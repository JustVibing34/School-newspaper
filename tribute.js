// Desmond tribute: a rose pencil writes the title once, roses bloom and petals fall,
// and a shared "send a flower" counter grows a little rose garden.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.effects === 'off';
  const SDK = 'https://www.gstatic.com/firebasejs/10.12.2';
  const SENT_KEY = 'fessy-desmond-flower-sent';
  const LOCAL_COUNT_KEY = 'fessy-desmond-flowers-local';
  const GARDEN_MAX = 24;

  // ---------- Drawings ----------
  // Realistic roses: layered petal rings shaded by a radial gradient (dark heart, bright rims).
  // [deep, dark, mid, rim] colours
  const ROSE_COLORS = [
    ['#3d0212', '#7d0a26', '#b8133b', '#e2557a'],
    ['#4a0a1f', '#9c1442', '#d6336c', '#f28aab'],
    ['#420516', '#8a0e35', '#c2185b', '#ec6f96'],
  ];
  const PETAL_COLORS = ['#b8133b', '#c2185b', '#d6336c', '#9c1442', '#e2557a', '#8a0e35'];
  let uid = 0;

  function roseInner(c = ROSE_COLORS[0]) {
    const id = `rz${++uid}`;
    let seed = (uid * 7919) % 233280;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const f = (v) => v.toFixed(1);

    // One petal: wide, cupped, with a soft notch at the tip.
    const petalPath = (r, w) => `M0 0C${f(-w * 0.95)} ${f(-r * 0.15)} ${f(-w * 1.15)} ${f(-r * 0.88)} ${f(-w * 0.38)} ${f(-r)}`
      + `Q0 ${f(-r * 0.9)} ${f(w * 0.38)} ${f(-r)}C${f(w * 1.15)} ${f(-r * 0.88)} ${f(w * 0.95)} ${f(-r * 0.15)} 0 0Z`;
    // The curled-back edge: a thin light crescent along the tip.
    const curlPath = (r, w) => `M${f(-w * 0.82)} ${f(-r * 0.8)}Q${f(-w * 0.3)} ${f(-r * 1.06)} 0 ${f(-r * 0.93)}Q${f(w * 0.3)} ${f(-r * 1.06)} ${f(w * 0.82)} ${f(-r * 0.8)}`
      + `Q0 ${f(-r * 0.9)} ${f(-w * 0.82)} ${f(-r * 0.8)}Z`;

    const ring = (n, r, wRatio, rot) => {
      const petals = [];
      for (let i = 0; i < n; i++) {
        const rr = r * (0.9 + rnd() * 0.18);
        const w = rr * wRatio * (0.9 + rnd() * 0.2);
        petals.push({ a: rot + (360 / n) * i + (rnd() - 0.5) * 16, d: petalPath(rr, w), curl: curlPath(rr, w) });
      }
      return `<g transform="translate(1.2 2.4)" fill="#1a0008" opacity=".38">${petals.map((p) => `<path transform="rotate(${f(p.a)})" d="${p.d}"/>`).join('')}</g>`
        + petals.map((p) => `<g transform="rotate(${f(p.a)})"><path d="${p.d}" fill="url(#${id}p)"/><path d="${p.curl}" fill="${c[3]}" opacity=".7"/></g>`).join('');
    };

    return `<defs>
        <linearGradient id="${id}p" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stop-color="${c[0]}"/><stop offset=".4" stop-color="${c[1]}"/><stop offset=".85" stop-color="${c[2]}"/><stop offset="1" stop-color="${c[3]}"/>
        </linearGradient>
        <radialGradient id="${id}c" cx="-3" cy="-4" r="16" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="${c[2]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[0]}"/>
        </radialGradient>
        <radialGradient id="${id}h" cx="-16" cy="-20" r="40" gradientUnits="userSpaceOnUse">
          <stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
        </radialGradient>
      </defs>
      ${ring(5, 47, 0.7, rnd() * 72)}
      ${ring(5, 37, 0.66, 36 + rnd() * 20)}
      ${ring(4, 27, 0.68, rnd() * 90)}
      ${ring(3, 19, 0.75, rnd() * 120)}
      <circle r="13" fill="url(#${id}c)"/>
      <path d="M-12 2C-13-9 3-15 11-6C4-10-6-7-8 3Z" fill="${c[2]}"/>
      <path d="M-12 2C-13-9 3-15 11-6" fill="none" stroke="${c[3]}" stroke-width="1.4" opacity=".7"/>
      <path d="M11 4C10 13-6 14-10 6C-3 11 6 10 8 1Z" fill="${c[1]}"/>
      <path d="M11 4C10 13-6 14-10 6" fill="none" stroke="${c[2]}" stroke-width="1.2" opacity=".8"/>
      <path d="M-5-3C-2-9 7-7 6 0C3-5-2-4-5-3Z" fill="${c[3]}" opacity=".8"/>
      <path d="M-3 1C-3-3 3-3 3 0C3 3-1 4-1 1" fill="none" stroke="${c[0]}" stroke-width="1.8" stroke-linecap="round"/>
      <circle r="48" fill="url(#${id}h)"/>`;
  }
  const roseSvg = (c) => `<svg viewBox="-50 -50 100 100" aria-hidden="true">${roseInner(c)}</svg>`;

  function leafInner() {
    const id = `lf${++uid}`;
    return `<defs><linearGradient id="${id}" x1="0" y1="-10" x2="0" y2="10" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#86b46a"/><stop offset=".5" stop-color="#5a8c48"/><stop offset="1" stop-color="#2f5a2a"/></linearGradient></defs>
      <path d="M0 0C7-9 22-10 34 0C22 10 7 9 0 0Z" fill="url(#${id})"/>
      <path d="M1 0Q17-1 32 0" fill="none" stroke="#d6e9c0" stroke-width=".8" opacity=".55"/>
      <path d="M9-.3L14-5M15-.4L21-6M21-.3L26-4.5M9 .3L14 5M15 .4L21 6M21 .3L26 4.5" fill="none" stroke="#d6e9c0" stroke-width=".6" opacity=".35"/>`;
  }
  const leafSvg = () => `<svg viewBox="0 -10 34 20" aria-hidden="true">${leafInner()}</svg>`;

  const petalSvg = (color) => {
    const id = `pt${++uid}`;
    return `<svg viewBox="0 0 20 26" aria-hidden="true">
      <defs><radialGradient id="${id}" cx="10" cy="22" r="20" gradientUnits="userSpaceOnUse">
        <stop offset="0" stop-color="#3d0212"/><stop offset=".45" stop-color="${color}"/><stop offset="1" stop-color="#f28aab"/></radialGradient></defs>
      <path d="M10 0C19 6 20 17 10 26C0 17 1 6 10 0Z" fill="url(#${id})"/>
      <path d="M10 3C14 8 14 16 10 22" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="1.2"/>
    </svg>`;
  };

  // The "pencil": a long-stemmed rose that writes with the tip of its stem.
  function pencilSvg() {
    const id = `st${++uid}`;
    return `<svg viewBox="0 0 60 200" aria-hidden="true">
      <defs><linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="#2e5526"/><stop offset=".5" stop-color="#6f9f55"/><stop offset="1" stop-color="#2e5526"/></linearGradient></defs>
      <g transform="translate(32 72) rotate(-38) scale(.95)">${leafInner()}</g>
      <g transform="translate(28 118) rotate(212) scale(.85)">${leafInner()}</g>
      <path d="M28 46C27 90 31 130 29 186L30 198 31.6 186C33 130 35 90 33 46Z" fill="url(#${id})"/>
      <path d="M29.1 183L30 198 31.5 183Z" fill="#7d0a26"/>
      <path d="M32 100l6-5-5.6 8Z M28.8 140l-6-4 5.8 7Z M32.4 160l5 -3 -4.6 6Z" fill="#3b6b30"/>
      <path d="M30 46l-15 4 13 1Z M30 46l15 4-13 1Z M30 46l-5 11 6-7Z M30 46l5 11-6-7Z" fill="#4f7a3f"/>
      <g transform="translate(30 27) scale(.56)">${roseInner(ROSE_COLORS[0])}</g>
    </svg>`;
  }

  // Shared with garden.js.
  window.FessyRoses = { roseInner, leafInner };

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  // ---------- Roses around the photo ----------
  // Each item: rose (size s) or leaf (length s, angle r), placed at x/y inside a 120px cluster.
  const CLUSTER = [
    { leaf: true, x: 46, y: 30, s: 40, r: -20 },
    { leaf: true, x: 8, y: 70, s: 36, r: 110 },
    { leaf: true, x: 58, y: 62, s: 30, r: 35 },
    { x: 0, y: 4, s: 64, c: 0 },
    { x: 54, y: -6, s: 42, c: 1 },
    { x: 6, y: 62, s: 38, c: 2 },
  ];

  function buildCluster(cls, baseDelay) {
    const box = document.createElement('span');
    box.className = `rose-cluster ${cls}`;
    box.setAttribute('aria-hidden', 'true');
    CLUSTER.forEach((item, i) => {
      const el = document.createElement('span');
      el.className = item.leaf ? 'leaf' : 'rose bloom';
      el.style.left = `${item.x}px`;
      el.style.top = `${item.y}px`;
      el.style.width = `${item.s}px`;
      el.style.height = item.leaf ? `${item.s * 0.62}px` : `${item.s}px`;
      if (item.leaf) el.style.setProperty('--r', `${item.r}deg`);
      el.style.setProperty('--d', `${baseDelay + i * 0.16}s`);
      el.innerHTML = item.leaf ? leafSvg() : roseSvg(ROSE_COLORS[item.c]);
      box.append(el);
    });
    return box;
  }

  document.querySelectorAll('.photo-frame.tribute .photo-wrap, .tribute-card-photo').forEach((wrap) => {
    wrap.classList.add('has-roses');
    wrap.append(buildCluster('tl', 0.5), buildCluster('br', 1.1));
  });

  // ---------- Rose vine dividers ----------
  const VINE = `<svg viewBox="0 0 600 70" aria-hidden="true">
      <path class="stem" pathLength="1" d="M8 38 C 90 14, 170 62, 240 36 S 280 30, 300 36"/>
      <path class="stem" pathLength="1" d="M592 38 C 510 14, 430 62, 360 36 S 320 30, 300 36"/>
      ${[[70, 26, -35], [150, 46, 150], [205, 38, -25], [530, 26, -145], [450, 46, 30], [395, 38, -155]]
        .map(([x, y, r], i) => `<g class="lf" style="--d:${0.5 + i * 0.12}s"><path transform="translate(${x} ${y}) rotate(${r})" d="M0 0C6-8 18-8 24 0C18 8 6 8 0 0Z"/></g>`).join('')}
      <g class="r" style="--d:1.25s"><svg x="236" y="20" width="32" height="32" viewBox="-50 -50 100 100">${roseInner(ROSE_COLORS[1])}</svg></g>
      <g class="r" style="--d:1.35s"><svg x="332" y="20" width="32" height="32" viewBox="-50 -50 100 100">${roseInner(ROSE_COLORS[2])}</svg></g>
      <g class="r" style="--d:1.1s"><svg x="272" y="8" width="56" height="56" viewBox="-50 -50 100 100">${roseInner(ROSE_COLORS[0])}</svg></g>
    </svg>`;
  const dividers = [...document.querySelectorAll('.rose-divider')];
  dividers.forEach((d) => { d.innerHTML = VINE; d.setAttribute('aria-hidden', 'true'); });
  onVisible(dividers, (d) => d.classList.add('grow'));

  // ---------- Falling petals ----------
  document.querySelectorAll('[data-petals]').forEach((host) => {
    if (reduced) return;
    const fixed = host === document.body;
    const layer = document.createElement('div');
    layer.className = `petal-layer${fixed ? ' fixed' : ''}`;
    layer.setAttribute('aria-hidden', 'true');
    const n = Number(host.dataset.petals) || 14;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('span');
      p.className = 'petal';
      const dur = rand(11, 19);
      p.style.cssText = `--x:${rand(0, 100)}%;--s:${rand(11, 20)}px;--dur:${dur}s;--delay:${-rand(0, dur)}s;`
        + `--sway:${rand(18, 46)}px;--drift:${rand(-120, 120)}px;--spin:${rand(-540, 540)}deg;--o:${rand(0.45, 0.85)}`;
      p.innerHTML = petalSvg(pick(PETAL_COLORS));
      layer.append(p);
    }
    host.prepend(layer);
    const size = () => layer.style.setProperty('--h', `${(fixed ? innerHeight : host.offsetHeight) + 60}px`);
    size();
    addEventListener('resize', size);
  });

  // ---------- The rose pencil writes the title ----------
  document.querySelectorAll('[data-pencil]').forEach(writeWithPencil);

  function crownWithRose(title) {
    const last = title.querySelector('.pl:last-of-type');
    if (!last || last.querySelector('.title-rose')) return;
    const rose = document.createElement('span');
    rose.className = 'title-rose bloom';
    rose.style.setProperty('--d', '0s');
    rose.setAttribute('aria-hidden', 'true');
    rose.innerHTML = roseSvg(ROSE_COLORS[0]);
    last.append(rose);
  }

  async function writeWithPencil(title) {
    const lines = [...title.querySelectorAll('.pl')];
    if (!lines.length) return;
    if (reduced || !window.requestAnimationFrame) { title.classList.add('pencil-done'); crownWithRose(title); return; }

    title.classList.add('pencil-ready');
    // Wait for the script font so the pencil follows the real letter widths.
    try { await Promise.race([document.fonts.load('1em "Great Vibes"'), new Promise((r) => setTimeout(r, 1500))]); } catch (e) {}

    const pencil = document.createElement('span');
    pencil.className = 'rose-pencil';
    pencil.innerHTML = pencilSvg();
    title.append(pencil);

    const place = (x, y, lift) => {
      pencil.style.transform = `translate(${x}px, ${y - lift}px) rotate(${28 - lift * 0.4}deg)`;
    };
    const tipAt = (line, p) => ({
      x: line.offsetLeft + line.offsetWidth * p,
      y: line.offsetTop + line.offsetHeight * 0.68,
    });

    let start = tipAt(lines[0], 0);
    place(start.x, start.y, 30);
    pencil.style.opacity = '1';
    await wait(450);

    for (const line of lines) {
      const s = tipAt(line, 0);
      await glide(place, start, s);
      const letters = line.textContent.length;
      const duration = Math.max(900, letters * 95);
      await animate(duration, (p) => {
        const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        line.style.setProperty('--reveal', `${(1 - eased) * 100}%`);
        const t = tipAt(line, eased);
        // Little loops up and down, like a pen forming each letter.
        const wobble = Math.sin(eased * letters * Math.PI) * line.offsetHeight * 0.16;
        place(t.x, t.y - Math.abs(wobble), 0);
      });
      line.style.setProperty('--reveal', '0%');
      line.classList.add('pl-done');
      start = tipAt(line, 1);
    }

    // Lift the pencil away, let it fade, and leave a rose where it finished.
    await glide(place, start, { x: start.x + 40, y: start.y - 30 }, 30);
    pencil.style.opacity = '0';
    title.classList.add('pencil-done');
    crownWithRose(title);
    setTimeout(() => pencil.remove(), 700);
  }

  function glide(place, from, to, liftTo = 0) {
    return animate(380, (p) => {
      const e = 1 - Math.pow(1 - p, 3);
      const lift = Math.sin(p * Math.PI) * 18 + liftTo * p;
      place(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e, lift);
    });
  }

  function animate(duration, step) {
    return new Promise((resolve) => {
      const t0 = performance.now();
      const frame = (now) => {
        const p = Math.min((now - t0) / duration, 1);
        step(p);
        if (p < 1) requestAnimationFrame(frame); else resolve();
      };
      requestAnimationFrame(frame);
    });
  }

  function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }

  function onVisible(els, fn) {
    if (!els.length) return;
    if (reduced || !('IntersectionObserver' in window)) { els.forEach(fn); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { fn(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.4 });
    els.forEach((el) => io.observe(el));
  }

  // ---------- Send a flower ----------
  const boxes = [...document.querySelectorAll('[data-flowers]')];
  if (!boxes.length) return;

  let count = null;
  let shown = null; // how many count updates we've drawn, to bloom only the new roses
  let sendRemote = null;
  const alreadySent = () => { try { return localStorage.getItem(SENT_KEY) === '1'; } catch (e) { return false; } };

  boxes.forEach((box) => {
    const btn = box.querySelector('.flower-btn');
    btn.querySelector('.flower-icon').innerHTML = roseSvg(ROSE_COLORS[1]);
    btn.addEventListener('click', () => send(btn));
    if (!box.querySelector('.flower-garden')) {
      const garden = document.createElement('div');
      garden.className = 'flower-garden';
      garden.setAttribute('aria-hidden', 'true');
      box.append(garden);
    }
  });
  render();
  connect();

  function render() {
    const sent = alreadySent();
    boxes.forEach((box) => {
      const btn = box.querySelector('.flower-btn');
      const out = box.querySelector('.flower-count');
      btn.disabled = sent;
      btn.querySelector('.flower-text').textContent = sent ? 'Flower sent. Thank you.' : 'Send a flower';
      if (count === null) { out.textContent = 'Counting flowers…'; return; }
      out.innerHTML = `<b>${count.toLocaleString()}</b> ${count === 1 ? 'flower' : 'flowers'} sent`;
      if (shown !== null && count > shown) {
        const b = out.querySelector('b');
        b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
      }
      renderGarden(box.querySelector('.flower-garden'));
    });
    if (count !== null) shown = count;
  }

  // One small rose per flower sent (up to GARDEN_MAX), new ones bloom in.
  function renderGarden(garden) {
    const want = Math.min(count, GARDEN_MAX);
    if (count === 0) {
      garden.innerHTML = '<span class="garden-empty">Be the first to leave a rose for Desmond.</span>';
      return;
    }
    garden.querySelector('.garden-empty')?.remove();
    let have = garden.querySelectorAll('.g-rose').length;
    const fresh = shown !== null;
    while (have < want) {
      const r = document.createElement('span');
      r.className = `g-rose${fresh ? ' bloom' : ''}`;
      r.style.setProperty('--d', fresh ? '0.15s' : '0s');
      r.style.setProperty('--tilt', `${rand(-14, 14)}deg`);
      r.innerHTML = roseSvg(ROSE_COLORS[have % ROSE_COLORS.length]);
      garden.append(r);
      have++;
    }
    while (have > want) { garden.lastElementChild.remove(); have--; }
    let more = garden.querySelector('.g-more');
    if (count > GARDEN_MAX) {
      if (!more) { more = document.createElement('span'); more.className = 'g-more'; }
      more.textContent = `+${(count - GARDEN_MAX).toLocaleString()}`;
      garden.append(more);
    } else more?.remove();
  }

  async function connect() {
    const config = window.FESSY_FIREBASE_CONFIG;
    const usable = config && config.apiKey && !config.apiKey.startsWith('PASTE') && location.protocol !== 'file:';
    if (!usable) return useLocal();
    try {
      const [{ initializeApp }, fs] = await Promise.all([
        import(`${SDK}/firebase-app.js`),
        import(`${SDK}/firebase-firestore.js`),
      ]);
      // A separately named app so it never collides with the sign-in app in auth.js.
      const db = fs.getFirestore(initializeApp(config, 'tribute'));
      const ref = fs.doc(db, 'tributes', 'desmond');
      fs.onSnapshot(ref, (snap) => {
        count = (snap.exists() && snap.data().flowers) || 0;
        render();
      }, (err) => { console.warn('Flower count unavailable, counting on this device only.', err); useLocal(); });
      sendRemote = () => fs.setDoc(ref, { flowers: fs.increment(1) }, { merge: true });
    } catch (err) {
      console.warn(err);
      useLocal();
    }
  }

  function useLocal() {
    sendRemote = null;
    try { count = Number(localStorage.getItem(LOCAL_COUNT_KEY)) || 0; } catch (e) { count = 0; }
    render();
  }

  async function send(btn) {
    if (alreadySent()) return;
    try { localStorage.setItem(SENT_KEY, '1'); } catch (e) {}
    celebrate(btn);
    count = (count || 0) + 1;
    render();
    if (sendRemote) {
      try { await sendRemote(); } catch (err) {
        console.warn(err);
        try { localStorage.removeItem(SENT_KEY); } catch (e) {}
        count -= 1;
        render();
        btn.querySelector('.flower-text').textContent = 'Couldn’t send. Try again?';
      }
    } else {
      try { localStorage.setItem(LOCAL_COUNT_KEY, String(count)); } catch (e) {}
    }
  }

  // Roses float up from the button while a burst of petals scatters and drifts down.
  function celebrate(btn) {
    if (reduced) return;
    const r = btn.getBoundingClientRect();
    const cx = r.left + scrollX + r.width / 2;
    const cy = r.top + scrollY + r.height / 2;

    for (let i = 0; i < 6; i++) {
      const rose = document.createElement('span');
      rose.className = 'flower-float';
      rose.innerHTML = roseSvg(ROSE_COLORS[i % 3]);
      rose.style.left = `${r.left + scrollX + 10 + Math.random() * (r.width - 40)}px`;
      rose.style.top = `${r.top + scrollY - 6}px`;
      document.body.append(rose);
      const dx = (Math.random() - 0.5) * 140;
      rose.animate(
        [
          { transform: 'translate(0, 0) scale(0.3) rotate(-90deg)', opacity: 0 },
          { transform: `translate(${dx * 0.3}px, -50px) scale(1.1) rotate(0deg)`, opacity: 1, offset: 0.25 },
          { transform: `translate(${dx}px, -${190 + Math.random() * 90}px) scale(0.9) rotate(${dx / 3}deg)`, opacity: 0 },
        ],
        { duration: 1900 + Math.random() * 600, delay: i * 110, easing: 'cubic-bezier(0.2, 0.6, 0.3, 1)', fill: 'both' },
      ).onfinish = () => rose.remove();
    }

    for (let i = 0; i < 22; i++) {
      const p = document.createElement('span');
      p.className = 'petal-burst';
      p.innerHTML = petalSvg(pick(PETAL_COLORS));
      p.style.left = `${cx}px`;
      p.style.top = `${cy}px`;
      document.body.append(p);
      const angle = rand(-Math.PI, 0);
      const dist = rand(70, 170);
      const x = Math.cos(angle) * dist;
      const y = Math.sin(angle) * dist;
      const spin = rand(-400, 400);
      p.animate(
        [
          { transform: 'translate(-50%, -50%) scale(0.2) rotate(0deg)', opacity: 1 },
          { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(1) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.35 },
          { transform: `translate(calc(-50% + ${x * 1.3}px), calc(-50% + ${y + 160}px)) scale(0.8) rotate(${spin}deg)`, opacity: 0 },
        ],
        { duration: rand(1500, 2300), easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)', fill: 'both' },
      ).onfinish = () => p.remove();
    }
  }
})();
