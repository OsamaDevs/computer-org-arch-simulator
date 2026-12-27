/** Every bug of the review (B1–B19), checked on the page itself. */
import { expect, test, type Page } from '@playwright/test';
const go = async (p: Page, r: string) => { await p.goto(r); await p.locator('main h1, main h2').first().waitFor(); };
const lit = (p: Page) => p.locator('[data-edge].on').evaluateAll((e) => e.map((x) => x.getAttribute('data-edge')));
const full = (p: Page) => p.getByTestId('full').click();
const code = async (p: Page, src: string) => { await p.locator('.cm-content').click(); await p.keyboard.press('ControlOrMeta+a'); await p.keyboard.insertText(src); await p.getByTestId('assemble').click(); };
const now = (p: Page) => p.getByTestId('now').first();
/** Panels that are off for beginners since Phase 3. */
const show = (p: Page, x: 'flow' | 'time' | 'ff') => p.getByTestId(`show-${x}`).click();
const arabic = async (p: Page) => { await p.getByTestId('lang').click(); await expect(p.locator('html')).toHaveAttribute('lang', 'ar'); };

test('B1 direct ADD lights D7=0, I=0, Nothing, execute', async ({ page }) => {
  await go(page, '/ch5/machine'); await page.getByRole('button', { name: /Q9: program at 010/ }).click(); await show(page, 'flow'); await full(page); await full(page);
  const e = await lit(page); expect(e).toEqual(expect.arrayContaining(['D7=0', 'I=0 dir', 'dir-mem'])); for (const x of ['I=1 ind', 'ind-mem', 'D7=1']) expect(e).not.toContain(x);
});
test('B2 the D7 diamond is entered from the top', async ({ page }) => { await go(page, '/ch5/machine'); await show(page, 'flow'); expect(await page.locator('[data-edge="T2-D7"]').getAttribute('d')).toMatch(/H170V252$/); });
test('B3, B4 the forgotten $ra: matching chart, stop, explain, fix', async ({ page }) => {
  await go(page, '/ch7/nested'); await page.getByRole('button', { name: 'Forgotten' }).click(); await expect(page.locator('main')).toContainText('push $a0, $a1'); await expect(page.locator('main')).not.toContainText('push $ra');
  await page.getByTestId('run').click(); const box = page.getByTestId('wrong-return'); await expect(box).toContainText('$ra should be 0x0040000c (back to main). jal mult overwrote it, so sumSquare returns into itself forever.', { timeout: 25000 });
  await expect(page.getByTestId('step')).toBeDisabled(); await page.getByTestId('fix').click(); await expect(box).toHaveCount(0); await expect(page.locator('main')).toContainText('push $ra, $a0, $a1');
});
test('B5 the CPU is a control unit and a datapath, buses go both ways', async ({ page }) => {
  await go(page, '/ch6/isa'); await page.getByRole('button', { name: /MIPS/ }).first().click(); const svg = page.locator('main svg.dia'); await expect(svg).toContainText('Datapath'); await expect(svg).toContainText('Control unit');
  expect(await svg.locator('.head').count()).toBeGreaterThanOrEqual(9); await page.locator('.tapg').filter({ has: page.locator('text:text-is("Datapath")') }).locator('text:text-is("Datapath")').click(); await expect(now(page)).toContainText('registers and the ALU');
});
test('B6 the highlighted row is named by its minterm', async ({ page }) => {
  await go(page, '/ch1/function'); await page.locator('table.pick tbody tr').nth(1).click(); await expect(now(page)).toContainText('This is minterm m1 (xyz = 001).');
  await expect(page.locator('table.pick tr.cur')).toContainText('m1'); await expect(page.locator('table.pick tbody tr').nth(6)).toContainText('m6');
});
test('B7 SC says which pulse ended and which is next', async ({ page }) => { await go(page, '/ch5/machine'); await show(page, 'time'); await page.getByTestId('step').click(); await expect(page.getByTestId('sc')).toContainText('Pulse just done: T0. SC is now 1, so T1 is next.'); });
test('B8 IR is always hex with its instruction', async ({ page }) => {
  await go(page, '/ch5/machine'); await page.getByRole('button', { name: /Interrupt at 255/ }).click(); await expect(page.getByTestId('decimal')).toContainText('The slide uses decimal addresses here'); await full(page);
  const ir = page.locator('[data-reg=IR]'); const v = +(await ir.getAttribute('data-value'))!; await expect(ir).toContainText(v.toString(16).toUpperCase().padStart(4, '0')); expect(await ir.locator('.mne').textContent()).toMatch(/^[A-Z]{3}/);
});
test('B9 Full instruction explains every pulse', async ({ page }) => { await go(page, '/ch5/machine'); await page.getByRole('button', { name: /Q7: ADD I at 3AF/ }).click(); await full(page); const li = page.getByTestId('log').locator('li'); await expect(li).toHaveCount(6); for (const [i, s] of ["R'T0", "R'T1", "R'T2", "D7'IT3", 'D1T4', 'D1T5'].entries()) await expect(li.nth(i)).toContainText(s); });
test('B10 one spelling on every page, both accepted', async ({ page }) => {
  await go(page, '/ch5/format'); await expect(page.locator('main')).toContainText('ADD I 32E and ADD 32E I are the same instruction'); await expect(page.locator('main')).toContainText('= ADD I 32E');
  await go(page, '/ch5/machine'); await expect(page.locator('main')).not.toContainText('ADD 32E I'); await expect(page.locator('[data-reg=IR]')).toBeVisible();
});
test('B11 Sheet 1 Q6 has its own text', async ({ page }) => {
  await go(page, '/ch4/arithmetic'); await page.getByRole('button', { name: /Sheet 1, Q6/ }).first().click(); await expect(page.locator('.what')).toContainText('one select line, S'); await expect(page.getByTestId('q6why')).toContainText('Why is Cin also a select line?'); await expect(page.locator('.note')).toHaveCount(0);
});
for (const [w, h] of [[360, 800], [1440, 900]]) test(`B12 a typing mistake is explained where you look, ${w}px`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await go(page, '/mips'); await code(page, 'main:\n  addd $t0, $t1, $t2\n'); const box = page.getByTestId('errors');
  await expect(box).toContainText('Line 2: MIPS has no instruction "addd". Did you mean add?'); await expect(box).toBeInViewport(); await expect(page.locator('.cm-why')).toContainText('Did you mean add?');
  expect(await page.locator('.cm-scroller').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1); // the message wraps, it is not cut off
});
test('B12 the registers stay, dimmed', async ({ page }) => { await go(page, '/mips'); await code(page, 'main:\naddd $t0, $t1, $t2\n'); await expect(page.getByTestId('stale')).toBeVisible(); await expect(page.locator('.regs.stale tr').first()).toBeVisible(); await expect(page.getByTestId('step')).toBeDisabled(); });
for (const w of [1222, 1366, 1440]) test(`B13, B14 circuits fit at ${w}px`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: 800 }); const over = () => page.evaluate(() => [...document.querySelectorAll('.frame')].filter((e) => e.scrollWidth > e.clientWidth + 1).length);
  await go(page, '/ch5/control-logic'); await page.getByRole('button', { name: 'Show the finished circuit' }).click(); const seg = page.locator('[data-lp=try] .seg').nth(1).locator('button'); expect(await seg.count()).toBeGreaterThan(5); for (let i = 0; i < await seg.count(); i++) { await seg.nth(i).click(); expect(await over()).toBe(0); }
  await go(page, '/ch1/identities'); const s = page.getByTestId('identity'); for (let i = 0; i < await s.locator('option').count(); i++) { await s.selectOption(String(i)); expect(await over()).toBe(0); }
});
test('B15 the line markers have a legend', async ({ page }) => { for (const r of ['/ch7/loops', '/mips']) { await go(page, r); await expect(page.locator('.linekey').first()).toContainText('yellow = just ran'); await expect(page.locator('.linekey').first()).toContainText('blue = runs next'); } });
test('B16 C names are tied to registers', async ({ page }) => { await go(page, '/ch7/loops'); await page.getByRole('button', { name: /Q2/ }).first().click(); await page.getByTestId('gate-open').click(); const v = page.getByTestId('vars'); for (const s of ['a = $t1', 'b = $t0', 's = $s4']) await expect(v).toContainText(s); });
test('B17 your own line comes first, the real instruction is folded away', async ({ page }) => {
  await go(page, '/ch7/loops'); await page.getByRole('button', { name: /Q2/ }).first().click(); await page.getByTestId('gate-open').click(); await page.getByTestId('step').click(); await expect(page.getByTestId('mine')).toContainText(/^li \$/); await expect(now(page)).not.toContainText('addiu');
  for (let i = 0; i < 4; i++) await page.getByTestId('step').click(); await expect(page.getByTestId('mine')).toHaveText('beq $t5, $0, NEXT'); await expect(page.locator('.wrote p').first()).toBeHidden(); await page.locator('.wrote summary').click(); await expect(page.locator('.wrote')).toContainText('$zero');
});
test('B18 the heading tells the truth', async ({ page }) => {
  for (const r of ['/ch5/machine', '/ch7/loops', '/ch4/rtl', '/ch2/register', '/mips']) { await go(page, r); await expect(page.locator('.now h3').first()).toHaveText('Before you start'); await page.getByTestId('step').click(); await expect(page.locator('.now h3').first()).toHaveText('What just happened'); await page.getByTestId('back').click(); await expect(page.locator('.now h3').first()).toHaveText('Before you start'); }
});
test('B19 Arabic: glosses, preset name, media icons not mirrored', async ({ page }) => {
  await go(page, '/ch4/arithmetic'); await arabic(page); await expect(page.locator('main')).toContainText('جمع مع الحمل'); await expect(page.getByTestId('preset').filter({ hasText: 'Sheet 1, Q6' })).toHaveCount(0);
  await go(page, '/ch5/addressing'); await expect(page.locator('main')).toContainText('العنوان الفعلي'); await go(page, '/ch5/machine'); expect(await page.locator('.timebar .ico').first().evaluate((e) => getComputedStyle(e).transform)).toBe('none');
});
