import { expect, test } from '@playwright/test';
import { ROUTES } from '../src/registry';
import { ACTIONS } from './actions';
const SIZES = { phone: { width: 360, height: 800 }, desktop: { width: 1440, height: 900 } };
/** Things a person would see at once: page overflow, clipped or tiny diagram text, small targets, raw dictionary keys. */
const audit = () => {
  const out: string[] = []; const phone = innerWidth < 720;
  if (document.documentElement.scrollWidth > innerWidth) out.push('page scrolls sideways: ' + document.documentElement.scrollWidth);
  const raw = document.querySelector('main')!.textContent!.match(/\b(c\d|mp|sim|n)\.[a-z][\w.]+\b/); if (raw && !/^(n\.)/.test(raw[0])) out.push('raw key ' + raw[0]);
  if (/\{[a-z]+\}/.test(document.querySelector('main')!.textContent!)) out.push('unfilled placeholder');
  for (const svg of document.querySelectorAll<SVGSVGElement>('svg.dia')) {
    const s = svg.getBoundingClientRect(); const k = s.width / svg.viewBox.baseVal.width;
    for (const el of svg.querySelectorAll('text')) { if (!el.textContent!.trim()) continue; const r = el.getBoundingClientRect(); const f = parseFloat(getComputedStyle(el).fontSize) * k; if (f < 11.95) out.push(`small text "${el.textContent}" ${f.toFixed(1)}px`); if (r.left < s.left - 1.5 || r.right > s.right + 1.5 || r.top < s.top - 3 || r.bottom > s.bottom + 3) out.push(`clipped "${el.textContent}"`); }
  }
  if (phone) for (const el of document.querySelectorAll<HTMLElement>('main button, header button, header a, main select, main input:not([type=range]):not([type=checkbox])')) { const r = el.getBoundingClientRect(); if (r.width && r.height && (r.height < 43.5 || r.width < 43.5)) out.push(`small target ${el.textContent!.slice(0, 20) || el.tagName} ${r.width.toFixed(0)}x${r.height.toFixed(0)}`); }
  return [...new Set(out)];
};
/** The simulator's state as drawn: digits of every diagram, bit and code cell, without translated words. */
const state = () => [...document.querySelectorAll('svg.dia text, .bit, .pulse, .regs .rv, tr.cur')].map((e) => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); const x: string[] = []; while (w.nextNode()) x.push(w.currentNode.textContent!); return x.join(' ').replace(/[A-Za-z]{3,}/g, '').replace(/[^0-9A-Za-z?'+]/g, ''); }).join('|');
for (const [size, viewport] of Object.entries(SIZES)) for (const lang of ['en', 'ar']) test.describe(`${size} ${lang}`, () => {
  test.use({ viewport });
  for (const route of ROUTES) test(route, async ({ page }) => {
    const bad: string[] = []; page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bad.push(m.text()); }); page.on('pageerror', (e) => bad.push(e.message));
    await page.addInitScript((l) => { if (!sessionStorage.getItem('t')) { sessionStorage.setItem('t', '1'); localStorage.setItem('ce.lang', l); } }, lang);
    await page.goto(route); await page.locator('main h1, main h2').first().waitFor(); await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('html')).toHaveAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    if (route.startsWith('/ch6') || route.startsWith('/ch7') || route === '/mips') await page.waitForTimeout(250);
    expect(await page.evaluate(audit)).toEqual([]);
    const a = ACTIONS[route]; await a.do(page); const main = page.locator('main'); for (const w of a.want) await expect(main).toContainText(w);
    expect(await page.evaluate(audit)).toEqual([]);
    const before = await page.evaluate(state); await page.getByTestId('lang').click(); await expect(page.locator('html')).toHaveAttribute('lang', lang === 'ar' ? 'en' : 'ar');
    expect(await page.evaluate(state)).toBe(before); expect(await page.evaluate(audit)).toEqual([]); expect(bad).toEqual([]);
  });
});
test('every route has an interaction', () => { expect(Object.keys(ACTIONS).sort()).toEqual([...ROUTES].sort()); });
