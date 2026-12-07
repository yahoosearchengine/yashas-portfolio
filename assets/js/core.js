/* Shared behaviour: smooth scroll, cursor, header/footer, fan transitions, intro, reveals, lightbox */
(() => {
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const IMG = (k, small) => `assets/img/${k}${small ? '-s' : ''}.webp${/aerial$/.test(k) ? '?v=hd' : ''}`;
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const page = document.body.dataset.page;
  const ss = { get: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) {} }, del: (k) => { try { sessionStorage.removeItem(k); } catch (e) {} } };

  const POSTER = (p, small) => { const s = p.poster || 'assets/video/nuisance-poster.webp'; return small && p.poster ? s.replace('.webp', '-s.webp') : s; };
  window.Y = { $, $$, IMG, esc, RM, FINE, page, POSTER };
  // safety net: if a small thumbnail is missing, quietly fall back to the full-size image
  document.addEventListener('error', (e) => {
    const im = e.target;
    if (!(im instanceof HTMLImageElement) || im.dataset.fb) return;
    const src = im.currentSrc || im.src;
    if (/-s\.webp/.test(src)) { im.dataset.fb = 1; im.removeAttribute('srcset'); im.src = src.replace('-s.webp', '.webp'); }
  }, true);
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);

  /* ---------- header + footer ---------- */
  const head = document.createElement('header');
  head.className = 'site-head';
  head.innerHTML = `
    <a class="mark" href="index.html" data-link>Yashas Mehta<small>Architecture, Carleton</small></a>
    <nav aria-label="Main">
      <a href="index.html" data-link ${page === 'home' ? 'aria-current="page"' : ''}>Home</a>
      <a href="projects.html" data-link ${page === 'projects' || page === 'project' ? 'aria-current="page"' : ''}>Projects</a>
      <a href="art.html" data-link ${page === 'art' ? 'aria-current="page"' : ''}>Art</a>
      <a href="about.html" data-link ${page === 'about' ? 'aria-current="page"' : ''}>About</a>
    </nav>
    <div class="clock num" aria-hidden="true"><span>${esc(SITE.city)}</span> <b></b></div>`;
  document.body.prepend(head);
  // frosted pill behind the nav: separate from the header so the header's difference blend keeps working
  const glass = document.createElement('div');
  glass.className = 'head-glass'; glass.setAttribute('aria-hidden', 'true');
  document.body.prepend(glass);
  const fitGlass = () => { const r = $('nav', head).getBoundingClientRect(); glass.style.cssText = `left:${r.left - 16}px;top:${r.top - 8}px;width:${r.width + 32}px;height:${r.height + 16}px`; };
  fitGlass(); addEventListener('resize', fitGlass); document.fonts && document.fonts.ready.then(fitGlass);
  // the nav text is difference-blended, so the pill takes the tone of whatever is behind it to keep contrast
  const bgLum = (el) => {
    for (; el && el !== document.documentElement; el = el.parentElement) {
      const m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
      if (m && (m[3] === undefined || +m[3] > 0.5)) return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255;
      if (el.tagName === 'IMG' || el.tagName === 'CANVAS' || el.tagName === 'VIDEO') return 0.2;
    }
    return getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).slice(0, 3).reduce((a, v) => a + +v, 0) / 765;
  };
  let gq = 0;
  const glassOn = () => {
    glass.classList.toggle('is-on', scrollY > 30 || page === 'art' || page === 'projects');
    if (gq) return; gq = setTimeout(() => {
      gq = 0;
      const r = glass.getBoundingClientRect();
      const under = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height + 6).find((el) => !el.closest('.site-head, .head-glass, .cursor, .fan'));
      glass.classList.toggle('is-light', bgLum(under) > 0.55);
    }, 180);
  };
  glassOn(); addEventListener('scroll', glassOn, { passive: true });
  if (Y.lenis) Y.lenis.on('scroll', glassOn);
  const clock = $('.clock b', head);
  const tick = () => { clock.textContent = new Intl.DateTimeFormat('en-CA', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Toronto' }).format(new Date()); };
  tick(); setInterval(tick, 15000);

  if (page !== 'art') {
    const foot = document.createElement('footer');
    foot.className = 'foot';
    foot.innerHTML = `
      <p class="say">Studio, internship or collaboration. Write to me.</p>
      <a class="mail" href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a>
      <div class="row">
        <span>© ${new Date().getFullYear()} Yashas Mehta</span>
        <span>${esc(SITE.school)}</span>
        <span>${[SITE.instagram && `<a href="${esc(SITE.instagram)}" target="_blank" rel="noopener">Instagram</a>`, SITE.linkedin && `<a href="${esc(SITE.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>`].filter(Boolean).join(' / ') || 'Ottawa, Ontario'}</span>
        <span>Press <kbd>G</kbd> for the drafting grid</span>
      </div>`;
    document.body.append(foot);
  }
  /* ---------- first-visit guide ----------
     A small card that explains how a page works. Shown once per browser, gone as soon as the visitor
     does the thing it describes, presses Esc, or clicks "Got it". */
  const ICON = {
    scroll: '<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="5"/><path d="M12 7v3"/></svg>',
    drag: '<svg viewBox="0 0 24 24"><path d="M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3"/></svg>',
    click: '<svg viewBox="0 0 24 24"><path d="M8 4l10 8-5 1 3 6-2 1-3-6-3 4z"/></svg>',
    list: '<svg viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
    views: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="7" height="7"/><rect x="14" y="4" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>',
  };
  const ls = { get: (k) => { try { return localStorage.getItem(k); } catch (e) { return '1'; } }, set: (k) => { try { localStorage.setItem(k, '1'); } catch (e) {} } };
  Y.coach = ({ key, title, steps, action, delay = 0.6 }) => {
    if (ls.get('guide:' + key)) return { hide() {} };
    const el = document.createElement('div');
    el.className = 'coach'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', title);
    el.innerHTML = `<p class="c-t">${esc(title)}</p><ul>${steps.map(([i, t]) => `<li>${ICON[i] || ''}<span>${esc(t)}</span></li>`).join('')}</ul>
      <div class="c-a">${action ? `<button type="button" class="c-x2">${esc(action.label)}</button>` : ''}<button type="button" class="c-ok">Got it</button></div>`;
    let gone = false, shown = false;
    const hide = () => {
      if (gone) return; gone = true; ls.set('guide:' + key);
      if (!shown) { el.remove(); return; }
      gsap.to(el, { opacity: 0, y: 14, duration: 0.35, ease: 'power2.in', onComplete: () => el.remove() });
    };
    $('.c-ok', el).addEventListener('click', hide);
    if (action) $('.c-x2', el).addEventListener('click', () => { hide(); action.run(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
    Y.ready((d) => setTimeout(() => {
      if (gone) return;
      document.body.append(el); shown = true;
      gsap.fromTo(el, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.6, ease: 'expo.out' });
    }, (d + delay) * 1000));
    return { hide };
  };

  const grain = document.createElement('div'); grain.className = 'grain'; document.body.append(grain);
  const grid = document.createElement('div'); grid.className = 'grid-overlay'; document.body.append(grid);
  window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'g' && !/input|textarea/i.test(e.target.tagName) && !e.metaKey && !e.ctrlKey) document.body.classList.toggle('show-grid');
  });

  /* ---------- smooth scroll ---------- */
  gsap.registerPlugin(ScrollTrigger);
  let lenis = null;
  if (!RM && page !== 'art') {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    // anchor links
    $$('a[href^="#"], a[href^="index.html#"]').forEach((a) => a.addEventListener('click', (e) => {
      const id = a.getAttribute('href').split('#')[1];
      const t = id && document.getElementById(id);
      if (t && page === 'home') { e.preventDefault(); lenis.scrollTo(t, { offset: -10, duration: 1.6 }); }
    }));
  }
  Y.lenis = lenis;

  /* ---------- cursor ---------- */
  if (FINE) {
    document.body.classList.add('has-cursor');
    const c = document.createElement('div');
    c.className = 'cursor';
    c.innerHTML = '<i class="x"></i><i class="y"></i><span class="tag num"></span><span class="label"></span>';
    document.body.append(c);
    const tag = $('.tag', c), label = $('.label', c);
    const xTo = gsap.quickTo(c, 'x', { duration: 0.18, ease: 'power3' });
    const yTo = gsap.quickTo(c, 'y', { duration: 0.18, ease: 'power3' });
    const pad = (n) => String(Math.round(n)).padStart(4, '0');
    let shown = false;
    window.addEventListener('pointermove', (e) => {
      if (!shown) { shown = true; gsap.set(c, { x: e.clientX, y: e.clientY }); gsap.to(c, { opacity: 1, duration: .3 }); }
      xTo(e.clientX); yTo(e.clientY);
      tag.textContent = `${pad(e.clientX)}, ${pad(e.clientY)}`;
      const t = e.target.closest('[data-cursor]');
      if (t) { label.textContent = t.dataset.cursor; c.classList.add('is-label'); } else c.classList.remove('is-label');
    }, { passive: true });
    document.addEventListener('pointerleave', () => gsap.to(c, { opacity: 0, duration: .2 }));
    document.addEventListener('pointerenter', () => gsap.to(c, { opacity: 1, duration: .2 }));
  }

  /* ---------- the fan (Safewing roof) ----------
     One canvas: nine graphite blades, each shadowing the next, sweep across,
     the destination's name rises in the middle, then the fan folds away. */
  const fan = document.createElement('div');
  fan.className = 'fan';
  fan.setAttribute('aria-hidden', 'true');
  fan.innerHTML = '<canvas></canvas><div class="fan-label"><span class="fl-k"></span><span class="fl-t"><span></span></span><i class="fl-bar"><b></b></i></div>';
  document.body.append(fan);
  const fc = $('canvas', fan), fx = fc.getContext('2d', { alpha: true });
  const flK = $('.fl-k', fan), flT = $('.fl-t > span', fan), flBar = $('.fl-bar b', fan), flWrap = $('.fan-label', fan);
  const N = 9, STEP = 180 / N;
  const rot = new Array(N).fill(0);
  const starts = [], ends = [];
  for (let i = 0; i < N; i++) { const a0 = 180 + i * STEP, a1 = a0 + STEP; starts.push(-(a1 - 180) - 4); ends.push(360 - a0 + 4); }
  const sheen = { v: 0, a: 0 };
  let FW = 0, FH = 0, DPR = 1, fanState = 'open', drawing = false;
  function sizeFan() {
    DPR = Math.min(devicePixelRatio || 1, 1.5);
    FW = innerWidth; FH = innerHeight;
    fc.width = Math.round(FW * DPR); fc.height = Math.round(FH * DPR);
    fc.style.width = `${FW}px`; fc.style.height = `${FH}px`;
    drawFan();
  }
  function drawFan() {
    fx.setTransform(DPR, 0, 0, DPR, 0, 0);
    fx.clearRect(0, 0, FW, FH);
    const px = FW / 2, py = FH + 2, R = Math.hypot(FW / 2, FH) * 1.25;
    const fill = fx.createLinearGradient(0, py - R * 0.8, 0, py);
    fill.addColorStop(0, '#1d1f24'); fill.addColorStop(1, '#0f1012');
    const fill2 = fx.createLinearGradient(0, py - R * 0.8, 0, py);
    fill2.addColorStop(0, '#22252b'); fill2.addColorStop(1, '#121316');
    const edges = [];
    for (let i = 0; i < N; i++) {
      const mid = ((180 + (i + 0.5) * STEP + rot[i]) % 360 + 360) % 360;
      if (mid < 168 && mid > 12) continue;
      const a0 = (180 + i * STEP + rot[i]) * Math.PI / 180, a1 = (180 + (i + 1) * STEP + 0.6 + rot[i]) * Math.PI / 180;
      const A = [px + R * Math.cos(a0), py + R * Math.sin(a0)], B = [px + R * Math.cos(a1), py + R * Math.sin(a1)];
      fx.beginPath(); fx.moveTo(px, py); fx.lineTo(A[0], A[1]); fx.lineTo(B[0], B[1]); fx.closePath();
      fx.fillStyle = i % 2 ? fill : fill2; fx.fill();
      // the next blade's shadow falls on this one, and a fine lit edge where this blade sits on the last
      if (fx.createConicGradient) {
        const sg = fx.createConicGradient(a0, px, py);
        const s = STEP / 360;
        sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(s * 0.55, 'rgba(0,0,0,0)'); sg.addColorStop(s, 'rgba(0,0,0,.38)'); sg.addColorStop(Math.min(1, s + 0.004), 'rgba(0,0,0,0)');
        fx.fillStyle = sg; fx.fill();
      }
      fx.beginPath(); fx.moveTo(px, py); fx.lineTo(A[0], A[1]);
      fx.strokeStyle = 'rgba(228,229,224,.13)'; fx.lineWidth = 1; fx.stroke();
      edges.push([A, B]);
    }
    if (sheen.v > 0.001 && edges.length) {
      // a single soft band of light rides across the blades as they move, like light catching folded metal
      const x = -FW * 0.4 + sheen.v * FW * 1.8;
      const g = fx.createLinearGradient(x - FW * 0.35, 0, x + FW * 0.35, FH * 0.3);
      g.addColorStop(0, 'rgba(228,229,224,0)'); g.addColorStop(0.5, `rgba(228,229,224,${0.07 * sheen.a})`); g.addColorStop(1, 'rgba(228,229,224,0)');
      fx.save(); fx.beginPath();
      for (const E of edges) { fx.moveTo(px, py); fx.lineTo(E[0][0], E[0][1]); fx.lineTo(E[1][0], E[1][1]); fx.closePath(); }
      fx.clip(); fx.fillStyle = g; fx.fillRect(0, 0, FW, FH); fx.restore();
    }
  }
  const startDraw = () => { if (!drawing) { drawing = true; gsap.ticker.add(drawFan); } };
  const stopDraw = () => { drawing = false; gsap.ticker.remove(drawFan); drawFan(); };
  const coveredNow = document.documentElement.classList.contains('is-covered');
  for (let i = 0; i < N; i++) rot[i] = coveredNow ? 0 : ends[i];
  sheen.a = 0;
  sizeFan();
  addEventListener('resize', sizeFan);

  const setLabelEarly = () => { const lab = ss.get('fanLabel'); if (coveredNow && lab) { flK.textContent = 'Opening'; flT.textContent = lab; gsap.set(flWrap, { autoAlpha: 1 }); gsap.set(flBar, { scaleX: 0.6 }); } };
  setLabelEarly();
  if (coveredNow) requestAnimationFrame(() => document.documentElement.removeAttribute('data-fan-label'));

  const setLabel = (k, t) => { flK.textContent = k || ''; flT.textContent = t || ''; };
  function fanSetCovered() {
    fanState = 'covered'; fan.classList.add('is-active'); rot.fill(0); drawFan();
    const lab = ss.get('fanLabel');
    if (lab) { setLabel('Opening', lab); gsap.set(flWrap, { autoAlpha: 1 }); gsap.set(flT, { yPercent: 0 }); gsap.set(flBar, { scaleX: 0.6 }); }
  }
  function fanOpen(delay = 0) {
    fanState = 'opening';
    document.documentElement.classList.add('is-opening');
    const tl = gsap.timeline({ delay, onStart: startDraw, onComplete: () => {
      stopDraw(); fanState = 'open'; fan.classList.remove('is-active'); document.documentElement.classList.remove('is-busy', 'is-opening');
      gsap.set(flWrap, { autoAlpha: 0 }); ss.del('fanLabel');
    } });
    // finish the loading line, slide the name out, then fold the blades back with a pass of light across them
    tl.to(flBar, { scaleX: 1, duration: 0.08, ease: 'power2.out' }, 0)
      .to(flT, { yPercent: -105, duration: 0.2, ease: 'power3.in' }, 0)
      .to([flK, flBar.parentNode], { autoAlpha: 0, duration: 0.08 }, 0.02)
      .fromTo(sheen, { v: 0, a: 1 }, { v: 1, duration: 0.45, ease: 'power2.inOut' }, 0.06)
      .to(sheen, { a: 0, duration: 0.12 }, 0.38);
    for (let i = N - 1; i >= 0; i--) {
      const p = { v: rot[i] };
      tl.to(p, { v: ends[i], duration: 0.45, ease: 'power4.inOut', onUpdate: () => { rot[i] = p.v; } }, 0.06 + (N - 1 - i) * 0.01);
    }
    return tl;
  }
  function fanCover(label) {
    fanState = 'covering'; fan.classList.add('is-active');
    document.documentElement.classList.add('is-busy');
    for (let i = 0; i < N; i++) rot[i] = starts[i];
    setLabel('Opening', label);
    gsap.set(flWrap, { autoAlpha: 1 }); gsap.set([flK, flBar.parentNode], { autoAlpha: 0 }); gsap.set(flT, { yPercent: 110 }); gsap.set(flBar, { scaleX: 0 });
    startDraw();
    const tl = gsap.timeline({ onComplete: () => { stopDraw(); fanState = 'covered'; } });
    tl.fromTo(sheen, { v: 1, a: 1 }, { v: 0, duration: 0.36, ease: 'power2.inOut' }, 0).to(sheen, { a: 0, duration: 0.1 }, 0.26);
    for (let i = 0; i < N; i++) {
      const p = { v: rot[i] };
      tl.to(p, { v: 0, duration: 0.32, ease: 'power3.inOut', onUpdate: () => { rot[i] = p.v; } }, i * 0.008);
    }
    // the name rises as the last blade lands; the page swaps as soon as it is readable
    tl.to(flT, { yPercent: 0, duration: 0.2, ease: 'expo.out' }, 0.24)
      .to([flK, flBar.parentNode], { autoAlpha: 1, duration: 0.1 }, 0.26)
      .to(flBar, { scaleX: 0.6, duration: 0.14, ease: 'power2.out' }, 0.26);
    return tl;
  }
  Y.fan = { open: fanOpen, cover: fanCover, setCovered: fanSetCovered };
  Y.busy = () => document.documentElement.classList.contains('is-busy');
  Y.opening = () => document.documentElement.classList.contains('is-opening');

  // what to call the page we're going to
  const destLabel = (url, a) => {
    const file = url.pathname.split('/').pop() || 'index.html';
    if (file === 'project.html') { const p = window.PROJECTS && PROJECTS.find((x) => `#${x.slug}` === url.hash); return p ? p.title : 'Project'; }
    return { 'index.html': 'Yashas Mehta', 'projects.html': 'Projects', 'art.html': 'Art', 'about.html': 'About' }[file] || (a.textContent || '').trim();
  };

  /* page transitions */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (a.target === '_blank' || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/\.html$|\/$/.test(url.pathname)) return;
    if (url.pathname === location.pathname && url.search === location.search) {
      // another project on the project page: same file, different #slug
      if (page === 'project' && url.hash && url.hash !== location.hash) {
        e.preventDefault();
        if (RM) { location.href = url.href; return; }
        ss.set('fan', '1'); ss.set('fanLabel', destLabel(url, a));
        fanCover(destLabel(url, a)).then(() => { location.href = url.href; });
      }
      return;
    }
    e.preventDefault();
    if (RM) { location.href = url.href; return; }
    ss.set('fan', '1'); ss.set('fanLabel', destLabel(url, a));
    fanCover(destLabel(url, a)).then(() => { location.href = url.href; });
  });
  addEventListener('pageshow', (e) => { if (e.persisted) { fan.classList.remove('is-active'); for (let i = 0; i < N; i++) rot[i] = ends[i]; sheen.a = 0; drawFan(); gsap.set(flWrap, { autoAlpha: 0 }); fanState = 'open'; document.documentElement.classList.remove('is-busy', 'is-opening'); } });

  /* ---------- split text ---------- */
  Y.splitLines = (el) => {
    // wraps each .line's text in a span for clip reveals
    $$('.line', el).forEach((l) => { if (!l.firstElementChild) l.innerHTML = `<span>${l.innerHTML}</span>`; });
    return $$('.line > span', el);
  };

  /* ---------- image reveals (plotter wipe) ---------- */
  Y.reveals = (root = document, opts = {}) => {
    $$('.media-reveal', root).forEach((m) => {
      if (m.dataset.rv) return; m.dataset.rv = 1;
      const img = m.querySelector('img, video');
      if (RM) return;
      // direction and delay can be set per image (pairs open outward, grids ripple in)
      const from = { up: 'inset(100% 0 0 0)', down: 'inset(0 0 100% 0)', left: 'inset(0 100% 0 0)', right: 'inset(0 0 0 100%)' }[m.dataset.dir || 'down'];
      gsap.set(m, { clipPath: from });
      if (opts.scrub) {
        // tied to the scroll: the image opens as it travels up the screen and closes again on the way back
        const lag = +(m.dataset.delay || 0) * 60; // stagger expressed as scroll distance
        gsap.timeline({ scrollTrigger: { trigger: m, start: `top+=${lag} 96%`, end: `top+=${lag} 52%`, scrub: 0.6 } })
          .to(m, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.out', duration: 1 })
          .fromTo(img, { scale: 1.2 }, { scale: 1, ease: 'power2.out', duration: 1 }, 0);
        return;
      }
      gsap.timeline({ scrollTrigger: { trigger: m, start: 'top 88%', once: true }, delay: +(m.dataset.delay || 0) })
        .to(m, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'power4.inOut' })
        .from(img, { scale: 1.18, duration: 1.6, ease: 'power3.out', clearProps: m.closest('.b-full') ? '' : 'transform' }, 0);
    });
  };

  /* ---------- lightbox (pan + zoom) ---------- */
  const lb = document.createElement('div');
  lb.className = 'lightbox'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Image viewer');
  lb.innerHTML = '<div class="bar"><span class="cap"></span><button class="close" type="button">Close (Esc)</button></div><div class="viewport" data-cursor="Drag"><img alt=""></div>';
  document.body.append(lb);
  const vp = $('.viewport', lb), lbImg = $('img', lb);
  let s = 1, tx = 0, ty = 0, base = 1, lastFocus = null;
  const apply = () => { lbImg.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`; };
  function fit() {
    const w = lbImg.naturalWidth, h = lbImg.naturalHeight;
    base = Math.min((innerWidth * 0.92) / w, (innerHeight * 0.86) / h);
    s = base; tx = -w * s / 2; ty = -h * s / 2; apply();
  }
  Y.openLightbox = (src, cap) => {
    lastFocus = document.activeElement;
    lbImg.onload = fit; lbImg.src = src; $('.cap', lb).textContent = cap || '';
    lb.classList.add('open'); lenis && lenis.stop(); $('.close', lb).focus();
    if (lbImg.complete && lbImg.naturalWidth) fit();
  };
  const closeLb = () => { lb.classList.remove('open'); lenis && lenis.start(); lastFocus && lastFocus.focus(); };
  $('.close', lb).addEventListener('click', closeLb);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && lb.classList.contains('open')) closeLb(); });
  vp.addEventListener('wheel', (e) => {
    e.preventDefault();
    const r = vp.getBoundingClientRect();
    const mx = e.clientX - r.width / 2, my = e.clientY - r.height / 2;
    const ns = Math.min(Math.max(s * Math.exp(-e.deltaY * 0.0015), base * 0.6), base * 8);
    tx = mx - (mx - tx) * (ns / s); ty = my - (my - ty) * (ns / s); s = ns; apply();
  }, { passive: false });
  let drag = null; const pts = new Map(); let pinch = null;
  vp.addEventListener('pointerdown', (e) => { vp.setPointerCapture(e.pointerId); pts.set(e.pointerId, e); drag = { x: e.clientX - tx, y: e.clientY - ty }; vp.classList.add('dragging'); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), s }; } });
  vp.addEventListener('pointermove', (e) => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e);
    if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()]; const d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); const ns = Math.min(Math.max(pinch.s * d / pinch.d, base * 0.6), base * 8); tx *= ns / s; ty *= ns / s; s = ns; apply(); return; }
    if (drag) { tx = e.clientX - drag.x; ty = e.clientY - drag.y; apply(); }
  });
  const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) { drag = null; vp.classList.remove('dragging'); } };
  vp.addEventListener('pointerup', up); vp.addEventListener('pointercancel', up);
  vp.addEventListener('dblclick', fit);

  /* ---------- boot ---------- */
  let introQ = null; // callbacks waiting for the opening sequence to hand over
  Y.ready = (fn) => {
    const html = document.documentElement;
    if (introQ) { introQ.push(fn); return; }
    if (html.classList.contains('is-intro') && page === 'home') {
      introQ = [fn];
      Y.runIntro((d) => { const q = introQ; introQ = null; q.forEach((f) => f && f(d)); });
    } else if (html.classList.contains('is-covered')) {
      fanSetCovered();
      html.classList.remove('is-covered');
      ss.del('fan');
      // decode the images the visitor sees first while the fan is still closed
      const keys = [...document.querySelectorAll('.hero .stack img, .p-hero img, .fan-blades img[loading="eager"], .ab-hero img')].slice(0, 4);
      const wait = Promise.race([
        Promise.all([...keys.map((k) => (k.decode ? k.decode().catch(() => {}) : null)), document.fonts ? document.fonts.ready : null]),
        new Promise((r) => setTimeout(r, 350)),
      ]);
      wait.then(() => requestAnimationFrame(() => { fn && fn(0.2); fanOpen(0); }));
    } else {
      fn && fn(0);
    }
  };

  /* intro lives in intro.js */
})();
