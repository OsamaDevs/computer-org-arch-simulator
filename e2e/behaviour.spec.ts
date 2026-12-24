import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { ROUTES, SIMS, type Ch } from '../src/registry';
const ready = async (p: Page, r: string) => { await p.goto(r); await p.locator('main h1, main h2').first().waitFor(); };
const code = async (p: Page, src: string) => { await p.locator('.cm-content').click(); await p.keyboard.press('ControlOrMeta+a'); await p.keyboard.insertText(src); };
for (const c of [1, 2, 3, 4, 5, 6, 7]) test(`chapter ${c} works offline after its first load`, async ({ page, context }) => {
  const rs = SIMS[c as Ch].map(([s, id]) => [`/ch${c}/${s}`, id]); const ext: string[] = [];
  page.on('request', (q) => { if (!q.url().startsWith('http://localhost:4173') && !/^(data|blob):/.test(q.url())) ext.push(q.url()); });
  await ready(page, rs[0][0]); await page.waitForLoadState('networkidle'); await context.setOffline(true);
  for (const [r, id] of rs.slice(1)) { await page.locator(`a[href="${r}"]`).first().click(); await expect(page.locator(`[data-sim="${id}"]`)).toBeVisible(); const st = page.locator('[data-testid=step]:enabled'); if (await st.count()) await st.first().click(); await expect(page.getByTestId('now').first()).not.toBeEmpty(); }
  expect(ext).toEqual([]);
});
test('an infinite loop can be stopped and the program used again', async ({ page }) => {
  await ready(page, '/mips'); await code(page, 'main:\naddi $t0, $t0, 1\nj main\n'); await page.getByTestId('assemble').click();
  await page.locator('.mbar select, .timebar select').last().selectOption({ index: 0 }); await page.locator('.mbar select, .timebar select').last().selectOption({ label: await page.locator('.mbar option, .timebar option').last().innerText() });
  await page.getByTestId('run').click(); await page.waitForTimeout(400); await page.getByTestId('stop').click(); await expect(page.getByTestId('run')).toBeVisible();
  await page.getByTestId('reset').click(); await page.getByTestId('step').click(); await expect(page.getByTestId('now').first()).toContainText('$t0 gets 1');
});
test('assembly errors are shown in plain words with the MARS message', async ({ page }) => {
  await ready(page, '/mips'); await code(page, 'main:\n  addd $t0, $t1, $t2\n'); await page.getByTestId('assemble').click(); await expect(page.getByTestId('errors')).toContainText('addd'); await expect(page.getByTestId('errors')).toContainText('MARS');
});
test('language, theme, last chapter and code are remembered', async ({ page }) => {
  await ready(page, '/mips'); await code(page, 'main:\nli $s7, 77\n'); await page.waitForTimeout(500); await ready(page, '/ch3/bases'); await page.getByTestId('lang').click(); await page.locator('header button').last().click(); const th = await page.locator('html').getAttribute('data-theme');
  await page.reload(); await expect(page.locator('html')).toHaveAttribute('lang', 'ar'); await expect(page.locator('html')).toHaveAttribute('data-theme', th!);
  await ready(page, '/mips'); await expect(page.locator('.cm-content')).toContainText('$s7, 77'); await page.goto('/'); await expect(page.locator('main a[href="/ch3/bases"]').first()).toBeVisible();
});
test('the site still works when localStorage is blocked', async ({ page }) => {
  const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message)); await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }); });
  for (const r of ['/', '/ch2/multiplexer', '/mips']) await ready(page, r); await page.getByTestId('lang').click(); expect(bad).toEqual([]);
});
test('Back restores the previous state exactly', async ({ page }) => {
  await ready(page, '/ch5/machine'); const snap = () => page.locator('main').innerText(); await page.getByTestId('step').click(); const seen: string[] = [];
  while (seen.length < 12 && await page.getByTestId('step').isEnabled()) { seen.push(await snap()); await page.getByTestId('step').click(); } expect(seen.length).toBeGreaterThan(4);
  for (let i = seen.length - 1; i >= 0; i--) { await page.getByTestId('back').click(); expect(await snap()).toBe(seen[i]); }
});
test('keyboard alone flips an input and sees focus', async ({ page }) => {
  await ready(page, '/ch2/multiplexer'); const b = page.locator('.pin.tap [role=button]').first(); await b.focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
  const was = await page.getByTestId('now').innerText(); await page.keyboard.press('Space'); await expect(page.getByTestId('now')).not.toHaveText(was); await page.keyboard.press('Enter'); await expect(page.getByTestId('now')).toHaveText(was);
  expect(await b.evaluate((e) => { const s = getComputedStyle(e); return s.outlineStyle !== 'none' || !!e.querySelector(':scope *') && [...e.querySelectorAll('*')].some((x) => getComputedStyle(x).strokeWidth > '2'); })).toBe(true);
});
test('reduced motion removes transitions and animations', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await ready(page, '/ch5/machine');
  expect(await page.evaluate(() => [...document.querySelectorAll('main *')].filter((e) => { const s = getComputedStyle(e); return [...s.transitionDuration.split(','), ...s.animationDuration.split(',')].some((d) => parseFloat(d) > 0.01); }).length)).toBe(0);
});
for (const theme of ['light', 'dark']) for (const c of ['home', 1, 2, 3, 4, 5, 6, 7]) test(`accessibility ${theme} ${c}`, async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 }); await page.addInitScript((t) => localStorage.setItem('ce.theme', t), theme); const out: string[] = [];
  for (const r of ROUTES.filter((x) => (c === 'home' ? !x.startsWith('/ch') : x.startsWith(`/ch${c}/`)))) { await ready(page, r); await expect(page.locator('html')).toHaveAttribute('data-theme', theme); await page.waitForTimeout(150);
    const v = (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations; for (const x of v) out.push(`${r} ${x.id}: ${x.nodes.slice(0, 3).map((n) => n.target.join(' ') + ' ' + (n.any[0]?.data?.contrastRatio ?? '') + ' ' + (n.any[0]?.data?.fgColor ?? '') + '/' + (n.any[0]?.data?.bgColor ?? '')).join(' ; ')} (${x.nodes.length})`); }
  expect(out).toEqual([]);
});
