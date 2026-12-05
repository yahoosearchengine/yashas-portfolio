(() => {
  const { $, $$, IMG, esc, RM, FINE } = Y;
  const items = ART.map((a, i) => ({ ...a, i, dim: (window.META && META[a.key]) || [1000, 1300] }));
  const body = document.body;
  let mode = 'depth', filter = 'all';
  const matches = (it) => filter === 'all' || it.kind === filter;

  /* =========================================================
     WALL: staggered columns on a wrapping world
     ========================================================= */
  const canvas = $('#canvas'), plane = $('#plane');
  let W = 0, H = 0, tiles = [];
  function layoutWall() {
    const vw = innerWidth, vh = innerHeight;
    const colW = Math.max(220, Math.min(340, vw * 0.24));
    const gapX = colW * 0.42, gapY = colW * 0.38;
    const cols = Math.max(5, Math.ceil((vw + colW * 2) / (colW + gapX)));
    const heights = new Array(cols).fill(0).map((_, c) => (c % 2) * colW * 0.55 + (c % 3) * 40);
    const pos = [];
    items.forEach((it, i) => {
      const c = heights.indexOf(Math.min(...heights));
      const w = colW * [1, 0.78, 0.9, 1.12, 0.84][i % 5];
      const h = w * (it.dim[1] / it.dim[0]);
      pos.push({ x: c * (colW + gapX) + (colW - w) / 2 + ((i * 37) % 30) - 15, y: heights[c], w, h });
      heights[c] += h + gapY;
    });
    W = cols * (colW + gapX); H = Math.max(...heights, vh + 400);
    plane.innerHTML = items.map((it, i) => `<figure class="tile" style="width:${pos[i].w}px;height:${pos[i].h}px" data-i="${i}">
      <button type="button" aria-label="${esc(it.title)}" data-cursor="View"><img src="${IMG(it.key, true)}" alt="" draggable="false" loading="${i < 10 ? 'eager' : 'lazy'}"></button>
      <figcaption><b>${esc(it.title)}</b>${esc(it.year || '')}</figcaption></figure>`).join('');
    tiles = $$('.tile', plane).map((el, i) => ({ el, ...pos[i] }));
    tiles.forEach((t) => t.el.querySelector('button').addEventListener('click', (e) => { if (moved > 6) return; open(+t.el.dataset.i, t.el.querySelector('img')); }));
    applyFilter();
  }
  const off = { x: 0, y: 0 }, tgt = { x: 0, y: 0 };
  let dragging = false, last = null, moved = 0, vel = { x: 0, y: 0 };
  const mod = (a, n) => ((a % n) + n) % n;
  let wIdle = 0;
  function renderWall() {
    const still = !dragging && Math.abs(tgt.x - off.x) < 0.05 && Math.abs(tgt.y - off.y) < 0.05 && Math.abs(vel.x) < 0.01 && Math.abs(vel.y) < 0.01;
    if (still && wIdle++ > 2) return; if (!still) wIdle = 0;
    off.x += (tgt.x - off.x) * 0.09; off.y += (tgt.y - off.y) * 0.09;
    if (!dragging) { tgt.x += vel.x; tgt.y += vel.y; vel.x *= 0.92; vel.y *= 0.92; }
    const vw = innerWidth, vh = innerHeight, dx = off.x - tgt.x, dy = off.y - tgt.y;
    for (const t of tiles) {
      const x = mod(t.x + off.x + t.w, W) - t.w, y = mod(t.y + off.y + t.h, H) - t.h;
      const cx = (x + t.w / 2 - vw / 2) / vw, cy = (y + t.h / 2 - vh / 2) / vh;
      const s = 1 - Math.min(0.12, (cx * cx + cy * cy) * 0.12);
      t.el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${s}) skew(${Math.max(-6, Math.min(6, dx * 0.01))}deg, ${Math.max(-6, Math.min(6, dy * 0.01))}deg)`;
    }
    const mm = $('.minimap i');
    mm.style.width = `${Math.min(100, vw / W * 100)}%`; mm.style.height = `${Math.min(100, vh / H * 100)}%`;
    mm.style.left = `${mod(-off.x, W) / W * 100}%`; mm.style.top = `${mod(-off.y, H) / H * 100}%`;
  }

  /* =========================================================
     DEPTH: the work hangs in space and you fly through it
     ========================================================= */
  const depth = $('#depth'), dworld = $('#dworld');
  const SP = 560; // spacing along z
  const L = items.length * SP;
  let dItems = [], cam = 0, camT = 0, look = { x: 0, y: 0, tx: 0, ty: 0 };
  function layoutDepth() {
    const vw = innerWidth, vh = innerHeight;
    dworld.innerHTML = items.map((it, i) => {
      // the first piece (Aletheia) opens the room: centred and a little larger
      const w = Math.min(vw * 0.32, 420) * (i === 0 ? 1.3 : [1, 0.85, 1.1, 0.9, 1.05][i % 5]);
      const h = w * (it.dim[1] / it.dim[0]);
      return `<figure class="d-item" data-i="${i}" style="width:${w}px;height:${h}px;margin:${-h / 2}px 0 0 ${-w / 2}px">
        <button type="button" aria-label="${esc(it.title)}" data-cursor="View"><img src="${IMG(it.key, true)}" alt="" draggable="false" loading="${i < 6 ? 'eager' : 'lazy'}"></button>
        <figcaption><b>${esc(it.title)}</b>${esc([it.medium, it.year].filter(Boolean).join(', '))}</figcaption></figure>`;
    }).join('');
    dItems = $$('.d-item', dworld).map((el, i) => {
      const side = i % 2 ? 1 : -1;
      const r = ((i * 9301 + 49297) % 233280) / 233280;
      // shifted one step so piece 0 sits at the front of the room when you arrive, not at the far end
      return { el, x: i === 0 ? 0 : side * (vw * 0.14 + r * vw * 0.2), y: i === 0 ? 0 : (((i * 7) % 5) - 2) * vh * 0.11, z: -(i + 1) * SP };
    });
    dItems.forEach((d) => d.el.querySelector('button').addEventListener('click', () => { if (moved > 6) return; open(+d.el.dataset.i, d.el.querySelector('img')); }));
    applyFilter();
  }
  let dIdle = 0;
  function renderDepth() {
    const still = Math.abs(camT - cam) < 0.05 && Math.abs(look.tx - look.x) < 0.0005 && Math.abs(look.ty - look.y) < 0.0005;
    if (still && dIdle++ > 2) return; if (!still) dIdle = 0;
    cam += (camT - cam) * 0.075;
    look.x += (look.tx - look.x) * 0.06; look.y += (look.ty - look.y) * 0.06;
    for (const d of dItems) {
      const z = mod(d.z + cam, L) - (L - 700);
      const fogFar = Math.min(1, Math.max(0, (z + (L - 700)) / 1600));
      const fogNear = 1 - Math.min(1, Math.max(0, (z - 120) / 380));
      const o = fogFar * fogNear;
      // closer pieces slide further than distant ones: a look-around without rotating the scene
      const near = Math.max(0, (z + (L - 700)) / L);
      d.el.style.transform = `translate3d(${d.x - look.x * (40 + near * 220)}px, ${d.y - look.y * (24 + near * 120)}px, ${z}px)`;
      d.el.style.opacity = d.el.classList.contains('dim') ? o * 0.12 : o;
      d.el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
    }
    $('#dDepth').textContent = `${String(Math.round(mod(cam, L) / 10)).padStart(4, '0')} cm`;
  }

  /* =========================================================
     shared input
     ========================================================= */
  const stageOf = () => (mode === 'wall' ? canvas : depth);
  [canvas, depth].forEach((el) => el.addEventListener('pointerdown', (e) => {
    dragging = true; moved = 0; last = { x: e.clientX, y: e.clientY }; vel = { x: 0, y: 0 }; el.classList.add('dragging');
  }));
  addEventListener('pointermove', (e) => {
    look.tx = (e.clientX / innerWidth - 0.5) * 2; look.ty = (e.clientY / innerHeight - 0.5) * 2;
    if (lightsOn) spotTo(e.clientX, e.clientY);
    if (!dragging) return;
    const dx = e.clientX - last.x, dy = e.clientY - last.y;
    moved += Math.abs(dx) + Math.abs(dy); last = { x: e.clientX, y: e.clientY };
    if (mode === 'wall') { tgt.x += dx * 1.4; tgt.y += dy * 1.4; vel = { x: dx * 0.6, y: dy * 0.6 }; }
    else camT += dy * 4 + dx * 1.5;
  });
  addEventListener('pointerup', () => { dragging = false; canvas.classList.remove('dragging'); depth.classList.remove('dragging'); });
  [canvas, depth].forEach((el) => el.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (mode === 'wall') { tgt.x -= e.deltaX * 0.9; tgt.y -= e.deltaY * 0.9; }
    else camT += e.deltaY * 1.6 + e.deltaX * 0.6;
  }, { passive: false }));
  addEventListener('keydown', (e) => {
    if (det.classList.contains('open') || mode === 'list') return;
    const k = { ArrowLeft: [160, 0], ArrowRight: [-160, 0], ArrowUp: [0, 160], ArrowDown: [0, -160] }[e.key];
    if (!k) return; e.preventDefault();
    if (mode === 'wall') { tgt.x += k[0]; tgt.y += k[1]; } else camT += (k[1] ? -k[1] : -k[0]) * 3.5;
  });

  const loop = () => { if (!Y.busy()) { if (mode === 'wall') renderWall(); else if (mode === 'depth') renderDepth(); } requestAnimationFrame(loop); };

  /* =========================================================
     modes, filters, lights
     ========================================================= */
  $('#list').innerHTML = items.map((it) => `<figure class="item" data-i="${it.i}"><button type="button" data-cursor="View"><img src="${IMG(it.key, true)}" alt="${esc(it.title)}" loading="lazy"></button><figcaption><b>${esc(it.title)}</b>${esc([it.medium, it.year].filter(Boolean).join(', '))}</figcaption></figure>`).join('');
  $$('#list .item').forEach((f) => f.querySelector('button').addEventListener('click', () => open(+f.dataset.i, f.querySelector('img'))));

  function setMode(m) {
    mode = m;
    body.dataset.mode = m;
    $$('[data-mode-btn]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.modeBtn === m));
    $('#hint').textContent = m === 'depth' ? 'Scroll or drag to fly through. Move the mouse to look around.' : m === 'wall' ? 'Drag, scroll, or use the arrow keys' : '';
    if (m === 'list') scrollTo(0, 0);
    if (m === 'depth' && !RM) { camT += 900; }
    dIdle = 0; wIdle = 0;
    try { sessionStorage.setItem('amode', m); } catch (e) {}
  }
  $$('[data-mode-btn]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.modeBtn)));

  function applyFilter() {
    dIdle = 0; wIdle = 0;
    $$('[data-i]', plane).concat($$('[data-i]', dworld), $$('#list .item')).forEach((el) => el.classList.toggle('dim', !matches(items[+el.dataset.i])));
  }
  $$('[data-filter]').forEach((b) => b.addEventListener('click', () => {
    filter = b.dataset.filter; $$('[data-filter]').forEach((x) => x.setAttribute('aria-pressed', x === b)); applyFilter();
  }));

  // the spotlight is one pre-drawn layer that only moves: no repaints while you look around
  const spotLayer = $('.lights-layer'); spotLayer.innerHTML = '<i></i>';
  const spot = spotLayer.firstChild;
  const sx = gsap.quickTo(spot, 'x', { duration: 0.35, ease: 'power3' }), sy = gsap.quickTo(spot, 'y', { duration: 0.35, ease: 'power3' });
  let lightsOn = false;
  const spotTo = (x, y) => { sx(x); sy(y); };
  gsap.set(spot, { x: innerWidth / 2, y: innerHeight / 2 });
  const lightsBtn = $('#lights');
  const setLights = (off) => {
    lightsOn = off;
    body.classList.toggle('lights-off', off);
    lightsBtn.setAttribute('aria-pressed', off);
    lightsBtn.textContent = off ? 'Lights on' : 'Lights off';
  };
  lightsBtn.addEventListener('click', () => setLights(!body.classList.contains('lights-off')));
  // the gallery opens in the dark; the spotlight needs a pointer, so touch screens start with the lights on
  if (Y.FINE) setLights(true);

  /* =========================================================
     detail: the piece flies from where it hung
     ========================================================= */
  const det = $('#detail'); let cur = 0, lastFocus = null;
  const visibleList = () => items.filter(matches);
  function fill(it) {
    $('#dTitle').textContent = it.title;
    $('#dMeta').innerHTML = [['Medium', it.medium], ['Size', it.size], ['Year', it.year]].filter((r) => r[1]).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('');
    $('#dText').textContent = it.text || '';
    $('#dPics').innerHTML = [it.key, ...(it.more || [])].map((k) => `<div class="pic"><img src="${IMG(k)}" alt="${esc(it.title)}"></div>`).join('');
    $('#dPics').scrollTop = 0;
    $$('#dPics .pic').forEach(loupe);
  }
  function open(i, fromImg) {
    cur = i; const it = items[i];
    if (!det.classList.contains('open')) lastFocus = document.activeElement;
    fill(it);
    const was = det.classList.contains('open');
    det.classList.add('open');
    if (RM) { $('#dClose').focus(); return; }
    if (was) { gsap.fromTo(['#dPics .pic', '#dTitle', '#dMeta', '#dText'], { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.04, ease: 'power3.out' }); return; }
    const first = $('#dPics img');
    gsap.set(det, { clipPath: 'none' });
    gsap.set(['.detail .info > *', first], { opacity: 0 });
    gsap.fromTo(det, { backgroundColor: 'rgba(18,19,20,0)' }, { backgroundColor: 'rgba(18,19,20,1)', duration: 0.5 });
    const go = () => {
      if (fromImg && fromImg.getBoundingClientRect().width) {
        const a = fromImg.getBoundingClientRect(), b = first.getBoundingClientRect();
        const ghost = fromImg.cloneNode(); ghost.className = 'ghost'; ghost.src = first.src;
        Object.assign(ghost.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
        document.body.append(ghost);
        gsap.to(ghost, { left: b.left, top: b.top, width: b.width, height: b.height, duration: 0.95, ease: 'expo.inOut', onComplete: () => { gsap.set(first, { opacity: 1 }); ghost.remove(); } });
      } else gsap.to(first, { opacity: 1, duration: 0.5 });
      gsap.to('.detail .info > *', { opacity: 1, y: 0, duration: 0.7, stagger: 0.05, delay: 0.45, ease: 'power3.out', startAt: { y: 20 } });
      $('#dClose').focus();
    };
    first.complete ? requestAnimationFrame(go) : (first.onload = go);
  }
  function close() {
    const done = () => { det.classList.remove('open'); gsap.set(det, { clearProps: 'all' }); lastFocus && lastFocus.focus(); lastFocus = null; };
    if (RM) return done();
    gsap.to(det, { opacity: 0, duration: 0.4, ease: 'power2.in', onComplete: done });
  }
  const step = (d) => { const v = visibleList(); const k = v.findIndex((x) => x.i === cur); open(v[(k + d + v.length) % v.length].i); };
  $('#dClose').addEventListener('click', close);
  $('#dPrev').addEventListener('click', () => step(-1));
  $('#dNext').addEventListener('click', () => step(1));
  addEventListener('keydown', (e) => {
    if (!det.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight') step(1);
    if (e.key === 'ArrowLeft') step(-1);
  });

  // magnifier: hyperrealism up close
  function loupe(pic) {
    if (!FINE) return;
    const img = pic.querySelector('img');
    const lens = document.createElement('div'); lens.className = 'loupe'; pic.append(lens);
    const Z = 2.8;
    pic.addEventListener('pointerenter', () => { lens.style.backgroundImage = `url("${img.currentSrc || img.src}")`; pic.classList.add('zoom'); });
    pic.addEventListener('pointerleave', () => pic.classList.remove('zoom'));
    pic.addEventListener('pointermove', (e) => {
      const r = img.getBoundingClientRect();
      const x = e.clientX - r.left, y = e.clientY - r.top;
      lens.style.left = `${e.clientX - pic.getBoundingClientRect().left}px`; lens.style.top = `${e.clientY - pic.getBoundingClientRect().top}px`;
      lens.style.backgroundSize = `${r.width * Z}px ${r.height * Z}px`;
      lens.style.backgroundPosition = `${-x * Z + 110}px ${-y * Z + 110}px`;
    });
  }

  /* =========================================================
     boot
     ========================================================= */
  layoutWall(); layoutDepth();
  // the wall opens centred on the first piece, Aletheia
  { const t0 = tiles[0]; off.x = tgt.x = -(t0.x + t0.w / 2 - innerWidth / 2); off.y = tgt.y = -(t0.y + t0.h / 2 - innerHeight / 2) + 40; }
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { layoutWall(); layoutDepth(); }, 150); });
  let start = 'depth';
  try { start = sessionStorage.getItem('amode') || 'depth'; } catch (e) {}
  if (RM && start === 'depth') start = 'wall';
  setMode(start);
  camT = cam = -150;
  loop();

  Y.ready((d) => {
    if (RM) return;
    gsap.from('.art-title h1', { yPercent: 100, opacity: 0, duration: 1.2, ease: 'power4.out', delay: d + 0.3 });
    // fly in and come to rest just in front of the first piece, Aletheia
    if (mode === 'depth') { cam = -3000; camT = -150; }
    else gsap.from($$('.tile button', plane), { scale: 0, duration: 1.2, ease: 'expo.out', delay: d + 0.1, stagger: { each: 0.035, from: 'center' } });
  });

  /* first visit: explain the space */
  const guide = Y.coach({
    key: 'art', title: 'How to look around',
    steps: [['scroll', 'Scroll or drag to move through the work'], ['click', 'Click any piece to open it, with notes'], ['views', 'Depth, Wall and List, bottom right, change how it is laid out']],
  });
  let wheels = 0;
  addEventListener('wheel', () => { if (++wheels > 8) guide.hide(); }, { passive: true });
})();
