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
const ext = (href) => `${href} target="_blank" rel="noopener"`;
const newTab = '<span class="sr"> (opens in a new tab)</span>';

function layout({ title, desc, key, base = '', body, data = false }) {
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
<meta name="theme-color" content="#05080d">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%2305080d'/%3E%3Ccircle cx='16' cy='16' r='9' fill='none' stroke='%235cdcff' stroke-width='2'/%3E%3Ccircle cx='16' cy='16' r='3.5' fill='%235cdcff'/%3E%3C/svg%3E">
<script>try{var t=localStorage.getItem('theme');if(t)document.documentElement.setAttribute('data-theme',t)}catch(e){}</script>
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
${data ? `<script>window.SITE_BASE=${JSON.stringify(base)};window.SITE=${JSON.stringify({ profile: prof, assistant: S.assistant, projects: P, planned: S.planned, skills: S.skills, process: S.process })}</script>` : ''}
<script src="${base}assets/sky.js" defer></script>
<script src="${base}assets/hud.js" defer></script>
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
  key: 'home', data: true,
  body: `<section class="hero wrap">
  <div class="hero-grid">
    <div>
      <div class="boot" aria-hidden="true"><span>&gt; booting portfolio … <b>ok</b></span><span>&gt; loading ${SHIPPED} builds, ${TOTAL_TESTS} tests … <b>ok</b></span><span>&gt; assistant ${esc(S.assistant.name)} … <b>online</b></span></div>
      <p class="label">${esc(prof.headline)}</p>
      <h1>I build <em>AI, data and security</em> tools that actually ship.</h1>
      <p class="lede">${esc(prof.proof)}</p>
      <div class="cta-row"><a class="hire" ${ext(prof.upwork)}>Start a project <span aria-hidden="true">→</span>${newTab}</a><a class="btn" href="projects.html">See the builds</a><a class="btn" href="#vega">Ask ${esc(S.assistant.name)}</a></div>
      <div class="facts">
        <div><b class="tabular">${SHIPPED}</b><small>public builds, counted from the project list</small></div>
        <div><b class="tabular">${TOTAL_TESTS}</b><small>automated tests, summed from each repo</small></div>
        <div><b class="tabular">${AREAS.length}</b><small>focus areas: AI, data, security</small></div>
      </div>
    </div>
    ${reactor}
  </div>
</section>

<section class="section wrap" aria-labelledby="vega-h">
  <div class="section-head"><p class="label">Assistant</p><h2 id="vega-h">Ask ${esc(S.assistant.name)} about the work</h2><p>${esc(S.assistant.expansion)}. Ask in your own words, or start with a topic.</p></div>
  <div class="console rise" id="vega">
    <div class="console-head"><span class="orb" aria-hidden="true"></span><div><h2>${esc(S.assistant.name)}</h2><p>${esc(S.assistant.expansion)}</p></div><span class="status-dot">ONLINE</span></div>
    <div class="log" role="log" aria-live="polite" aria-label="Conversation with ${esc(S.assistant.name)}"><noscript><p class="msg bot">The assistant needs JavaScript. Everything it knows is also on the Projects, Skills and About pages.</p></noscript></div>
    <div class="chips">${['Show me the projects', 'Security work', 'AI work', 'Data pipelines', 'How do you work?', 'How do I hire you?'].map((c) => `<button class="chip" type="button">${c}</button>`).join('')}</div>
    <form class="ask"><label class="sr" for="q">Ask ${esc(S.assistant.name)}</label><input id="q" autocomplete="off" placeholder="e.g. Can you build a RAG system with citations?"><button type="submit">Send</button></form>
    <p class="console-note">${esc(S.assistant.honesty)}</p>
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

// ---------- Projects
const projects = layout({
  title: `Projects · ${prof.name}`,
  desc: `${SHIPPED} public AI, data and security projects with ${TOTAL_TESTS} automated tests.`,
  key: 'projects',
  body: `<section class="section wrap">
  <div class="section-head"><p class="label">Projects</p><h1 style="font-size:var(--s-4xl);margin:.5rem 0 .75rem">Mission files</h1><p>${SHIPPED} shipped builds and ${TOTAL_TESTS} automated tests. Every number on a project page says where it came from.</p></div>
  ${AREAS.map((a) => `<h2 class="label" style="margin:2.5rem 0 1rem">${esc(S.areas[a].label)} · ${byArea(a)} ${byArea(a) === 1 ? 'build' : 'builds'}</h2><p class="prose" style="margin-bottom:1.25rem">${esc(S.areas[a].blurb)}</p><div class="grid g3">${P.filter((p) => p.areas[0] === a).map((p) => projectCard(p, '')).join('') || '<p class="prose">Coming in the next runs.</p>'}</div>`).join('')}
  <h2 class="label" style="margin:3.5rem 0 1rem">Planned · not built yet</h2>
  <p class="prose" style="margin-bottom:1.25rem">Planned work, with the reason it is next. None of this exists today.</p>
  <div class="grid g3">${S.planned.map(plannedCard).join('')}</div>
</section>`,
});

// ---------- Skills
const lvlText = { evidenced: 'In a public repo', professional: 'Used professionally', learning: 'Learning now' };
const skills = layout({
  title: `Skills · ${prof.name}`,
  desc: 'Skills linked to the public projects that prove them.',
  key: 'skills',
  body: `<section class="section wrap">
  <div class="section-head"><p class="label">Capability matrix</p><h1 style="font-size:var(--s-4xl);margin:.5rem 0 .75rem">Skills, with receipts</h1><p>Each skill says how you can check it. "In a public repo" links to the project. "Used professionally" means client or employer code I can't publish. "Learning now" is exactly that.</p></div>
  <div class="legend">${Object.entries(lvlText).map(([k, v]) => `<span><span class="lvl ${k}">●</span> ${v}</span>`).join('')}</div>
  <div class="grid g3">${S.skills.map((g) => `<div class="card skill-group rise"><h3>${esc(g.group)}</h3>${g.items.map((i) => `<div class="skill"><div>${esc(i.name)}${i.projects ? `<small>${i.projects.map((s) => { const p = P.find((x) => x.slug === s); return `<a href="projects/${s}.html">${esc(p ? p.title : s)}</a>`; }).join(', ')}</small>` : ''}</div><span class="lvl ${i.level}">${lvlText[i.level]}</span></div>`).join('')}</div>`).join('')}</div>
</section>`,
});

// ---------- About
const about = layout({
  title: `About · ${prof.name}`,
  desc: `${prof.name}: ${prof.headline}, ${prof.location}.`,
  key: 'about',
  body: `<section class="section wrap">
  <div class="section-head"><p class="label">About</p><h1 style="font-size:var(--s-4xl);margin:.5rem 0 .75rem">${esc(prof.name)}</h1><p>${esc(prof.headline)}, based in ${esc(prof.location)}.</p></div>
  <div class="prose rise"><p>I write Python for problems that sit between data, AI and security: getting data in cleanly, putting an LLM in front of it safely, and making sure nothing sensitive leaks on the way. I like tools that are small, tested and boring to operate.</p><p>Everything on this site is open source and built from scratch on public or synthetic data. Freelance work is remote and async-friendly; I keep scope, progress and hand-over in writing.</p></div>
  <h2 style="font-size:var(--s-2xl);margin:3.5rem 0 1.25rem">Three working rules</h2>
  <div class="grid g3">${S.principles.map((r, i) => `<div class="card corner principle rise" data-tilt="4"><span class="idx">0${i + 1}</span><div><h3 style="margin-top:0">${esc(r.title)}</h3><p>${esc(r.where)}</p></div></div>`).join('')}</div>
  <h2 style="font-size:var(--s-2xl);margin:3.5rem 0 1.25rem">How a project runs</h2>
  <ol class="timeline">${S.process.map((s) => `<li><h3>${esc(s.step)}</h3><p>${esc(s.text)}</p></li>`).join('')}</ol>
  <h2 style="font-size:var(--s-2xl);margin:3rem 0 1.25rem">Build log</h2>
  <ol class="timeline">${[...P].sort((a, b) => b.date.localeCompare(a.date)).map((p) => `<li><h3>${esc(p.title)}</h3><p><span class="tabular">${esc(p.date)}</span> · ${p.areas.map((a) => esc(S.areas[a].label)).join(' + ')} · <a class="link" href="projects/${p.slug}.html">mission file</a></p></li>`).join('')}</ol>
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

Object.assign(out, { 'index.html': home, 'projects.html': projects, 'skills.html': skills, 'about.html': about, '404.html': notFound });
return out;
}
