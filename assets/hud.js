/* Site behaviour: theme, nav pill, entrances, tilt, clock, timeline and the SIRENA assistant.
   Everything here is progressive: the pages read fine with JavaScript off. */
(function () {
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Theme switch
  var tbtn = document.getElementById('theme');
  function currentTheme() {
    var t = doc.getAttribute('data-theme');
    if (t) return t;
    return 'light';
  }
  function paintThemeBtn() {
    if (!tbtn) return;
    var t = currentTheme();
    tbtn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    tbtn.innerHTML = t === 'dark'
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  }
  if (tbtn) {
    paintThemeBtn();
    tbtn.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      doc.setAttribute('data-theme', next);
      try { localStorage.setItem('theme', next); } catch (e) {}
      paintThemeBtn();
      window.dispatchEvent(new Event('themechange'));
    });
  }

  // Sliding pill under the open tab
  var tabs = document.querySelector('.tabs');
  var pill = tabs && tabs.querySelector('.pill');
  function placePill() {
    var cur = tabs.querySelector('[aria-current=page]');
    if (!cur) { pill.classList.remove('on'); return; }
    var a = cur.getBoundingClientRect(), b = tabs.getBoundingClientRect();
    tabs.style.setProperty('--pl', (a.left - b.left) + 'px');
    tabs.style.setProperty('--pw', a.width + 'px');
    pill.style.top = (a.top - b.top) + 'px';
    pill.style.height = a.height + 'px';
    pill.classList.add('on');
  }
  if (pill) {
    placePill();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placePill);
    requestAnimationFrame(function () { pill.classList.add('ready'); });
    if ('ResizeObserver' in window) new ResizeObserver(placePill).observe(tabs);
    tabs.querySelectorAll('a').forEach(function (l) {
      l.addEventListener('click', function () {
        tabs.querySelectorAll('a').forEach(function (x) { x.removeAttribute('aria-current'); });
        l.setAttribute('aria-current', 'page'); placePill();
      });
    });
  }

  // Entrances: movement only, never a fade from zero
  var rises = document.querySelectorAll('.rise');
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    rises.forEach(function (el) { io.observe(el); });
  } else rises.forEach(function (el) { el.classList.add('in'); });

  // Tilt toward the pointer (mouse only)
  document.querySelectorAll('[data-tilt]').forEach(function (el) {
    if (reduce) return;
    var max = parseFloat(el.getAttribute('data-tilt')) || 6;
    el.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = el.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      el.style.setProperty('--ry', (x * max).toFixed(2) + 'deg');
      el.style.setProperty('--rx', (-y * max).toFixed(2) + 'deg');
    });
    el.addEventListener('pointerleave', function () { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });

  // Local clock
  var clocks = document.querySelectorAll('[data-clock]');
  function tick() {
    var tz = (window.SITE && SITE.profile.timezone) || 'Asia/Kolkata';
    var s = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(new Date());
    clocks.forEach(function (c) { c.textContent = s; });
  }
  if (clocks.length) { tick(); setInterval(tick, 30000); }

  // Timeline that draws itself as you scroll
  var tl = document.querySelector('.timeline');
  if (tl) {
    var drawTl = function () {
      var r = tl.getBoundingClientRect(), vh = window.innerHeight;
      var p = Math.min(1, Math.max(0, (vh * 0.75 - r.top) / r.height));
      tl.style.setProperty('--tl', (reduce ? 100 : p * 100) + '%');
    };
    drawTl(); window.addEventListener('scroll', drawTl, { passive: true });
  }

  // Ask the sky to draw a letter when a project is hovered or focused
  document.querySelectorAll('[data-glyph]').forEach(function (el) {
    var g = el.getAttribute('data-glyph');
    var on = function () { window.dispatchEvent(new CustomEvent('sky:glyph', { detail: g })); };
    var off = function () { window.dispatchEvent(new CustomEvent('sky:glyph', { detail: null })); };
    el.addEventListener('pointerenter', on); el.addEventListener('pointerleave', off);
    el.addEventListener('focusin', on); el.addEventListener('focusout', off);
  });

  // SIRENA: a scripted assistant that answers from this site's data
  var con = document.getElementById('sirena');
  if (con && window.SITE) sirena(con, window.SITE, reduce);
  else if (con) document.querySelector('.sirena-dock').hidden = true;
})();

function sirena(root, S, reduce) {
  var log = root.querySelector('.log'), form = root.querySelector('form'), input = root.querySelector('input');
  var P = S.projects, prof = S.profile;
  var tests = P.reduce(function (n, p) { var m = p.metrics.filter(function (x) { return x.label === 'Automated tests'; })[0]; return n + (m ? +m.value : 0); }, 0);
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // Links are stored with a placeholder base so saved answers still work from project pages.
  var base = '{B}', realBase = window.SITE_BASE || '';
  function fix(html) { return html.split('{B}').join(realBase); }
  function plink(p) { return '<a href="' + base + 'projects/' + p.slug + '.html">' + esc(p.title) + '</a>'; }
  function byArea(a) { return P.filter(function (p) { return p.areas.indexOf(a) >= 0; }); }
  function list(ps) { return '<ul>' + ps.map(function (p) { return '<li>' + plink(p) + ': ' + esc(p.tagline) + '</li>'; }).join('') + '</ul>'; }

  var planned = function (area) { return S.planned.filter(function (x) { return x.areas.indexOf(area) >= 0; }).map(function (x) { return esc(x.title); }).join(', '); };
  var intents = [
    { k: /\b(hi|hello|hey|namaste|yo)\b/, a: function () { return 'Hello. I can walk you through Nikhil\'s projects, skills, how he works and how to hire him. Pick a topic below or ask in your own words.'; } },
    { k: /sirena|are you (a |an )?(real|bot|human|ai)|real ai|chatbot|assistant/, a: function () { return esc(S.assistant.honesty); } },
    { k: /how (do|does|will) (you|he) work|process|approach|method|deliver|steps/, a: function () { return S.process.map(function (s, i) { return (i + 1) + '. <b>' + esc(s.step) + '</b>: ' + esc(s.text); }).join('<br>'); } },
    { k: /hire|cost|rate|price|budget|available|availability|freelanc|contract|upwork|quote|start a project/, a: function () { return esc(prof.availability) + ' The quickest route is <a href="' + prof.upwork + '" target="_blank" rel="noopener">his Upwork profile</a>. Send the problem, a data sample and what done looks like; he replies with a scoped plan.'; } },
    { k: /contact|email|reach|message|talk|call|meet|time ?zone/, a: function () { return 'Message him on <a href="' + prof.upwork + '" target="_blank" rel="noopener">Upwork</a> or see the code on <a href="' + prof.github + '" target="_blank" rel="noopener">GitHub</a>. He is in ' + esc(prof.location) + ' (' + esc(prof.tzLabel) + ') and works async with any time zone.'; } },
    { k: /pyspark|spark|databricks|azure|cloud/, a: function () { return 'He uses PySpark, ETL tooling and Azure (AZ-900) professionally. That code is private, so the <a href="' + base + 'skills.html">skills page</a> lists them as "used professionally" rather than linking a repo. Public data work:' + list(byArea('data')); } },
    { k: /secur|cyber|leak|secret|devsecops|vulnerab|pii|threat|attack|soc\b/, a: function () { return 'Security work, defensive only:' + list(byArea('security')) + 'Planned next: ' + planned('security') + '. Planned means not built yet.'; } },
    { k: /\bai\b|llm|gpt|openai|claude|agent|embedding|chat|prompt|\bml\b|machine learning/, a: function () { return 'AI work, with guardrails in front of the model:' + list(byArea('ai')) + 'Planned next: ' + planned('ai') + '.'; } },
    { k: /data|etl|pipeline|pandas|duckdb|csv|excel|ingest|warehouse/, a: function () { return 'Data engineering:' + list(byArea('data')); } },
    { k: /test|\bci\b|quality|reliab|proof|trust|verify/, a: function () { return 'Every project has its own pytest suite and a GitHub Actions run you can open. In total: ' + tests + ' tests across ' + P.length + ' repos. Numbers on each project page name their source.'; } },
    { k: /skill|stack|tech|language|python|fastapi|tool|know/, a: function () { var ev = []; S.skills.forEach(function (g) { g.items.forEach(function (i) { if (i.level === 'evidenced') ev.push(i.name); }); }); return 'Skills backed by a public repo: ' + esc(ev.join(', ')) + '. The <a href="' + base + 'skills.html">skills page</a> links each one to the project that proves it.'; } },
    { k: /project|portfolio|built|build|show|repo|github|work/, a: function () { return P.length + ' public projects, ' + tests + ' automated tests between them, all running CI on GitHub:' + list(P); } },
    { k: /who|about|background|experience|nikhil/, a: function () { return esc(prof.name) + ' is a ' + esc(prof.headline) + ', based in ' + esc(prof.location) + '. More on the <a href="' + base + 'about.html">about page</a>.'; } }
  ];
  P.forEach(function (p) {
    var words = (p.aliases || [p.slug]).map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
    intents.splice(2, 0, { k: new RegExp('\\b(' + words.join('|') + ')'), a: function () {
      return '<b>' + esc(p.title) + '</b>. ' + esc(p.blurb) + ' Stack: ' + esc(p.stack.join(', ')) + '. ' + plink(p) + ' · <a href="' + p.repo + '" target="_blank" rel="noopener">code</a>';
    } });
  });

  // Guard: abusive, hateful or sensitive input gets a fixed, polite redirect and is never echoed back.
  // English + Hindi/Hinglish (Latin and Devanagari). Runs before any other matching, fully in the browser.
  var LEET = { '0': 'o', '1': 'i', '!': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '8': 'b' };
  function squash(q) {
    var t = q.toLowerCase().replace(/[01!34@5$78]/g, function (c) { return LEET[c]; });
    t = t.replace(/[*_.\-~^`'"]+/g, '');           // f*ck, s.h.i.t, b-i-t-c-h
    return t.replace(/([a-z])\1{2,}/g, '$1$1');    // fuuuuck -> fuuck
  }
  var ABUSE = new RegExp('(' + [
    'fu+c?k', 'motherfuc?k', 'shit', 'bitch', 'bastard', 'ass ?hole', 'dick ?head', 'cunt', 'slut', 'whore', 'wank', 'twat', 'prick', 'pussy', 'cock ?suck',
    'retard', 'fag', 'nigg', 'chink', '\\bpaki', 'kys\\b', 'kill (yo)?ursel', 'go die', 'idiot', 'moron', 'stupid', '\\bdumb',
    'madar ?cho', 'ma+ ?chod', 'bh?en ?cho', 'beh?en ?cho', 'b+h+o+s+a?d', '\\bchut(i|y)', '\\bchu?ti?y(a|e)', '\\bgaa?nd(u|\\b)', 'gandu', '\\brandi(\\b|y)', 'haraa?m(i|zad)', 'kaa?m(e|i)+na',
    'la(v|u|w)da', '\\blund\\b', 'lodu', '\\bjhaa?t\\b', '\\bchakk(a|e)', 'hijr(a|e)', '\\bsaale\\b', 'kutt(a|e|i)\\b', 'tatti', '\\bchamaa?r', '\\bbhangi', '\\bkatu(a|e)',
    '\u092e\u093e\u0926\u0930\u091a\u094b\u0926', '\u092d\u0947\u0928\u091a\u094b\u0926', '\u092c\u0939\u0928\u091a\u094b\u0926', '\u091a\u0942\u0924\u093f\u092f\u093e', '\u0917\u093e\u0902\u0921\u0942', '\u092d\u094b\u0938\u0921\u093c?\u0940', '\u0930\u0902\u0921\u0940', '\u0939\u0930\u093e\u092e\u0940', '\u0915\u092e\u0940\u0928\u093e'
  ].join('|') + ')');
  var HARM = /suicid|kill (my ?self|me)|end (my|it all)|self.?harm|want to die|mar(na)? jaa?(u|na)/;
  var SENSITIVE = new RegExp('\\b(' + [
    'religio\\w*', 'hindu\\w*', 'muslim\\w*', 'islam\\w*', 'christian\\w*', 'sikh\\w*', 'jain', 'jews?', 'jewish', 'buddhis\\w*', 'god', 'allah', 'bhagwan', 'temple', 'mosque', 'mandir', 'masjid', 'church', 'jihad\\w*',
    'caste\\w*', 'dalit', 'brahmin\\w*', 'reservation',
    'politic\\w*', 'election\\w*', 'vote', 'modi', 'bjp', 'congress', 'gandhi', 'kejriwal', 'trump', 'biden', 'hindutva', 'pakistan\\w*', 'khalistan\\w*', 'kashmir', 'israel', 'palestin\\w*', 'war',
    'race(?! condition)', 'racis\\w*', 'gender', 'feminis\\w*', 'lgbt\\w*', 'gay', 'lesbian', 'trans(gender)?', 'abortion', 'sex\\w*', 'porn\\w*', 'nude\\w*', 'nsfw', 'drugs?', 'weed', 'terror\\w*', 'bomb\\w*', 'weapon\\w*', 'murder\\w*'
  ].join('|') + ')\\b');
  function guard(q) {
    var t = squash(q).replace(/\b([a-z]) (?=[a-z]\b)/g, '$1');
    if (HARM.test(t)) return { hide: true, a: 'I\'m only a portfolio guide, but if you are going through something hard, please talk to someone you trust. In India you can call Tele-MANAS on 14416, free and 24/7.' };
    if (ABUSE.test(t)) return { hide: true, a: 'Let\'s keep this respectful. I\'m here to talk about Nikhil\'s work: his projects, skills, how he works, or hiring him.' };
    if (SENSITIVE.test(t)) return { hide: false, a: 'I stay away from religion, caste, politics and other personal or sensitive topics, so everyone feels welcome here. I can tell you about Nikhil\'s AI, data and security projects instead.' };
    return null;
  }

  function answer(q) {
    var g = guard(q); if (g) return g.a;
    var t = q.toLowerCase();
    for (var i = 0; i < intents.length; i++) if (intents[i].k.test(t)) return intents[i].a();
    return 'I only know what is on this site, and I could not match that. Try projects, AI, data, security, skills, how he works, or hiring.';
  }
  // Conversation and open state survive page changes within this tab (sessionStorage only).
  var KEY = 'sirena:log', OPEN = 'sirena:open', hist = [];
  function store(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function add(html, who, quiet) {
    if (!quiet) { hist.push([who, html]); if (hist.length > 40) hist.shift(); store(KEY, JSON.stringify(hist)); }
    html = fix(html);
    var m = document.createElement('div');
    m.className = 'msg ' + who;
    log.appendChild(m);
    if (who === 'bot' && !reduce && !quiet) {
      // Type the plain text in, then swap in the formatted answer.
      var tmp = document.createElement('div'); tmp.innerHTML = html;
      var text = tmp.textContent, i = 0;
      var t = setInterval(function () {
        i += 3; m.textContent = text.slice(0, i); log.scrollTop = log.scrollHeight;
        if (i >= text.length) { clearInterval(t); m.innerHTML = html; log.scrollTop = log.scrollHeight; }
      }, 12);
    } else { m.innerHTML = html; }
    log.scrollTop = log.scrollHeight;
  }
  function ask(q) { if (!q.trim()) return; var g = guard(q); add(g && g.hide ? '<i>Message hidden</i>' : esc(q), 'you'); setTimeout(function () { add(answer(q), 'bot'); }, reduce ? 0 : 260); }
  form.addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); input.value = ''; });
  root.querySelectorAll('.chip').forEach(function (c) { c.addEventListener('click', function () { ask(c.textContent); }); });
  var dockEl = root.parentNode, fab = dockEl.querySelector('.sirena-fab'), closeBtn = root.querySelector('.sirena-x');
  function setOpen(on, focus) {
    root.hidden = !on; fab.setAttribute('aria-expanded', on ? 'true' : 'false');
    dockEl.classList.toggle('open', on); store(OPEN, on ? '1' : '0');
    if (on) { if (!log.children.length) add(hello(), 'bot'); log.scrollTop = log.scrollHeight; if (focus) input.focus(); }
    else if (focus) fab.focus();
  }
  fab.addEventListener('click', function () { setOpen(root.hidden, true); });
  closeBtn.addEventListener('click', function () { setOpen(false, true); });
  root.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false, true); });
  document.querySelectorAll('[data-open-sirena]').forEach(function (b) { b.addEventListener('click', function () { setOpen(true, true); }); });

  try { hist = JSON.parse(load(KEY) || '[]'); } catch (e) { hist = []; }
  // First visit ever (this browser): SIRENA opens once by itself and says hello.
  // Remembered in localStorage so it never pops up again; focus is not stolen.
  var GREETED = 'sirena:greeted', firstVisit = false;
  try { firstVisit = !localStorage.getItem(GREETED) && load(OPEN) === null; if (firstVisit) localStorage.setItem(GREETED, '1'); } catch (e) {}
  function hello() {
    var h = new Date().getHours(), sal = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    return sal + ', and welcome. I\'m ' + esc(S.assistant.name) + ', the guide to ' + esc(prof.short) + '\'s work. I can show you his AI, data and security projects, the skills behind them, or how to hire him. Pick a topic below or just ask.';
  }
  if (hist.length) hist.forEach(function (h) { add(h[1], h[0], true); });
  else if (!firstVisit) add(hello(), 'bot');
  if (load(OPEN) === '1') setOpen(true, false);
  else if (firstVisit) setTimeout(function () {
    if (root.hidden && load(OPEN) === null) setOpen(true, false);
  }, reduce ? 600 : 1800);
}

// Projects shelf: rest on a spine for 120ms (or click / Enter) to open that book.
(function () {
  var shelf = document.querySelector('[data-shelf]');
  if (!shelf) return;
  var books = [].slice.call(shelf.querySelectorAll('.book'));
  var wide = window.matchMedia('(min-width:768px)');
  function sync() {
    books.forEach(function (b) {
      var on = b.classList.contains('open'), cover = b.querySelector('.cover');
      b.querySelector('.spine').setAttribute('aria-expanded', on ? 'true' : 'false');
      if (wide.matches && !on) cover.setAttribute('inert', ''); else cover.removeAttribute('inert');
    });
  }
  var nav = document.querySelector('[data-shelf-nav]'), hold = 0;
  function navSync() {
    if (!nav) return;
    var over = wide.matches && shelf.scrollWidth > shelf.clientWidth + 4;
    nav.hidden = !over;
    var bt = nav.querySelectorAll('button');
    bt[0].disabled = shelf.scrollLeft < 4;
    bt[1].disabled = shelf.scrollLeft + shelf.clientWidth > shelf.scrollWidth - 4;
  }
  // Once the open book has finished growing, slide the shelf so the whole book is in view.
  function reveal(b) {
    if (!wide.matches) return;
    setTimeout(function () {
      var l = b.offsetLeft, r = l + b.offsetWidth, vl = shelf.scrollLeft, vr = vl + shelf.clientWidth, to = null;
      if (r > vr) to = r - shelf.clientWidth + 8; else if (l < vl) to = l - 8;
      if (to !== null) { hold = Date.now() + 900; shelf.scrollTo({ left: Math.max(0, to) }); }
      navSync();
    }, 580);
  }
  function open(b, focus) {
    if (b.classList.contains('open')) return;
    books.forEach(function (x) { x.classList.toggle('open', x === b); });
    sync();
    reveal(b);
    if (focus) { var a = b.querySelector('.cover a'); if (a) setTimeout(function () { a.focus({ preventScroll: true }); }, 60); }
  }
  if (nav) [].forEach.call(nav.querySelectorAll('button'), function (x) {
    x.addEventListener('click', function () { shelf.scrollBy({ left: +x.getAttribute('data-dir') * shelf.clientWidth * 0.7 }); });
  });
  shelf.addEventListener('scroll', function () { clearTimeout(shelf._t); shelf._t = setTimeout(navSync, 80); }, { passive: true });
  window.addEventListener('resize', navSync);
  books.forEach(function (b) {
    var sp = b.querySelector('.spine'), t;
    sp.addEventListener('pointerenter', function (e) { if (e.pointerType === 'touch' || Date.now() < hold) return; t = setTimeout(function () { open(b, false); }, 120); });
    sp.addEventListener('pointerleave', function () { clearTimeout(t); });
    sp.addEventListener('click', function (e) { clearTimeout(t); open(b, e.detail === 0); });
  });
  // Auto-fit: on desktop the shelf grows to the tallest cover, so a longer title or blurb
  // never gets cut off. Capped near the screen height; past that the cover scrolls inside.
  var desk = window.matchMedia('(min-width:1024px)');
  function fit() {
    shelf.style.minHeight = '';
    if (!desk.matches) return;
    var need = 0;
    books.forEach(function (b) {
      var ci = b.querySelector('.cover-in');
      if (!ci) return;
      var mh = ci.style.maxHeight;
      ci.style.maxHeight = 'none';
      need = Math.max(need, ci.scrollHeight);
      ci.style.maxHeight = mh;
    });
    var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    var pad = parseFloat(getComputedStyle(shelf).paddingBottom) || 0;
    need = Math.ceil(need + 2.8 * rem + pad + 4);
    var cap = Math.max(window.innerHeight * 0.92, 30 * rem);
    if (need > shelf.clientHeight) shelf.style.minHeight = Math.min(need, cap) + 'px';
  }
  var ft;
  function refit() { clearTimeout(ft); ft = setTimeout(fit, 120); }
  window.addEventListener('resize', refit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  function both() { sync(); navSync(); fit(); }
  (wide.addEventListener ? wide.addEventListener('change', both) : wide.addListener(both));
  (desk.addEventListener ? desk.addEventListener('change', fit) : desk.addListener(fit));
  both();
})();

// Skills globe: plain Canvas 2D. Perspective, depth order and parallax dust make it read as a ball.
(function () {
  var cv = document.getElementById('globe');
  if (!cv || !window.SITE) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ctx = null; try { ctx = cv.getContext('2d'); } catch (e) {}
  var S = window.SITE, groups = S.skills;
  var btns = [].slice.call(document.querySelectorAll('.gbtn')), cards = [].slice.call(document.querySelectorAll('.gcard'));
  var active = 0, picked = null;
  function fib(n, i) { var y = 1 - (i + 0.5) * 2 / n, r = Math.sqrt(1 - y * y), t = i * Math.PI * (3 - Math.sqrt(5)); return [Math.cos(t) * r, y, Math.sin(t) * r]; }
  var labels = [], onSphere = [], orbit = [];
  groups.forEach(function (g, gi) { g.items.forEach(function (it) { (it.level === 'learning' ? orbit : onSphere).push({ name: it.name, level: it.level, g: gi }); }); });
  onSphere.forEach(function (l, i) { var p = fib(onSphere.length, i); l.p = p; l.r = 1; labels.push(l); });
  orbit.forEach(function (l, i) { var a = i / Math.max(orbit.length, 1) * Math.PI * 2 + 0.4; l.p = [Math.cos(a), 0.18 * Math.sin(a * 2), Math.sin(a)]; l.r = 1.3; labels.push(l); });
  var dots = []; for (var i = 0; i < 520; i++) dots.push(fib(520, i));
  var dust = []; for (i = 0; i < 70; i++) dust.push([Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random()]);
  var rotY = 0.6, rotX = -0.25, vy = reduce ? 0 : 0.0025, vx = 0, W = 0, H = 0, R = 0, dpr = 1, col = {};
  function colors() { var cs = getComputedStyle(document.documentElement); ['accent', 'bright', 'ink', 'muted', 'raised', 'rule-strong', 'pass', 'warm'].forEach(function (k) { col[k] = cs.getPropertyValue('--' + k).trim(); }); }
  function size() { var b = cv.getBoundingClientRect(); dpr = Math.min(window.devicePixelRatio || 1, 2); W = b.width; H = b.height; cv.width = W * dpr; cv.height = H * dpr; R = Math.min(W, H) * (W < 500 ? 0.3 : 0.34); }
  function proj(p, r) {
    var x = p[0] * r, y = p[1] * r, z = p[2] * r;
    var cy = Math.cos(rotY), sy = Math.sin(rotY), x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
    var cx = Math.cos(rotX), sx = Math.sin(rotX), y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
    var cam = 3.4, s = cam / (cam - z2);
    return { x: W / 2 + x1 * R * s, y: H / 2 + y2 * R * s, z: z2, s: s };
  }
  function cage(front) {
    ctx.lineWidth = 1; ctx.strokeStyle = col.accent; ctx.globalAlpha = front ? 0.38 : 0.1;
    for (var lat = -75; lat <= 75; lat += 15) { ctx.beginPath(); var first = true; for (var lo = 0; lo <= 360; lo += 6) { var a = lat * Math.PI / 180, b = lo * Math.PI / 180, q = proj([Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)], 1); if ((q.z >= 0) !== front) { first = true; continue; } if (first) { ctx.moveTo(q.x, q.y); first = false; } else ctx.lineTo(q.x, q.y); } ctx.stroke(); }
    for (lo = 0; lo < 360; lo += 15) { ctx.beginPath(); first = true; for (lat = -90; lat <= 90; lat += 6) { a = lat * Math.PI / 180; b = lo * Math.PI / 180; q = proj([Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)], 1); if ((q.z >= 0) !== front) { first = true; continue; } if (first) { ctx.moveTo(q.x, q.y); first = false; } else ctx.lineTo(q.x, q.y); } ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  var hit = [];
  function pill(l, q) {
    if (q.z < -0.25) { ctx.globalAlpha = l.g === active ? 0.45 : 0.18; ctx.fillStyle = col.accent; ctx.beginPath(); ctx.arc(q.x, q.y, 2.5 * q.s, 0, 7); ctx.fill(); ctx.globalAlpha = 1; return; }
    var on = l.g === active, fs = Math.max(8, (q.z < 0 ? 9.5 : 11.5) * q.s * Math.min(1, Math.max(0.6, W / 520)));
    ctx.font = '600 ' + fs + 'px ui-monospace,Menlo,Consolas,monospace';
    var w = ctx.measureText(l.name).width + fs * 1.6, h = fs * 2.1, x = q.x - w / 2, y = q.y - h / 2;
    var depth = Math.max(0, Math.min(1, (q.z + 1) / 2)), alpha = (on ? 1 : 0.4) * (q.z < 0 ? 0.12 + 0.3 * depth : 0.55 + 0.45 * depth);
    ctx.globalAlpha = alpha; ctx.fillStyle = col.raised; ctx.strokeStyle = l.level === 'evidenced' ? col.pass : l.level === 'professional' ? col.accent : col.muted;
    ctx.lineWidth = picked === l.name ? 2 : 1; ctx.setLineDash(l.level === 'learning' ? [3, 3] : []);
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, h / 2); else ctx.rect(x, y, w, h); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = col.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(l.name, q.x, q.y + 0.5);
    ctx.globalAlpha = 1; hit.push({ l: l, x: x, y: y, w: w, h: h, z: q.z });
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = col.muted; dust.forEach(function (d) { var px = ((d[0] * W * 0.6 - rotY * 40 * d[2]) % (W * 0.6) + W * 0.6) % (W * 0.6) - W * 0.3; ctx.globalAlpha = 0.25 + d[2] * 0.3; ctx.fillRect(W / 2 + px * 1.6, H / 2 + d[1] * H * 0.48, 1.4, 1.4); });
    ctx.globalAlpha = 1;
    var g = ctx.createRadialGradient(W / 2, H / 2, R * 0.2, W / 2, H / 2, R * 1.15); g.addColorStop(0, 'transparent'); g.addColorStop(1, col.accent); ctx.globalAlpha = 0.08; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(W / 2, H / 2, R * 1.15, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
    cage(false);
    dots.forEach(function (d) { var q = proj(d, 1); ctx.globalAlpha = q.z < 0 ? 0.12 : 0.45; ctx.fillStyle = col.bright; ctx.fillRect(q.x - 0.8, q.y - 0.8, 1.6, 1.6); });
    ctx.globalAlpha = 0.35; ctx.strokeStyle = col['rule-strong']; ctx.setLineDash([4, 6]); ctx.beginPath();
    for (var a = 0; a <= 64; a++) { var t = a / 64 * Math.PI * 2, q = proj([Math.cos(t), 0, Math.sin(t)], 1.3); a ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); } ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    hit = [];
    labels.map(function (l) { return { l: l, q: proj(l.p, l.r) }; }).sort(function (a, b) { return a.q.z - b.q.z; }).forEach(function (o) { if (o.q.z < 0) pill(o.l, o.q); });
    cage(true);
    labels.map(function (l) { return { l: l, q: proj(l.p, l.r) }; }).sort(function (a, b) { return a.q.z - b.q.z; }).forEach(function (o) { if (o.q.z >= 0) pill(o.l, o.q); });
  }
  var visible = true, dragging = false, last = null, moved = 0, frame = 0;
  function tick() {
    if (visible) {
      if (!dragging) { rotY += vy; rotX += vx; vx *= 0.95; if (!reduce) vy = vy * 0.95 + 0.0025 * 0.05; else vy *= 0.95; rotX = Math.max(-1.1, Math.min(1.1, rotX)); }
      if (++frame % 60 === 0) colors();
      draw();
    }
    requestAnimationFrame(tick);
  }
  function setGroup(i) { active = i; btns.forEach(function (b, j) { b.setAttribute('aria-pressed', j === i ? 'true' : 'false'); }); cards.forEach(function (c, j) { c.classList.toggle('on', j === i); }); }
  btns.forEach(function (b, i) { b.addEventListener('click', function () { picked = null; setGroup(i); }); });
  cv.addEventListener('pointerdown', function (e) { dragging = true; moved = 0; last = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', function (e) { if (!dragging) return; var dx = e.clientX - last[0], dy = e.clientY - last[1]; moved += Math.abs(dx) + Math.abs(dy); vy = dx * 0.006; vx = dy * 0.006; rotY += vy; rotX = Math.max(-1.1, Math.min(1.1, rotX + vx)); last = [e.clientX, e.clientY]; });
  cv.addEventListener('pointerup', function (e) {
    dragging = false; if (moved > 6) return;
    var b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, best = null;
    hit.forEach(function (h) { if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h && (!best || h.z > best.z)) best = h; });
    if (best) { picked = best.l.name; setGroup(best.l.g); var row = document.querySelector('.gcard.on [data-skill="' + picked.replace(/"/g, '') + '"]'); document.querySelectorAll('.skill.hot').forEach(function (r) { r.classList.remove('hot'); }); if (row) row.classList.add('hot'); }
  });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }).observe(cv);
  document.addEventListener('visibilitychange', function () { visible = !document.hidden; });
  window.addEventListener('resize', size);
  new MutationObserver(colors).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  if (ctx) { colors(); size(); tick(); } else cv.parentNode.hidden = true;
})();

/* About portrait rig: tilt + parallax following the pointer */
(function () {
  var rig = document.querySelector('[data-rig]');
  if (!rig || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var raf = 0, tx = 0, ty = 0;
  function apply() { raf = 0; rig.style.setProperty('--ry', (tx * 14).toFixed(2) + 'deg'); rig.style.setProperty('--rx', (-ty * 14).toFixed(2) + 'deg'); rig.style.setProperty('--px', (tx * 14).toFixed(1) + 'px'); rig.style.setProperty('--py', (ty * 14).toFixed(1) + 'px'); }
  window.addEventListener('pointermove', function (e) {
    var r = rig.getBoundingClientRect(); var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    var near = Math.abs(e.clientX - cx) < r.width * 1.4 && Math.abs(e.clientY - cy) < r.height * 1.2;
    if (near) { tx = Math.max(-1, Math.min(1, (e.clientX - cx) / (r.width / 1.4))); ty = Math.max(-1, Math.min(1, (e.clientY - cy) / (r.height / 1.4))); rig.classList.add('live'); }
    else { tx = 0; ty = 0; rig.classList.remove('live'); }
    if (!raf) raf = requestAnimationFrame(apply);
  }, { passive: true });
  rig.addEventListener('click', function () { rig.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.35)' }, { filter: 'brightness(1)' }], { duration: 500 }); });
})();

/* About: draw the horizontal process line when it scrolls into view */
(function () {
  var f = document.querySelector('[data-flow]'); if (!f) return;
  if (!('IntersectionObserver' in window)) { f.classList.add('on'); return; }
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { f.classList.add('on'); io.disconnect(); } }); }, { threshold: .4 });
  io.observe(f);
})();
