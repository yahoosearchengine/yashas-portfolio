/* Opening sequence: a speed-ramped cut through the work that lands on Hurdman North
   and opens out into the homepage. Plays once per browser session. */
(() => {
  const { $, $$, IMG, esc } = Y;

  // frames, in cut order. The last one is the hero image underneath.
  const FRAMES = [
    ['safewing/final-5', 'The Safewing', '2025'],
    ['drawing/cover', 'Land', '2025'],
    ['hill/model-1', 'Journey Down a Hill', '2025'],
    ['art/aletheia', 'Aletheia', '2024'],
    ['solidvoid/face-1', 'Solid / Void', '2026'],
    ['village/site-6', 'An Urban Village', '2026'],
    ['art/strix', 'STRIX', '2025'],
    ['safewing/detail-4', 'The Safewing', '2025'],
    ['art/fortitude', 'Fortitude', '2023'],
    ['village/light-1', 'An Urban Village', '2026'],
    ['planter/detail-2', 'Planter', '2025'],
    ['art/penumbra', 'Penumbra', '2024'],
    ['hill/plan-2', 'Journey Down a Hill', '2025'],
    ['hurdman/cluster-2', 'Hurdman North', '2026'],
    ['art/pyronova', 'Pyronova', '2025'],
    ['solidvoid/face-4', 'Solid / Void', '2026'],
    ['drawing/gallery', 'Drawing and Media', '2025'],
    ['hurdman/dusk-close', 'Hurdman North', '2026'],
    ['hurdman/night-aerial-v2', 'Hurdman North', '2026'],
  ];

  Y.runIntro = (done) => {
    const html = document.documentElement;
    const el = document.createElement('div');
    el.className = 'intro2';
    el.innerHTML = `
      <div class="i-top"><span>Yashas Mehta</span><span>Portfolio 2025–26</span><span class="num i-clock"></span></div>
      <div class="i-rule"></div>
      <div class="i-win"><div class="i-frames">${FRAMES.map(([k], i) =>
        `<img src="${IMG(k, i < FRAMES.length - 1)}" alt="" class="${i ? '' : 'on'}" decoding="async">`).join('')}</div></div>
      <div class="i-name" aria-hidden="true">
        <span class="i-l"><span class="i-in">Yashas</span></span>
        <span class="i-r"><span class="i-in">Mehta</span></span>
      </div>
      <div class="i-bot">
        <span class="i-cap"><b>${esc(FRAMES[0][1])}</b> <span>${FRAMES[0][2]}</span></span>
        <span class="i-count num">000</span>
      </div>`;
    document.body.append(el);
    html.classList.remove('is-intro');

    const win = $('.i-win', el), imgs = $$('.i-frames img', el);
    const capB = $('.i-cap b', el), capS = $('.i-cap span', el), count = $('.i-count', el);
    const left = $('.i-l .i-in', el), right = $('.i-r .i-in', el);
    const clockEl = $('.i-clock', el);
    clockEl.textContent = new Intl.DateTimeFormat('en-CA', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'America/Toronto' }).format(new Date());

    // decode every frame first (max 2.5 s) so the ramp never cuts to black
    const need = Promise.all(imgs.map((im) => im.decode().catch(() => {})));
    const timeout = new Promise((r) => setTimeout(r, 2500));

    let cur = 0;
    const show = (k) => {
      if (k === cur) return;
      imgs[cur].classList.remove('on'); imgs[k].classList.add('on'); cur = k;
      capB.textContent = FRAMES[k][1]; capS.textContent = FRAMES[k][2];
    };

    // speed ramp: expo.inOut on the frame index = slow, then a blur of cuts, then a soft landing
    const p = { v: 0 };
    let lastV = 0, lastT = performance.now();
    const skewL = gsap.quickSetter([left, right], 'skewX', 'deg');
    const blur = gsap.quickSetter(win, 'filter');

    const tl = gsap.timeline({ paused: true });
    tl
      // a hairline draws across, then opens into the frame like a shutter
      .fromTo($('.i-rule', el), { scaleX: 0 }, { scaleX: 1, duration: 0.7, ease: 'expo.inOut' })
      .fromTo(win, { clipPath: 'inset(50% 0 50% 0)' }, { clipPath: 'inset(0% 0 0% 0)', duration: 0.8, ease: 'expo.out' }, 0.55)
      .to($('.i-rule', el), { opacity: 0, duration: 0.3 }, 0.9)
      .fromTo([left, right], { yPercent: 110 }, { yPercent: 0, duration: 1, ease: 'expo.out', stagger: 0.06 }, 0.6)
      .fromTo([$('.i-top', el), $('.i-bot', el)], { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0.7)
      // the ramp
      .to(p, {
        v: FRAMES.length - 1, duration: 2.9, ease: 'expo.inOut',
        onUpdate: () => {
          const now = performance.now();
          const k = Math.round(p.v);
          show(k);
          const vel = Math.abs(p.v - lastV) / Math.max(1, now - lastT) * 1000; // frames per second
          lastV = p.v; lastT = now;
          const amt = Math.min(1, vel / 40);
          blur(`blur(${(amt * 6).toFixed(2)}px) contrast(${1 + amt * 0.25})`);
          skewL(-amt * 14);
          gsap.set(win, { scaleX: 1 + amt * 0.08, scaleY: 1 - amt * 0.04 });
          count.textContent = String(Math.round(p.v / (FRAMES.length - 1) * 100)).padStart(3, '0');
        },
      }, 1.05)
      // land: settle, then punch in
      .set(win, { filter: 'none', scaleX: 1, scaleY: 1 })
      .set([left, right], { skewX: 0 })
      .to(win, { scale: 1.04, duration: 0.25, ease: 'power2.out' }, '+=0.12')
      // open to full bleed; the name splits off the edges
      .add('open')
      .to(win, { width: '100vw', height: '100vh', scale: 1, duration: 1.25, ease: 'expo.inOut' }, 'open')
      .to(left, { xPercent: -120, skewX: 18, duration: 1.1, ease: 'expo.in' }, 'open')
      .to(right, { xPercent: 120, skewX: -18, duration: 1.1, ease: 'expo.in' }, 'open')
      .to([$('.i-top', el), $('.i-bot', el)], { opacity: 0, duration: 0.4 }, 'open')
      .to(el, { backgroundColor: 'rgba(14,15,16,0)', duration: 0.6 }, 'open+=0.6')
      .call(() => { try { sessionStorage.setItem('seen', '1'); } catch (e) {} done && done(0.1); }, null, 'open+=0.95')
      .to(el, { opacity: 0, duration: 0.45, ease: 'power1.out', onComplete: () => el.remove() }, 'open+=1.15');

    Promise.race([need, timeout]).then(() => tl.play());
  };
})();
