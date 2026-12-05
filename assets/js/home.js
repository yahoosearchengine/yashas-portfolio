(() => {
  const { $, $$, IMG, esc, RM, FINE } = Y;

  /* selected work: horizontal track pinned to vertical scroll */
  const FEATURED = ['hurdman-north', 'urban-village', 'the-safewing', 'journey-down-a-hill', 'solid-void'];
  const hs = $('#hs');
  hs.innerHTML = `
    <div class="hs-intro">
      <h2>Selected<br>work</h2>
      <div><p>Five of twelve projects, from the current studio back to first year.</p>
      <a class="btn" href="projects.html" data-link>All projects <svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1 7h12M8 2l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></a></div>
    </div>
    ${FEATURED.map((s) => PROJECTS.find((p) => p.slug === s)).map((p) => `
      <a class="hs-card" href="project.html#${p.slug}" data-link data-cursor="Open">
        <div class="im"><img src="${IMG(p.cover, true)}" srcset="${IMG(p.cover, true)} 900w, ${IMG(p.cover)} 2000w" sizes="(max-width: 860px) 80vw, 40vw" alt="${esc(p.title)}" loading="lazy" decoding="async"></div>
        <div class="meta"><span class="s">${esc(p.sheet)}</span><span class="n">${esc(p.title)}</span><span class="y num">${esc(p.term)}</span><span class="d">${esc(p.short)}</span></div>
      </a>`).join('')}
    <div class="hs-end"><a href="projects.html" data-link>The full<br>drawing set <span>Projects</span></a></div>`;

  const mmHS = gsap.matchMedia();
  mmHS.add('(min-width: 761px)', () => {
    const dist = () => hs.scrollWidth - innerWidth;
    const tween = gsap.to(hs, { x: () => -dist(), ease: 'none', scrollTrigger: {
      trigger: '.hs', start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true,
      onUpdate: (s) => { $('.hs-progress i').style.transform = `scaleX(${s.progress})`; },
    } });
    // images drift inside their frames as the row moves
    $$('.hs-card .im img', hs).forEach((im) => gsap.fromTo(im, { xPercent: 4 }, { xPercent: -4, ease: 'none', scrollTrigger: { trigger: im.closest('.hs-card'), containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } }));
    return () => {};
  });

  /* hero: time-of-day dial */
  const hero = $('.hero');
  const day = $('.stack .day', hero), dusk = $('.stack .dusk', hero);
  const range = $('.dial input', hero), knob = $('.dial .knob', hero);
  $('.dial .ticks', hero).innerHTML = '<i></i>'.repeat(18);
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const fmt = (t) => `${String(Math.floor(t)).padStart(2, '0')}:${String(Math.round((t % 1) * 60) % 60).padStart(2, '0')}`;
  const state = { t: 12 };
  // WebGL daylight lens over the image stack (falls back to the plain stack)
  const glc = document.createElement('canvas'); glc.className = 'gl';
  $('.stack', hero).after(glc);
  const lens = window.createLens && !RM ? createLens(glc, { night: $('.stack .night', hero), dusk: $('.stack .dusk', hero), day: $('.stack .day', hero) }) : null;
  if (lens) hero.classList.add('has-gl'); else glc.remove();
  function setTime(t) {
    state.t = t;
    const dayO = clamp((18 - t) / 2.5), duskO = 1 - clamp((t - 19.6) / 1.8);
    day.style.opacity = dayO;
    dusk.style.opacity = duskO;
    if (lens) lens.setLight(1 - duskO, 1 - dayO);
    const pct = (t - 6) / 17;
    knob.style.left = `${pct * 100}%`;
    knob.dataset.time = fmt(t);
    range.value = t;
    range.setAttribute('aria-valuetext', fmt(t));
  }
  setTime(21.5);
  // the glowing fill of the name follows the light
  if (lens) {
    const nameF = $('.hname .f', hero);
    let lx = -1, ly = -1;
    let fr = 0;
    gsap.ticker.add(() => {
      if (Y.busy() || scrollY > innerHeight || (fr++ & 1)) return;
      const p = lens.pointer(), r = hero.getBoundingClientRect(), b = nameF.getBoundingClientRect();
      const x = Math.round(p.x * r.width + r.left - b.left), y = Math.round(p.y * r.height + r.top - b.top);
      if (x === lx && y === ly) return; lx = x; ly = y;
      nameF.style.setProperty('--lx', `${x}px`); nameF.style.setProperty('--ly', `${y}px`);
    });
  }
  let auto = null;
  range.addEventListener('input', () => { auto && auto.kill(); setTime(parseFloat(range.value)); });

  /* the hero as a model on a table: it swings up into view, tilts with the pointer,
     and lies back down as you scroll away. CSS 3D on one layer plus per-pixel depth in the shader. */
  const scene = document.createElement('div'); scene.className = 'scene';
  $('.stack', hero).before(scene);
  scene.append($('.stack', hero)); if (lens) scene.append(glc); scene.append($('.shade', hero));
  const nameEl = $('h1', hero), ledeEl = $('.lede', hero);
  // the name gets depth: stacked outline copies behind it, pushed out along the view direction
  const line = $('.hname .line', hero), EX = 9;
  const ext = [];
  for (let k = EX; k >= 1; k--) {
    const s = document.createElement('span'); s.className = 'ex'; s.setAttribute('aria-hidden', 'true'); s.textContent = $('.o', line).textContent;
    s.style.opacity = (0.5 * (1 - k / (EX + 1))).toFixed(3); line.prepend(s); ext.push({ el: s, k });
  }
  if (!RM) {
    gsap.set(scene, { transformPerspective: 1400, transformOrigin: '50% 50%' });
    const rx = gsap.quickTo(scene, 'rotationX', { duration: 1.6, ease: 'power3.out' }), ry = gsap.quickTo(scene, 'rotationY', { duration: 1.6, ease: 'power3.out' });
    const nx = gsap.quickTo(nameEl, 'x', { duration: 1.2, ease: 'power3.out' }), ny = gsap.quickTo(nameEl, 'y', { duration: 1.2, ease: 'power3.out' });
    const lx = gsap.quickTo(ledeEl, 'x', { duration: 1.4, ease: 'power3.out' }), lyy = gsap.quickTo(ledeEl, 'y', { duration: 1.4, ease: 'power3.out' });
    const exTo = ext.map(({ el }) => ({ x: gsap.quickTo(el, 'x', { duration: 0.9, ease: 'power3.out' }), y: gsap.quickTo(el, 'y', { duration: 0.9, ease: 'power3.out' }) }));
    const depth = { v: 0 };
    let u0 = 0, v0 = 0;
    const extrude = (u, v) => ext.forEach(({ k }, i) => { exTo[i].x(k * 0.35 * depth.v); exTo[i].y(k * 0.75 * depth.v); });
    // no pointer tilt: the 3D lives in the scan-in and the extruded name, then the hero holds still
    const aim = (u, v) => { u0 = u; v0 = v; extrude(u, v); };

    Y.ready((d) => {
      // scan-in: contour lines first, then a plane of light sweeps across and the model rises out of the ground
      const intro = gsap.timeline({ delay: d });
      if (lens) {
        lens.fx.reveal = -0.15; lens.fx.hs = 0; lens.tilt(0, 0.35, true);
        const tv = { x: 0, y: 0.35 };
        intro.to(lens.fx, { reveal: 1.45, duration: 2.4, ease: 'power3.inOut' }, 0.15)
          .to(lens.fx, { hs: 1, duration: 2.6, ease: 'power3.out' }, 0.4)
          .to(tv, { x: 0, y: 0, duration: 2.8, ease: 'power3.inOut', onUpdate: () => lens.tilt(tv.x, tv.y) }, 0.4);
      }
      intro.fromTo(scene, { scale: 1.06 }, { scale: 1, duration: 3.2, ease: 'power3.out' }, 0)
        .to(depth, { v: 1, duration: 1.6, ease: 'expo.out', onUpdate: () => extrude(u0, v0) }, 1.5);
      // scrolling away lays the model back down
      gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.5 } })
        .to(scene, { rotationX: 22, scale: 0.86, yPercent: 8, borderRadius: 26, ease: 'none' }, 0);
    });
  }

  /* art teaser wall */
  $('#wall').innerHTML = ['art/aletheia', 'art/saranyam', 'art/strix', 'art/pyronova'].map((k) => {
    const a = ART.find((x) => x.key === k);
    return `<a href="art.html" data-link data-cursor="View"><img src="${IMG(k, true)}" alt="${esc(a.title)}" loading="lazy"></a>`;
  }).join('');

  /* reel plays only when visible */
  const vid = $('.reel video');
  if (vid && !RM) {
    new IntersectionObserver(([en]) => { if (en.isIntersecting) { vid.preload = 'auto'; vid.play().catch(() => {}); } else vid.pause(); }, { threshold: 0.25 }).observe(vid);
  }

  Y.reveals();

  /* statement: words light up as you read down, and each medium shows a glimpse of the work */
  const st = $('.statement .st-text');
  if (st && !RM) {
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((t) => {
            if (!t) return;
            if (/^\s+$/.test(t)) frag.append(t); else { const s = document.createElement('span'); s.className = 'w'; s.textContent = t; frag.append(s); }
          });
          n.replaceWith(frag);
        }
      });
    };
    walk(st); st.classList.add('is-split');
    const parts = $$('.w, .chip', st);
    const tl = gsap.timeline({ scrollTrigger: { trigger: st, start: 'top 80%', end: 'bottom 62%', scrub: 0.6 } });
    parts.forEach((el, i) => {
      if (el.classList.contains('chip')) tl.to(el, { opacity: 1, scale: 1, duration: 1.4, ease: 'back.out(2)' }, i * 0.35 - 0.2);
      else tl.to(el, { opacity: 1, duration: 0.6, ease: 'none' }, i * 0.35);
    });
    gsap.from($$('.st-count p', $('.statement')), { opacity: 0, y: 16, stagger: 0.1, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: '.statement', start: 'top 70%', once: true } });
  }

  /* entrance */
  Y.ready((d) => {
    const lines = $$('.hname .line > span', hero);
    gsap.from($('.hname .role', hero), { opacity: 0, y: 10, duration: 1, ease: 'power3.out', delay: d + 1.4 });
    if (RM) return;
    gsap.from(lines, { yPercent: 105, duration: 1.3, ease: 'power4.out', delay: d + 1.1 });
    gsap.from([$('.lede', hero), $('.dial', hero)], { opacity: 0, y: 14, duration: 1, ease: 'power3.out', delay: d + 1.6, stagger: 0.1 });
    // once the render has developed, the dial winds back to morning and plays the day through to night,
    // the same sweep as the project page, then hands the dial over
    auto = gsap.timeline({ delay: d + 2.3, onUpdate: () => setTime(state.t) })
      .to(state, { t: 7, duration: 1.3, ease: 'power3.inOut' })
      .to(state, { t: 21.5, duration: 3.8, ease: 'sine.inOut' }, '+=0.35');
    $('.dial', hero).addEventListener('pointerdown', () => auto && auto.kill(), { once: true });
    // heading parallax on scroll
    gsap.to($('h1', hero), { yPercent: -30, ease: 'none', scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true } });
  });
})();
