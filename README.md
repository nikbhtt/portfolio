# nikbhtt.portfolio

Personal portfolio for freelance work in AI, data and security engineering. The theme is a heads-up display: a live node network behind every page, a rotating status core on the home page, and **VEGA**, a small scripted assistant that answers questions about the work.

## How it is built

- **One data file.** Everything a visitor reads (projects, metrics, skills, planned work) lives in `content/data.json`. No page contains a project name, number or link of its own.
- **Static output.** `node build.mjs` turns the data into plain HTML: `index.html`, `projects.html`, `skills.html`, `about.html`, one page per project under `projects/`, and `404.html`. No framework and no dependencies. Vercel serves the files as they are.
- **Hand-written front end.** `assets/style.css` (tokens, two themes, layout), `assets/sky.js` (canvas background), `assets/hud.js` (theme switch, nav pill, entrances, tilt, clock, VEGA).

## Rules the content follows

- Every project is labelled shipped, in progress or planned. Planned work says why it is next and that it does not exist yet.
- Every number names its source. Figures from generated data say so.
- Counts on the page (projects, tests) are worked out from the lists, never typed into a sentence.
- Skills are "in a public repo" (linked to the project), "used professionally" (private code) or "learning now".
- VEGA is scripted, runs in the browser, and says so. Nothing typed into it leaves the page.
- Contact is Upwork and GitHub only. No phone number or address.

## Accessibility and motion

- Text meets WCAG AA in both themes: `node scripts/check-contrast.mjs` measures 46 colour pairs and exits 1 if any fails.
- Entrances move into place and never fade from zero, so a page with JavaScript off or a paused tab is never blank.
- `prefers-reduced-motion` stops every animation, including the canvas, which draws one still frame.
- Skip link, visible focus rings, keyboard-reachable assistant and tabs, labelled icon links.

## Add a project

1. Add an object to `projects` in `content/data.json` (and remove it from `planned` if it was there).
2. `node build.mjs` (the page logic lives in `build-core.js` and also runs in a browser)
3. `node scripts/check-contrast.mjs` if you changed colours.
4. Commit the regenerated HTML.

Design approach adapted from a public portfolio build guide (structure, honesty rules, contrast gate, motion rules). All code, art and words here are original.
