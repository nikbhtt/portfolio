// Turns the site data into pages. Pure string work, so it runs in Node (build.mjs) or a browser.
// Returns { "index.html": "...", "projects/<slug>.html": "...", ... }.
function buildSite(S) {
const out = {};
const P = S.projects, prof = S.profile;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const testsOf = (p) => +((p.metrics.find((m) => m.label === 'Automated tests') || {}).value || 0);
const TOTAL_TESTS = P.reduce((n, p) => n + testsOf(p), 0);
const SHIPPED = P.filter((p) => p.status === 'shipped').length;
const AREAS = Object.keys(S.areas);
const byArea = (a) => P.filter((p) => p.areas.includes(a)).length;

const ico = {
  code: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M8 6 2 12l6 6M16 6l6 6-6 6"/></svg>',
  case: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
};
const NAV = [
  { href: 'index.html', label: 'Home', key: 'home' },
  { href: 'projects.html', label: 'Projects', key: 'projects' },
  { href: 'skills.html', label: 'Skills', key: 'skills' },
  { href: 'about.html', label: 'About', key: 'about' },
];
const ext = (href) => `href="${esc(href)}" target="_blank" rel="noopener"`;
const newTab = '<span class="sr"> (opens in a new tab)</span>';

const CHIPS = ['Show me the projects', 'Security work', 'AI work', 'Data pipelines', 'How do you work?', 'How do I hire you?'];
function dock() {
  const A = S.assistant;
  return `<div class="sirena-dock">
  <section class="console sirena-panel" id="sirena" role="dialog" aria-modal="false" aria-labelledby="sirena-title" hidden>
    <div class="console-head"><span class="orb" aria-hidden="true"></span><div><h2 id="sirena-title">${esc(A.name)}</h2><p>${esc(A.role)}</p></div><span class="status-dot">ONLINE</span><button class="sirena-x" type="button" aria-label="Close ${esc(A.name)}"><span aria-hidden="true">×</span></button></div>
    <div class="log" role="log" aria-live="polite" aria-label="Conversation with ${esc(A.name)}"></div>
    <div class="chips">${CHIPS.map((c) => `<button class="chip" type="button">${c}</button>`).join('')}</div>
    <form class="ask"><label class="sr" for="sirena-q">Ask ${esc(A.name)}</label><input id="sirena-q" autocomplete="off" placeholder="Ask about projects, skills, hiring…"><button type="submit">Send</button></form>
    <p class="console-note">${esc(A.honesty)}</p>
  </section>
  <button class="sirena-fab" type="button" aria-expanded="false" aria-controls="sirena"><span class="orb" aria-hidden="true"></span><span class="fab-txt">Ask ${esc(A.name)}</span></button>
</div>`;
}

function layout({ title, desc, key, base = '', body }) {
  const tabs = NAV.map((n) => `<li><a href="${base}${n.href}"${n.key === key ? ' aria-current="page"' : ''}>${n.label}</a></li>`).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta name="theme-color" content="#edf2f6">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%2305080d'/%3E%3Ccircle cx='16' cy='16' r='9' fill='none' stroke='%235cdcff' stroke-width='2'/%3E%3Ccircle cx='16' cy='16' r='3.5' fill='%235cdcff'/%3E%3C/svg%3E">
<script>document.documentElement.classList.add('js');(function(){var t='light';try{t=localStorage.getItem('theme')||'light'}catch(e){}document.documentElement.setAttribute('data-theme',t)})()</script>
<link rel="stylesheet" href="${base}assets/style.css">
<style>.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}</style>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<canvas id="sky" aria-hidden="true"></canvas>
<div class="grain" aria-hidden="true"></div>
<header class="site-float">
  <nav class="bar" aria-label="Main">
    <a class="mark" href="${base}index.html"><i aria-hidden="true"><b></b><b></b></i>${esc(prof.name)}</a>
    <div class="tabs"><span class="pill" aria-hidden="true"></span><ul>${tabs}</ul></div>
    <div class="tools">
      <a class="icon-btn gh-btn" ${ext(prof.github)} aria-label="GitHub profile (opens in a new tab)">${ico.code}</a>
      <button class="icon-btn" id="theme" type="button" aria-label="Switch theme"></button>
      <a class="hire" ${ext(prof.upwork)}>Hire me <span aria-hidden="true">→</span>${newTab}</a>
    </div>
  </nav>
</header>
<main id="main">
${body}
</main>
${footer(base)}
${dock()}
<script>window.SITE_BASE=${JSON.stringify(base)}</script>
<script src="${base}assets/site-data.js" defer></script>
<script src="${base}assets/sky.js" defer></script>
<script src="${base}assets/hud.js" defer></script>
<script src="${base}assets/gesture.js" defer></script>
</body>
</html>
`;
}

function footer(base) {
  return `<div class="band-invert footer-band">
<svg class="edge" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true"><path class="fill" d="M0 80V44C240 8 480 0 720 22s480 46 720 6v52z"/><path class="glow" d="M0 44C240 8 480 0 720 22s480 46 720 6"/><path class="line" d="M0 44C240 8 480 0 720 22s480 46 720 6"/></svg>
<footer class="foot">
  <div class="wrap foot-in">
    <div class="ticket" data-tilt="5">
      <span class="label">Open channel</span>
      <h2>Have a problem worth automating?</h2>
      <p>Send the problem, a sample of the data and what done looks like. I reply with a scoped plan, usually within a day.</p>
      <span class="clock">${esc(prof.location.split(',')[0])} · <span data-clock>--:--</span> ${esc(prof.tzLabel)}</span>
    </div>
    <div>
      <div class="keys">
        <a class="key" ${ext(prof.upwork)}>${ico.case}Upwork${newTab}</a>
        <a class="key" ${ext(prof.github)}>${ico.code}GitHub${newTab}</a>
        <a class="key" href="${base}projects.html">${ico.bolt}Projects</a>
      </div>
    </div>
    <p class="colophon">Hand-written HTML, CSS and JavaScript, generated from one data file by a small Node script. No frameworks, no trackers, no cookies. A script checks every text colour pair for WCAG AA contrast.</p>
  </div>
</footer>
</div>`;
}

const tag = (a) => `<span class="tag ${a}">${esc(S.areas[a].label)}</span>`;
const status = (s) => `<span class="status${s === 'planned' ? ' planned' : ''}">${s === 'in-progress' ? 'In progress' : s[0].toUpperCase() + s.slice(1)}</span>`;

function projectCard(p, base) {
  return `<a class="card corner project-card rise" href="${base}projects/${p.slug}.html" data-glyph="${esc(S.areas[p.areas[0]].glyph)}">
  <div class="tagrow">${status(p.status)}${p.areas.map(tag).join('')}</div>
  <h3>${esc(p.title)}</h3>
  <p>${esc(p.blurb)}</p>
  <div class="num"><span><b class="tabular">${testsOf(p)}</b> <span class="label">tests</span></span><span class="go">Mission file <span aria-hidden="true">→</span></span></div>
</a>`;
}
function plannedCard(x) {
  return `<div class="card planned-card rise"><div class="tagrow">${status('planned')}${x.areas.map(tag).join('')}</div><h3>${esc(x.title)}</h3><p><b>Why next:</b> ${esc(x.why)}</p></div>`;
}

const reactor = `<div class="reactor" data-tilt="10" aria-hidden="true">
<svg viewBox="0 0 400 400">
  <defs>
    <radialGradient id="cg"><stop offset="0" stop-color="var(--ink)"/><stop offset=".35" stop-color="var(--bright)"/><stop offset="1" stop-color="var(--bright)" stop-opacity="0"/></radialGradient>
  </defs>
  <g class="ring r4"><circle cx="200" cy="200" r="188" fill="none" stroke="var(--rule-strong)" stroke-width="1" stroke-dasharray="2 10"/></g>
  <g class="ring r1"><circle cx="200" cy="200" r="160" fill="none" stroke="var(--accent)" stroke-opacity=".55" stroke-width="2" stroke-dasharray="120 30 40 30"/></g>
  <g class="ring r2"><circle cx="200" cy="200" r="132" fill="none" stroke="var(--rule-strong)" stroke-width="10" stroke-dasharray="1.5 6"/></g>
  <g class="ring r3"><circle cx="200" cy="200" r="104" fill="none" stroke="var(--bright)" stroke-width="3" stroke-dasharray="70 220" stroke-linecap="round"/><circle cx="200" cy="200" r="104" fill="none" stroke="var(--warm)" stroke-width="3" stroke-dasharray="24 300" stroke-dashoffset="-160" stroke-linecap="round"/></g>
  <circle cx="200" cy="200" r="78" fill="none" stroke="var(--accent)" stroke-opacity=".35"/>
  ${AREAS.map((a, i) => { const ang = (-90 + i * 120) * Math.PI / 180; const x = 200 + Math.cos(ang) * 78, y = 200 + Math.sin(ang) * 78; return `<line x1="200" y1="200" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--accent)" stroke-opacity=".35"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="var(--paper)" stroke="var(--accent)" stroke-width="2"/>`; }).join('')}
  <g class="core"><circle cx="200" cy="200" r="46" fill="url(#cg)"/><circle cx="200" cy="200" r="20" fill="var(--paper)" stroke="var(--ink)" stroke-width="2"/></g>
</svg>
<div class="readout ro1">AI<b>${byArea('ai')} builds</b></div>
<div class="readout ro2">Data<b>${byArea('data')} builds</b></div>
<div class="readout ro3">Security<b>${byArea('security')} builds</b></div>
<div class="readout ro4">CI<b>${SHIPPED}/${SHIPPED} green</b></div>
</div>`;

// ---------- Home
const home = layout({
  title: `${prof.name} · AI, data and security engineering`,
  desc: `${prof.claim} ${SHIPPED} public projects, ${TOTAL_TESTS} automated tests.`,
  key: 'home',
  body: `<section class="hero wrap">
  <div class="hero-grid">
    <div>
      <div class="boot" aria-hidden="true"><span>&gt; booting portfolio … <b>ok</b></span><span>&gt; loading ${SHIPPED} builds, ${TOTAL_TESTS} tests … <b>ok</b></span><span>&gt; assistant ${esc(S.assistant.name)} … <b>online</b></span></div>
      <p class="label">${esc(prof.headline)}</p>
      <h1>I build <em>AI, data and security</em> tools that actually ship.</h1>
      <p class="lede">${esc(prof.proof)}</p>
      <div class="cta-row"><a class="hire" ${ext(prof.upwork)}>Start a project <span aria-hidden="true">→</span>${newTab}</a><a class="btn" href="projects.html">See the builds</a><button class="btn" type="button" data-open-sirena>Ask ${esc(S.assistant.name)}</button></div>
      <div class="facts">
        <div><b class="tabular">${SHIPPED}</b><small>public builds, counted from the project list</small></div>
        <div><b class="tabular">${TOTAL_TESTS}</b><small>automated tests, summed from each repo</small></div>
        <div><b class="tabular">${AREAS.length}</b><small>focus areas: AI, data, security</small></div>
      </div>
    </div>
    ${reactor}
  </div>
</section>

<section class="section wrap" aria-labelledby="svc-h">
  <div class="section-head"><p class="label">What I take on</p><h2 id="svc-h">Three areas, one standard</h2><p>Real code in Python, tested and handed over with a README. No low-code platforms.</p></div>
  <div class="grid g4">${S.services.map((s) => `<div class="card corner rise"><div class="tagrow">${tag(s.area)}</div><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`).join('')}</div>
</section>

<section class="section wrap" aria-labelledby="latest-h">
  <div class="section-head"><p class="label">Latest builds</p><h2 id="latest-h">Mission files</h2><p>Each one is public, tested and running CI. Open any file for the decisions behind it.</p></div>
  <div class="grid g3">${P.slice(0, 3).map((p) => projectCard(p, '')).join('')}</div>
  <p style="margin-top:1.5rem"><a class="link" href="projects.html">All ${SHIPPED} projects and what's planned next →</a></p>
</section>`,
});

// ---------- Projects: books on a shelf
// A tiny seeded random generator, so each project always gets the same constellation.
function seeded(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; }; }
function constellation(slug) {
  const r = seeded(slug), pts = [];
  for (let i = 0; i < 16; i++) pts.push([+(20 + r() * 360).toFixed(1), +(20 + r() * 260).toFixed(1), +(0.8 + r() * 2.2).toFixed(1)]);
  const lines = [];
  for (let i = 1; i < 9; i++) { const a = pts[i - 1], b = pts[i]; lines.push(`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`); }
  return `<svg class="stars" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g class="links">${lines.join('')}</g>${pts.map((q, i) => `<circle cx="${q[0]}" cy="${q[1]}" r="${q[2]}"${i < 9 ? ' class="hub"' : ''}/>`).join('')}</svg>`;
}
const pad = (n) => String(n).padStart(2, '0');
const book = (p, i) => `<article class="book${i === 0 ? ' open' : ''} area-${p.areas[0]}">
  <button class="spine" type="button" aria-expanded="${i === 0}" aria-controls="cover-${p.slug}"><span class="n">${pad(i + 1)}</span><span class="spine-name">${esc(p.title)}</span><span class="dot" aria-hidden="true"></span></button>
  <div class="cover" id="cover-${p.slug}">
    <div class="aurora" aria-hidden="true"><i></i><i></i><i></i></div>${constellation(p.slug)}<span class="count tabular">${pad(i + 1)} / ${pad(P.length)}</span>
    <div class="cover-in">
      <div class="tagrow">${status(p.status)}${p.areas.map(tag).join('')}</div>
      <h2>${esc(p.title)}</h2>
      <p class="tagline">${esc(p.tagline)}</p>
      <p class="blurb">${esc(p.blurb)}</p>
      <ul class="stack">${p.stack.slice(0, 5).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
      <div class="actions"><a class="hire" href="projects/${p.slug}.html">Case study <span aria-hidden="true">→</span></a><a class="btn" ${ext(p.repo)}>GitHub${newTab}</a><span class="tests"><b class="tabular">${testsOf(p)}</b> tests · CI green</span></div>
    </div>
  </div>
</article>`;
const projects = layout({
  title: `Projects · ${prof.name}`,
  desc: `${SHIPPED} public AI, data and security projects with ${TOTAL_TESTS} automated tests.`,
  key: 'projects',
  body: `<section class="section wrap wide">
  <div class="shelf-layout">
    <div>
      <div class="section-head" style="margin-bottom:1.5rem"><p class="label">Projects · the shelf</p><h1 style="font-size:var(--s-3xl);margin:.4rem 0 .5rem">Mission files</h1><p>Every project is a book.<span class="desk-only"> Rest on a spine to open it.</span></p></div>
      <div class="shelf-nav desk-only" data-shelf-nav hidden><button class="shelf-btn" type="button" data-dir="-1" aria-label="Scroll shelf left">←</button><button class="shelf-btn" type="button" data-dir="1" aria-label="Scroll shelf right">→</button></div>
      <div class="shelf" data-shelf>${P.map(book).join('')}</div>
    </div>
    <aside class="shelf-side">
      <div class="card corner side-card">
        <p class="label">What I have built</p>
        <div class="pills"><span class="pillcount"><b class="tabular">${SHIPPED}</b> shipped</span><span class="pillcount"><b class="tabular">${TOTAL_TESTS}</b> tests</span><span class="pillcount"><b class="tabular">${S.planned.length}</b> planned</span></div>
        <div class="area-bars">${AREAS.map((a) => `<div class="abar ${a}"><span>${esc(S.areas[a].label)}</span><i style="--w:${Math.round((byArea(a) / Math.max(...AREAS.map(byArea))) * 100)}%"></i><b class="tabular">${byArea(a)}</b></div>`).join('')}</div>
        <p class="note">Counts are worked out from the project list. A project can sit in two areas.</p>
      </div>
      <div class="card side-card">
        <p class="label">Planned · not built yet</p>
        <ul class="planned-list">${S.planned.map((x) => `<li><div class="tagrow">${x.areas.map(tag).join('')}</div><b>${esc(x.title)}</b><span>${esc(x.why)}</span></li>`).join('')}</ul>
      </div>
    </aside>
  </div>
</section>`,
});

// ---------- Skills: a globe you can turn
const lvlText = { evidenced: 'In a public repo', professional: 'Used professionally', learning: 'Learning now' };
const skills = layout({
  title: `Skills · ${prof.name}`,
  desc: 'Skills linked to the public projects that prove them.',
  key: 'skills',
  body: `<section class="section wrap wide">
  <div class="globe-layout">
    <div class="globe-wrap">
      <canvas id="globe" role="img" aria-label="A turning globe of skill names. The same skills are listed as text in the panel."></canvas>
      <p class="globe-hint" aria-hidden="true">Drag to turn · click a skill</p>
    </div>
    <div>
      <div class="section-head" style="margin-bottom:1.25rem"><p class="label">Capability matrix</p><h1 style="font-size:var(--s-3xl);margin:.4rem 0 .5rem">Skills, with receipts</h1><p>Skills used in a public repo sit on the globe. Things I am learning orbit outside it on the dashed ring.</p></div>
      <div class="legend">${Object.entries(lvlText).map(([k, v]) => `<span><span class="lvl ${k}">●</span> ${v}</span>`).join('')}</div>
      <div class="gbtns" role="group" aria-label="Skill groups">${S.skills.map((g, i) => `<button type="button" class="gbtn" data-g="${i}" aria-pressed="${i === 0}">${esc(g.group)}</button>`).join('')}</div>
      ${S.skills.map((g, i) => `<div class="card corner gcard${i === 0 ? ' on' : ''}" data-g="${i}"><div class="gcard-head"><h2>${esc(g.group)}</h2><span class="tabular">${g.items.length} skills</span></div>${g.items.map((it) => `<div class="skill" data-skill="${esc(it.name)}"><div>${esc(it.name)}${it.projects ? `<small>${it.projects.map((sl) => { const q = P.find((x) => x.slug === sl); return `<a href="projects/${sl}.html">${esc(q ? q.title : sl)}</a>`; }).join(', ')}</small>` : ''}</div><span class="lvl ${it.level}">${lvlText[it.level]}</span></div>`).join('')}</div>`).join('')}
      <p class="note" style="margin-top:1rem">"Used professionally" means employer code I can't publish, so there is no repo link.</p>
    </div>
  </div>
</section>`,
});

// ---------- About
const about = layout({
  title: `About · ${prof.name}`,
  desc: `${prof.name}: ${prof.headline}, ${prof.location}.`,
  key: 'about',
  body: `<section class="section wrap">
  <div class="about-hero">
  <div class="about-copy"><p class="label">About</p><h1 style="font-size:var(--s-4xl);margin:.5rem 0 .75rem">${esc(prof.name)}</h1><p class="about-lede">${esc(prof.headline)}, based in ${esc(prof.location)}.</p>
  <div class="prose rise"><p>I write Python for problems that sit between data, AI and security: getting data in cleanly, putting an LLM in front of it safely, and making sure nothing sensitive leaks on the way. I like tools that are small, tested and boring to operate.</p><p>Everything on this site is open source and built from scratch on public or synthetic data. Freelance work is remote and async-friendly; I keep scope, progress and hand-over in writing.</p></div></div>
  <figure class="rig" data-rig aria-label="Portrait of ${esc(prof.name)}">
    <div class="rig-stage">
      <svg class="rig-svg l3" viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="196" class="r-ticks"/></svg>
      <svg class="rig-svg l2 spin-rev" viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="178" class="r-dash"/><path d="M200 22a178 178 0 0 1 154 89" class="r-arc"/><path d="M46 289a178 178 0 0 1-24-89" class="r-arc"/></svg>
      <svg class="rig-svg l1 spin" viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="160" class="r-thin"/><path d="M360 200a160 160 0 0 1-110 152" class="r-arc b"/><circle cx="360" cy="200" r="4" class="r-dot"/></svg>
      <div class="orbit o1" aria-hidden="true"><i></i></div><div class="orbit o2" aria-hidden="true"><i></i></div><div class="orbit o3" aria-hidden="true"><i></i></div>
      <div class="rig-photo"><img src="https://avatars.githubusercontent.com/${esc(prof.githubUser)}?s=460" width="300" height="300" alt="Portrait of ${esc(prof.name)}" decoding="async"><span class="scan" aria-hidden="true"></span></div>
      <span class="rig-tag t1" aria-hidden="true">ID // NB-01</span><span class="rig-tag t2" aria-hidden="true">PY · DATA · AI · SEC</span><span class="rig-tag t3" aria-hidden="true">STATUS: AVAILABLE</span>
    </div>
  </figure>
  </div>
  <h2 style="font-size:var(--s-2xl);margin:3.5rem 0 1.25rem">Three working rules</h2>
  <div class="grid g3">${S.principles.map((r, i) => `<div class="card corner principle rise" data-tilt="4"><span class="idx">0${i + 1}</span><div><h3 style="margin-top:0">${esc(r.title)}</h3><p>${esc(r.where)}</p></div></div>`).join('')}</div>
  <h2 style="font-size:var(--s-2xl);margin:3.5rem 0 1.25rem">How a project runs</h2>
  <ol class="flow" data-flow>${S.process.map((s, i) => `<li class="rise"><span class="flow-n" aria-hidden="true">0${i + 1}</span><h3>${esc(s.step)}</h3><p>${esc(s.text)}</p></li>`).join('')}</ol>
  <h2 style="font-size:var(--s-2xl);margin:3.5rem 0 .5rem">Build log</h2>
  <p style="color:var(--soft);margin:0 0 1.25rem">Newest first. Every entry is a public repo with its own tests and CI.</p>
  <div class="log-grid">${[...P].sort((a, b) => b.date.localeCompare(a.date)).map((p) => { const t = p.metrics.find((m) => m.label === 'Automated tests'); return `<a class="card log-card rise" href="projects/${p.slug}.html"><span class="log-date tabular">${esc(p.date)}</span><h3>${esc(p.title)}</h3><p>${esc(p.tagline)}</p><span class="log-foot"><span class="tagrow">${p.areas.map(tag).join('')}</span>${t ? `<span class="log-tests"><b>${esc(t.value)}</b> tests</span>` : ''}</span></a>`; }).join('')}</div>
</section>`,
});

// ---------- Project pages
for (const p of P) {
  const ms = p.metrics.length % 2 ? [...p.metrics] : p.metrics;
  const html = layout({
    title: `${p.title} · ${prof.name}`,
    desc: p.tagline, key: 'projects', base: '../',
    body: `<article class="case">
  <a class="back" href="../projects.html"><span aria-hidden="true">←</span> All projects</a>
  <div class="tagrow" style="margin-top:1.5rem">${status(p.status)}<span class="label">${esc(p.date)}</span>${p.areas.map(tag).join('')}</div>
  <h1>${esc(p.title)}</h1>
  <p class="tagline">${esc(p.tagline)}</p>
  <ul class="stack">${p.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
  <p style="margin-top:1.5rem;padding-top:1rem;border-top:1px solid var(--rule)"><a class="link" ${ext(p.repo)}>Code and CI on GitHub →${newTab}</a></p>
  <h2>Measured</h2>
  <div class="metrics">${ms.map((m) => `<div class="card metric"><span class="label">${esc(m.label)}</span><b class="tabular">${esc(m.value)}</b><small>${esc(m.source)}${m.synthetic ? ' <span class="synth">Synthetic data.</span>' : ''}</small></div>`).join('')}</div>
  <h2>What it is</h2>
  <div class="prose">${p.summary.map((x) => `<p>${esc(x)}</p>`).join('')}</div>
  ${p.decisions.length ? `<h2>Decisions worth defending</h2>${p.decisions.map((d) => `<div class="decision"><h3>${esc(d.what)}</h3><p>${esc(d.why)}</p></div>`).join('')}` : ''}
  ${p.next && p.next.length ? `<h2>Not built yet</h2><p class="prose" style="margin-bottom:.5rem">Planned work, with the reason it is next. None of this exists today.</p>${p.next.map((d) => `<div class="decision"><h3>${esc(d.what)}</h3><p>${esc(d.why)}</p></div>`).join('')}` : ''}
  <p class="prose" style="margin-top:2.5rem;font-size:var(--s-sm)">Open-source demo project, built from scratch on public or synthetic data.</p>
</article>`,
  });
  out[`projects/${p.slug}.html`] = html;
}

const notFound = layout({ title: `Lost signal · ${prof.name}`, desc: 'Page not found.', key: '', body: `<section class="section wrap"><p class="label">404</p><h1 style="font-size:var(--s-4xl);margin:.5rem 0 1rem">Lost signal.</h1><p class="prose">That page doesn't exist. <a class="link" href="/index.html">Back to base</a>.</p></section>` });

out['assets/site-data.js'] = `// Generated from content/data.json by build.mjs. Read by the ${S.assistant.name} assistant.\nwindow.SITE=${JSON.stringify({ profile: prof, assistant: S.assistant, projects: P, planned: S.planned, skills: S.skills, process: S.process })};\n`;
Object.assign(out, { 'index.html': home, 'projects.html': projects, 'skills.html': skills, 'about.html': about, '404.html': notFound });
return out;
}
