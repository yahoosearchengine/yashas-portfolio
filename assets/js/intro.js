/* Opening sequence. Crop marks find the sheet, the work is cut in as vertical
   section slices that speed up into hard cuts, then Hurdman North lands slice by
   slice, in daylight, and opens out into the homepage. Plays once per browser session. */
(() => {
  const { $, $$, IMG, esc } = Y;

  // frames, in cut order. The last one is the hero image underneath.
  const FRAMES = [
    ['art/aletheia', 'Aletheia', '2024'],
    ['hill/hero', 'Journey Down a Hill', '2025'],
    ['hurdman/g-cluster-b', 'Hurdman North', '2026'],
    ['village/site-6', 'An Urban Village', '2026'],
    ['drawing/perspective', 'Drawing and Media', '2025'],
    ['art/strix', 'STRIX', '2025'],
    ['hill/model-1', 'Journey Down a Hill', '2025'],
    ['art/fortitude', 'Fortitude', '2023'],
    ['village/light-1', 'An Urban Village', '2026'],
    ['art/penumbra', 'Penumbra', '2024'],
    ['hurdman/g-cluster-a', 'Hurdman North', '2026'],
    ['planter/detail-2', 'Planter', '2025'],
    ['art/pyronova', 'Pyronova', '2025'],
    ['village/p3b-axo', 'An Urban Village', '2026'],
    ['hurdman/g-otrain-aerial', 'Hurdman North', '2026'],
    ['hurdman/day-aerial-g', 'Hurdman North', '2026'],
  ];
  const N = FRAMES.length;
  const SLICES = 7;
  const pad2 = (n) => String(n).padStart(2, '0');
  const split = (s) => [...s].map((c) => `<span class="ch"><span>${c}</span></span>`).join('');

  Y.runIntro = (done) => {
    const html = document.documentElement;
    const el = document.createElement('div');
    el.className = 'intro2';
    el.innerHTML = `
      <div class="i-top"><span>Yashas Mehta</span><span>Portfolio 2025–26</span><span class="num i-clock"></span></div>
      <div class="i-cross i-h"></div><div class="i-cross i-v"></div>
      <div class="i-win">
        <div class="i-clip"><canvas></canvas></div>
        <i class="i-mk tl"></i><i class="i-mk tr"></i><i class="i-mk bl"></i><i class="i-mk br"></i>
        <div class="i-prog"><i></i></div>
      </div>
      <div class="i-name" aria-hidden="true">
        <span class="i-l"><span class="i-in">${split('Yashas')}</span></span>
        <span class="i-r"><span class="i-in">${split('Mehta')}</span></span>
      </div>
      <div class="i-bot">
        <span class="i-cap"><span class="i-roll"><b></b> <span></span></span></span>
        <span class="i-count num"><span class="i-n">00</span><small>/${pad2(N)}</small></span>
      </div>`;
    document.body.append(el);
    html.classList.remove('is-intro');

    const win = $('.i-win', el), cv = $('canvas', win), ctx = cv.getContext('2d');
    const off = document.createElement('canvas'), octx = off.getContext('2d');
    const marks = $$('.i-mk', el), prog = $('.i-prog i', el);
    const roll = $('.i-roll', el), capB = $('.i-roll b', el), capS = $('.i-roll > span', el), num = $('.i-n', el);
    const chL = $$('.i-l .ch > span', el), chR = $$('.i-r .ch > span', el);
    $('.i-clock', el).textContent = new Intl.DateTimeFormat('en-CA', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'America/Toronto' }).format(new Date());

    // images: small versions for the cuts, the full one for the landing frame
    const imgs = FRAMES.map(([k], i) => { const im = new Image(); im.decoding = 'async'; im.src = IMG(k, i > 0 && i < N - 1); return im; });
    // a 4x AI-upscaled crop around Aletheia's eye, so the dive stays crisp (tones matched to the drawing)
    const EYE = { x: 552, y: 226, w: 448, h: 320, k: 4 };
    const eyeHD = new Image(); eyeHD.decoding = 'async'; eyeHD.src = 'assets/img/art/aletheia-eye.webp';
    const need = Promise.all([...imgs, eyeHD].map((im) => im.decode().catch(() => {})));
    const timeout = new Promise((r) => setTimeout(r, 2500));

    // ---- canvas ----
    let W = 0, H = 0;
    const fit = () => {
      const r = win.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2);
      const w = Math.round(r.width * d), h = Math.round(r.height * d);
      if (w !== W || h !== H) { W = cv.width = w; H = cv.height = h; }
    };
    const cover = (im, x, y, w, h, dy = 0) => {
      if (!im || !im.naturalWidth) return;
      const fx = im._fx ?? 0.5, fy = im._fy ?? 0.5;
      const s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
      const sw = W / s, sh = H / s;
      let sx = Math.min(Math.max(fx * im.naturalWidth - sw / 2, 0), im.naturalWidth - sw);
      let sy = Math.min(Math.max(fy * im.naturalHeight - sh / 2, 0), im.naturalHeight - sh);
      if (im._dz > 1) { // dive: zoom about the focus point, sampled straight from the full-size drawing
        const px = fx * im.naturalWidth, py = fy * im.naturalHeight, bx = sx, by = sy;
        const kx = im.naturalWidth / 1457;
        const ex = EYE.x * kx, ey = EYE.y * kx, ew = EYE.w * kx, eh = EYE.h * kx, ek = EYE.k / kx;
        const at = (c, z, f) => { // draw the view at zoom z into context c, f = resolution factor
          const zx = px - (px - bx) / z, zy = py - (py - by) / z, k = s * z;
          const rx = zx + x / k, ry = zy + y / k, rw = w / k, rh = h / k;
          // inside the upscaled crop: sample the sharper version, same coordinates times four
          if (eyeHD.naturalWidth && rx >= ex && ry >= ey && rx + rw <= ex + ew && ry + rh <= ey + eh) c.drawImage(eyeHD, (rx - ex) * ek, (ry - ey) * ek, rw * ek, rh * ek, x * f, (y + dy) * f, w * f, h * f);
          else c.drawImage(im, rx, ry, rw, rh, x * f, (y + dy) * f, w * f, h * f);
        };
        const blur = im._blur || 0;
        if (blur < 0.01) { at(ctx, im._dz, 1); return; }
        // radial motion blur: a few copies trailing behind the zoom, averaged on a quarter-size buffer
        // (the blur hides the lower resolution and it costs a fraction of the work)
        const f = 0.5, ow = Math.ceil(W * f), oh = Math.ceil(H * f);
        if (off.width !== ow || off.height !== oh) { off.width = ow; off.height = oh; }
        const n = 6;
        for (let i = 0; i < n; i++) { octx.globalAlpha = 1 / (i + 1); at(octx, im._dz * Math.exp(-blur * i / (n - 1)), f); }
        octx.globalAlpha = 1;
        ctx.drawImage(off, 0, 0, ow, oh, x, y + dy, w, h); return;
      }
      // source rect for this slice
      ctx.drawImage(im, sx + x / s, sy + y / s, w / s, h / s, x, y + dy, w, h);
    };
    const S = { prev: null, next: null, p: 1, stag: 0, alt: false };
    const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < .5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2); // expo.inOut
    const draw = () => {
      ctx.imageSmoothingQuality = 'high'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      if (S.iris) { // the next piece opens out of the pupil as a widening circle
        cover(S.prev, 0, 0, W, H);
        const e = 1 - Math.pow(1 - S.p, 3), R = e * Math.hypot(W, H) / 2;
        ctx.save(); ctx.beginPath(); ctx.arc(W / 2, H / 2, Math.max(0.1, R), 0, Math.PI * 2); ctx.clip();
        cover(S.next, 0, 0, W, H); ctx.restore();
        if (S.p < 1) { ctx.strokeStyle = 'rgba(120,170,235,.9)'; ctx.lineWidth = Math.max(1, W / 500); ctx.beginPath(); ctx.arc(W / 2, H / 2, R, 0, Math.PI * 2); ctx.stroke(); }
        return;
      }
      const span = 1 + S.stag * (SLICES - 1);
      const moving = [];
      // once every slice has landed, draw the image whole so no seams show between slices
      if (S.p * span - (SLICES - 1) * S.stag >= 1) { cover(S.next, 0, 0, W, H); if (S.next && S.next._dark) { ctx.fillStyle = `rgba(0,0,0,${S.next._dark})`; ctx.fillRect(0, 0, W, H); } return; }
      for (let i = 0; i < SLICES; i++) {
        const x0 = Math.round(i * W / SLICES), x1 = Math.round((i + 1) * W / SLICES), sw = x1 - x0;
        const t = ease(Math.min(1, Math.max(0, S.p * span - i * S.stag)));
        if (t < 1) cover(S.prev, x0, 0, sw, H);
        if (t <= 0) continue;
        const dir = S.alt && i % 2 ? -1 : 1;
        const dy = Math.round((1 - t) * H * dir);
        moving[i] = Math.abs(dy) > 1;
        ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, sw, H); ctx.clip();
        cover(S.next, x0, 0, sw, H, dy);
        if (Math.abs(dy) > 2) { // leading edge of the cut
          ctx.fillStyle = 'rgba(228,229,224,.85)';
          ctx.fillRect(x0, dir > 0 ? dy : dy + H - 1, sw, Math.max(1, H / 600));
        }
        ctx.restore();
      }
      // section lines between slices while anything is moving
      if (S.stag > 0) {
        ctx.fillStyle = 'rgba(0,0,0,.55)';
        for (let i = 1; i < SLICES; i++) if (moving[i - 1] || moving[i]) ctx.fillRect(Math.round(i * W / SLICES), 0, 1, H);
      }
    };

    const caption = (k) => {
      capB.textContent = FRAMES[k][1]; capS.textContent = FRAMES[k][2]; num.textContent = pad2(k + 1);
      prog.style.transform = `scaleX(${(k + 1) / N})`;
    };

    // ---- timeline ----
    const tl = gsap.timeline({ paused: true });
    const cutTo = (k, at, dur, stag, alt = false, iris = false) => {
      tl.fromTo(S, { p: 0 }, {
        p: 1, duration: dur, ease: 'none', immediateRender: false,
        onStart: () => {
          S.prev = iris ? null : k ? imgs[k - 1] : null; S.next = imgs[k]; S.stag = stag; S.alt = alt; S.iris = iris;
          caption(k);
          if (dur > 0.2) gsap.fromTo(roll, { yPercent: 100 }, { yPercent: 0, duration: 0.45, ease: 'expo.out' });
        },
        onUpdate: draw,
      }, at);
    };

    // 1. crop marks fly in from the screen corners and register on the sheet
    tl.fromTo($('.i-h', el), { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: 'expo.inOut' }, 0)
      .fromTo($('.i-v', el), { scaleY: 0 }, { scaleY: 1, duration: 0.8, ease: 'expo.inOut' }, 0.05)
      .from(marks, {
        x: (i) => (i % 2 ? 1 : -1) * innerWidth * 0.5, y: (i) => (i < 2 ? -1 : 1) * innerHeight * 0.5,
        duration: 0.9, ease: 'expo.inOut', stagger: 0.03,
      }, 0.1)
      .to($$('.i-cross', el), { opacity: 0, duration: 0.4 }, 0.85)
      .fromTo([$('.i-top', el), $('.i-bot', el)], { opacity: 0 }, { opacity: 1, duration: 0.6 }, 0.6)
      .fromTo([...chL, ...chR], { yPercent: 115 }, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.035 }, 0.75);

    // 2. first frame rises in as slices, then the cuts speed up into hard cuts and ease off again
    let t = 0.95;
    // opener: Aletheia, framed on the eye. It holds with a slow push-in, then the camera dives into the
    // pupil until the frame is black, and the rest of the work opens out of it. The zoom is a GPU transform,
    // so the graphite stays sharp while it moves.
    const hero0 = imgs[0], PUP = [0.5326, 0.3648];
    hero0._fx = PUP[0]; hero0._fy = PUP[1];
    const aimEye = () => { // where the pupil sits on the canvas, as a transform origin
      if (!hero0.naturalWidth) return;
      const sc = Math.max(W / hero0.naturalWidth, H / hero0.naturalHeight), sw = W / sc, sh = H / sc;
      const sx = Math.min(Math.max(PUP[0] * hero0.naturalWidth - sw / 2, 0), hero0.naturalWidth - sw);
      const sy = Math.min(Math.max(PUP[1] * hero0.naturalHeight - sh / 2, 0), hero0.naturalHeight - sh);
      gsap.set(cv, { transformOrigin: `${((PUP[0] * hero0.naturalWidth - sx) / sw) * 100}% ${((PUP[1] * hero0.naturalHeight - sy) / sh) * 100}%` });
    };
    tl.call(aimEye, null, t);
    cutTo(0, t, 1.1, 0.1);
    let dirty = false; const req = () => { dirty = true; };
    gsap.ticker.add(() => { if (dirty) { dirty = false; draw(); } });
    hero0._dz = 1; hero0._dark = 0; hero0._blur = 0; let lastZ = 1.06, lastT = performance.now();
    tl.fromTo(cv, { scale: 1 }, { scale: 1.06, duration: 2.0, ease: 'sine.inOut' }, t + 0.2)
      // hand the zoom from CSS to the canvas without a jump: same scale, same fixed point (the pupil)
      .call(() => { hero0._dz = 1.06; gsap.set(cv, { scale: 1 }); draw(); }, null, t + 2.2)
      .to(hero0, { _dz: 60, duration: 0.8, ease: 'expo.in', onUpdate: () => {
        // blur follows the speed of the zoom (how much it grew since the last frame)
        const z = hero0._dz, now = performance.now(), dt = Math.max(0.008, (now - lastT) / 1000);
        hero0._blur = Math.min(0.3, Math.max(0, Math.log(z / lastZ) / dt) * 0.024); lastZ = z; lastT = now; req(); } }, t + 2.2)
      .to(hero0, { _dark: 1, duration: 0.3, ease: 'power1.in', onUpdate: req }, t + 2.7)
      .call(() => { hero0._blur = 0; }, null, t + 3.0);
    t += 3.0;
    // the first piece opens out of the pupil
    cutTo(1, t, 0.75, 0, false, true);
    t += 0.95;
    for (let k = 2; k < N - 1; k++) {
      const u = (k - 2) / (N - 4);                              // 0..1 across the ramp
      const gap = 0.06 + 0.42 * Math.pow(1 - Math.sin(Math.PI * Math.min(1, u * 1.15)), 2.4);
      const dur = Math.min(0.55, gap * 0.9);
      const stag = Math.max(0, Math.min(1, (dur - 0.09) / 0.3)) * 0.1;
      cutTo(k, t, dur, stag);
      t += gap;
    }
    // 3. landing: Hurdman North closes in from both directions
    t += 0.05;
        cutTo(N - 1, t, 1.3, 0.08, true);
    t += 1.3;

    // 4. open to full bleed; the marks ride out to the screen corners, the name lifts away
    tl.add('open', t + 0.2)
      .to(win, {
        width: '100vw', height: '100vh', duration: 1.25, ease: 'expo.inOut',
        onUpdate: () => { fit(); draw(); },
      }, 'open')
      .to(marks, { opacity: 0, duration: 0.5 }, 'open+=0.6')
      .to($('.i-prog', el), { opacity: 0, duration: 0.3 }, 'open')
      .to(chL, { yPercent: -115, duration: 0.7, ease: 'expo.in', stagger: { each: 0.03, from: 'end' } }, 'open')
      .to(chR, { yPercent: -115, duration: 0.7, ease: 'expo.in', stagger: 0.03 }, 'open')
      .to([$('.i-top', el), $('.i-bot', el)], { opacity: 0, duration: 0.4 }, 'open')
      .to(el, { backgroundColor: 'rgba(14,15,16,0)', duration: 0.6 }, 'open+=0.6')
      .call(() => { try { sessionStorage.setItem('seen', '1'); } catch (e) {} done && done(0.1); }, null, 'open+=0.95')
      .to(el, { opacity: 0, duration: 0.45, ease: 'power1.out', onComplete: () => el.remove() }, 'open+=1.15');

    fit(); draw();
    addEventListener('resize', () => { fit(); draw(); });
    Promise.race([need, timeout]).then(() => { fit(); tl.play(); });
  };
})();
