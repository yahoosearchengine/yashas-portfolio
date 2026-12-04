/* Glass and motion layer, shared by every page.
   Everything here is transform/opacity or a CSS variable on a single element, so it stays off the layout path. */
(() => {
  const { $, $$, RM, FINE } = Y;
  const page = document.body.dataset.page;

  /* ambient light behind glass */
  const ambient = (el, light) => {
    if (!el || $('.ambient', el)) return;
    el.classList.add('has-ambient');
    const a = document.createElement('div'); a.className = `ambient${light ? ' on-light' : ''}`; a.setAttribute('aria-hidden', 'true');
    a.innerHTML = '<i></i><i></i><i></i>'; el.prepend(a);
  };
  ambient($('.statement')); ambient($('.foot')); ambient($('.listview')); ambient($('.next')); ambient($('.hs'));
  ambient($('.hello'), true); ambient($('.ab-rows'), true); ambient($('.p-intro'), true);

  /* glass cards */
  $$('.hello .tx, .ab-hero .lead').forEach((el) => el.classList.add('glass', 'light'));
  $$('.ab-hero .lead').forEach((el) => { el.style.padding = 'clamp(22px, 3vw, 40px)'; });

  /* reveal on enter */
  const io = 'IntersectionObserver' in window && !RM ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -4% 0px' }) : null;
  const reveal = (sel) => $$(sel).forEach((el) => { if (!io) return; el.classList.add('fx-in'); io.observe(el); });
  reveal('.glass, .ab-row, .titleblock, .foot .row');

  /* letters rise on the big headings */
  const split = (el) => {
    if (!el || el.dataset.fx) return; el.dataset.fx = 1;
    let i = 0;
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map((w) => `<span class="wrap">${[...w].map((c) => `<span class="ch" style="--i:${i++}">${c}</span>`).join('')}</span>`).join(' ');
    el.setAttribute('aria-label', words.join(' '));
    el.classList.add('fx-split');
    if (io) io.observe(el); else el.classList.add('is-in');
  };
  $$('.teaser .copy h2, .ab-row h2, .b-text h3, .next .t, .reel .over h3').forEach(split);

  /* footer address: letters lift in a wave on hover */
  const mail = $('.foot .mail');
  if (mail && !RM) { const t = mail.textContent; mail.setAttribute('aria-label', t); mail.innerHTML = [...t].map((c, i) => `<span class="ch" aria-hidden="true" style="--i:${i}">${c}</span>`).join(''); }

  /* scroll progress in the nav pill */
  const pill = $('.head-glass');
  if (pill) {
    let q = 0;
    const sp = () => { q = 0; const h = document.documentElement.scrollHeight - innerHeight; pill.style.setProperty('--sp', h > 0 ? (scrollY / h).toFixed(4) : 0); };
    addEventListener('scroll', () => { if (!q) q = requestAnimationFrame(sp); }, { passive: true }); sp();
  }

  if (!FINE || RM) return;

  /* highlight that follows the pointer across glass and buttons */
  document.addEventListener('pointermove', (e) => {
    const g = e.target.closest && e.target.closest('.glass, .btn');
    if (!g) return;
    const r = g.getBoundingClientRect();
    g.style.setProperty('--mx', `${e.clientX - r.left}px`); g.style.setProperty('--my', `${e.clientY - r.top}px`);
  }, { passive: true });

  /* magnetic controls: they lean toward the pointer and spring back */
  $$('.btn, .fan-down, .site-head nav a, .art-tools button, .art-filters button').forEach((el) => {
    const k = el.matches('.site-head nav a') ? 0.35 : 0.22;
    const xTo = gsap.quickTo(el, 'x', { duration: 0.5, ease: 'power3.out' }), yTo = gsap.quickTo(el, 'y', { duration: 0.5, ease: 'power3.out' });
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * k); yTo((e.clientY - r.top - r.height / 2) * k); });
    el.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
  });

})();
