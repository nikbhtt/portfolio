/* Site behaviour: theme, nav pill, entrances, tilt, clock, timeline and the VEGA assistant.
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
    return 'dark';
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

  // VEGA: a scripted assistant that answers from this site's data
  var con = document.getElementById('vega');
  if (con && window.SITE) vega(con, window.SITE, reduce);
})();

function vega(root, S, reduce) {
  var log = root.querySelector('.log'), form = root.querySelector('form'), input = root.querySelector('input');
  var P = S.projects, prof = S.profile;
  var tests = P.reduce(function (n, p) { var m = p.metrics.filter(function (x) { return x.label === 'Automated tests'; })[0]; return n + (m ? +m.value : 0); }, 0);
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var base = window.SITE_BASE || '';
  function plink(p) { return '<a href="' + base + 'projects/' + p.slug + '.html">' + esc(p.title) + '</a>'; }
  function byArea(a) { return P.filter(function (p) { return p.areas.indexOf(a) >= 0; }); }
  function list(ps) { return '<ul>' + ps.map(function (p) { return '<li>' + plink(p) + ': ' + esc(p.tagline) + '</li>'; }).join('') + '</ul>'; }

  var planned = function (area) { return S.planned.filter(function (x) { return x.areas.indexOf(area) >= 0; }).map(function (x) { return esc(x.title); }).join(', '); };
  var intents = [
    { k: /\b(hi|hello|hey|namaste|yo)\b/, a: function () { return 'Hello. I can walk you through Nikhil\'s projects, skills, how he works and how to hire him. Pick a topic below or ask in your own words.'; } },
    { k: /vega|are you (a |an )?(real|bot|human|ai)|real ai|chatbot|assistant/, a: function () { return esc(S.assistant.honesty); } },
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

  function answer(q) {
    var t = q.toLowerCase();
    for (var i = 0; i < intents.length; i++) if (intents[i].k.test(t)) return intents[i].a();
    return 'I only know what is on this site, and I could not match that. Try projects, AI, data, security, skills, how he works, or hiring.';
  }
  function add(html, who) {
    var m = document.createElement('div');
    m.className = 'msg ' + who;
    log.appendChild(m);
    if (who === 'bot' && !reduce) {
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
  function ask(q) { if (!q.trim()) return; add(esc(q), 'you'); setTimeout(function () { add(answer(q), 'bot'); }, reduce ? 0 : 260); }
  form.addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); input.value = ''; });
  root.querySelectorAll('.chip').forEach(function (c) { c.addEventListener('click', function () { ask(c.textContent); }); });
  add('Systems online. I\'m ' + esc(S.assistant.name) + ', the guide to ' + esc(prof.short) + '\'s work. Ask about his AI, data or security projects, or how to hire him.', 'bot');
}
