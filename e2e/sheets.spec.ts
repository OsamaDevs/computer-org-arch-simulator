/** The sheets section: answering, mistakes, help levels, progress, and the look of every question. */
import { expect, test, type Page } from '@playwright/test';
import { QUESTIONS } from '../src/engine/sheets';
import { audit } from './audit';
const open = async (p: Page, sheet: number, q: string) => { await p.goto(`/sheets/${sheet}#${q}`); await p.locator('.qpart').first().waitFor(); };
const part = (p: Page, id: string) => p.locator(`[data-part=${id}]`);
const fill = async (p: Page, id: string, a: Record<string, string>) => { for (const [k, v] of Object.entries(a)) await part(p, id).locator(`[data-k=${k}]`).fill(v); };
const check = async (p: Page, id: string) => { await part(p, id).getByTestId('check').click(); return part(p, id).getByTestId('feedback'); };
const code = async (p: Page, id: string, src: string) => { const e = part(p, id).locator('.cm-content'); await e.click(); await p.keyboard.press('ControlOrMeta+a'); await p.keyboard.insertText(src); };

test('a wrong box is named, a right answer is counted, and progress stays after a reload', async ({ page }) => {
  await open(page, 2, 'q1'); const keys = async (id: string) => part(page, id).locator('[data-k]').evaluateAll((e) => e.map((x) => x.getAttribute('data-k')!)); const a = await keys('s2q1a'); expect(a).toHaveLength(4);
  const [i, op, r, ad] = a; await fill(page, 's2q1a', { [i]: '1', [op]: '7', [r]: '6', [ad]: '16' }); let f = await check(page, 's2q1a'); await expect(f).toContainText('Not yet'); await expect(f).toContainText('Right boxes: 3 of 4.'); await expect(f).toContainText('Address');
  await expect(part(page, 's2q1a').locator(`[data-k=${ad}]`)).toHaveAttribute('aria-invalid', 'true'); await fill(page, 's2q1a', { [ad]: '18' }); f = await check(page, 's2q1a'); await expect(f).toContainText('Correct');
  const b = await keys('s2q1b'); const want = ['31', '31', '30', '24', '23', '18', '17', '0']; await fill(page, 's2q1b', Object.fromEntries(b.map((k, n) => [k, want[n]]))); await expect(await check(page, 's2q1b')).toContainText('Correct');
  const c = await keys('s2q1c'); await fill(page, 's2q1c', { [c[0]]: '32', [c[1]]: '18' }); await expect(await check(page, 's2q1c')).toContainText('Correct');
  await expect(page.locator('.qitem').first()).toContainText('Done'); await page.reload(); await expect(page.locator('.qitem').first()).toContainText('Done'); await expect(part(page, 's2q1a').locator(`[data-k=${ad}]`)).toHaveValue('18');
  await page.goto('/sheets'); await expect(page.locator('.cards li').nth(1)).toContainText('1 of 10 questions done');
});
test('help comes one level at a time, and the solution waits for a try', async ({ page }) => {
  await open(page, 1, 'q5'); const p = part(page, 's1q5a'); await expect(p.getByTestId('solved')).toHaveCount(0); await p.getByTestId('hint').click(); await expect(p.getByTestId('help1')).toBeVisible(); await expect(p.getByTestId('help2')).toHaveCount(0);
  await p.getByTestId('first').click(); await expect(p.getByTestId('help2')).toBeVisible(); await p.getByTestId('solution').click(); await expect(p.getByTestId('solved')).toHaveCount(0); await expect(p).toContainText('Try it first'); await p.getByTestId('anyway').click(); await expect(p.getByTestId('solved')).toBeVisible(); await expect(page.locator('.qitem[aria-current]')).toContainText('Solution opened');
  await p.getByTestId('similar').click(); await expect(p).toContainText('New numbers'); await expect(p.getByTestId('solved')).toHaveCount(0); await p.getByRole('button', { name: 'Back to the question on the paper' }).click(); await expect(p).toContainText('0111');
  await p.getByTestId('check').click(); await expect(p.getByTestId('feedback')).toContainText('So far'); await p.getByTestId('solution').click(); await expect(p.getByTestId('anyway')).toBeVisible();
  await p.locator('[data-k]').first().fill('1111'); await p.getByTestId('check').click(); await p.getByTestId('solution').click(); await expect(p.getByTestId('solved')).toBeVisible();
});
test('MIPS answers are run: the index in place of the offset is named, any right program passes', async ({ page }) => {
  await open(page, 3, 'q5'); await code(page, 's3q5c', 'lw $t2, 6($t1)\nsll $t3, $t2, 4\nsll $t4, $t2, 1\nadd $t3, $t3, $t4\nsub $t3, $s1, $t3\nsw $t3, 40($t0)'); await expect(await check(page, 's3q5c')).toContainText('You used the index. A word is 4 bytes, so the offset is 6 × 4 = 24.');
  await code(page, 's3q5c', 'lw $t9, 24($t1)\nli $t8, 18\nmul $t9, $t9, $t8\nsub $t9, $s1, $t9\nsw $t9, 40($t0)'); const f = await check(page, 's3q5c'); await expect(f).toContainText('Correct'); await expect(f).toContainText('different inputs');
  await code(page, 's3q5c', 'lw $t2 24($t1'); await expect(await check(page, 's3q5c')).not.toContainText('Correct');
});
test('a program that never ends is stopped and explained', async ({ page }) => { await open(page, 4, 'q1'); await code(page, 's4q1a', 'Loop: j Loop'); await expect(await check(page, 's4q1a')).toContainText('Not yet', { timeout: 10000 }); });
test('control signals, pulses in order and table rows', async ({ page }) => {
  await open(page, 2, 'q3b'); let p = part(page, 's2q3ba'); await p.getByRole('button', { name: '010', exact: true }).click(); await p.getByRole('button', { name: 'AR', exact: true }).click(); await expect(await check(page, 's2q3ba')).toContainText('Correct');
  await open(page, 2, 'q5'); p = part(page, 's2q5a'); await p.getByRole('button', { name: 'IR ← M[PC]', exact: true }).click(); await expect(await check(page, 's2q5a')).toContainText('Not yet'); await p.locator('.seq button').click(); await expect(p.locator('.seq li')).toHaveCount(0); await p.getByRole('button', { name: 'AR ← PC', exact: true }).click(); await p.getByRole('button', { name: 'IR ← M[AR]', exact: true }).click(); await expect(await check(page, 's2q5a')).toContainText('Correct');
  await open(page, 2, 'q10'); p = part(page, 's2q10a'); for (const t of ['M[AR] ← TR', 'M[AR] ← AC', 'M[AR] ← PC', 'M[AR] ← DR']) await p.locator('.tick', { hasText: t }).locator('input').check(); await p.locator('[data-k=eq]').fill('RT1 + (D3 + D5)T4 + D6T6'); await expect(await check(page, 's2q10a')).toContainText('Correct');
});
test('the arrow key writes where the cursor is', async ({ page }) => { await open(page, 2, 'q3'); const p = part(page, 's2q3a'); await p.locator('[data-k=s]').fill('IR '); await p.getByRole('button', { name: 'Insert ←' }).click(); await p.getByRole('button', { name: 'Insert M[AR]' }).click(); await expect(p.locator('[data-k=s]')).toHaveValue('IR ←M[AR]'); await expect(await check(page, 's2q3a')).toContainText('Correct'); });
test('a written answer is compared by the student, not graded', async ({ page }) => {
  await open(page, 3, 'q1'); const p = part(page, 's3q1a'); await expect(p.getByTestId('check')).toBeDisabled(); await p.locator('[data-k=text]').fill('Instruction Set Architecture'); await p.getByTestId('check').click(); await expect(p.getByTestId('solved')).toBeVisible(); await expect(p).toContainText('not graded by the site');
  const n = await p.locator('.checklist input').count(); await p.locator('.checklist input').first().check(); await expect(p).toContainText('without a tick'); for (let i = 1; i < n; i++) await p.locator('.checklist input').nth(i).check(); await expect(p.getByTestId('feedback')).toContainText('Done');
});
test('mixed practice goes through five questions and lists what to repeat', async ({ page }) => {
  await page.goto('/sheets/mixed'); await page.getByRole('button', { name: '2', exact: true }).click(); for (let i = 1; i <= 5; i++) { await expect(page.locator('.qcount')).toHaveText(`Question ${i} of 5`); await expect(page.locator('h2').first()).toContainText('Sheet 2'); await page.getByTestId('next').click(); }
  await expect(page.locator('main')).toContainText('The set is finished'); await expect(page.locator('.again li')).toHaveCount(5); expect(await page.evaluate(() => localStorage.getItem('ce.sheets'))).toBeNull(); await page.locator('.again a').first().click(); await expect(page).toHaveURL(/\/sheets\/2#q\d/);
});
test('a solved sheet program in a lesson asks for a try first', async ({ page }) => {
  await page.goto('/ch7/nested'); await page.getByRole('button', { name: 'doubleArray(A, 5)' }).click(); await expect(page.getByTestId('gate')).toContainText('Sheet 4 Q4a'); await expect(page.locator('ol.code')).toHaveCount(0); await page.getByTestId('gate-open').click(); await expect(page.locator('ol.code').first()).toBeVisible(); await expect(page.locator('main')).toContainText('DoubleArray');
  await page.goto('/ch7/loops'); await page.getByRole('button', { name: 'A[i] = |A[i]|' }).click(); await page.getByRole('link', { name: 'Try the question' }).click(); await expect(page).toHaveURL(/\/sheets\/4#q1/); await expect(part(page, 's4q1b')).toBeVisible();
});
/** Every question with its hint, first step and solution open, on both screens and in both languages. */
for (const [size, viewport] of Object.entries({ phone: { width: 360, height: 800 }, desktop: { width: 1440, height: 900 } })) for (const lang of ['en', 'ar']) test.describe(`${size} ${lang}`, () => {
  test.use({ viewport });
  for (const q of QUESTIONS) test(q.id, async ({ page }) => {
    const bad: string[] = []; page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') bad.push(m.text()); }); page.on('pageerror', (e) => bad.push(e.message)); await page.addInitScript((l) => localStorage.setItem('ce.lang', l), lang);
    await open(page, q.sheet, q.id.slice(2)); await page.evaluate(() => document.fonts.ready); expect(await page.evaluate(audit)).toEqual([]);
    for (const d of q.parts) { const p = part(page, q.id + d.id); await p.getByTestId('hint').click(); await p.getByTestId('first').click(); if (await p.getByTestId('solution').count()) { await p.getByTestId('solution').click(); await p.getByTestId('anyway').click(); } else { const t = p.locator('textarea[data-k=text]'); if (await t.count()) await t.fill('x'); await p.getByTestId('check').click(); } await expect(p.getByTestId('solved')).toBeVisible(); }
    expect(await page.evaluate(audit)).toEqual([]); expect(bad).toEqual([]);
  });
});
