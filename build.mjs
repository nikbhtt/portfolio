// Builds the static site from content/data.json. No dependencies: `node build.mjs`.
// Pages: index, projects, skills, about, one page per project, 404. Output is plain HTML.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const buildSite = new Function(readFileSync(new URL('./build-core.js', import.meta.url), 'utf8') + '\nreturn buildSite;')();
const S = JSON.parse(readFileSync('content/data.json', 'utf8'));
const out = buildSite(S);
mkdirSync('projects', { recursive: true });
for (const [path, html] of Object.entries(out)) writeFileSync(path, html);
console.log(`built ${Object.keys(out).length} pages: ${S.projects.length} projects, ${S.planned.length} planned`);
