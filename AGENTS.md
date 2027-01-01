# Agents

Bread and Circuses is an Eleventy site on GitHub Pages at https://breadandcircuses.xyz/. This file describes the site as it looks now. Follow it when you add or restyle a page.

## Stack

- Eleventy 3. Input is `src/`. Includes are `src/_includes/`. Data is `src/_data/`. Output is `_site/`. Config is `eleventy.config.js`.
- `src/css/` is copied to `/css/`. `src/assets/` is copied to `/assets/`.
- Posts live in `src/posts/`. Curriculum pages live in `src/curriculum/`.
- Node 18 or newer. Install with `npm install` (CI uses `npm ci`).
- Local preview: `npm start`, then open http://localhost:8080.
- Production build: `npm run build`. Optional project-pages build: `npm run build-ghpages`.
- Tests: `npm test`. That runs `npm run build`, then `node scripts/check-log.mjs`, then `node scripts/check-curriculum.mjs`.
- The Pages workflow `.github/workflows/deploy-gh-pages.yml` builds on pull requests and on `main`. It runs the same two check scripts. Pull requests do not deploy.

## Layouts

New pages must use `src/_includes/layouts/base.njk`, or a layout that extends it.

- Posts use `src/_includes/layouts/post.njk`, which extends `base.njk`. LOG weeks are posts with `log:` front matter and render through that same layout.
- Credit & Fed Desk episodes use `src/_includes/layouts/podcast.njk`, which extends `base.njk`.
- The home page is `src/index.njk` with `layout: layouts/base.njk` and `homePage: true`.
- Archive is `src/archive.njk`. The 404 page is `src/404.njk`. Both use `base.njk`.

Curriculum pages use `src/_includes/layouts/curriculum.njk`. That layout is a full HTML document. It does not extend `base.njk`. It must keep the homepage look: Instrument Serif, Newsreader, Courier Prime, and the homepage palette.

`base.njk` loads the homepage fonts only when `homePage` or `log` is set. Credit & Fed Desk episode pages currently load `/css/style.css` and do not load those Google Fonts.

## Tokens, fonts, and palette

Homepage colors and fonts are literal values in `src/css/home.css`. That file has no CSS custom properties. The homepage look is:

- Paper `#f7f4ec`
- Desk `#e6e1d4`
- Ink `#1b1914`
- Gold `#8a6d3b`
- Display: Instrument Serif
- Body: Newsreader
- Labels and figures: Courier Prime

Curriculum tokens live in `src/assets/css/curriculum.css` on `:root`:

- Color: `--desk` `#e6e1d4`, `--paper` `#f7f4ec`, `--card` `#fbf9f4`, `--ink` `#1b1914`, `--body` `#332f27`, `--slate` `#5f594c`, `--hairline` `#cfc7b3`, `--gold` `#846838`, `--gold-deep` `#5d4824`, `--sand` `#e6e1d4`
- Diagram colors already in that file: `--teal`, `--oxblood`, `--oxblood-wash`, `--senior`, `--junior`, `--junior-tint`
- Fonts: `--font-display` Instrument Serif, `--font-serif` Newsreader, `--font-sans` Newsreader, `--font-mono` Courier Prime

`--gold` `#846838` is the homepage gold `#8a6d3b` darkened for small-label contrast. Keep that mapping. Do not invent a new gold.

LOG newspaper rules live in `src/css/style.css` under `.log-page` and use the same homepage fonts and the paper, desk, ink, and gold hex values above.

`src/css/style.css` also still defines an older set of tokens for pages that are not the home page, a LOG week, or the curriculum: `--bg` `#f6f1e8`, `--ink` `#1f1b16`, `--muted` `#5e574e`, `--accent` `#7a1f1f`, `--rule` `#d7cfc3`, `--paper` `#fffdf8`, `--navy` `#243a5e`, `--gold` `#e6b54a`. Body type on those pages is Georgia. Do not copy that older palette onto new pages.

Allowed fonts for new work: Instrument Serif, Newsreader, Courier Prime. No Inter. No IBM Plex. No new palettes.

## Header, footer, and components

Reuse what the site already has. Do not build a new header, footer, or parallel component set.

- `base.njk` prints the site header (`.site-header`) and footer (`.site-footer`) in the layout file. There is no separate header or footer include.
- The home page hides that header and uses its own masthead in `src/index.njk`.
- Curriculum pages use the masthead and footer in `curriculum.njk`.
- LOG includes: `src/_includes/log/hero.njk`, `src/_includes/log/nav.njk`, `src/_includes/log/sections.njk`, `src/_includes/log/macros.njk`.
- Home page partial: `src/_includes/partials/on-the-name.njk`.
- Curriculum chapter and module partials live in `src/_includes/curriculum/`.

## Design specs and pull requests

An outside design spec (video, lesson, or similar) never overrides the site look. If a spec conflicts with this file, flag the conflict in the PR for Reggie.

Every PR that adds or restyles a page attaches desktop and phone screenshots of the new page next to the homepage and a Credit & Fed Desk post.

Every change goes through a PR. Never push directly to `main`.

No em dashes or en dashes in site copy. Prefer a period, comma, parentheses, a hyphen, or a new sentence.

Nothing merges without Reggie's OK. One exception: routine Credit & Fed Desk episodes and LOG posts built on the locked templates may be auto-merged once CI is green, only when the PR changes nothing but post, audio, and OG card files.

If you find a new gotcha, add it to this file in your PR.
