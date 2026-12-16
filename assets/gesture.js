/* Hand-gesture control for the portfolio.
 * Opt-in: nothing touches the camera until the visitor presses "Turn on camera".
 * Hand tracking runs in this browser with MediaPipe (WebAssembly). No video frame is
 * recorded, stored or sent anywhere.
 *
 * Gestures
 *   move hand ............ move the cursor (index finger and thumb)
 *   pinch (thumb+index) .. click; pinch and move to drag (the skills globe)
 *   fist, move up/down ... grab and scroll the page (sideways on the bookshelf)
 *   thumb up / down ...... scroll up / down
 *   open palm swipe ...... swipe left for the next page, right for the previous
 *   victory (two fingers)  open or close SIRENA
 *   rock sign (🤟) ....... switch light / dark theme
 *   Esc or "Stop" ........ turn the camera off
 */
(function () {
  'use strict';
  var BASE = window.SITE_BASE || '';
  // MediaPipe runtime (Apache 2.0) from jsDelivr and the model from Google, both version-pinned.
  // They are fetched only after a visitor turns gestures on; video frames never leave the browser.
  var MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/';
  var MODEL = 'https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task';
  var NAV = ['index.html', 'projects.html', 'skills.html', 'about.html'];
  var NAV_LABEL = ['Home', 'Projects', 'Skills', 'About'];
  var supported = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

  function ss(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }

  /* ---------- styles ---------- */
  var css = [
    '.gx-btn[aria-pressed=true]{color:var(--accent);border-color:var(--accent);box-shadow:0 0 14px -4px var(--bright)}',
    '.gx-cursor{position:fixed;left:0;top:0;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;border:2px solid var(--accent);',
    ' background:color-mix(in srgb,var(--accent) 14%,transparent);box-shadow:0 0 18px -2px var(--bright);pointer-events:none;z-index:9999;',
    ' transition:width .12s,height .12s,margin .12s,background .12s,opacity .2s;opacity:0}',
    '.gx-cursor.on{opacity:1}',
    '.gx-cursor::after{content:"";position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:var(--accent)}',
    '.gx-cursor.pinch{width:22px;height:22px;margin:-11px 0 0 -11px;background:var(--accent)}',
    '.gx-cursor.grab{border-style:dashed;width:44px;height:44px;margin:-22px 0 0 -22px}',
    '.gx-hot{outline:2px solid var(--accent)!important;outline-offset:3px}',
    '.gx-panel,.gx-invite{position:fixed;left:1.25rem;bottom:1.25rem;z-index:61;width:236px;border-radius:16px;',
    ' border:1px solid color-mix(in srgb,var(--accent) 40%,var(--rule));background:color-mix(in srgb,var(--raised) 94%,transparent);color:var(--ink);',
    ' box-shadow:0 10px 30px -12px rgba(0,0,0,.55),0 0 24px -10px var(--bright);backdrop-filter:blur(10px);font:var(--s-sm)/1.45 var(--sans);overflow:hidden}',
    '.gx-panel[hidden],.gx-invite[hidden],.gx-pill[hidden]{display:none}',
    '.gx-pill{position:fixed;left:1.25rem;bottom:1.25rem;z-index:61;display:inline-flex;align-items:center;gap:.4rem;padding:.4rem .7rem .4rem .5rem;border-radius:999px;',
    ' border:1px solid var(--rule-strong);background:color-mix(in srgb,var(--raised) 88%,transparent);color:var(--soft);font:600 var(--s-2xs)/1 var(--sans);',
    ' cursor:pointer;opacity:.8;backdrop-filter:blur(8px);transition:opacity .2s,color .2s,border-color .2s}',
    '.gx-pill:hover,.gx-pill:focus-visible{opacity:1;color:var(--accent);border-color:var(--accent)}',
    '.gx-pill svg{width:16px;height:16px}',
    '.gx-view{position:relative;aspect-ratio:4/3;background:#000}',
    '.gx-view video,.gx-view canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scaleX(-1)}',
    '.gx-view video{opacity:.55}',
    '.gx-row{display:flex;align-items:center;gap:.5rem;padding:.55rem .7rem}',
    '.gx-state{flex:1;font:600 var(--s-2xs)/1.3 var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--accent)}',
    '.gx-panel button,.gx-invite button{font:600 var(--s-2xs)/1 var(--sans);padding:.45rem .6rem;border-radius:9px;border:1px solid var(--rule-strong);background:transparent;color:var(--ink);cursor:pointer}',
    '.gx-panel button:hover,.gx-invite button:hover{border-color:var(--accent);color:var(--accent)}',
    '.gx-invite .gx-go{background:var(--accent);color:var(--accent-ink);border-color:var(--accent)}',
    '.gx-invite .gx-go:hover{color:var(--accent-ink)}',
    '.gx-help{margin:0;padding:.1rem .8rem .7rem 1.8rem;font-size:var(--s-2xs);color:var(--soft)}',
    '.gx-help[hidden]{display:none}',
    '.gx-help b{color:var(--ink);font-weight:600}',
    '.gx-invite{padding:.9rem .9rem .8rem}',
    '.gx-invite h2{margin:0 0 .3rem;font-size:var(--s-sm);display:flex;gap:.45rem;align-items:center}',
    '.gx-invite p{margin:0 0 .7rem;color:var(--soft);font-size:var(--s-2xs)}',
    '.gx-invite .gx-acts{display:flex;gap:.5rem}',
    '.gx-toast{position:fixed;left:50%;top:5.5rem;transform:translateX(-50%);z-index:9998;padding:.5rem .9rem;border-radius:999px;background:var(--accent);color:var(--accent-ink);',
    ' font:600 var(--s-sm)/1 var(--sans);pointer-events:none;opacity:0;transition:opacity .2s}',
    '.gx-toast.on{opacity:1}',
    /* style.css makes every body child position:relative;z-index:1, so restate these with a stronger selector */
    'body>.gx-cursor:not(#sky){position:fixed;z-index:9999}body>.gx-toast:not(#sky){position:fixed;z-index:9998}',
    'body>.gx-panel:not(#sky),body>.gx-invite:not(#sky),body>.gx-pill:not(#sky){position:fixed;z-index:61}body>.gx-live:not(#sky){position:absolute}',
    '@media (max-width:640px){.gx-panel{width:168px;left:.75rem;bottom:.75rem}.gx-help{display:none}.gx-invite{left:.75rem;right:.75rem;bottom:5rem;width:auto}}'
  ].join('\n');
  var st = document.createElement('style'); st.id = 'gx-style'; st.textContent = css; document.head.appendChild(st);

  var HAND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 11V6a2 2 0 0 0-4 0v5"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/></svg>';

  /* ---------- UI ---------- */
  var tools = document.querySelector('.tools');
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'icon-btn gx-btn'; btn.setAttribute('aria-pressed', 'false');
  btn.setAttribute('aria-label', 'Control this site with hand gestures (uses your camera)'); btn.title = 'Hand gestures';
  btn.innerHTML = HAND;
  if (tools) tools.insertBefore(btn, document.getElementById('theme') || tools.firstChild);

  var cursor = document.createElement('div'); cursor.className = 'gx-cursor'; cursor.setAttribute('aria-hidden', 'true');
  var toast = document.createElement('div'); toast.className = 'gx-toast'; toast.setAttribute('aria-hidden', 'true');
  var live = document.createElement('div'); live.className = 'sr gx-live'; live.setAttribute('aria-live', 'polite');

  var panel = document.createElement('section');
  panel.className = 'gx-panel'; panel.hidden = true; panel.setAttribute('aria-label', 'Hand gesture control');
  panel.innerHTML =
    '<div class="gx-view"><video playsinline muted></video><canvas></canvas></div>' +
    '<div class="gx-row"><span class="gx-state">Starting…</span><button type="button" class="gx-hb" aria-expanded="true">Help</button><button type="button" class="gx-stop">Stop</button></div>' +
    '<ul class="gx-help">' +
    '<li><b>Move</b> your hand to move the cursor</li>' +
    '<li><b>Pinch</b> thumb and index to click</li>' +
    '<li><b>Pinch and move</b> to drag the globe</li>' +
    '<li><b>Fist</b> and move to scroll</li>' +
    '<li><b>Thumb up / down</b> to scroll</li>' +
    '<li><b>Swipe</b> open palm left / right to change page</li>' +
    '<li><b>✌ Victory</b> opens SIRENA</li>' +
    '<li><b>🤟</b> switches the theme</li></ul>';
  var invite = document.createElement('section');
  invite.className = 'gx-invite'; invite.hidden = true; invite.setAttribute('aria-label', 'Try hand gestures');
  invite.innerHTML =
    '<h2>' + HAND.replace('<svg', '<svg width="18" height="18"') + 'Browse with your hands</h2>' +
    '<p>Allow the camera and move, click and scroll this site with hand gestures. Tracking runs in your browser; no video is recorded or sent.</p>' +
    '<div class="gx-acts"><button type="button" class="gx-go">Turn on camera</button><button type="button" class="gx-no">Not now</button></div>';
  var pill = document.createElement('button');
  pill.type = 'button'; pill.className = 'gx-pill'; pill.hidden = true;
  pill.setAttribute('aria-label', 'Turn on hand gestures (uses your camera)');
  pill.innerHTML = HAND + '<span>Gestures</span>';
  [cursor, toast, live, panel, invite, pill].forEach(function (n) { document.body.appendChild(n); });

  var video = panel.querySelector('video'), cv = panel.querySelector('canvas'), cx = cv.getContext('2d');
  var stateEl = panel.querySelector('.gx-state'), help = panel.querySelector('.gx-help'), hb = panel.querySelector('.gx-hb');
  if (window.innerWidth < 900 || ls('gx-help') === 'closed') { help.hidden = true; hb.setAttribute('aria-expanded', 'false'); }
  hb.addEventListener('click', function () { help.hidden = !help.hidden; hb.setAttribute('aria-expanded', String(!help.hidden)); ls('gx-help', help.hidden ? 'closed' : null); });
  panel.querySelector('.gx-stop').addEventListener('click', function () { stop(true); });
  invite.querySelector('.gx-go').addEventListener('click', function () { invite.hidden = true; ls('gx-invite', 'done'); start(); });
  invite.querySelector('.gx-no').addEventListener('click', function () { invite.hidden = true; ls('gx-invite', 'no'); syncPill(); pill.focus(); });
  pill.addEventListener('click', function () { ls('gx-invite', 'done'); start(); });
  // The small "Gestures" pill is the way back in whenever the camera is off and nothing else is showing.
  function syncPill() { pill.hidden = !supported || running || starting || !panel.hidden || !invite.hidden; }
  btn.addEventListener('click', function () { if (running || starting) stop(true); else { invite.hidden = true; ls('gx-invite', 'done'); start(); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && (running || starting) && !document.querySelector('.sirena-dock.open')) stop(true); });

  function say(t) { stateEl.textContent = t; }
  var toastT;
  function flash(t) { toast.textContent = t; toast.classList.add('on'); live.textContent = t; clearTimeout(toastT); toastT = setTimeout(function () { toast.classList.remove('on'); }, 1100); }

  /* ---------- camera + model ---------- */
  var running = false, starting = false, stream = null, recognizer = null, raf = 0, lastVT = -1;

  function start() {
    if (!supported) { panel.hidden = false; say('Camera not available here'); return; }
    if (!window.isSecureContext) { panel.hidden = false; say('Needs HTTPS for camera'); return; }
    starting = true; panel.hidden = false; invite.hidden = true; syncPill(); btn.setAttribute('aria-pressed', 'true'); say('Waiting for camera…');
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false })
      .then(function (s) {
        stream = s; video.srcObject = s; return video.play();
      })
      .then(function () { say('Loading hand tracking…'); return loadModel(); })
      .then(function () {
        if (!starting) return;
        starting = false; running = true; ss('gx', 'on'); ls('gx-invite', 'done');
        cv.width = video.videoWidth || 640; cv.height = video.videoHeight || 480;
        say('Show your hand'); flash('Gestures on');
        loop();
      })
      .catch(function (err) {
        var n = err && err.name;
        stopStream(); starting = false; running = false; btn.setAttribute('aria-pressed', 'false'); ss('gx', null);
        say(n === 'NotAllowedError' ? 'Camera blocked. Allow it in the address bar' : n === 'NotFoundError' ? 'No camera found' : 'Could not start: ' + (err && err.message || n || 'error'));
        if (window.console) console.warn('[gestures]', err);
      });
  }

  var modelP = null;
  function loadModel() {
    if (modelP) return modelP;
    modelP = import(MP + 'vision_bundle.mjs').then(function (v) {
      return v.FilesetResolver.forVisionTasks(MP + 'wasm').then(function (fs) {
        function make(delegate) {
          return v.GestureRecognizer.createFromOptions(fs, {
            baseOptions: { modelAssetPath: MODEL, delegate: delegate },
            runningMode: 'VIDEO', numHands: 1,
            minHandDetectionConfidence: 0.6, minHandPresenceConfidence: 0.6, minTrackingConfidence: 0.5
          });
        }
        return make('GPU').catch(function () { return make('CPU'); });
      });
    }).then(function (r) { recognizer = r; return r; });
    modelP.catch(function () { modelP = null; });
    return modelP;
  }

  function stopStream() { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; video.srcObject = null; }
  function stop(byUser) {
    cancelAnimationFrame(raf); running = false; starting = false; stopStream(); releasePinch(false); setHover(null);
    cursor.className = 'gx-cursor'; panel.hidden = true; btn.setAttribute('aria-pressed', 'false');
    ss('gx', null); syncPill(); if (byUser) { flash('Gestures off'); pill.focus(); }
  }

  /* ---------- per-frame ---------- */
  var sx = innerWidth / 2, sy = innerHeight / 2, seen = 0, lostAt = 0;
  function loop() {
    raf = requestAnimationFrame(loop);
    if (!running || document.hidden || video.readyState < 2 || video.currentTime === lastVT) return;
    lastVT = video.currentTime;
    var res;
    try { res = recognizer.recognizeForVideo(video, performance.now()); } catch (e) { return; }
    draw(res);
    var lm = res.landmarks && res.landmarks[0];
    var now = performance.now();
    if (!lm) {
      if (seen && now - lostAt > 400) { seen = 0; cursor.classList.remove('on'); releasePinch(false); setHover(null); grabbing = null; say('Show your hand'); }
      if (seen && !lostAt) lostAt = now;
      return;
    }
    lostAt = 0; seen = 1;
    var g = res.gestures && res.gestures[0] && res.gestures[0][0];
    var name = g && g.score > 0.55 ? g.categoryName : 'None';
    handle(lm, name, now);
  }

  function draw(res) {
    cx.clearRect(0, 0, cv.width, cv.height);
    var lm = res.landmarks && res.landmarks[0]; if (!lm) return;
    var col = getComputedStyle(document.documentElement).getPropertyValue('--bright').trim() || '#5cdcff';
    var bones = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
    cx.strokeStyle = col; cx.lineWidth = 3; cx.beginPath();
    bones.forEach(function (b) { cx.moveTo(lm[b[0]].x * cv.width, lm[b[0]].y * cv.height); cx.lineTo(lm[b[1]].x * cv.width, lm[b[1]].y * cv.height); });
    cx.stroke(); cx.fillStyle = '#fff';
    lm.forEach(function (p) { cx.beginPath(); cx.arc(p.x * cv.width, p.y * cv.height, 3, 0, 6.3); cx.fill(); });
  }

  function d(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  var pinched = false, downEl = null, downXY = null, grabbing = null, held = { name: '', since: 0 }, coolUntil = 0, swipe = [];

  function handle(lm, name, now) {
    var size = d(lm[0], lm[9]) || 0.1;
    var pr = d(lm[4], lm[8]) / size;
    var mid = { x: (lm[4].x + lm[8].x) / 2, y: (lm[4].y + lm[8].y) / 2 };
    // Mirror x; use the middle of the frame so the whole screen is in reach.
    var tx = clamp(((1 - mid.x) - 0.18) / 0.64) * innerWidth;
    var ty = clamp((mid.y - 0.15) / 0.6) * innerHeight;
    var k = pinched ? 0.25 : 0.4;
    var px = sx, py = sy;
    sx += (tx - sx) * k; sy += (ty - sy) * k;
    cursor.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px)';
    cursor.classList.add('on');

    // Pinch with hysteresis.
    if (!pinched && pr < 0.32 && name !== 'Closed_Fist') { pinched = true; pinchDown(); }
    else if (pinched && pr > 0.5) { releasePinch(true); }

    var isFist = name === 'Closed_Fist' && !pinched;
    cursor.classList.toggle('pinch', pinched);
    cursor.classList.toggle('grab', isFist);

    if (pinched) { say('Pinch'); fire(downEl || document.elementFromPoint(sx, sy), 'pointermove'); return; }

    hoverAt();

    // Grab-scroll with a fist.
    if (isFist) {
      var wy = lm[0].y, wx = 1 - lm[0].x;
      if (!grabbing) grabbing = { y: wy, x: wx, box: hScroller(document.elementFromPoint(sx, sy)) };
      var dy = (wy - grabbing.y) * innerHeight * 2.2, dx = (wx - grabbing.x) * innerWidth * 2.2;
      grabbing.y = wy; grabbing.x = wx;
      scrollNow(window, 0, -dy);
      if (grabbing.box) scrollNow(grabbing.box, -dx, 0);
      say('Grab to scroll'); swipe = []; return;
    }
    grabbing = null;

    if (name === 'Thumb_Up') { scrollNow(window, 0, -16); say('Scrolling up'); swipe = []; return; }
    if (name === 'Thumb_Down') { scrollNow(window, 0, 16); say('Scrolling down'); swipe = []; return; }

    // Held poses.
    if (name !== held.name) held = { name: name, since: now };
    if (now > coolUntil && now - held.since > 550) {
      if (name === 'Victory') { coolUntil = now + 1500; var fab = document.querySelector('.sirena-fab'); if (fab) { fab.click(); flash('SIRENA'); } return; }
      if (name === 'ILoveYou') { coolUntil = now + 1500; var tb = document.getElementById('theme'); if (tb) { tb.click(); flash('Theme switched'); } return; }
    }

    // Open-palm swipe changes page.
    if (name === 'Open_Palm') {
      swipe.push({ x: 1 - lm[0].x, t: now });
      while (swipe.length && now - swipe[0].t > 380) swipe.shift();
      var dxs = swipe.length > 2 ? swipe[swipe.length - 1].x - swipe[0].x : 0;
      if (now > coolUntil && Math.abs(dxs) > 0.28) { coolUntil = now + 1400; swipe = []; go(dxs < 0 ? 1 : -1); return; }
      say('Open palm: swipe to change page');
    } else { swipe = []; say(name === 'None' ? 'Tracking' : name.replace('_', ' ')); }
  }

  // The site sets scroll-behavior:smooth; per-frame scrolling must be instant or the steps cancel each other.
  function scrollNow(t, x, y) { t.scrollBy({ left: x, top: y, behavior: 'instant' }); }

  function go(step) {
    var path = location.pathname.split('/').pop().replace(/\.html$/, '') || 'index';
    var i = NAV.indexOf(path + '.html'); if (i < 0) i = 0;
    var j = (i + step + NAV.length) % NAV.length;
    flash((step > 0 ? '→ ' : '← ') + NAV_LABEL[j]);
    setTimeout(function () { location.href = BASE + NAV[j]; }, 250);
  }

  function hScroller(el) {
    for (; el && el !== document.body; el = el.parentElement) {
      var s = getComputedStyle(el);
      if (el.scrollWidth > el.clientWidth + 4 && /(auto|scroll)/.test(s.overflowX)) return el;
    }
    return null;
  }

  /* ---------- synthetic pointer events ---------- */
  function fire(el, type, extra) {
    if (!el) return;
    var o = { bubbles: !/enter|leave/.test(type), cancelable: true, composed: true, clientX: sx, clientY: sy, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: /down|move/.test(type) && pinched ? 1 : 0, view: window };
    if (extra) for (var k in extra) o[k] = extra[k];
    var E = /^pointer/.test(type) && window.PointerEvent ? PointerEvent : MouseEvent;
    try { el.dispatchEvent(new E(type, o)); } catch (e) {}
  }

  var hoverEl = null, hotEl = null;
  function chain(el) { var a = []; for (; el; el = el.parentElement) a.push(el); return a; }
  function setHover(el) {
    if (el === hoverEl) return;
    var oldC = chain(hoverEl), newC = chain(el);
    if (hoverEl) { fire(hoverEl, 'pointerout'); fire(hoverEl, 'mouseout'); }
    oldC.forEach(function (n) { if (newC.indexOf(n) < 0) { fire(n, 'pointerleave'); fire(n, 'mouseleave'); } });
    if (el) { fire(el, 'pointerover'); fire(el, 'mouseover'); }
    newC.slice().reverse().forEach(function (n) { if (oldC.indexOf(n) < 0) { fire(n, 'pointerenter'); fire(n, 'mouseenter'); } });
    hoverEl = el;
    var hot = el && el.closest('a,button,summary,[role=button],input,textarea,select,.spine');
    if (hot !== hotEl) { if (hotEl) hotEl.classList.remove('gx-hot'); if (hot) hot.classList.add('gx-hot'); hotEl = hot; }
  }
  function hoverAt() {
    var el = document.elementFromPoint(sx, sy);
    setHover(el);
    if (el) { fire(el, 'pointermove'); fire(el, 'mousemove'); }
  }

  function pinchDown() {
    downEl = document.elementFromPoint(sx, sy); downXY = [sx, sy];
    setHover(downEl);
    fire(downEl, 'pointerdown'); fire(downEl, 'mousedown');
  }
  function releasePinch(click) {
    if (!pinched) return;
    pinched = false;
    var el = downEl, moved = downXY ? Math.hypot(sx - downXY[0], sy - downXY[1]) : 0;
    downEl = null; downXY = null;
    if (!el) return;
    fire(el, 'pointerup'); fire(el, 'mouseup');
    if (!click || moved > 40) return;
    var t = el.closest('a,button,summary,label,[role=button],input,textarea,select') || el;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) { t.focus(); flash('Focused'); return; }
    if (t.tagName === 'CANVAS') return; // the globe picks on pointerup
    flash('Click');
    t.click();
  }

  document.addEventListener('visibilitychange', function () { if (document.hidden) { releasePinch(false); } });

  /* ---------- auto-start / invite ---------- */
  if (!supported) return;
  if (ss('gx') === 'on') {
    // Same tab, next page: start again. Browsers that remember the permission start without asking.
    start();
  } else if (!ls('gx-invite') && window.isSecureContext) {
    setTimeout(function () { if (!running && !starting) { invite.hidden = false; syncPill(); } }, 1800);
  } else {
    syncPill();
  }
})();
