(() => {
  const { $, $$, IMG, esc, RM } = Y;
  const slug = decodeURIComponent(location.hash.slice(1)) || new URLSearchParams(location.search).get('p') || PROJECTS[0].slug;
  const i = Math.max(0, PROJECTS.findIndex((p) => p.slug === slug));
  const P = PROJECTS[i];
  const next = PROJECTS[(i + 1) % PROJECTS.length];
  const prev = PROJECTS[(i - 1 + PROJECTS.length) % PROJECTS.length];
  document.title = `${P.title} — Yashas Mehta`;
  // going project to project only changes the hash: jump to the top first so the reload doesn't keep the old scroll position
  addEventListener('hashchange', () => { if (Y.lenis) Y.lenis.scrollTo(0, { immediate: true, force: true }); scrollTo(0, 0); location.reload(); });
  const meta = (k) => window.META && META[k];
  let fig = 0;
  const n = () => `Fig. ${String(++fig).padStart(2, '0')}`;
  const img = (k, cls = '', sizes = '100vw') =>
    `<img src="${IMG(k)}" srcset="${IMG(k, true)} 900w, ${IMG(k)} 2000w" sizes="${sizes}" alt="" loading="lazy" decoding="async" ${cls}>`;
  const heroMedia = P.video
    ? `<video src="${P.video}" poster="${Y.POSTER(P)}" muted loop playsinline autoplay></video>`
    : `<img src="${IMG(P.hero)}" alt="${esc(P.title)}" fetchpriority="high">`;

  const tb = [
    ['Sheet', P.sheet, 'sheetno'], ['Course', P.course], ['Term', P.term],
    ['Site', P.site], ['Scale', P.scale], ['Team', P.team],
  ].filter((r) => r[1]);

  const block = (b) => {
    switch (b.type) {
      case 'text':
        return `<section class="block b-text"><h3>${esc(b.title)}</h3><p>${esc(b.body)}</p></section>`;
      case 'full':
        return `<figure class="block b-full"><button class="media-reveal zoomable" type="button" data-src="${IMG(b.img)}" data-cap="${esc(b.caption)}" data-cursor="Zoom" style="display:block;width:100%">${img(b.img)}</button><figcaption><span class="n">${n()}</span>${esc(b.caption)}</figcaption></figure>`;
      case 'pair':
        return `<figure class="block"><div class="b-pair">${b.imgs.map((k) => `<button class="media-reveal zoomable" type="button" data-src="${IMG(k)}" data-cap="${esc(b.caption)}" data-cursor="Zoom">${img(k, '', '(max-width:700px) 100vw, 50vw')}</button>`).join('')}</div><figcaption><span class="n">${n()}</span>${esc(b.caption)}</figcaption></figure>`;
      case 'grid':
        return `<figure class="block"><div class="b-grid">${b.imgs.map((k) => `<button class="media-reveal zoomable" type="button" data-src="${IMG(k)}" data-cap="${esc(b.caption)}" data-cursor="Zoom">${img(k, '', '(max-width:700px) 100vw, 50vw')}</button>`).join('')}</div><figcaption><span class="n">${n()}</span>${esc(b.caption)}</figcaption></figure>`;
      case 'time':
        return `<section class="block b-time" data-views='${esc(JSON.stringify(b.views))}'>
          ${b.views.length > 1 ? `<div class="views" role="group" aria-label="Camera">${b.views.map((v, j) => `<button type="button" aria-pressed="${j === 0}" data-v="${j}">${esc(v.label)}</button>`).join('')}</div>` : ''}
          <div class="screen"><img class="night" alt=""><img class="dusk" alt=""><img class="day" alt=""></div>
          <div class="dial"><span class="hint">06:00</span><div class="track"><div class="ticks" aria-hidden="true">${'<i></i>'.repeat(18)}</div><div class="knob" data-time="12:00"></div><input type="range" min="6" max="23" step="0.05" value="12" aria-label="Time of day"></div><span class="hint">23:00</span></div>
          <p class="cap"><span class="n">${n()}</span>${esc(b.caption)}</p></section>`;
      case 'compare':
        return `<figure class="block b-compare"><div class="frame" data-cursor="Drag">
          <img src="${IMG(b.b)}" alt="${esc(b.labelB)}">${b.fitA
            ? `<div class="top fit"><img src="${IMG(b.a)}" alt="${esc(b.labelA)}" style="left:${b.fitA.left}%;top:${b.fitA.top}%;width:${b.fitA.size}%;height:${b.fitA.size}%;${b.fitA.flip ? 'transform:scaleX(-1)' : ''}"></div>`
            : `<img class="top" src="${IMG(b.a)}" alt="${esc(b.labelA)}" style="background:#fff;object-fit:contain">`}
          <div class="bar"></div><span class="lab a">${esc(b.labelA)}</span><span class="lab b">${esc(b.labelB)}</span>
          <input type="range" min="0" max="100" value="50" aria-label="Compare drawing and model"></div>
          <figcaption><span class="n">${n()}</span>${esc(b.caption)}</figcaption></figure>`;
      case 'sequence':
        return `<section class="block b-sequence"><div class="pin">
          <div class="stage">${b.frames.map((k, j) => `<img src="${IMG(k)}" alt="" class="${j ? '' : 'on'}" decoding="async">`).join('')}</div>
          <div class="read"><div class="count num"><span>01</span>/${String(b.frames.length).padStart(2, '0')}</div><p>${esc(b.caption)}</p><div class="bar"><i></i></div></div>
        </div></section>`;
      case 'boards':
        return `<section class="block b-boards"><div class="rail" data-cursor="Drag">${b.imgs.map((k) => `<button type="button" class="zoomable" data-src="${IMG(k)}" data-cap="${esc(P.title)}"><img src="${IMG(k, true)}" alt="Presentation board" loading="lazy" decoding="async"></button>`).join('')}</div><p class="cap"><span class="n">${n()}</span>${esc(b.caption)}</p></section>`;
      case 'film':
        return `<figure class="block b-video b-film"><video data-hls="${esc(b.hls || '')}" data-mp4="${esc(b.src)}" poster="${esc(b.poster)}" controls playsinline preload="none"></video><figcaption><span class="n">${n()}</span>${esc(b.caption)}</figcaption></figure>`;
      case 'video':
        return `<figure class="block b-video"><video src="${esc(b.src)}" poster="${esc(b.poster)}" controls muted loop playsinline preload="metadata"></video><figcaption><span class="n">${n()}</span>${esc(b.caption)}</figcaption></figure>`;
      default: return '';
    }
  };

  const titleLines = P.title.length > 14 ? P.title.split(' ').reduce((acc, w) => {
    const last = acc[acc.length - 1];
    if (last && (last + ' ' + w).length <= 14) acc[acc.length - 1] = last + ' ' + w; else acc.push(w);
    return acc;
  }, []) : [P.title];

  $('#project').innerHTML = `
    <section class="p-hero">
      <div class="bg">${heroMedia}</div><div class="shade"></div>
      <h1>${titleLines.map((l) => `<span class="line">${esc(l)}</span>`).join('')}</h1>
      <p class="short">${esc(P.short)}</p>
      <a class="back" href="projects.html" data-link>All projects</a>
    </section>
    <dl class="titleblock">${tb.map(([k, v, c]) => `<div class="${c || ''}"><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <section class="p-intro">
      <div class="tools"><b>Made with</b>${esc(P.tools)}${P.status ? `<br><br><b>Status</b>${esc(P.status)}` : ''}</div>
      <div class="body">${P.intro.map((t) => `<p>${esc(t)}</p>`).join('')}</div>
    </section>
    <div class="blocks">${P.blocks.map(block).join('')}</div>
    <a class="next" href="project.html#${next.slug}" data-link data-cursor="Next">
      <span class="k">Next sheet, ${esc(next.sheet)}</span>
      <span class="t">${esc(next.title)}</span>
      <img src="${next.cover.startsWith('video:') ? Y.POSTER(next, true) : IMG(next.cover, true)}" alt="" loading="lazy">
    </a>
    <nav class="pbar" aria-label="Project navigation">
      <a href="projects.html" data-link class="pb-all"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M13 7H1M6 2L1 7l5 5"/></svg>All projects</a>
      <span class="pb-pos num">${String(i + 1).padStart(2, '0')} / ${String(PROJECTS.length).padStart(2, '0')}</span>
      <a href="project.html#${prev.slug}" data-link class="pb-arrow" aria-label="Previous project: ${esc(prev.title)}" title="${esc(prev.title)}"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M13 7H1M6 2L1 7l5 5"/></svg></a>
      <a href="project.html#${next.slug}" data-link class="pb-arrow" aria-label="Next project: ${esc(next.title)}" title="${esc(next.title)}"><svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1 7h12M8 2l5 5-5 5"/></svg></a>
    </nav>`;

  /* zoomable images */
  $$('.zoomable').forEach((b) => b.addEventListener('click', () => { if (!b.closest('.rail.moved')) Y.openLightbox(b.dataset.src, b.dataset.cap); }));

  /* time-of-day viewer */
  $$('.b-time').forEach((el) => {
    const views = JSON.parse(el.dataset.views);
    const [night, dusk, day] = ['night', 'dusk', 'day'].map((c) => $(`.screen .${c}`, el));
    const range = $('input', el), knob = $('.knob', el);
    let t = 12, v = 0;
    const clamp = (x) => Math.max(0, Math.min(1, x));
    const fmt = (x) => `${String(Math.floor(x)).padStart(2, '0')}:${String(Math.round((x % 1) * 60) % 60).padStart(2, '0')}`;
    const load = (j) => { v = j; night.src = IMG(views[j].night); dusk.src = IMG(views[j].dusk); day.src = IMG(views[j].day); night.alt = views[j].label; };
    const set = (x) => { t = x; day.style.opacity = clamp((18 - t) / 2.5); dusk.style.opacity = 1 - clamp((t - 19.6) / 1.8); knob.style.left = `${(t - 6) / 17 * 100}%`; knob.dataset.time = fmt(t); range.setAttribute('aria-valuetext', fmt(t)); };
    load(0); set(12);
    range.addEventListener('input', () => set(parseFloat(range.value)));
    $$('.views button', el).forEach((b) => b.addEventListener('click', () => {
      $$('.views button', el).forEach((x) => x.setAttribute('aria-pressed', x === b));
      gsap.to($('.screen', el), { opacity: 0, duration: 0.25, onComplete: () => { load(+b.dataset.v); gsap.to($('.screen', el), { opacity: 1, duration: 0.4 }); } });
    }));
    // preload all views
    // preload the other cameras only once this viewer is close to the screen
    const io = new IntersectionObserver((en) => { if (!en[0].isIntersecting) return; io.disconnect();
      views.forEach((vw) => ['day', 'dusk', 'night'].forEach((k) => { const im = new Image(); im.decoding = 'async'; im.src = IMG(vw[k]); })); }, { rootMargin: '600px' });
    io.observe(el);
    if (!RM) ScrollTrigger.create({ trigger: el, start: 'top 60%', once: true, onEnter: () => {
      const o = { t: 12 }; gsap.to(o, { t: 21.5, duration: 3, ease: 'power2.inOut', onUpdate: () => { set(o.t); range.value = o.t; } });
    } });
  });

  /* compare */
  $$('.b-compare .frame').forEach((f) => {
    const r = $('input', f);
    const set = (v) => f.style.setProperty('--split', `${v}%`);
    r.addEventListener('input', () => set(r.value));
    f.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const b = f.getBoundingClientRect(); const v = ((e.clientX - b.left) / b.width) * 100; r.value = v; set(v); });
  });

  /* scroll sequence */
  $$('.b-sequence').forEach((el) => {
    const frames = $$('.stage img', el), count = $('.count span', el), bar = $('.bar i', el);
    let cur = 0;
    ScrollTrigger.create({ trigger: el, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: (s) => {
      const k = Math.min(frames.length - 1, Math.floor(s.progress * frames.length));
      bar.style.width = `${s.progress * 100}%`;
      if (k !== cur) { frames[cur].classList.remove('on'); frames[k].classList.add('on'); cur = k; count.textContent = String(k + 1).padStart(2, '0'); }
    } });
  });

  /* boards rail: drag to scroll */
  $$('.b-boards .rail').forEach((rail) => {
    let down = null;
    rail.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') return; down = { x: e.clientX, s: rail.scrollLeft }; rail.classList.remove('moved'); });
    addEventListener('pointermove', (e) => { if (!down) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 5) { rail.classList.add('dragging', 'moved'); } rail.scrollLeft = down.s - dx; });
    addEventListener('pointerup', () => { if (!down) return; down = null; rail.classList.remove('dragging'); setTimeout(() => rail.classList.remove('moved'), 50); });
  });

  /* ---------- scroll choreography (one-shot, transform and opacity only, so it stays smooth) ---------- */
  // pairs open outward from the gutter, grids ripple in, each with a short stagger
  $$('.b-pair').forEach((g) => $$('.media-reveal', g).forEach((m, j) => { m.dataset.dir = j ? 'right' : 'left'; m.dataset.delay = j * 0.12; }));
  $$('.b-grid').forEach((g) => $$('.media-reveal', g).forEach((m, j) => { m.dataset.dir = j % 2 ? 'up' : 'down'; m.dataset.delay = j * 0.09; }));
  Y.reveals(document, { scrub: true });
  if (!RM) {
    // every piece is tied to the scroll (scrub): it moves forward as you scroll down and rewinds as you scroll up.
    // Only transform, opacity and clip are animated, and the scrub is smoothed, so the page stays fluid.
    const sc = (trigger, start = 'top 95%', end = 'top 60%') => ({ trigger, start, end, scrub: 0.6 });
    // title block: rows drop in one after another
    gsap.fromTo('.titleblock > div', { opacity: 0, y: 24 }, { opacity: 1, y: 0, stagger: 0.12, ease: 'power2.out', scrollTrigger: sc('.titleblock', 'top 98%', 'top 70%') });
    // intro and text blocks: paragraphs lift in
    $$('.p-intro .tools, .p-intro .body p, .b-text p').forEach((el) =>
      gsap.fromTo(el, { opacity: 0, y: 40 }, { opacity: 1, y: 0, ease: 'power2.out', scrollTrigger: sc(el, 'top 96%', 'top 68%') }));
    // captions: the figure number slides in, then the text
    $$('.blocks figcaption, .blocks .cap').forEach((c) => {
      const num = c.querySelector('.n');
      const tl = gsap.timeline({ scrollTrigger: sc(c, 'top 99%', 'top 82%') });
      if (num) tl.fromTo(num, { xPercent: -60, opacity: 0 }, { xPercent: 0, opacity: 1, ease: 'power2.out' });
      tl.fromTo(c, { opacity: 0, y: 14 }, { opacity: 1, y: 0, ease: 'power2.out' }, num ? 0.15 : 0);
    });
    // full-width images drift against the scroll
    $$('.b-full .media-reveal img').forEach((im) => {
      gsap.set(im, { willChange: 'transform' });
      gsap.fromTo(im, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: im.closest('.b-full'), start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
    });
    // pairs: the two images drift apart slightly as they pass
    $$('.b-pair').forEach((g) => { const [l, r] = $$('.media-reveal', g);
      if (l && r) gsap.fromTo([l, r], { y: (j) => (j ? 60 : 0) }, { y: (j) => (j ? -30 : 0), ease: 'none', scrollTrigger: { trigger: g, start: 'top bottom', end: 'bottom top', scrub: 0.6 } }); });
    // boards slide in from the right with the scroll
    if ($$('.b-boards .rail > *').length) gsap.fromTo('.b-boards .rail > *', { x: 200, opacity: 0 }, { x: 0, opacity: 1, stagger: 0.1, ease: 'power2.out', scrollTrigger: sc('.b-boards', 'top 95%', 'top 45%') });
    // time viewer and compare slider rise into place
    $$('.b-time, .b-compare').forEach((el) => gsap.fromTo(el, { opacity: 0, y: 70, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, ease: 'power2.out', scrollTrigger: sc(el, 'top 100%', 'top 55%') }));
    // next project: its image eases in under the title
    const nx = $('.next');
    if (nx) gsap.fromTo($('img', nx), { scale: 1.2, opacity: 0 }, { scale: 1, opacity: 1, ease: 'power2.out', scrollTrigger: sc(nx, 'top 100%', 'top 45%') });
  }

  /* full films stream in full HD over HLS: natively in Safari, through hls.js elsewhere, MP4 as the fallback */
  $$('.b-film video').forEach((v) => {
    const hls = v.dataset.hls, mp4 = v.dataset.mp4;
    const useMp4 = () => { if (v.getAttribute('src') !== mp4) { v.src = mp4; if (want) v.play().catch(() => {}); } };
    let started = false, want = false;
    if (!hls) { v.src = mp4; return; }
    const start = () => {
      if (started) return; started = true;
      const s = document.createElement('script'); s.src = 'assets/vendor/hls.light.min.js';
      s.onload = () => {
        if (window.Hls && Hls.isSupported()) {
          const h = new Hls({ startLevel: -1 });
          h.on(Hls.Events.ERROR, (_, data) => { if (data.fatal) { h.destroy(); useMp4(); } });
          h.on(Hls.Events.MANIFEST_PARSED, () => { if (want) v.play().catch(() => {}); });
          h.loadSource(hls); h.attachMedia(v);
        } else if (v.canPlayType('application/vnd.apple.mpegurl')) {
          v.addEventListener('error', useMp4, { once: true });
          v.src = hls; if (want) v.play().catch(() => {});
        } else useMp4();
      };
      s.onerror = () => { v.canPlayType('application/vnd.apple.mpegurl') ? (v.src = hls) : useMp4(); };
      document.head.append(s);
    };
    v.addEventListener('play', () => { want = true; start(); }, { once: true });
    v.addEventListener('pointerdown', () => { want = true; start(); }, { once: true });
    const io = new IntersectionObserver((es) => { if (es[0].isIntersecting) { start(); io.disconnect(); } }, { rootMargin: '200px' });
    io.observe(v);
  });

  const toTop = () => { if (Y.lenis) Y.lenis.scrollTo(0, { immediate: true, force: true }); scrollTo(0, 0); };
  toTop(); requestAnimationFrame(toTop);
  Y.ready((d) => {
    toTop();
    const lines = Y.splitLines($('.p-hero h1'));
    if (RM) return;
    gsap.from(lines, { yPercent: 105, duration: 1.25, ease: 'power4.out', stagger: 0.08, delay: d + 0.2 });
    gsap.from(['.p-hero .short', '.p-hero .back'], { opacity: 0, y: 12, duration: 1, delay: d + 0.6, ease: 'power3.out' });
    // hero: the image eases in on load, then pulls back gently as you scroll away
    gsap.from('.p-hero .bg', { scale: 1.12, duration: 2, ease: 'power3.out', delay: d });
    gsap.to('.p-hero .bg img, .p-hero .bg video', { scale: 1.08, ease: 'none', scrollTrigger: { trigger: '.p-hero', start: 'top top', end: 'bottom top', scrub: 0.6 } });
    gsap.to('.p-hero .bg', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.p-hero', start: 'top top', end: 'bottom top', scrub: true } });
  });

  /* the project bar shows once the hero has scrolled away */
  const pbar = $('.pbar');
  if (pbar) {
    const onS = () => pbar.classList.toggle('on', scrollY > innerHeight * 0.6);
    addEventListener('scroll', onS, { passive: true }); if (Y.lenis) Y.lenis.on('scroll', onS); onS();
  }
})();
