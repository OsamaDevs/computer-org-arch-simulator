# CE2411 Computer Organization & Architecture Simulator

A static website that lets a student operate everything taught in CE2411: gates, components, data representation, register transfer, the basic computer, and MIPS assembly on the real MARS engine. The four exercise sheets can be answered on the site, with hints and checked answers. English and Arabic, light and dark, phone and desktop.

## Run

Needs Node 22.19 or later.

```sh
npm install
npm run dev        # development server
npm run build      # type check and production build into dist/
npm run preview    # serve dist/ on http://localhost:4173
```

## Test

```sh
npm test           # logic: engines, dictionaries, MIPS programs
npm run build && npm run test:e2e   # every page, two sizes, two languages, offline, accessibility
```

The browser tests use Playwright's Chromium. Run `npx playwright install chromium` once, or set `CHROMIUM_PATH` to an existing browser.

## Deploy to Cloudflare Pages

```sh
npx wrangler login     # once
npm run deploy
```

`npm run deploy` builds and runs `wrangler pages deploy dist --project-name computer-org-and-arch-simulator`. To check the build locally first: `npx wrangler pages dev dist`.

### Deploy from GitHub instead

1. Push this repository to GitHub.
2. In the Cloudflare dashboard open **Workers & Pages**, create a **Pages** project and connect it to the repository.
3. Build command `npm run build`, output directory `dist`, environment variable `NODE_VERSION` = `22.19.0`.
4. Every push to the main branch then publishes the site.

## Layout

- `src/engine/` pure, tested logic; `src/engine/mips/session.ts` wraps the MARS engine
- `src/engine/sheets/` the questions of Sheets 1–4: numbers, generators, model answers, named mistakes, and the checkers
- `src/pages/` one folder per chapter plus `sheets/`, loaded on demand
- `src/ui/` shared SVG parts, layout and time controls
- `src/i18n/` all texts as `[English, Arabic]` pairs
- `course/` slides and sheets: copyrighted, ignored by Git, never part of the build

See `COVERAGE.md` for what is covered, `SHEET-COVERAGE.md` for the lesson behind every step of every sheet question, and `DECISIONS.md` for slide corrections and choices.

## Credits

MIPS runs on MARS by Pete Sanderson and Kenneth Vollmar, compiled to JavaScript in `@specy/mips`. Both use the MIT license; the text is on the About page.
