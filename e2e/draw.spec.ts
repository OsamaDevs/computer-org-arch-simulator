/** The drawing tray: a whole drawing by touch and by keyboard, a wire that is refused, undo, and a mistake that gets its name. */
import { expect, test, type Page } from '@playwright/test';
import { SHEET1 } from '../src/engine/sheets/sheet1';
import { model, type WireSpec } from '../src/engine/wiring';
import { audit } from './audit';
import { drawBoard } from './draw';
const SIZES = { phone: { width: 360, height: 800 }, desktop: { width: 1440, height: 900 } };
const spec = (q: string): WireSpec => { const w = SHEET1.find((z) => z.id === q)!.parts[0].build(0).work; if (w.t !== 'wire') throw new Error(q); return w.spec; };
const open = async (p: Page, q: string, lang: string) => { await p.addInitScript((l) => localStorage.setItem('ce.lang', l), lang); await p.goto(`/sheets/1#q${q.slice(3)}`); const c = p.locator('section, article, div').filter({ has: p.getByTestId('wiring') }).last(); await p.getByTestId('wiring').first().waitFor(); await p.evaluate(() => document.fonts.ready); return c; };
const look = async (p: Page) => expect(await p.evaluate(audit)).toEqual([]);
for (const [size, viewport] of Object.entries(SIZES)) for (const lang of ['en', 'ar']) test.describe(`${size} ${lang}`, () => {
  test.use({ viewport });
  for (const q of ['s1q1', 's1q4']) test(`${q}: parts, wires, check`, async ({ page }) => {
    await open(page, q, lang); const root = page.locator('main'); await look(page); const s = spec(q); await drawBoard(root, model(s)); await look(page);
    await root.getByTestId('check').first().click(); await expect(root.getByTestId('feedback').first()).toHaveClass(/yes/); await look(page);
  });
});
test('a wire that makes no sense is refused with its reason, and undo goes back one wire', async ({ page }) => {
  await open(page, 's1q1', 'en'); const w = page.getByTestId('wiring').first(); const spot = (k: string) => w.locator(`[data-spot="${k}"]`); await w.locator('[data-part-chip=R1]').click(); await w.locator('[data-part-chip=R2]').click();
  await spot('R1').click(); await spot('R2.LD').click(); await expect(page.getByTestId('wire-say').first()).toContainText('LD takes one control bit'); await expect(w.locator('[data-net]')).toHaveCount(0);
  await spot('R2.IN').click(); await expect(w.locator('[data-net=R1]')).toHaveCount(1); await page.getByTestId('wire-undo').first().click(); await expect(w.locator('[data-net]')).toHaveCount(0);
});
test('only y at LD: the answer names the missing T2, and a draft survives a reload', async ({ page }) => {
  await open(page, 's1q1', 'en'); const s = spec('s1q1'); const m = model(s); const wrong = { ...m, n: { A: 0, O: 0 }, w: Object.fromEntries(Object.entries(m.w).filter(([k]) => !k.startsWith('A0')).map(([k, v]) => [k, v === 'A0' ? 'y' : v])) };
  await drawBoard(page.locator('main'), wrong); await page.getByTestId('check').first().click(); await expect(page.getByTestId('feedback').first()).toContainText('Only y reaches LD. The statement also needs T2'); await page.waitForTimeout(400); await page.reload(); await expect(page.getByTestId('wiring').first().locator('[data-net=y]')).toHaveCount(1);
});
test('keyboard alone draws a wire', async ({ page }) => {
  await page.setViewportSize(SIZES.desktop); await open(page, 's1q1', 'en'); const w = page.getByTestId('wiring').first(); for (const r of ['R1', 'R2']) { await w.locator(`[data-part-chip=${r}]`).focus(); await page.keyboard.press('Enter'); }
  await w.locator('[data-spot="R1"]').focus(); await page.keyboard.press('Enter'); await w.locator('[data-spot="R2.IN"]').focus(); await page.keyboard.press('Space'); await expect(w.locator('[data-net=R1]')).toHaveCount(1);
});
