import { expect, test } from '@playwright/test';
import { ROUTES } from '../src/registry';
import { ACTIONS } from './actions';
import { audit } from './audit';
const SIZES = { phone: { width: 360, height: 800 }, desktop: { width: 1440, height: 900 } };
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
