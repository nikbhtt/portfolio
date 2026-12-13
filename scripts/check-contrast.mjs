// Measures every text/background pair the interface uses, in both themes. Exits 1 on any failure.
// Text needs 4.5:1, large text, borders and focus rings 3:1 (WCAG 2.1 AA).
import { readFileSync } from 'node:fs';
const css = readFileSync(new URL('../assets/style.css', import.meta.url), 'utf8');
const tok = {};
for (const m of css.matchAll(/--([dl])-([\w-]+):(#[0-9a-f]{6})/gi)) tok[`${m[1]}-${m[2]}`] = m[3];
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const pairs = [
  ['ink', 'paper', 4.5], ['soft', 'paper', 4.5], ['muted', 'paper', 4.5], ['accent', 'paper', 4.5],
  ['ink', 'raised', 4.5], ['soft', 'raised', 4.5], ['muted', 'raised', 4.5], ['accent', 'raised', 4.5],
  ['warm', 'raised', 4.5], ['pass', 'raised', 4.5], ['warm', 'paper', 4.5], ['pass', 'paper', 4.5],
  ['accent-ink', 'accent', 4.5], ['ink', 'wash', 4.5], ['accent', 'wash', 4.5],
  ['muted', 'sunk', 4.5], ['ink', 'sunk', 4.5], ['soft', 'sunk', 4.5], ['accent', 'sunk', 4.5],
  ['rule-strong', 'paper', 3], ['rule-strong', 'raised', 3], ['accent', 'paper', 3], ['bright', 'paper', 3],
];
let fail = 0;
for (const t of ['d', 'l']) {
  for (const [fg, bg, need] of pairs) {
    const a = tok[`${t}-${fg}`], b = tok[`${t}-${bg}`];
    if (!a || !b) { console.log(`missing ${t}-${fg} / ${t}-${bg}`); fail++; continue; }
    const r = ratio(a, b), ok = r >= need;
    if (!ok) fail++;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${t === 'd' ? 'dark ' : 'light'} ${fg.padEnd(12)} on ${bg.padEnd(7)} ${r.toFixed(2)} (needs ${need})`);
  }
}
console.log(fail ? `\n${fail} pair(s) fail.` : `\nAll ${pairs.length * 2} pairs pass.`);
process.exit(fail ? 1 : 0);
