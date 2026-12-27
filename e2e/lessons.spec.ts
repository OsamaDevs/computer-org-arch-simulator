/** All chapters as a beginner uses them: the five parts, slow motion, the machine, the trainer in both directions, the control logic method and the pictures of the MIPS lessons. */
import { expect, test, type Page } from '@playwright/test';
import { LESSON1 } from '../src/engine/lessons/ch1';
import { LESSON2 } from '../src/engine/lessons/ch2';
import { LESSON3 } from '../src/engine/lessons/ch3';
import { LESSON4 } from '../src/engine/lessons/ch4';
import { LESSON5 } from '../src/engine/lessons/ch5';
import { LESSON6 } from '../src/engine/lessons/ch6';
import { LESSON7 } from '../src/engine/lessons/ch7';
import type { Lesson } from '../src/engine/lessons/types';
import { JOBS, listens, pulsesOf, talks } from '../src/engine/slow';
import type { Work } from '../src/engine/sheets/types';
import { perfect } from '../tests/answers';
import { model } from '../src/engine/wiring';
import { audit } from './audit';
import { drawBoard } from './draw';
const SIZES = { phone: { width: 360, height: 800 }, desktop: { width: 1440, height: 900 } };
const lp = (p: Page, x: string) => p.locator(`[data-lp=${x}]`); const go = async (p: Page, slug: string, ch = 5) => { await p.goto(`/ch${ch}/${slug}`); await lp(p, 'try').waitFor(); await p.evaluate(() => document.fonts.ready); };
/** Writes the right answer into a question, the way a student would. */
async function solve(p: Page, w: Work) {
  const c = lp(p, 'check'); const a = perfect(w); const L = (n: string) => c.getByRole('button', { name: n, exact: true });
  if (w.t === 'signals') { await L(a.bus).click(); for (const r of a.ld.split(',').filter(Boolean)) await L(r).first().click(); if (a.mem) await c.locator('button', { hasText: new RegExp(`^${a.mem}$`, 'i') }).click(); if (a.alu) await c.locator('button', { hasText: new RegExp(`^${a.alu}$`) }).last().click(); }
  else if (w.t === 'wire') await drawBoard(c, model(w.spec));
  else if (w.t === 'order') for (const i of a.seq.split(',')) await L(w.pool[+i].text).click();
  else if (w.t === 'rows') { for (const i of a.rows.split(',')) await c.locator('.tick input').nth(+i).check(); await c.locator('[data-k=eq]').fill(a.eq); }
  else if (w.t === 'mips') { await c.locator('.cm-content').click(); await p.keyboard.press('ControlOrMeta+a'); await p.keyboard.insertText(a.src); }
  else for (const [k, v] of Object.entries(a)) { const e = c.locator(`[data-k="${k}"]`).first(); if (await e.evaluate((x) => x.tagName === 'SELECT')) await e.selectOption(v); else await e.fill(v); }
}
for (const [size, viewport] of Object.entries(SIZES)) for (const lang of ['en', 'ar']) test.describe(`${size} ${lang}`, () => {
  test.use({ viewport });
  for (const [ch, slug, l] of ([[1, LESSON1], [2, LESSON2], [3, LESSON3], [4, LESSON4], [5, LESSON5], [6, LESSON6], [7, LESSON7]] as [number, Record<string, Lesson>][]).flatMap(([ch, L]) => Object.entries(L).map(([s, l]) => [ch, s, l] as const))) test(`${ch === 5 ? '' : `ch${ch} `}${slug}: every stop, every guess and the three questions`, async ({ page }) => {
    test.setTimeout(60000); const bad: string[] = []; page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bad.push(m.text()); }); page.on('pageerror', (e) => bad.push(e.message)); await page.addInitScript((x) => localStorage.setItem('ce.lang', x), lang); await go(page, slug, ch);
    const look = async (at: string) => { const o = await page.evaluate(audit); expect(o, at).toEqual([]); };
    const seen = new Set<string>(); const n = slug === 'slow-motion' ? 6 : l.stops.length; for (let i = 0; i < n; i++) { await look(`stop ${i + 1}`); seen.add(await page.getByTestId('watch-say').innerText()); if (i < n - 1) await page.getByTestId('watch-next').click(); } expect(seen.size).toBe(n); await expect(page.getByTestId('watch-next')).toHaveCount(0);
    for (let i = 0; i < l.guess.opts.length; i++) { await page.getByTestId('guess').nth(i).click(); await expect(page.getByTestId('guess-say')).toHaveClass(new RegExp(i === l.guess.want ? 'yes' : 'no')); await look(`guess ${i}`); }
    await page.getByTestId('guess').nth(l.guess.want).click(); if (slug !== 'slow-motion') { await page.getByTestId('demo').click(); await look('demo'); }
    for (let i = 0; i < 3; i++) { await page.getByTestId(`cq${i + 1}`).click(); await look(`question ${i + 1}`); await solve(page, l.parts[i].build(0).work); await lp(page, 'check').getByTestId('check').click(); await expect(lp(page, 'check').getByTestId('feedback')).toHaveClass(/yes/); await look(`answer ${i + 1}`); }
    await expect(page.getByTestId('passed')).toBeVisible(); await expect(page.locator(size === 'phone' ? '.lpick summary .lmark' : '.subnav .active .lmark')).toHaveAttribute('data-stage', 'done'); expect(bad).toEqual([]);
  });
  test('slow motion: all five instructions, pulse by pulse', async ({ page }) => {
    await page.addInitScript((x) => localStorage.setItem('ce.lang', x), lang); await go(page, 'slow-motion'); const who = (w: string) => page.locator(`.who8 [data-who="${w}"]`);
    for (const [j, job] of JOBS.entries()) { await lp(page, 'try').locator('.seg button').nth(j).click(); const l = pulsesOf(job); for (const [i, { p }] of l.entries()) { const w = talks(p), z = listens(p); const wrong = ['PC', 'AR', 'M'].find((q) => q !== w)!; if (!i) { await who(wrong).click(); await expect(page.getByTestId('slowhint')).toBeVisible(); expect(await page.evaluate(audit)).toEqual([]); } await who(w).click(); await who(z).click(); await expect(page.getByTestId('slowwhy')).toContainText('T' + p.T); await expect(page.getByTestId('slowlog').locator('tbody tr')).toHaveCount(i + 1); expect(await page.evaluate(audit)).toEqual([]); await page.getByTestId('slownext').click(); } }
  });
  test('control logic: every design, from the rows to the gates', async ({ page }) => {
    await page.addInitScript((x) => localStorage.setItem('ce.lang', x), lang); await go(page, 'control-logic'); const b = lp(page, 'try').locator('.seg').nth(1).locator('button');
    for (let i = 0; i < await b.count(); i++) { await b.nth(i).click(); if (await page.getByTestId('rows-show').count()) { await page.getByTestId('rows-show').click(); for (let k = 0; k < 4; k++) await page.getByTestId('mnext').click(); await expect(page.getByTestId('factored')).toBeVisible(); } await expect(lp(page, 'try').locator('svg.dia')).toBeVisible(); expect(await page.evaluate(audit)).toEqual([]); }
  });
  test('the machine: every program, every tab and switch', async ({ page }) => {
    await page.addInitScript((x) => localStorage.setItem('ce.lang', x), lang); await go(page, 'machine'); const phone = size === 'phone'; if (phone) await page.locator('.examples summary').click();
    if (!phone) await page.getByTestId('show-flow').click(); await page.getByTestId('show-time').click(); await page.getByTestId('show-ff').click();
    const n = await page.getByTestId('preset').count(); expect(n).toBe(6); for (let i = 0; i < n; i++) { await page.getByTestId('preset').nth(i).click(); await page.getByTestId('full').click(); expect(await page.evaluate(audit)).toEqual([]); }
    if (phone) for (const x of ['tr', 'fl', 'mem', 'pr', 'mc']) { await page.getByTestId(`mt-${x}`).click(); await expect(page.locator(`#mp-${x}`)).toBeVisible(); expect(await page.evaluate(audit)).toEqual([]); }
  });
  test('the trainer: every task by tapping the drawing, then every task backwards', async ({ page }) => {
    await page.addInitScript((x) => localStorage.setItem('ce.lang', x), lang); await go(page, 'bus-trainer'); const t = lp(page, 'try'); const tap = (s: string | RegExp) => t.locator('.tapg').filter({ hasText: s }); if (size === 'phone') await t.locator('.examples summary').click();
    await t.getByTestId('task').filter({ hasText: /^AR ← PC$/ }).click(); await expect(t.getByTestId('target')).toHaveText('AR ← PC'); await tap(/^2$/).click(); await tap('LD').first().click(); await t.getByTestId('check').click(); await expect(t.locator('.dock .now')).toContainText('AR ← PC'); await expect(t.locator('[data-reg=AR]')).toHaveAttribute('data-value', String(0x030));
    await t.locator('.seg').first().locator('button').nth(1).click(); for (let i = 0; i < 9; i++) { await t.locator('[data-k=s]').fill('PC ← PC'); await t.getByTestId('revcheck').click(); await expect(t.getByTestId('revsay')).not.toBeEmpty(); expect(await page.evaluate(audit)).toEqual([]); await t.getByTestId('revnew').click(); }
  });
});
for (const [size, viewport] of Object.entries(SIZES)) test.describe(size, () => {
  test.use({ viewport }); const phone = size === 'phone';
  test('the way in is remembered: straight to Try, and back to the full lesson', async ({ page }) => {
    await go(page, 'format'); await expect(lp(page, 'watch')).toBeVisible(); await page.getByTestId('skip-lesson').click(); await expect(lp(page, 'watch')).toHaveCount(0); await go(page, 'machine'); await expect(lp(page, 'problem')).toHaveCount(0); await expect(lp(page, 'try')).toBeInViewport(); await page.getByTestId('full-lesson').click(); await expect(lp(page, 'problem')).toBeVisible(); await page.reload(); await expect(lp(page, 'problem')).toBeVisible();
  });
  test('the pulse and its reason stay in view while the machine scrolls', async ({ page }) => {
    await go(page, 'machine'); const d = lp(page, 'try').locator('.dock'); await page.locator('.machine').first().evaluate((e) => e.scrollIntoView()); await page.getByTestId('step').click(); for (const y of [0, 120, 240]) { await page.evaluate((n) => window.scrollBy(0, n), y); await expect(d.getByTestId('now')).toBeInViewport({ ratio: 1 }); await expect(page.getByTestId('step')).toBeInViewport({ ratio: 1 }); await expect(d.getByTestId('pulse')).toBeInViewport({ ratio: 1 }); }
    await expect(d.getByTestId('now')).toContainText('memory takes its address only from AR'); await expect(d.getByTestId('pulse')).toContainText('Runs when R = 0, T0 = 1.'); const box = (await d.boundingBox())!; expect(box.height).toBeLessThan(viewport.height * 0.4); await page.getByTestId('full').click(); expect((await d.boundingBox())!.height).toBeLessThan(viewport.height * 0.46);
  });
  test('beginner view: flowchart, timing signals and flip-flops are off until asked, and the choice stays', async ({ page }) => {
    await go(page, 'machine'); await expect(page.locator('[data-edge]')).toHaveCount(0); await expect(page.getByTestId('sc')).toHaveCount(0); await page.getByTestId('show-time').click(); await expect(page.getByTestId('sc')).toBeVisible(); await page.reload(); await expect(page.getByTestId('sc')).toBeVisible(); await page.getByTestId('show-time').click(); await expect(page.getByTestId('sc')).toHaveCount(0);
    if (phone) { const h = await page.locator('[data-sim="c5.machine"]').evaluate((e) => e.getBoundingClientRect().height); expect(h).toBeLessThan(1700); }
  });
  test('trace table of Sheet 2 Q9: my row first, then the machine', async ({ page }) => {
    await go(page, 'machine'); if (phone) await page.locator('.examples summary').click(); await page.getByRole('button', { name: 'Sheet 2 Q9: program at 010' }).click(); if (phone) await page.getByTestId('mt-tr').click(); const t = page.getByTestId('trace'); const put = async (a: string, p: string, i: string) => { for (const [k, v] of [['AC', a], ['PC', p], ['IR', i]]) await t.locator(`[data-k=tr${k}]`).fill(v); await page.getByTestId('trace-run').click(); };
    await put('0000', '011', '7800'); await expect(page.getByTestId('trace-say')).toContainText('Correct'); await put('C1A5', '011', '1016'); await expect(page.getByTestId('trace-say')).toContainText('Not yet'); await expect(page.getByTestId('trace-say')).toContainText('PC'); await expect(t.locator('tbody tr').nth(2)).toContainText('012');
    await put('C1A5', '014', '4014'); await put('8184', '015', '0017'); await expect(page.getByTestId('trace-say')).toContainText('Correct'); await put('8184', '013', '4013'); await put('8184', '014', '7001'); await expect(page.getByTestId('trace-say')).toContainText('Correct'); await expect(t.locator('tbody tr')).toHaveCount(7); await expect(t).toContainText('The computer has stopped');
  });
  test('Sheet 2 Q7 in binary: 7EC3 + 8B9F with the carry into E', async ({ page }) => {
    await go(page, 'machine'); if (phone) await page.locator('.examples summary').click(); await page.getByRole('button', { name: 'Sheet 2 Q7: ADD I at 3AF' }).click(); await page.getByTestId('full').click(); const b = page.getByTestId('binary'); await b.locator('summary').click(); for (const x of ['7EC3', '8B9F', '0A62']) await expect(b).toContainText(x); await expect(b.locator('.ecar')).toHaveText('1E');
  });
  test('control logic: a missing row and a wrong row are named, and the rows are mine to find', async ({ page }) => {
    await go(page, 'control-logic'); const t = lp(page, 'try'); await t.getByRole('button', { name: 'Memory WRITE' }).click(); await expect(t.locator('.tick')).not.toHaveCount(4); const tick = (s: string) => t.locator('.tick', { hasText: s }).locator('input'); await tick('M[AR] ← TR').check(); await tick('M[AR] ← AC').check(); await tick('M[AR] ← PC').check(); await page.getByTestId('rows-check').click(); await expect(page.getByTestId('rows-say')).toContainText('Not yet'); await expect(page.getByTestId('mnext')).toHaveCount(0);
    await tick('M[AR] ← DR').check(); await page.getByTestId('rows-check').click(); await expect(page.getByTestId('rows-say')).toContainText('All 4 rows found.'); await page.getByTestId('mnext').click(); await expect(page.getByTestId('cfs').locator('tbody tr')).toHaveCount(4); await page.getByTestId('mnext').click(); await expect(page.getByTestId('sums')).toHaveText('WRITE = RT1 + D3T4 + D5T4 + D6T6'); await page.getByTestId('mnext').click(); await expect(page.getByTestId('factored')).toHaveText('WRITE = RT1 + (D3 + D5)T4 + D6T6');
  });
  test('signals → transfer: the turned arrow is named, the right transfer runs in the drawing', async ({ page }) => {
    await go(page, 'bus-trainer'); const t = lp(page, 'try'); await t.getByRole('button', { name: 'Signals → transfer' }).click(); await expect(t.getByTestId('target')).toContainText('S2S1S0 = 001'); await expect(t.getByTestId('target')).toContainText('LD = 1: PC'); await t.locator('[data-k=s]').fill('AR ← PC'); await t.getByTestId('revcheck').click(); await expect(t.getByTestId('revsay')).not.toContainText('Correct'); await t.locator('[data-k=s]').fill('PC ← AR'); await t.getByTestId('revcheck').click(); await expect(t.getByTestId('revsay')).toContainText('Correct'); await expect(t.locator('[data-reg=PC]')).toHaveAttribute('data-value', String(0x120));
  });
  test('the target stays in view for a transfer that cannot happen in one pulse', async ({ page }) => {
    await go(page, 'bus-trainer'); const t = lp(page, 'try'); if (phone) await t.locator('.examples summary').click(); await t.getByTestId('impossible').first().click(); await t.locator('svg.dia').evaluate((e) => e.scrollIntoView()); await expect(t.getByTestId('target')).toHaveText('IR ← M[PC]'); await expect(t.getByTestId('target')).toBeInViewport(); await t.getByTestId('seqnext').click(); await expect(t.getByTestId('target')).toBeInViewport();
  });
});
test('a lesson question never counts as a sheet question', async ({ page }) => { await go(page, 'format'); await solve(page, LESSON5.format.parts[0].build(0).work); await lp(page, 'check').getByTestId('check').click(); await expect(page.getByTestId('solved-n')).toContainText('1 of 3'); await page.reload(); await expect(page.getByTestId('solved-n')).toContainText('1 of 3'); await page.goto('/sheets'); await expect(page.locator('.cards li').nth(1)).toContainText('0 of 10'); });
