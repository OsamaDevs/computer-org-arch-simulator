/** Things a person would see at once: page overflow, clipped or tiny diagram text, small targets, raw dictionary keys. */
export const audit = () => {
  const out: string[] = []; const phone = innerWidth < 720;
  if (document.documentElement.scrollWidth > innerWidth) out.push('page scrolls sideways: ' + document.documentElement.scrollWidth);
  const raw = document.querySelector('main')!.textContent!.match(/\b(c\d|mp|sim|n|sh|home)\.[a-z][\w.]+\b/); if (raw && !/^(n\.)/.test(raw[0])) out.push('raw key ' + raw[0]);
  if (/\{[a-z]+\}/.test(document.querySelector('main')!.textContent!)) out.push('unfilled placeholder');
  for (const svg of document.querySelectorAll<SVGSVGElement>('svg.dia')) {
    const s = svg.getBoundingClientRect(); const k = s.width / svg.viewBox.baseVal.width;
    for (const el of svg.querySelectorAll('text')) { if (!el.textContent!.trim()) continue; const r = el.getBoundingClientRect(); const f = parseFloat(getComputedStyle(el).fontSize) * k; if (f < 11.95) out.push(`small text "${el.textContent}" ${f.toFixed(1)}px`); if (r.left < s.left - 1.5 || r.right > s.right + 1.5 || r.top < s.top - 3 || r.bottom > s.bottom + 3) out.push(`clipped "${el.textContent}"`); }
  }
  if (phone) for (const el of document.querySelectorAll<HTMLElement>('main button, header button, header a, main select, main input:not([type=range]):not([type=checkbox])')) { const r = el.getBoundingClientRect(); if (r.width && r.height && (r.height < 43.5 || r.width < 43.5)) out.push(`small target ${el.textContent!.slice(0, 20) || el.tagName} ${r.width.toFixed(0)}x${r.height.toFixed(0)}`); }
  return [...new Set(out)];
};
