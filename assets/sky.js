/* The sky behind every page: drifting nodes that link into a network, answer the pointer,
   and can gather into a letter when a project is hovered. Still frame under reduced motion. */
(function () {
  var c = document.getElementById('sky');
  if (!c || !c.getContext) return;
  var ctx = c.getContext('2d');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W, H, stars = [], mouse = { x: -9999, y: -9999 }, color = '#8fdcff', accent = '#5cdcff', alpha = 1;
  var targets = null, running = true, shoot = null, nextShoot = performance.now() + 5000, scrollY = window.scrollY;

  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    color = cs.getPropertyValue('--star').trim() || color;
    accent = cs.getPropertyValue('--accent').trim() || accent;
    var light = (document.documentElement.getAttribute('data-theme') || 'light') === 'light';
    alpha = light ? 1.6 : 1; // light theme needs more opacity than you'd expect
  }
  function rgba(hex, a) {
    var h = hex.replace('#', ''); if (h.length === 3) h = h.split('').map(function (x) { return x + x; }).join('');
    var n = parseInt(h, 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + Math.min(1, a * alpha).toFixed(3) + ')';
  }
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var want = Math.max(36, Math.min(170, Math.round(55 * W * H / (800 * 800))));
    while (stars.length < want) stars.push(make());
    stars.length = want;
  }
  function make() {
    var d = Math.random();
    var sp = (0.18 + d * 0.5) * 0.35, a = Math.random() * Math.PI * 2;
    return { x: Math.random() * W, y: Math.random() * H, d: d, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 0.9 + d * 1.9, tw: Math.random() * 6.28, tx: null, ty: null };
  }
  function glyph(ch) {
    if (!ch) { // release: throw outward, then drift
      stars.forEach(function (s) { if (s.tx !== null) { var a = Math.random() * 6.28, v = 7 + Math.random() * 6; s.vx = Math.cos(a) * v; s.vy = Math.sin(a) * v; } s.tx = s.ty = null; });
      targets = null; return;
    }
    if (W < 1024 || reduce) return;
    var o = document.createElement('canvas'), size = Math.min(W, H) * 0.62; o.width = W; o.height = H;
    var g = o.getContext('2d'); g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '800 ' + size + 'px system-ui, sans-serif'; g.fillText(ch, W * 0.72, H * 0.52);
    var data = g.getImageData(0, 0, W, H).data, pts = [];
    for (var y = 0; y < H; y += 5) for (var x = 0; x < W; x += 5) if (data[(y * W + x) * 4 + 3] > 128) pts.push({ x: x, y: y });
    var cx = W * 0.72, cy = H * 0.52, ang = function (p) { return Math.atan2(p.y - cy, p.x - cx); };
    pts.sort(function (a, b) { return ang(a) - ang(b); });
    var step = Math.max(1, Math.floor(pts.length / stars.length));
    var chosen = []; for (var i = 0; i < pts.length && chosen.length < stars.length; i += step) chosen.push(pts[i]);
    var ord = stars.slice().sort(function (a, b) { return ang(a) - ang(b); });
    ord.forEach(function (s, i) { var p = chosen[i]; if (p) { s.tx = p.x; s.ty = p.y; } else { s.tx = s.ty = null; } });
    targets = true;
  }
  function frame(now) {
    ctx.clearRect(0, 0, W, H);
    var dy = window.scrollY - scrollY; scrollY = window.scrollY;
    var link = targets ? 46 : 125;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      if (s.tx !== null) { s.x += (s.tx - s.x) * 0.12; s.y += (s.ty - s.y) * 0.12; }
      else {
        s.vx *= 0.96; s.vy *= 0.96; // settle after a throw
        var base = (0.18 + s.d * 0.5) * 0.35, sp = Math.hypot(s.vx, s.vy);
        if (sp < base) { var k = base / (sp || 1); s.vx *= k; s.vy *= k; if (!sp) { s.vx = base; } }
        s.x += s.vx; s.y += s.vy - dy * s.d * 0.15;
        if (s.x < 0 || s.x > W) { s.vx *= -1; s.x = Math.max(0, Math.min(W, s.x)); }
        if (s.y < 0) s.y += H; if (s.y > H) s.y -= H;
        var mx = s.x - mouse.x, my = s.y - mouse.y, md = Math.hypot(mx, my);
        if (md < 120 && md > 0) { s.x += mx / md * 0.8; s.y += my / md * 0.8; }
      }
      s.tw += 0.02;
    }
    for (var a = 0; a < stars.length; a++) {
      var p = stars[a];
      for (var b = a + 1; b < stars.length; b++) {
        var q = stars[b], d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < link) { ctx.strokeStyle = rgba(color, (1 - d / link) * (targets ? 0.5 : 0.22)); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
      }
      var pd = Math.hypot(p.x - mouse.x, p.y - mouse.y);
      if (pd < 190) { ctx.strokeStyle = rgba(accent, (1 - pd / 190) * 0.35); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke(); }
      var tw = 0.55 + Math.sin(p.tw) * 0.25 + p.d * 0.2;
      ctx.fillStyle = rgba(p.tx !== null ? accent : color, tw * (p.tx !== null ? 1 : 0.75));
      if (p.tx !== null) { ctx.shadowColor = accent; ctx.shadowBlur = 8; }
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0;
    }
    if (!reduce) {
      if (!shoot && now > nextShoot) { shoot = { x: Math.random() * W * 0.6, y: Math.random() * H * 0.3, l: 0 }; }
      if (shoot) {
        shoot.l += 1; var t = shoot.l, sx = shoot.x + t * 9, sy = shoot.y + t * 4;
        var gr = ctx.createLinearGradient(sx - 90, sy - 40, sx, sy); gr.addColorStop(0, rgba(accent, 0)); gr.addColorStop(1, rgba(accent, 0.8));
        ctx.strokeStyle = gr; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx - 90, sy - 40); ctx.lineTo(sx, sy); ctx.stroke();
        if (t > 70) { shoot = null; nextShoot = now + 7000 + Math.random() * 7000; }
      }
    }
    if (running && !reduce) requestAnimationFrame(frame);
  }
  readColors(); resize();
  window.addEventListener('resize', resize);
  window.addEventListener('themechange', function () { readColors(); if (reduce) frame(0); });
  window.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; } });
  document.addEventListener('pointerleave', function () { mouse.x = mouse.y = -9999; });
  window.addEventListener('sky:glyph', function (e) { glyph(e.detail); });
  document.addEventListener('visibilitychange', function () {
    running = !document.hidden; if (running && !reduce) requestAnimationFrame(frame);
  });
  requestAnimationFrame(frame);
})();
