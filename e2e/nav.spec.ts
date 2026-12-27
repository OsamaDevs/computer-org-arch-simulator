import { expect, test, type Page } from '@playwright/test';
import { SIMS } from '../src/registry';
const ready = async (p: Page, r: string) => { await p.goto(r); await p.locator('main h1, main h2').first().waitFor(); };
const solved = (k: string) => Object.fromEntries(['1', '2', '3'].map((p) => [k + p, 'done']));
const seed = (p: Page, o: Record<string, string>) => p.addInitScript((s) => { if (!localStorage.getItem('ce.seeded')) { localStorage.setItem('ce.seeded', '1'); for (const k in s) localStorage.setItem('ce.' + k, s[k]); } }, o);
test('laptop: the header names the chapters and every lesson tab is visible', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 }); await ready(page, '/ch5/format');
  for (const n of ['1 Gates', '4 Register transfer', '5 Basic computer', '7 Programs']) await expect(page.locator('header nav').getByText(n, { exact: true })).toBeVisible();
  for (const w of [1222, 1024]) { await page.setViewportSize({ width: w, height: 800 }); for (const [s] of SIMS[5]) await expect(page.locator(`.subnav a[href="/ch5/${s}"]`)).toBeInViewport({ ratio: 1 }); }
});
for (const lang of ['en', 'ar']) test(`phone ${lang}: the menu opens every chapter and lesson`, async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 }); await seed(page, { lang }); await ready(page, '/ch5/machine');
  await page.getByTestId('menu').click(); const m = page.locator('dialog.menu'); await expect(m).toBeVisible(); await expect(m.locator('.menuch details')).toHaveCount(7);
  await expect(m.locator('a[href="/ch5/io"]')).toBeVisible(); await m.locator('summary').nth(3).click(); await m.locator('a[href="/ch4/rtl"]').click();
  await expect(page).toHaveURL(/\/ch4\/rtl$/); await expect(m).toHaveCount(0);
  await page.getByTestId('menu').click(); await page.keyboard.press('Escape'); await expect(m).toHaveCount(0); await page.getByTestId('menu').click(); await m.locator('a[href="/glossary"]').click(); await expect(page).toHaveURL(/glossary$/);
});
test('phone: "Lesson 6 of 8" opens the list of the chapter', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 }); await ready(page, '/ch5/machine'); const s = page.getByTestId('lesson-of'); await expect(s).toContainText('Lesson 6 of 8');
  await s.click(); await expect(page.locator('.lpick li')).toHaveCount(8); await page.locator('.lpick a[href="/ch5/control-logic"]').click(); await expect(s).toContainText('Lesson 8 of 8'); await expect(page.locator('.lpick li').first()).toBeHidden();
});
test('opening a lesson does not mark it. Pressing something starts it, and three solved questions finish it', async ({ page }) => {
  await seed(page, { sheets: JSON.stringify(solved('l5format')) }); await ready(page, '/ch5/addressing'); const mark = (s: string) => page.locator(`.subnav a[href="/ch5/${s}"] .lmark`);
  await expect(mark('format')).toHaveAttribute('data-stage', 'done'); await expect(mark('addressing')).toHaveAttribute('data-stage', 'new');
  await page.getByTestId('watch-next').click(); await expect(mark('addressing')).toHaveAttribute('data-stage', 'started'); await page.reload(); await expect(mark('addressing')).toHaveAttribute('data-stage', 'started');
  await page.goto('/'); await expect(page.getByTestId('count-5')).toHaveText('1 of 8 done');
});
test('home: two doors, and Continue names the lesson', async ({ page }) => {
  await ready(page, '/'); await expect(page.getByTestId('resume')).toHaveCount(0); await expect(page.getByTestId('door-learn')).toContainText('Learn from the beginning'); await expect(page.getByTestId('door-learn')).toHaveAttribute('href', '/ch1/blocks');
  await page.getByTestId('door-sheets').click(); await expect(page).toHaveURL(/\/sheets$/);
  await ready(page, '/ch5/machine'); await page.goto('/'); await expect(page.getByTestId('resume')).toContainText('Chapter 5, The full machine'); await page.getByTestId('resume').click(); await expect(page).toHaveURL(/\/ch5\/machine$/);
  await ready(page, '/sheets/2#q7'); await page.goto('/'); await expect(page.getByTestId('resume')).toContainText('Sheet 2, question 7');
});
test('home: the first door goes to the first lesson that is not done', async ({ page }) => {
  await seed(page, { sheets: JSON.stringify({ ...solved('l1blocks'), ...solved('l1gates') }) }); await ready(page, '/'); await expect(page.getByTestId('door-learn')).toHaveAttribute('href', '/ch1/function'); await expect(page.getByTestId('door-learn')).toContainText('Next lesson for you: Chapter 1');
});
test('glossary: search in English and Arabic, and the link opens the lesson', async ({ page }) => {
  await ready(page, '/glossary'); const f = page.locator('.glfind input'); await f.fill('two registers'); await expect(page.getByTestId('gl-count')).toContainText('No term');
  await f.fill('المكدس'); await expect(page.locator('[data-term="$sp"]')).toBeVisible(); await expect(page.locator('[data-term="AR"]')).toHaveCount(0);
  await f.fill('effective'); await page.locator('[data-term="effective address"] a').click(); await expect(page).toHaveURL(/\/ch5\/addressing$/);
});
