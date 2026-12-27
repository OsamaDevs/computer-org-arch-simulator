/** Every simulator: route /ch<n>/<slug>, dictionary prefix <id>. */
export const SIMS = {
  1: [['blocks', 'c1.blocks'], ['gates', 'c1.gates'], ['function', 'c1.func'], ['identities', 'c1.ident'], ['kmap', 'c1.kmap'], ['adder', 'c1.adder'], ['flipflops', 'c1.ff'], ['sequential', 'c1.seq']],
  2: [['ic', 'c2.ic'], ['decoder', 'c2.dec'], ['encoder', 'c2.enc'], ['multiplexer', 'c2.mux'], ['register', 'c2.reg'], ['shift-register', 'c2.shift'], ['universal-shift', 'c2.uni'], ['memory', 'c2.mem'], ['rom', 'c2.rom']],
  3: [['patterns', 'c3.pat'], ['bases', 'c3.base'], ['ascii', 'c3.ascii'], ['complements', 'c3.comp'], ['subtraction', 'c3.sub'], ['signed', 'c3.sign'], ['addition', 'c3.add']],
  4: [['registers', 'c4.reg'], ['rtl', 'c4.rtl'], ['bus', 'c4.bus'], ['memory-transfer', 'c4.mem'], ['adder', 'c4.add'], ['arithmetic', 'c4.arith'], ['logic', 'c4.logic'], ['shifts', 'c4.shift'], ['alsu', 'c4.alsu']],
  5: [['format', 'c5.format'], ['addressing', 'c5.addr'], ['field-sizes', 'c5.fields'], ['bus-trainer', 'c5.train'], ['slow-motion', 'c5.slow'], ['machine', 'c5.machine'], ['io', 'c5.io'], ['control-logic', 'c5.ctl']],
  6: [['isa', 'c6.isa'], ['registers', 'c6.regs'], ['encoder', 'c6.enc'], ['arithmetic', 'c6.arith'], ['logic', 'c6.logic'], ['shifts', 'c6.shift'], ['load-store', 'c6.mem'], ['examples', 'c6.ex']],
  7: [['decisions', 'c7.if'], ['loops', 'c7.loop'], ['compare', 'c7.cmp'], ['memory-layout', 'c7.layout'], ['functions', 'c7.fn'], ['stack', 'c7.stack'], ['nested', 'c7.nested']],
} as const;
export type Ch = keyof typeof SIMS;
export const CHAPTERS = [1, 2, 3, 4, 5, 6, 7] as const;
export const ROUTES = ['/', '/sheets', '/sheets/1', '/sheets/2', '/sheets/3', '/sheets/4', '/sheets/mixed', '/mips', '/glossary', '/symbols', '/about', ...CHAPTERS.flatMap((c) => SIMS[c].map(([s]) => `/ch${c}/${s}`))];
