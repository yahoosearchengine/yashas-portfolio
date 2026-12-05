(() => {
  const { $, $$, IMG, esc, RM, FINE, POSTER } = Y;

  // first few distinct images of a project, for its drawer
  const picks = (p) => {
    if (p.video) return ['video'];
    const out = [];
    const add = (k) => { if (k && !out.includes(k) && !/board|siteplan|sections|diagrams|cut-/.test(k)) out.push(k); };
    add(p.cover);
    p.blocks.forEach((b) => {
      if (b.img) add(b.img);
      (b.imgs || []).forEach(add);
      (b.views || []).forEach((v) => add(v.dusk));
      if (b.b) add(b.b);
    });
    return out.slice(0, 7);
  };

  Y.picks = picks;
  const set = $('#set');
  set.innerHTML = PROJECTS.map((p) => {
    const ims = picks(p);
    const thumbs = ims[0] === 'video'
      ? `<span class="th wide"><img src="${POSTER(p, true)}" alt="" loading="lazy"></span>`
      : ims.slice(0, 4).map((k) => `<span class="th"><img src="${IMG(k, true)}" alt="" loading="lazy" decoding="async"></span>`).join('');
    return `<li>
      <a href="project.html#${p.slug}" data-link data-cursor="Open">
        <span class="row"><span class="sheet">${esc(p.sheet)}</span>
        <span class="t"><span>${esc(p.title)}</span></span>
        <span class="c">${esc(p.course)}</span>
        <span class="y num">${esc(p.term)}</span></span>
        <span class="d-short">${esc(p.short)}</span>
        <span class="thumbs">${thumbs}</span>
      </a>
    </li>`;
  }).join('');
  $('#count').textContent = `${PROJECTS.length} projects, 2025–2026`;
  if (!RM) {
    gsap.utils.toArray('li', set).forEach((li) => {
      gsap.from($$('.th', li), { yPercent: 18, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.06, scrollTrigger: { trigger: li, start: 'top 88%', once: true } });
    });
  }

  Y.splitLines($('.page-head h2'));
  const down = $('.fan-down');
  if (down) down.addEventListener('click', (e) => { e.preventDefault(); const t = $('#listview'); Y.lenis ? Y.lenis.scrollTo(t, { duration: 1.2 }) : t.scrollIntoView({ behavior: 'smooth' }); });
})();

/* ---------- fan view: the projects open like the Safewing roof ----------
   Drawn on one canvas: each blade is a wedge-shaped clip of the project image.
   Turning the fan only redraws pixels; nothing on the page is re-laid out. */
(() => {
  const { $, $$, IMG, esc, RM, FINE, POSTER } = Y;
  const N = PROJECTS.length;
  const fv = $('#fanview'), stage = $('.fan-stage', fv), host = $('#blades');
  fv.style.height = `calc(100vh + ${(N - 1) * 46}vh)`;
  // real links stay in the page for keyboards and screen readers
  host.innerHTML = `<canvas class="fan-canvas" aria-hidden="true"></canvas><ul class="sr-only">${PROJECTS.map((p) => `<li><a href="project.html#${p.slug}" data-link>${esc(p.title)}</a></li>`).join('')}</ul>`;
  const cv = $('canvas', host), cx = cv.getContext('2d');
  const soft = [];
  const makeSoft = (im, i) => {
    const t = document.createElement('canvas'); t.width = Math.max(8, Math.round(im.naturalWidth / 28)); t.height = Math.max(8, Math.round(im.naturalHeight / 28));
    const tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(im, 0, 0, t.width, t.height);
    const s = document.createElement('canvas'); s.width = Math.round(im.naturalWidth / 4); s.height = Math.round(im.naturalHeight / 4);
    const sx = s.getContext('2d'); sx.imageSmoothingQuality = 'high'; sx.drawImage(t, 0, 0, s.width, s.height);
    soft[i] = s;
  };
  const imgs = PROJECTS.map((p, i) => { const im = new Image(); im.decoding = 'async'; im.src = p.video ? POSTER(p) : IMG(p.hero || p.cover); im.onload = () => { makeSoft(im, i); dirty = true; }; return im; });

  let vel = 0, f = 0, tf = 0, W = 0, H = 0, R = 0, px = 0, py = 0, DPR = 1, dirty = true, hover = -1, open = 0;
  const measure = () => {
    DPR = Math.min(devicePixelRatio || 1, 1.5);
    W = stage.clientWidth; H = stage.clientHeight; R = Math.min(H * 0.98, W * 0.95); px = W / 2; py = H * 1.06;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); cv.style.width = `${W}px`; cv.style.height = `${H}px`;
    dirty = true;
  };
  measure(); addEventListener('resize', measure);

  const range = () => { const top = fv.getBoundingClientRect().top + scrollY; return { top, len: fv.offsetHeight - innerHeight }; };
  const onScroll = () => { const { top, len } = range(); tf = Math.max(0, Math.min(1, (scrollY - top) / Math.max(1, len))) * (N - 1); };
  if (Y.lenis) Y.lenis.on('scroll', onScroll); else addEventListener('scroll', onScroll, { passive: true });
  const goTo = (i) => { const { top, len } = range(); const y = top + (i / (N - 1)) * len; Y.lenis ? Y.lenis.scrollTo(y, { duration: 1.4 }) : scrollTo({ top: y, behavior: 'smooth' }); };

  // HUD
  const tTitle = $('#fTitle'), tSheet = $('#fSheet'), tShort = $('#fShort'), tCourse = $('#fCourse'), tOpen = $('#fOpen'), tIdx = $('#fIndex');
  let shown = -1;
  const hud = (k) => {
    if (k === shown) return; const dir = k > shown ? 1 : -1; shown = k;
    const p = PROJECTS[k];
    tOpen.href = `project.html#${p.slug}`;
    tIdx.textContent = `${String(k + 1).padStart(2, '0')} / ${String(N).padStart(2, '0')}`;
    const swap = () => { tTitle.textContent = p.title; tSheet.textContent = `${p.sheet}  ${p.term}`; tShort.textContent = p.short; tCourse.textContent = p.course; };
    if (RM) return swap();
    gsap.killTweensOf([tTitle, tShort, tCourse, tSheet]);
    gsap.to([tTitle, tSheet], { yPercent: -60 * dir, opacity: 0, duration: 0.18, ease: 'power2.in', onComplete: () => {
      swap(); gsap.fromTo([tTitle, tSheet], { yPercent: 60 * dir, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'expo.out' });
    } });
    gsap.fromTo([tShort, tCourse], { opacity: 0 }, { opacity: 1, duration: 0.5, delay: 0.15 });
  };

  // geometry: blade i is centred on ang[i] degrees from vertical, spanning span[i]
  const BASE = 7.5, EXTRA = 34;
  let ang = [], span = [];
  const geom = () => {
    span = PROJECTS.map((_, i) => { const t = Math.max(0, 1 - Math.abs(i - f)); return BASE + EXTRA * t * t * (3 - 2 * t); });
    const c = []; let acc = 0;
    span.forEach((s, i) => { c[i] = acc + s / 2; acc += s; });
    const i0 = Math.floor(f), i1 = Math.min(N - 1, i0 + 1);
    const cf = c[i0] + (c[i1] - c[i0]) * (f - i0);
    ang = c.map((v) => (v - cf) * open);
  };
  const D = Math.PI / 180;
  // each blade: frosted, blurred rim around a sharp centre, softened by an inner shadow
  function wedge(P, A, B) { cx.beginPath(); cx.moveTo(P.x, P.y); cx.lineTo(A.x, A.y); cx.lineTo(B.x, B.y); cx.closePath(); }
  function inset(P, A, B, d) {
    const a = Math.hypot(B.x - A.x, B.y - A.y), b = Math.hypot(P.x - B.x, P.y - B.y), c = Math.hypot(A.x - P.x, A.y - P.y);
    const per = a + b + c, I = { x: (a * P.x + b * A.x + c * B.x) / per, y: (a * P.y + b * A.y + c * B.y) / per };
    const area = Math.abs((A.x - P.x) * (B.y - P.y) - (B.x - P.x) * (A.y - P.y)) / 2, r = (2 * area) / per;
    const k = Math.max(0, 1 - Math.min(d, r * 0.55) / r);
    const m = (V) => ({ x: I.x + (V.x - I.x) * k, y: I.y + (V.y - I.y) * k });
    return [m(P), m(A), m(B)];
  }
  function drawBlade(i) {
    const iw = R * 1.3, ih = R * 1.02;
    const s = span[i] * open, a0 = (-90 + ang[i] - s / 2) * D, a1 = (-90 + ang[i] + s / 2) * D;
    const P = { x: px, y: py }, A = { x: px + R * Math.cos(a0), y: py + R * Math.sin(a0) }, B = { x: px + R * Math.cos(a1), y: py + R * Math.sin(a1) };
    const im = imgs[i];
    const mx = px + Math.sin(ang[i] * D) * R * 0.55, my = py - Math.cos(ang[i] * D) * R * 0.55;
    const ready = im.complete && im.naturalWidth;
    let dx = 0, dy = 0, dw = 0, dh = 0;
    if (ready) { const sc = Math.max(iw / im.naturalWidth, ih / im.naturalHeight); dw = im.naturalWidth * sc; dh = im.naturalHeight * sc; dx = mx - dw / 2; dy = my - dh / 2; }
    const near = Math.max(0, 1 - Math.abs(i - f));

    cx.save();
    wedge(P, A, B); cx.clip();
    if (ready) {
      if (soft[i]) cx.drawImage(soft[i], dx, dy, dw, dh); else cx.drawImage(im, dx, dy, dw, dh);
      const [P2, A2, B2] = inset(P, A, B, 26);
      cx.save(); wedge(P2, A2, B2); cx.clip();
      cx.drawImage(im, dx, dy, dw, dh);
      wedge(P2, A2, B2);
      cx.strokeStyle = 'rgba(8,9,11,.12)';
      cx.lineWidth = 34; cx.stroke(); cx.lineWidth = 20; cx.stroke(); cx.lineWidth = 9; cx.stroke();
      cx.restore();
    } else { cx.fillStyle = '#1c1e20'; cx.fillRect(0, 0, W, H); }
    const dim = i === hover ? 0.08 : 0.62 - near * 0.62;
    const g = cx.createLinearGradient(0, py - R, 0, py);
    g.addColorStop(0, `rgba(13,14,16,${dim})`); g.addColorStop(1, `rgba(13,14,16,${Math.min(1, dim + 0.45)})`);
    cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    cx.restore();
    wedge(P, A, B); cx.strokeStyle = `rgba(228,229,224,${0.06 + near * 0.1})`; cx.lineWidth = 1; cx.stroke();
    if (near < 0.6) {
      const lx = px + Math.sin(ang[i] * D) * (R - 26), ly = py - Math.cos(ang[i] * D) * (R - 26);
      cx.save(); cx.translate(lx, ly); cx.rotate(ang[i] * D);
      cx.fillStyle = `rgba(228,229,224,${0.85 * (1 - near)})`; cx.font = '11px "Inter Tight", sans-serif'; cx.textAlign = 'center';
      cx.fillText(PROJECTS[i].sheet, 0, 0); cx.restore();
    }
  }
  function draw() {
    cx.setTransform(DPR, 0, 0, DPR, 0, 0);
    cx.clearRect(0, 0, W, H);
    const act = Math.round(f);
    for (let i = 0; i < N; i++) if (i !== act && Math.abs(ang[i]) <= 100) drawBlade(i);
    drawBlade(act);
  }
  const blades = { length: N };
  let idle = 0;
  const frame = () => {
    requestAnimationFrame(frame);
    if (Y.busy() || fv.hidden) return;
    const act = Math.round(f);
    const moving = Math.abs(tf - f) >= 0.0004;
    if (!moving && !dirty && idle++ > 1) return;
    if (moving) idle = 0;
    dirty = false;
    // critically damped follow: eases in and out instead of snapping
    vel += ((tf - f) * 0.022 - vel * 0.26);
    f = RM ? tf : f + vel;
    if (Math.abs(tf - f) < 0.0004 && Math.abs(vel) < 0.0004) { f = tf; vel = 0; }
    geom(); draw();
    hud(act);
  };
  requestAnimationFrame(frame);

  // which blade is under the pointer
  const pick = (e) => {
    const r = cv.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top;
    const d = Math.hypot(x - px, y - py); if (d > R || y > py) return -1;
    const a = Math.atan2(x - px, py - y) / D;
    for (let i = 0; i < N; i++) if (Math.abs(a - ang[i]) <= span[i] / 2) return i;
    return -1;
  };

  // drag to turn, click to open
  let drag = null, moved = 0;
  stage.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.target.closest('a, button')) return; drag = { x: e.clientX, y: scrollY }; moved = 0; stage.classList.add('dragging'); });
  addEventListener('pointermove', (e) => {
    if (!fv.hidden && FINE) {
      const h = pick(e);
      if (h !== hover) { hover = h; dirty = true; idle = 0; stage.dataset.cursor = h >= 0 ? 'Open' : ''; if (h < 0) stage.removeAttribute('data-cursor'); }
    }
    if (!drag) return; const dx = e.clientX - drag.x; moved = Math.max(moved, Math.abs(dx));
    const { len } = range(); const y = drag.y - dx * (len / (N - 1)) / 260;
    Y.lenis ? Y.lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y);
  });
  addEventListener('pointerup', () => { drag = null; stage.classList.remove('dragging'); });
  cv.addEventListener('click', (e) => {
    if (moved > 6) return;
    const i = pick(e); if (i < 0) return;
    const a = $$('.sr-only a', host)[i]; if (a) a.click();
  });
  cv.style.cursor = 'pointer';
  addEventListener('keydown', (e) => {
    if (fv.hidden) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); goTo(Math.min(N - 1, Math.round(tf) + 1)); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); goTo(Math.max(0, Math.round(tf) - 1)); }
  });

  // entrance: the fan opens out from a closed sliver, after the page fan has unfolded
  if (RM) { open = 1; } else {
    Y.ready((d) => {
      const o = { v: 0.02 };
      gsap.to(o, { v: 1, duration: 1.1, ease: 'expo.out', delay: d + (d ? 0.25 : 0.1), onUpdate: () => { open = o.v; dirty = true; idle = 0; } });
    });
  }

  /* first visit: explain the fan */
  const guide = Y.coach({
    key: 'projects', title: 'How to browse the projects',
    steps: [['scroll', 'Scroll, or drag, to turn the fan through the projects'], ['click', 'Click a blade, or Open project, to see one in full'], ['list', 'Prefer a plain list? Every project is listed below the fan']],
    action: { label: 'Show the list', run: () => { const l = document.getElementById('listview'); Y.lenis ? Y.lenis.scrollTo(l, { duration: 1.2 }) : l.scrollIntoView({ behavior: 'smooth' }); } },
  });
  let turned = 0;
  addEventListener('wheel', () => { if (++turned > 6) guide.hide(); }, { passive: true });
  stage.addEventListener('pointerdown', () => setTimeout(() => turned > 0 && guide.hide(), 600));
})();
