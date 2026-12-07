/* The hero's light-lens, carried down the homepage. One small fixed element follows the pointer
   (or drifts on its own when idle), shrinks away at the edge of every section and grows back in the
   next one. In dark sections it lifts what's under it into daylight; in light sections it dims it,
   the same "shows the light you don't have" idea as the hero. Only transform, opacity and a small
   backdrop filter are touched each frame, so it stays cheap. */
(() => {
  const { $$, RM, FINE } = Y;
  if (RM || !FINE || !document.querySelector('.hero')) return;
  if (!CSS.supports('backdrop-filter', 'blur(1px)') && !CSS.supports('-webkit-backdrop-filter', 'blur(1px)')) return;

  const el = document.createElement('div');
  el.className = 'sblob'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<i class="rim"></i>';
  document.body.append(el);

  // which sections carry the blob, and whether each is dark or light underneath
  const lum = (c) => { const m = c.match(/\d+(\.\d+)?/g); if (!m || (m[3] !== undefined && +m[3] === 0)) return null; return (0.3 * m[0] + 0.59 * m[1] + 0.11 * m[2]) / 255; };
  const bodyL = lum(getComputedStyle(document.body).backgroundColor) ?? 0.9;
  const secs = $$('main section').filter((s) => !s.classList.contains('hero') && (s.parentElement.tagName === 'MAIN' || s.parentElement.classList.contains('pin-spacer'))).map((s) => ({ s, dark: (lum(getComputedStyle(s).backgroundColor) ?? bodyL) < 0.45 }));

  const pos = { x: innerWidth * 0.62, y: innerHeight * 0.5, tx: innerWidth * 0.62, ty: innerHeight * 0.5 };
  let last = 0, size = 0, sizeT = 0, mode = null;
  addEventListener('pointermove', (e) => { pos.tx = e.clientX; pos.ty = e.clientY; last = performance.now(); }, { passive: true });


  const setX = gsap.quickSetter(el, 'x', 'px'), setY = gsap.quickSetter(el, 'y', 'px'), setS = gsap.quickSetter(el, 'scale');
  gsap.ticker.add(() => {
    if (Y.busy && Y.busy()) { el.style.opacity = 0; return; }
    // the section that holds the middle of the screen owns the blob
    const mid = innerHeight / 2;
    let cur = null;
    for (const o of secs) { const r = o.s.getBoundingClientRect(); if (r.top <= mid && r.bottom >= mid) { cur = o; break; } }
    if (cur) {
      const r = cur.s.getBoundingClientRect();
      const inside = Math.min((mid - r.top) / innerHeight, (r.bottom - mid) / innerHeight); // distance from either edge, in screens
      sizeT = Math.max(0, Math.min(1, (inside - 0.08) / 0.22));
      const m = cur.dark ? 'lift' : 'dim';
      if (m !== mode) { mode = m; el.classList.toggle('dim', m === 'dim'); }
    } else sizeT = 0;
    size += (sizeT - size) * 0.12;
    const now = performance.now();
    if (now - last > 3500) { // idle: drift like the hero's sun
      const t = now / 1000; pos.tx = innerWidth * (0.5 + Math.cos(t * 0.35) * 0.3); pos.ty = innerHeight * (0.52 + Math.sin(t * 0.5) * 0.2);
    }
    pos.x += (pos.tx - pos.x) * 0.1; pos.y += (pos.ty - pos.y) * 0.1;
    setX(pos.x); setY(pos.y); setS(Math.max(0.001, size));
    el.style.opacity = size > 0.02 ? 1 : 0;
  });
})();
