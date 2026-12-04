/* Daylight lens: WebGL hero. Night is the base; the cursor carries a soft, noisy pool of daylight
   that trails behind it and fades. The time dial still sets the overall light. */
(() => {
  const createLens = (canvas, srcs) => {
    const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false, alpha: false });
    if (!gl) return null;

    const vs = `attribute vec2 p; varying vec2 v; void main(){ v = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;
    const fs = `
      precision highp float;
      varying vec2 v;
      uniform sampler2D tNight, tDusk, tDay, tMask, tH;
      uniform vec2 uRes, uTilt; uniform float uImgA, uTime, uDark, uDusk, uReveal, uHS;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<3;i++){ s+=a*n(p); p*=2.03; a*=.5; } return s; }
      vec2 cover(vec2 uv){
        float sa = uRes.x/uRes.y;
        vec2 s = sa > uImgA ? vec2(1., uImgA/sa) : vec2(sa/uImgA, 1.);
        return (uv-.5)*s+.5;
      }
      void main(){
        vec2 uv0 = cover(vec2(v.x, 1.-v.y));
        // steep parallax over a height field baked from the render: the camera tilts and the
        // buildings occlude the ground behind them like a real model
        // single-step parallax over a height field baked from the render (used while the model rises in)
        float H0 = texture2D(tH, uv0).r;
        vec2 uv = uv0 - uTilt * (H0 - .35) * .035 * uHS;
        float H = texture2D(tH, uv).r;
        float m = texture2D(tMask, vec2(v.x, 1.-v.y)).r;
        float g = fbm(v*vec2(uRes.x/uRes.y,1.)*3.2 + vec2(uTime*.05, -uTime*.03));
        // crisp rim: a tight threshold with just enough noise to feel organic
        float k = smoothstep(.34, .5, m + (g-.5)*.2);
        float edge = smoothstep(.0, .5, k) * (1. - smoothstep(.5, 1., k));
        float halo = smoothstep(.04, .34, m) * (1. - k);
        vec2 off = (vec2(g)-.5)*.02*edge;
        vec3 night = texture2D(tNight, uv).rgb;
        vec3 dusk  = texture2D(tDusk, uv).rgb;
        vec3 day   = texture2D(tDay, uv + off).rgb;
        vec3 dayR  = texture2D(tDay, uv + off*2.).rgb;
        vec3 dayB  = texture2D(tDay, uv - off*2.).rgb;
        day = vec3(dayR.r, day.g, dayB.b);
        // ambient from the dial: day -> dusk -> night
        vec3 amb = mix(mix(day, dusk, clamp(uDusk,0.,1.)), night, clamp(uDark,0.,1.));
        // the lens always shows the light you don't have
        vec3 lens = mix(night, day, clamp(uDark*1.2,0.,1.));
        vec3 col = mix(amb, lens, k);
        // glowing blue-violet rim, drifting between the two hues
        vec3 glow = mix(vec3(.28, .42, 1.), vec3(.74, .34, 1.), clamp(g + sin(uTime*.7)*.25, 0., 1.));
        col += glow * (edge * .95 + halo * .32);
        // reveal: the scene starts as a dim monochrome model and develops into the render,
        // nearest ground first, with a soft front and a single faint hairline of light
        float front = (1. - uv.y) * 1.05 - H * .12;
        float seen = smoothstep(uReveal - .28, uReveal, front);
        float mono = dot(night, vec3(.3, .59, .11));
        vec3 pre = vec3(mono) * vec3(.22, .23, .26) + vec3(.012, .013, .016);
        col = mix(col, pre, seen);
        float line = smoothstep(.012, 0., abs(front - uReveal + .14)) * step(.001, 1.2 - uReveal);
        col += vec3(.85, .87, .95) * line * .18;
        // grain + vignette
        col += (h(v*uRes + uTime) - .5) * .035;
        float vg = smoothstep(1.25, .35, length(v-.5));
        col *= mix(.78, 1., vg);
        gl_FragColor = vec4(col, 1.);
      }`;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); return null; } return o; };
    const prog = gl.createProgram();
    const a = sh(gl.VERTEX_SHADER, vs), b = sh(gl.FRAGMENT_SHADER, fs);
    if (!a || !b) return null;
    gl.attachShader(prog, a); gl.attachShader(prog, b); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n) => gl.getUniformLocation(prog, n);

    const tex = (unit, src) => {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([14, 15, 16]));
      if (src) {
        // accepts an <img> that's already on the page (decoded before the page is revealed) or a URL
        const im = typeof src === 'string' ? Object.assign(new Image(), { src }) : src;
        const up = () => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); if (unit === 0) gl.uniform1f(U('uImgA'), im.naturalWidth / im.naturalHeight); };
        if (im.complete && im.naturalWidth) up(); else im.addEventListener('load', up, { once: true });
      }
      return t;
    };
    tex(0, srcs.night); tex(1, srcs.dusk); tex(2, srcs.day);
    // height field: lit buildings stand up, the ground rises gently toward the camera
    const hTex = tex(4, null);
    const bakeH = (im) => {
      const w = 320, hh = Math.round(320 / (im.naturalWidth / im.naturalHeight));
      const c = document.createElement('canvas'); c.width = w; c.height = hh; const x = c.getContext('2d', { willReadFrequently: true });
      x.filter = 'blur(2.5px)'; x.drawImage(im, 0, 0, w, hh); x.filter = 'none';
      const d = x.getImageData(0, 0, w, hh), p = d.data;
      for (let y = 0; y < hh; y++) for (let i = 0; i < w; i++) {
        const k = (y * w + i) * 4, L = (0.3 * p[k] + 0.59 * p[k + 1] + 0.11 * p[k + 2]) / 255;
        const b = Math.min(1, Math.max(0, (L - 0.07) / 0.3));
        const v = Math.min(1, b * b * (3 - 2 * b) * 0.85 + (y / hh) * 0.15);
        p[k] = p[k + 1] = p[k + 2] = v * 255;
      }
      x.putImageData(d, 0, 0); x.filter = 'blur(1.5px)'; x.drawImage(c, 0, 0);
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, hTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c);
    };
    { const im = srcs.night; if (im.complete && im.naturalWidth) bakeH(im); else im.addEventListener('load', () => bakeH(im), { once: true }); }
    gl.uniform1i(U('tH'), 4);
    const maskTex = tex(3, null);
    gl.uniform1i(U('tNight'), 0); gl.uniform1i(U('tDusk'), 1); gl.uniform1i(U('tDay'), 2); gl.uniform1i(U('tMask'), 3);
    gl.uniform1f(U('uImgA'), 16 / 9);

    // trail mask painted on a small 2D canvas
    const mc = document.createElement('canvas'); mc.width = 512; mc.height = 512;
    const mx = mc.getContext('2d'); mx.fillStyle = '#000'; mx.fillRect(0, 0, 512, 512);
    const ptr = { x: .5, y: .5, tx: .5, ty: .5, active: false, last: 0 };
    let dark = 1, dusk = 1;
    const tl = { x: 0, y: 0, tx: 0, ty: 0 };
    const fx = { reveal: 1.5, hs: 1 };

    const resize = () => {
      const d = Math.min(devicePixelRatio || 1, 1.5, 1400 / Math.max(1, canvas.clientWidth)); // upscaled renders are 2560 px wide: draw sharp, but cap the cost
      canvas.width = Math.round(canvas.clientWidth * d); canvas.height = Math.round(canvas.clientHeight * d);
      gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(U('uRes'), canvas.width, canvas.height);
    };
    resize(); addEventListener('resize', resize);

    const host = canvas.closest('.hero') || canvas.parentElement;
    host.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      ptr.tx = (e.clientX - r.left) / r.width; ptr.ty = (e.clientY - r.top) / r.height; ptr.active = true; ptr.last = performance.now();
    }, { passive: true });

    let raf = 0, t0 = performance.now(), visible = true, drawn = 0, lastDraw = 0;
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(canvas);
    const frame = (now) => {
      raf = requestAnimationFrame(frame);
      if (!visible || (window.Y && Y.busy && Y.busy())) return;
      // while the page fan unfolds, hold the first drawn frame still
      if (drawn > 3 && fx.reveal > 1.25 && window.Y && Y.opening && Y.opening()) return;
      // when nobody is steering the light, half the frame rate is plenty
      const idle = !ptr.active || now - ptr.last > 4000;
      if (idle && fx.reveal > 1.25 && now - lastDraw < 30) return;
      lastDraw = now;
      drawn++;
      const t = (now - t0) / 1000;
      // autopilot when idle (and on touch screens): the sun wanders on its own
      if (!ptr.active || now - ptr.last > 4000) {
        ptr.tx = .5 + Math.cos(t * .35) * .28; ptr.ty = .55 + Math.sin(t * .5) * .18;
      }
      const px = ptr.x, py = ptr.y;
      ptr.x += (ptr.tx - ptr.x) * .12; ptr.y += (ptr.ty - ptr.y) * .12;
      const vel = Math.hypot(ptr.x - px, ptr.y - py);
      mx.globalCompositeOperation = 'source-over';
      mx.fillStyle = 'rgba(0,0,0,0.05)'; mx.fillRect(0, 0, 512, 512);
      const asp = canvas.width / canvas.height;
      const rad = 46 + Math.min(44, vel * 3600);
      const g = mx.createRadialGradient(ptr.x * 512, ptr.y * 512, 0, ptr.x * 512, ptr.y * 512, rad);
      g.addColorStop(0, 'rgba(255,255,255,0.6)'); g.addColorStop(0.55, 'rgba(255,255,255,0.42)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      mx.globalCompositeOperation = 'lighter';
      mx.save(); mx.translate(ptr.x * 512, ptr.y * 512); mx.scale(1 / Math.max(.6, asp / 1.6), 1); mx.translate(-ptr.x * 512, -ptr.y * 512);
      mx.fillStyle = g; mx.beginPath(); mx.arc(ptr.x * 512, ptr.y * 512, rad, 0, Math.PI * 2); mx.fill(); mx.restore();
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, maskTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, mc);
      tl.x += (tl.tx - tl.x) * .08; tl.y += (tl.ty - tl.y) * .08; gl.uniform2f(U('uTilt'), tl.x, tl.y); gl.uniform1f(U('uReveal'), fx.reveal); gl.uniform1f(U('uHS'), fx.hs);
      gl.uniform1f(U('uTime'), t); gl.uniform1f(U('uDark'), dark); gl.uniform1f(U('uDusk'), dusk);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    raf = requestAnimationFrame(frame);
    return { setLight: (d, k) => { dark = d; dusk = k; }, pointer: () => ptr, tilt: (x, y, now) => { tl.tx = x; tl.ty = y; if (now) { tl.x = x; tl.y = y; } }, fx };
  };
  window.createLens = createLens;
})();
