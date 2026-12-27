import { autocompletion, closeBrackets, type CompletionContext } from '@codemirror/autocomplete';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { HighlightStyle, StreamLanguage, syntaxHighlighting } from '@codemirror/language';
import { setDiagnostics } from '@codemirror/lint';
import { EditorState, RangeSetBuilder, StateEffect, StateField } from '@codemirror/state';
import { Decoration, EditorView, GutterMarker, gutter, keymap, lineNumbers, WidgetType, type DecorationSet } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { useEffect, useRef } from 'react';
import { REG } from '../../engine/mips/isa';

const OPS = 'add addu addi addiu sub subu and andi or ori xor xori nor lui sll srl sra sllv srlv srav lw sw lb lbu lh lhu sb sh mult multu div divu mfhi mflo mul slt sltu slti sltiu beq bne blez bgtz j jal jr jalr blt ble bgt bge li la move not nop'.split(' ');
const DIR = '.data .text .word .space .asciiz .byte .globl'.split(' '); const KNOWN = new Set(OPS);
const lang = StreamLanguage.define<{ op: boolean }>({ startState: () => ({ op: false }), token(s, st) {
  if (s.sol()) st.op = false; if (s.eatSpace()) return null; if (s.match(/#.*/)) return 'comment'; if (s.match(/"(\\.|[^"])*"?/)) return 'string'; if (s.match(/\$\w+/)) return 'variableName'; if (s.match(/-?0x[\da-f]+|-?\d+/i)) return 'number'; if (s.match(/\.\w+/)) return 'meta'; if (s.match(/[A-Za-z_]\w*(?=\s*:)/)) return 'labelName';
  const w = s.match(/[A-Za-z_]\w*/) as RegExpMatchArray | null; if (w) { const o = !st.op; st.op = true; return o && (KNOWN.has(w[0]) || w[0] === 'syscall') ? 'keyword' : 'labelName'; } s.next(); return null; } });
const style = HighlightStyle.define([{ tag: tags.keyword, color: 'var(--control)', fontWeight: '700' }, { tag: tags.variableName, color: 'var(--data)' }, { tag: tags.number, color: 'var(--address)' }, { tag: tags.comment, color: 'var(--mut)' }, { tag: tags.meta, color: 'var(--mut)', fontWeight: '700' }, { tag: tags.labelName, color: 'var(--clock)' }, { tag: tags.string, color: 'var(--address)' }]);
const setBps = StateEffect.define<ReadonlySet<number>>(); const setMark = StateEffect.define<{ cur?: number; nxt?: number }>();
const dot = new (class extends GutterMarker { toDOM() { const e = document.createElement('span'); e.className = 'bp'; return e; } })();
const bps = StateField.define<ReadonlySet<number>>({ create: () => new Set(), update: (v, tr) => { for (const e of tr.effects) if (e.is(setBps)) return e.value; return v; } });
const marks = StateField.define<DecorationSet>({ create: () => Decoration.none, provide: (f) => EditorView.decorations.from(f), update(v, tr) { v = v.map(tr.changes); for (const e of tr.effects) if (e.is(setMark)) { const b = new RangeSetBuilder<Decoration>(); const n = tr.state.doc.lines; const l = ([[e.value.cur, 'cm-cur'], [e.value.nxt, 'cm-nxt']] as const).filter(([x]) => x && x <= n).sort((a, c) => a[0]! - c[0]!); let p = 0; for (const [x, c] of l) if (x !== p) { p = x!; const at = tr.state.doc.line(x!).from; b.add(at, at, Decoration.line({ class: c })); } v = b.finish(); } return v; } });
/** The friendly message, written under the wrong line. */
class Why extends WidgetType { constructor(readonly s: string) { super(); } eq(o: Why) { return o.s === this.s; } toDOM() { const e = document.createElement('div'); e.className = 'cm-why'; e.dir = 'auto'; e.textContent = this.s; return e; } }
const setWhy = StateEffect.define<{ line: number; say: string }[]>();
const whys = StateField.define<DecorationSet>({ create: () => Decoration.none, provide: (f) => EditorView.decorations.from(f), update(v, tr) { v = v.map(tr.changes); for (const e of tr.effects) if (e.is(setWhy)) v = Decoration.set(e.value.filter((x) => x.line >= 1 && x.line <= tr.state.doc.lines).map((x) => Decoration.widget({ widget: new Why(x.say), block: true, side: 1 }).range(tr.state.doc.line(x.line).to)), true); return v; } });
const complete = (c: CompletionContext) => { const w = c.matchBefore(/[$.]?\w*/); if (!w || (w.from === w.to && !c.explicit)) return null; const labels = [...c.state.doc.toString().matchAll(/^\s*([A-Za-z_]\w*)\s*:/gm)].map((m) => m[1]); return { from: w.from, validFor: /^[$.]?\w*$/, options: [...REG.map((l) => ({ label: l, type: 'variable' })), ...OPS.map((l) => ({ label: l, type: 'keyword' })), ...DIR.map((l) => ({ label: l, type: 'type' })), ...[...new Set(labels)].map((l) => ({ label: l, type: 'function' }))] }; };
interface P { value: string; onChange: (s: string) => void; label: string; breaks: ReadonlySet<number>; onBreaks: (s: ReadonlySet<number>) => void; cur?: number; nxt?: number; errors: { line: number; col: number; msg: string; say: string }[] }
export function Editor({ value, onChange, label, breaks, onBreaks, cur, nxt, errors }: P) {
  const host = useRef<HTMLDivElement>(null); const view = useRef<EditorView | null>(null); const cb = useRef({ onChange, onBreaks }); cb.current = { onChange, onBreaks };
  useEffect(() => {
    const toggle = (v: EditorView, from: number) => { const n = v.state.doc.lineAt(from).number; const s = new Set(v.state.field(bps)); if (!s.delete(n)) s.add(n); v.dispatch({ effects: setBps.of(s) }); cb.current.onBreaks(s); return true; };
    const h = { mousedown: (v: EditorView, l: { from: number }) => toggle(v, l.from) };
    const v = new EditorView({ parent: host.current!, state: EditorState.create({ doc: value, extensions: [bps, marks, whys, gutter({ class: 'cm-bp', markers: (v) => { const b = new RangeSetBuilder<GutterMarker>(); [...v.state.field(bps)].filter((n) => n <= v.state.doc.lines).sort((a, c) => a - c).forEach((n) => { const f = v.state.doc.line(n).from; b.add(f, f, dot); }); return b.finish(); }, initialSpacer: () => dot, domEventHandlers: h }), lineNumbers({ domEventHandlers: h }), history(), closeBrackets(), lang, syntaxHighlighting(style), autocompletion({ override: [complete], activateOnTyping: true }), keymap.of([...defaultKeymap, ...historyKeymap]), EditorState.tabSize.of(4), EditorView.contentAttributes.of({ tabindex: '0', 'aria-label': label, spellcheck: 'false', autocapitalize: 'off' }), EditorView.updateListener.of((u) => { if (u.docChanged) cb.current.onChange(u.state.doc.toString()); })] }) });
    view.current = v; return () => v.destroy();
    // The editor owns its text after mounting; outside changes arrive through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { const v = view.current; if (v && v.state.doc.toString() !== value) v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } }); }, [value]);
  useEffect(() => { view.current?.dispatch({ effects: setBps.of(breaks) }); }, [breaks]);
  useEffect(() => { const v = view.current; if (!v) return; const at = cur ?? nxt; v.dispatch({ effects: [setMark.of({ cur, nxt }), ...(at && at <= v.state.doc.lines ? [EditorView.scrollIntoView(v.state.doc.line(at).from, { y: 'nearest', yMargin: 40 })] : [])] }); }, [cur, nxt]);
  useEffect(() => { const v = view.current; if (!v) return; v.dispatch(setDiagnostics(v.state, errors.filter((e) => e.line >= 1 && e.line <= v.state.doc.lines).map((e) => { const l = v.state.doc.line(e.line); return { from: Math.min(l.to, l.from + l.text.search(/\S|$/)), to: l.to, severity: 'error' as const, message: e.msg }; }))); const at = errors.map((e) => e.line).filter((n) => n >= 1 && n <= v.state.doc.lines).sort((a, b) => a - b)[0];
    v.dispatch({ effects: [setWhy.of(errors), ...(at ? [EditorView.scrollIntoView(v.state.doc.line(at).from, { y: 'center' })] : [])] }); }, [errors]);
  return <div className="editor" dir="ltr" ref={host} />;
}
