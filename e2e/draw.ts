import type { Locator } from '@playwright/test';
import type { Board } from '../src/engine/wiring';
/** Builds a drawing the way a student does: first the parts, then one wire after the other. */
export async function drawBoard(root: Locator, b: Board, parts = true) {
  const w = root.getByTestId('wiring'); if (parts) { await w.locator('.seg').nth(0).locator('button').nth(b.n.A).click(); await w.locator('.seg').nth(1).locator('button').nth(b.n.O).click(); for (const p of b.on) await w.locator(`[data-part-chip="${p}"]`).click(); }
  for (const [to, from] of Object.entries(b.w)) { const sink = /^[AO]\d\./.test(to) ? to.split('.')[0] : to; await w.locator(`[data-spot="${from}"]`).click(); await w.locator(`[data-spot="${sink}"]`).click(); }
}
