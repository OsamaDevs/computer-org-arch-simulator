/** Things a person would see at once: page overflow, clipped or tiny diagram text, small targets, raw dictionary keys. */
export const audit = () => {
  const out: string[] = []; const phone = innerWidth < 720;
  if (document.documentElement.scrollWidth > innerWidth) out.push('page scrolls sideways: ' + document.documentElement.scrollWidth);
  const raw = document.querySelector('main')!.textContent!.match(/\b(c\d|mp|sim|n|sh|home|ls|m)\.[a-z][\w.]+\b/); if (raw && !/^(n\.)/.test(raw[0])) out.push('raw key ' + raw[0]);
  if (/\{[a-z]+\}/.test(document.querySelector('main')!.textContent!)) out.push('unfilled placeholder');
  for (const svg of document.querySelectorAll<SVGSVGElement>('svg.dia')) {
    const s = svg.getBoundingClientRect(); const k = s.width / svg.viewBox.baseVal.width;
    for (const el of svg.querySelectorAll('text')) { if (!el.textContent!.trim()) continue; const r = el.getBoundingClientRect(); const f = parseFloat(getComputedStyle(el).fontSize) * k; if (f < 11.95) out.push(`small text "${el.textContent}" ${f.toFixed(1)}px`); if (r.left < s.left - 1.5 || r.right > s.right + 1.5 || r.top < s.top - 3 || r.bottom > s.bottom + 3) out.push(`clipped "${el.textContent}"`); }
  }
  // Diagram text must stand out from the box it is written in. (axe does not look inside SVG.)
  const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number); const lum = (c: number[]) => c.slice(0, 3).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const inside = (t: Element, r: Element) => { const a = t.getBoundingClientRect(), b = r.getBoundingClientRect(); const x = (a.left + a.right) / 2, y = (a.top + a.bottom) / 2; return x > b.left && x < b.right && y > b.top && y < b.bottom; };
  const fill = (e: Element) => { const c = rgb(getComputedStyle(e).fill); return c.length >= 3 && c[3] !== 0 ? c : null; };
  for (const svg of document.querySelectorAll('svg.dia')) { const all = [...svg.querySelectorAll('rect, circle, text')]; let host: Element | null = svg; while (host && rgb(getComputedStyle(host).backgroundColor)[3] === 0) host = host.parentElement; const paper = rgb(getComputedStyle(host ?? document.body).backgroundColor); const boxes: Element[] = [];
    for (const t of all) { if (t.tagName !== 'text') { if (fill(t)) boxes.push(t); continue; } if (!t.textContent!.trim()) continue; const under = boxes.filter((r) => inside(t, r)).pop(); const a = lum(under ? fill(under)! : paper), b = lum(fill(t) ?? paper); const k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (k < 4.4) out.push(`hard to read "${t.textContent}" ${k.toFixed(1)}`); } }
  if (phone) for (const el of document.querySelectorAll<HTMLElement>('main button, header button, header a, main select, main input:not([type=range]):not([type=checkbox])')) { const r = el.getBoundingClientRect(); if (r.width && r.height && (r.height < 43.5 || r.width < 43.5)) out.push(`small target ${el.textContent!.slice(0, 20) || el.tagName} ${r.width.toFixed(0)}x${r.height.toFixed(0)}`); }
  // In an Arabic sentence every later word on the same line stands further left. A wrong text direction turns this around.
  const ar = /[\u0600-\u06FF]/; for (const e of document.querySelectorAll('main *')) { if (e.closest('svg') || !e.childNodes.length || ![...e.childNodes].some((x) => x.nodeType === 3 && ar.test(x.textContent!))) continue; const l: { w: string; x: number; y: number }[] = [];
    const add = (w: string, r: DOMRectList) => { if (r.length === 1 && r[0].width) l.push({ w, x: r[0].left, y: r[0].top + r[0].height / 2 }); };
    for (const x of e.childNodes) { if (x.nodeType === 1) add(x.textContent!, (x as Element).getClientRects()); else if (x.nodeType === 3) for (const m of x.textContent!.matchAll(/\S*[\u0600-\u06FF]\S*/g)) { const g = document.createRange(); g.setStart(x, m.index); g.setEnd(x, m.index + m[0].length); add(m[0], g.getClientRects()); } }
    if (l.some((z, i) => i > 0 && Math.abs(z.y - l[i - 1].y) < 6 && z.x > l[i - 1].x)) out.push(`words in the wrong order: "${e.textContent!.slice(0, 60)}"`); }
  return [...new Set(out)];
};
