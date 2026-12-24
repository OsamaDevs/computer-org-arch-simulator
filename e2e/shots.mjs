// node e2e/shots.mjs <outDir> <route,route|all> [phone,desk] [en,ar] [light,dark] : full-page screenshots for review.
import { createRequire } from 'node:module'; import { mkdirSync } from 'node:fs'; import { execSync } from 'node:child_process';
const { chromium } = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright');
const [out, routes, sizes = 'phone,desk', langs = 'en', themes = 'light'] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const b = await chromium.launch(); const S = { phone: { width: 360, height: 800 }, desk: { width: 1440, height: 900 } }; const jobs = [];
let list = routes.split(','); 
for (const s of sizes.split(',')) for (const l of langs.split(',')) for (const t of themes.split(',')) for (const r of list) jobs.push([s, l, t, r]);
const work = async () => { for (let j; (j = jobs.shift());) { const [s, l, t, r] = j; const c = await b.newContext({ viewport: S[s], deviceScaleFactor: 1 }); await c.addInitScript(([l, t]) => { localStorage.setItem('ce.lang', l); localStorage.setItem('ce.theme', t); }, [l, t]);
  const p = await c.newPage(); p.on('console', (m) => m.type() === 'error' && console.log('ERR', r, m.text())); p.on('pageerror', (e) => console.log('PAGEERR', r, e.message)); await p.goto('http://localhost:4173' + r); await p.waitForSelector('h1,h2'); await p.waitForTimeout(400);
  for (let i = 0; i < +(process.env.STEPS ?? 0); i++) await p.getByTestId('step').first().click({ timeout: 1500 }).catch(() => {});
  const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (w > 0) console.log('OVERFLOW', s, l, r, w);
  await p.addStyleTag({ content: '.timebar,.top,.mbar{position:static!important}' }); await p.screenshot({ path: `${out}/${s}-${l}-${t}${r.replaceAll('/', '_')}.png`, fullPage: true }); await c.close(); } };
await Promise.all(Array.from({ length: 3 }, work)); await b.close();
