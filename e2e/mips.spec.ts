/** Phase 4: the MIPS programs as a beginner uses them, on a phone and on a laptop, in both languages. */
import { expect, test, type Page } from '@playwright/test';
import { audit } from './audit';
const SIZES = { phone: { width: 360, height: 800 }, desktop: { width: 1440, height: 900 } };
const T = (p: Page) => p.locator('[data-lp=try]'); const step = async (p: Page, n: number) => { for (let i = 0; i < n; i++) await T(p).getByTestId('step').click(); };
const until = async (p: Page, text: RegExp, max = 60) => { for (let i = 0; i < max; i++) { await step(p, 1); if (text.test(await T(p).getByTestId('mine').innerText())) return; } throw new Error('never reached ' + text); };
const clean = async (p: Page, at: string) => expect(await p.evaluate(audit), at).toEqual([]);
for (const [size, viewport] of Object.entries(SIZES)) for (const lang of ['en', 'ar']) test.describe(`${size} ${lang}`, () => {
  test.use({ viewport }); test.beforeEach(({ page }) => page.addInitScript((x) => localStorage.setItem('ce.lang', x), lang));
  test('opposite test: all six conditions, true and false', async ({ page }) => {
    await page.goto('/ch7/decisions'); const o = page.getByTestId('opposite'); const br = ['bne', 'beq', 'bge', 'blt', 'ble', 'bgt'];
    for (let i = 0; i < 6; i++) { await o.locator('tbody tr').nth(i).click(); await expect(o.locator('.oppcode')).toContainText(br[i]); await clean(page, br[i]); }
    await o.locator('tbody tr').nth(2).click(); const [a, b] = [o.locator('input').nth(0), o.locator('input').nth(1)]; await a.fill('5'); await a.blur(); await b.fill('5'); await b.blur(); await expect(o.locator('.gone')).toHaveCount(1); await a.fill('4'); await a.blur(); await expect(o.locator('.gone')).toHaveCount(0);
  });
  test('stepping keeps the pages clean: decisions, loops, functions, stack, nested', async ({ page }) => {
    test.setTimeout(90000); for (const [r, n] of [['decisions', 6], ['loops', 9], ['functions', 9], ['stack', 9], ['nested', 14]] as const) { await page.goto('/ch7/' + r); for (let i = 0; i < n; i++) { await step(page, 1); if (i % 3 === 2) await clean(page, `${r} ${i + 1}`); } }
  });
  test('Sheet 4 Q2: the whole table, by hand', async ({ page }) => {
    await page.goto('/sheets/4#q2'); const q = page.locator('[data-part=s4q2a]'); await expect(q.locator('[data-k=p0]')).toBeVisible(); expect(await q.locator('.turnable [data-k]').count()).toBe(4 * 7 + 2); await clean(page, 'empty'); const w = [['5', '0', '1', '1', '6', '2', '4'], ['6', '0', '1', '1', '7', '4', '8'], ['7', '0', '1', '1', '8', '8', '16'], ['8', '1', '0', '0', '8', '16', '16']];
    for (const [i, r] of w.entries()) for (const [j, k] of ['p', 'l', 'c', 'j', 'b', 'q', 's'].entries()) { const e = q.locator(`[data-k=${k}${i}]`); if (k === 'l' || k === 'j') await e.selectOption(r[j]); else await e.fill(r[j]); } await q.locator('[data-k=n]').fill('3'); await q.locator('[data-k=f]').fill('16'); await q.getByTestId('check').click(); await expect(q.getByTestId('feedback')).toHaveClass(/yes/); await clean(page, 'right');
    await q.locator('[data-k=s3]').fill('32'); await q.getByTestId('check').click(); await expect(q.getByTestId('feedback')).toHaveClass(/no/); if (lang === 'en') await expect(q.getByTestId('feedback')).toContainText('One pass too many'); await clean(page, 'wrong');
  });
});
for (const [size, viewport] of Object.entries(SIZES)) test.describe(size, () => {
  test.use({ viewport });
  test('register usage, comments and the setup block', async ({ page }) => {
    await page.goto('/ch6/examples'); await expect(T(page).getByTestId('vars')).toBeVisible(); await expect(T(page).getByTestId('vars')).toContainText('$t1 : g'); await expect(T(page).locator('.sethead').first()).toContainText('not part of your answer'); await expect(T(page).locator('ol.code').last()).toContainText('# ');
  });
  test('a call: the arrow goes to the line after jal, the return comes back to it', async ({ page }) => {
    await page.goto('/ch7/functions'); await until(page, /^jal/); const c = T(page).getByTestId('calls'); await expect(c).toContainText('This is the line after jal'); await until(page, /^jr/); await expect(T(page).locator('.now').first()).toContainText('line after its jal');
  });
  test('the stack before and after a push, with the owner of the frame', async ({ page }) => {
    await page.goto('/ch7/nested'); await until(page, /^addi \$sp, \$sp, -12/); const s = T(page).getByTestId('stack'); await expect(s).toContainText('Before'); await expect(s).toContainText('After'); await expect(s).toContainText('frame of sumSquare'); await until(page, /^sw \$ra/); await expect(s).toContainText('$ra');
  });
  test('the address kept in $t1 is lost after jal, and the repair works', async ({ page }) => {
    test.setTimeout(60000);
    await page.goto('/ch7/nested'); await T(page).getByRole('button', { name: 'A[i] = addFive(A[i])' }).click(); await T(page).getByRole('button', { name: 'Keep using $t1' }).click(); await T(page).getByTestId('run').click(); await expect(page.getByTestId('wrong-address')).toContainText('address 5', { timeout: 20000 }); await page.getByTestId('fix').click(); await expect(page.getByTestId('wrong-address')).toHaveCount(0); await T(page).getByTestId('run').click(); await expect(T(page).locator('.arr')).toContainText('35', { timeout: 20000 }); await expect(page.getByTestId('wrong-address')).toHaveCount(0);
  });
  test('trace by hand: my row first, then the machine', async ({ page }) => {
    await page.goto('/ch7/loops'); await T(page).getByRole('button', { name: 'while (a < b): trace' }).click(); const t = page.getByTestId('looptable'); const put = async (o: Record<string, string>) => { for (const [k, v] of Object.entries(o)) { const e = t.locator(`[data-k=lt${k}]`); if (/^(lt|br)$/.test(k)) await e.selectOption(v); else await e.fill(v); } await page.getByTestId('loop-run').click(); };
    await put({ a0: '2', lt: 'yes', t5: '1', br: 'no', a1: '3', s0: '3', s1: '12' }); await expect(page.getByTestId('loop-say')).toHaveClass(/yes/); await put({ a0: '3', br: 'yes', s1: '14' }); await expect(page.getByTestId('loop-say')).toContainText('does not add 2'); await put({ lt: 'no', t5: '0', br: 'yes', a1: '4' }); await expect(page.getByTestId('loop-say')).toHaveClass(/yes/); await expect(t).toContainText('The loop ended');
  });
  test('comparisons: the registers have their C names and the table shows only the instruction', async ({ page }) => { await page.goto('/ch7/compare'); await expect(T(page).getByTestId('vars')).toContainText('$t0 : a'); await expect(T(page).locator('.regcards')).toContainText('$t1 (b)'); await expect(T(page).locator('table').filter({ hasText: 'slt $at' })).not.toContainText('#'); });
  test('lab menu: a sheet program stays closed until I ask, a slide program opens', async ({ page }) => {
    await page.goto('/mips'); const m = page.getByTestId('example'), ed = page.locator('.cm-content'); await expect(m.locator('optgroup')).toHaveCount(3); await m.selectOption('s4count'); await expect(page.getByTestId('gate')).toContainText('Sheet 4 Q3b'); await expect(ed).toContainText('Write your program here'); await expect(ed).not.toContainText('sll'); await clean(page, 'gate');
    await page.getByTestId('gate-open').click(); await expect(page.getByTestId('gate')).toHaveCount(0); await expect(ed).toContainText('sll'); await m.selectOption('swap'); await expect(page.getByTestId('gate')).toHaveCount(0); await expect(ed).toContainText('swap'); await m.selectOption('s4q2'); await expect(page.getByTestId('gate')).toBeVisible(); await expect(ed).toContainText('swap');
  });
});
test('a tried sheet question opens its program in the lab', async ({ page }) => { await page.goto('/sheets/4#q2'); const q = page.locator('[data-part=s4q2a]'); await q.locator('[data-k=n]').fill('4'); await q.getByTestId('check').click(); await expect(q.getByTestId('feedback')).toBeVisible(); await page.goto('/mips'); await page.getByTestId('example').selectOption('s4q2'); await expect(page.getByTestId('gate')).toHaveCount(0); await expect(page.locator('.cm-content')).toContainText('slt'); });
