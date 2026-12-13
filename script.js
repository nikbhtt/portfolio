(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  $('#y').textContent = new Date().getFullYear();

  // Split the headline into words for a staggered entrance.
  const h1 = $('h1.split');
  h1.innerHTML = h1.textContent.split(' ').map((w, i) =>
    `<span class="w" style="transition-delay:${i * 70}ms">${w}</span>`).join(' ');
  requestAnimationFrame(() => h1.classList.add('in'));

  // Reveal on scroll.
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      $$('[data-count]', e.target).forEach(countUp);
      io.unobserve(e.target);
    });
  }, { threshold: 0.18 });
  $$('.reveal').forEach(el => io.observe(el));

  function countUp(el) {
    const end = +el.dataset.count, suffix = el.dataset.suffix || '', t0 = performance.now();
    const step = t => {
      const p = Math.min((t - t0) / 1400, 1), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
      el.textContent = v + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // Scroll-linked effects: progress bar, nav, hero parallax, timeline fill.
  const bar = $('.progress'), nav = $('.nav'), bg = $('.hero-bg'), tl = $('.timeline');
  const onScroll = () => {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    nav.classList.toggle('scrolled', y > 40);
    if (y < innerHeight * 1.2) bg.style.transform = `translateY(${y * 0.35}px) scale(${1 + y / 4000})`;
    const r = tl.getBoundingClientRect();
    const p = Math.min(Math.max((innerHeight * 0.7 - r.top) / r.height, 0), 1);
    tl.style.setProperty('--tl', (p * 100) + '%');
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Card tilt on hover.
  $$('.tilt').forEach(c => {
    c.addEventListener('mousemove', e => {
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      c.style.transform = `perspective(700px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
    });
    c.addEventListener('mouseleave', () => { c.style.transform = ''; });
  });

  // Light particle network in the hero.
  const cv = $('#particles'), ctx = cv.getContext('2d');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let pts = [], W, H;
  const resize = () => {
    W = cv.width = cv.offsetWidth * devicePixelRatio;
    H = cv.height = cv.offsetHeight * devicePixelRatio;
    const n = Math.min(70, Math.floor(W * H / 26000));
    pts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .4, vy: (Math.random() - .5) * .4 }));
  };
  resize(); addEventListener('resize', resize);
  const D = 140 * devicePixelRatio;
  (function draw() {
    ctx.clearRect(0, 0, W, H);
    for (const p of pts) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
      ctx.fillStyle = 'rgba(94,234,212,.7)';
      ctx.fillRect(p.x, p.y, 2 * devicePixelRatio, 2 * devicePixelRatio);
    }
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      const a = pts[i], b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < D) { ctx.strokeStyle = `rgba(167,139,250,${(1 - d / D) * .25})`; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
    }
    requestAnimationFrame(draw);
  })();
})();
