# Coverage

Every item of the specification (sections 5 and 6), its route and its tests.
Every route is also covered by `e2e/site.spec.ts`: it is opened and operated at 360 × 800 and 1440 × 900, in English and Arabic.
Unit tests are in `tests/`: `ch12`, `ch34`, `ch5`, `lessons`, `draw`, `teach`, `nav`, `mips`, `i18n`, `sheets`. The bugs B1–B19 of the December review have their own tests in `tests/bugs.test.ts` and `e2e/bugs.spec.ts`.

## Chapter 1 — Digital logic circuits

| Done | Item | Route | Tests |
|---|---|---|---|
| ✓ | Computer block diagram: CPU, memory, interface/IOP, I/O devices, layers, ISA vs organization | `/ch1/blocks` | UI test |
| ✓ | Logic gates, live truth tables, the two equivalent symbols of NAND and NOR | `/ch1/gates` | ch12: gates over all inputs |
| ✓ | Boolean function lab, 2–4 variables, default F = x + y'z | `/ch1/function` | ch12: the drawn circuit always equals the expression; bad input gives a reason |
| ✓ | 17 identities of Table 1-1 and two simplifications with gate counts | `/ch1/identities` | ch12: 17 identities and the two simplifications hold |
| ✓ | K-map: 2–4 variables, 0/1/X, valid groups, wraparound, corners, SOP, POS, don't-cares, NAND/NOR, every minimal answer accepted | `/ch1/kmap` | ch12: slide POS; several minimal answers; valid groups; answers and circuits match the truth table |
| ✓ | Combinational design in five steps: full adder; half adder | `/ch1/adder` | ch12: adders |
| ✓ | Flip-flops SR, D, JK, T, timing diagram, SR = 11 indeterminate | `/ch1/flipflops` | ch12: flip-flops |
| ✓ | Sequential circuit of Fig. 1-25 with state table | `/ch1/sequential` | ch12: Fig. 1-25 circuit equals its equations |
| ✓ | K-map: the student draws the groups first, and hears why a group is too small or not legal | `/ch1/kmap` | draw: when a group can grow; any equal and equally short expression is right |
| ✓ | Five-part lesson on every page, with pictures and three questions | all of Chapter 1 | lessons: Chapter 1; e2e/lessons |

## Chapter 2 — Digital components

| Done | Item | Route | Tests |
|---|---|---|---|
| ✓ | IC packages SOP, DIP, PGA | `/ch2/ic` | UI test |
| ✓ | Decoder: 3-to-8 with enable, 2-to-4 NAND, 3-to-8 from two 2-to-4 | `/ch2/decoder` | ch12: decoders over all inputs |
| ✓ | Encoder 8-to-3 | `/ch2/encoder` | ch12: encoder and MUX over all inputs |
| ✓ | Multiplexer 4-to-1 | `/ch2/multiplexer` | ch12: encoder and MUX over all inputs |
| ✓ | Register with clear, then with parallel load (hold) | `/ch2/register` | ch12: registers |
| ✓ | Shift register | `/ch2/shift-register` | ch12: registers |
| ✓ | Universal shift register, four functions and clear | `/ch2/universal-shift` | ch12: registers |
| ✓ | Memory unit: k and n, write and read steps, non-destructive read, 16 lines = 64K | `/ch2/memory` | UI test |
| ✓ | ROM as a programmable combinational circuit, ROM vs RAM, ROM types | `/ch2/rom` | UI test |
| ✓ | Five-part lesson on every page, with pictures and three questions | all of Chapter 2 | lessons: Chapter 2; e2e/lessons |

## Chapter 3 — Data representation

| Done | Item | Route | Tests |
|---|---|---|---|
| ✓ | One pattern as number, ASCII and BCD | `/ch3/patterns` | ch34: one pattern |
| ✓ | Base converter with the working, slide presets | `/ch3/bases` | ch34: division steps of 37; conversions round-trip; rejects digits outside the base |
| ✓ | ASCII explorer | `/ch3/ascii` | ch34: one pattern |
| ✓ | 1's and 2's complement | `/ch3/complements` | ch34: unsigned subtraction, signed ±14 and round trips |
| ✓ | Unsigned subtraction, both cases | `/ch3/subtraction` | ch34: unsigned subtraction, slide examples and exhaustive 5 bits |
| ✓ | Signed numbers ±14 and the number wheel | `/ch3/signed` | ch34: signed ±14 and round trips |
| ✓ | Signed addition with moving carries, four ±6 ±13 presets | `/ch3/addition` | ch34 (signed additions) |
| ✓ | "I fill them in": conversion, complement, subtraction and signed steps as empty boxes | `/ch3/bases`, `/ch3/complements`, `/ch3/subtraction`, `/ch3/signed` | draw: 37 to binary, over 300 conversions, 84 − 67 and 67 − 84, −127 to 127 |
| ✓ | Five-part lesson on every page, with pictures and three questions | all of Chapter 3 | lessons: Chapter 3; e2e/lessons |

## Chapter 4 — Register transfer and microoperations

| Done | Item | Route | Tests |
|---|---|---|---|
| ✓ | Register notation | `/ch4/registers` | UI test |
| ✓ | RTL playground: same edge, swap, P = 0 does nothing | `/ch4/rtl` | ch34: transfers on one edge use old values, and P = 0 does nothing |
| ✓ | Common bus of Fig. 4-3 and the destination decoder z, w, E | `/ch4/bus` | ch12: decoders, MUX |
| ✓ | Memory transfer | `/ch4/memory-transfer` | ch34: transfers on one edge |
| ✓ | Adder, adder-subtractor, incrementer with visible ripple | `/ch4/adder` | ch34: arithmetic circuit over all A, B and selects; Sheet 1 Q5 |
| ✓ | Arithmetic circuit of Fig. 4-9, eight operations (also Sheet 1 Q6) | `/ch4/arithmetic` | ch34: arithmetic circuit over all A, B and selects |
| ✓ | 16 logic microoperations, one-stage circuit, ∨ vs + | `/ch4/logic` | ch34: 16 logic functions match their Boolean formulas |
| ✓ | Shifts shl, shr, cil, cir, ashl, ashr, lost and inserted bit, V | `/ch4/shifts` | ch34: R = 11011101 sequence; shifts over all bytes |
| ✓ | Arithmetic Logic Shift Unit, 14 operations | `/ch4/alsu` | ch34: ALSU over all A, B, selects and carry |
| ✓ | "Draw the hardware": gates, registers, adder and wires, with a check that names the mistake | `/ch4/rtl`, `/sheets/1` | draw: the drawings of Sheet 1 Q1 and Q4, 120 generated drawings, the likely mistakes by name, refused wires; e2e/draw: touch, keyboard, undo, reload |
| ✓ | Five-part lesson on every page, with pictures and three questions | all of Chapter 4 | lessons: Chapter 4; e2e/lessons |

## Chapter 5 — The basic computer

| Done | Item | Route | Tests |
|---|---|---|---|
| ✓ | Stored program and instruction format | `/ch5/format` | ch5: disassembles what it assembles |
| ✓ | Direct vs indirect addressing | `/ch5/addressing` | ch5: indirect address |
| ✓ | Instruction field sizes | `/ch5/field-sizes` | ch5: field sizes |
| ✓ | Full machine, one clock pulse per step, 25 instructions, flowchart, editable memory and programs | `/ch5/machine` | ch5: required answers; all 25 instructions; hardware rules |
| ✓ | Input-output and interrupt | `/ch5/io` | ch5: interrupt (three tests); INP, OUT, SKI, SKO, ION, IOF |
| ✓ | Registers and the bus: trainer in both directions, signals tapped on the drawing, explained mistakes, impossible transfers | `/ch5/bus-trainer` | ch5: each task is solved by its own answer; wrong select is reported; impossible transfers. lessons.spec: tapping the drawing, signals → transfer, target stays in view |
| ✓ | One instruction in slow motion: who talks, who listens, why now | `/ch5/slow-motion` | lessons: every pulse of five instructions, a reason for each pulse and a hint for each wrong tap |
| ✓ | Register trace table filled by the student, binary working of ADD and AND | `/ch5/machine` | lessons: rows of Sheet 2 Q9, 7EC3 + 8B9F, C1A5 ∧ 93C6. lessons.spec: the table of Q9 row by row |
| ✓ | Five-part lessons (Problem, Watch, Try, Predict, Check yourself) for all of Chapter 5 | `/ch5/…` | lessons: texts, own answers, named mistakes. lessons.spec: every stop, guess and question on both screens in both languages |
| ✓ | Control logic in five steps: find the rows, copy, OR, factor, draw | `/ch5/control-logic` | ch5: control gates agree with the machine for every reachable state. lessons: the unfactored sum, the factored one and the circuit are equal |

## MIPS simulator (`/mips`)

| Done | Item | Route | Tests |
|---|---|---|---|
| ✓ | Real MARS engine, one live instance, chunked run with a pause limit and Stop | `/mips` | mips: an endless loop can be stopped and used again; e2e/behaviour: infinite loop |
| ✓ | Editor: highlighting, autocomplete, errors in plain words with the MARS message, breakpoints | `/mips` | mips: a bad instruction reports its line; breakpoints stop before the line; e2e/behaviour: assembly errors |
| ✓ | Assemble, Run, Step, Back, Stop, Reset, Speed | `/mips` | mips: Back restores registers and memory |
| ✓ | Machine code, 32 registers in hex/decimal/binary, data/stack/$gp memory views | `/mips` | mips: course programs |
| ✓ | Explain this instruction: fields to scale and a sentence with live values | `/mips` | mips: explains with live values |
| ✓ | Slide and sheet examples with C code beside the MIPS code | `/mips` | mips: every program assembles, ends, and every line mapping points to code |
| ✓ | Console only when a program uses syscall | `/mips` | mips: console output is removed by Back |
| ✓ | Phone tabs, next instruction and Step always reachable | `/mips` | e2e/site at 360 × 800 |
| ✓ | Sheet 3 and 4 programs in the menu, closed until tried; a starter with the task and the setup lines | `/mips` | teach: the starter holds no line of the answer; e2e/mips: lab menu |
| ✓ | Credits and MIT license text | `/about` | UI test |

## Chapter 6 — MIPS instruction formats

| Done | Item | Route | Tests |
|---|---|---|---|
| ✓ | ISA as an interface, CISC vs RISC, MIPS overview, registers vs memory | `/ch6/isa` | UI test |
| ✓ | The 32 registers | `/ch6/registers` | UI test |
| ✓ | Encoder and decoder for R, I and J | `/ch6/encoder` | mips: encoding (course answers); Sheet 3 Q6 decoding |
| ✓ | add … addiu and overflow | `/ch6/arithmetic` | mips: overflow; random values agree with MARS |
| ✓ | and … lui, bit by bit | `/ch6/logic` | mips: course logic values |
| ✓ | sll, srl, sra; multiplying by 36, 26, 31 | `/ch6/shifts` | mips: pure shift, logic and arith agree with MARS |
| ✓ | lw and sw | `/ch6/load-store` | mips: arrays |
| ✓ | Slide examples, Sheet 3, mult and div; the four-step recipe | `/ch6/examples` | mips: every program assembles and ends |
| ✓ | Five-part lesson on every page, with pictures and three questions | all of Chapter 6 | lessons: Chapter 6; teach: answers against MARS; e2e/lessons |

## Chapter 7 — MIPS statements, loops and functions

| Done | Item | Route | Tests |
|---|---|---|---|
| ✓ | beq, bne, j; if and if-else with flowcharts; the opposite condition | `/ch7/decisions` | teach: the branch skips the body exactly when the C condition is false; e2e/mips |
| ✓ | Array loop, while, do-while, for, current element drawn | `/ch7/loops` | mips: arrays; Sheet 4 Q2 trace; teach: loop trace table |
| ✓ | slt, slti and pseudo-instructions with the real expansion | `/ch7/compare` | mips: pseudo-instructions expand as corrected |
| ✓ | Memory layout and the ±32 KB range of $gp | `/ch7/memory-layout` | mips: every program … |
| ✓ | Functions, jal and jr, target = imm26 << 2 | `/ch7/functions` | mips: jump target is imm26 << 2; swap(v, 1); teach: every return goes to the line after its jal |
| ✓ | The stack before and after each push and pop, and the owner of the frame | `/ch7/stack` | teach: sumSquare frame; e2e/mips |
| ✓ | Nested procedures, live stack frames, the forgotten $ra | `/ch7/nested` | mips: sumSquare(3, 5) = 14 and $sp is restored; forgetting to save $ra; an address kept in $t1 is lost |
| ✓ | Five-part lesson on every page, with pictures and three questions | all of Chapter 7 | lessons: Chapter 7; teach: answers against MARS; e2e/lessons |

## Practise the sheets

| Done | Item | Route | Tests |
|---|---|---|---|
| ✓ | Overview with progress per sheet | `/sheets` | sheets.spec: progress is counted and stays after a reload |
| ✓ | Sheets 1–4, one card per question, paper numbering, Check, Hint, First step, Full solution, similar question | `/sheets/1` … `/sheets/4` | sheets: every verified answer, generated numbers, over 150 named mistakes; sheets.spec: every question on both screens and in both languages |
| ✓ | Mixed practice, five questions with new numbers | `/sheets/mixed` | sheets.spec: a whole set |

## Finding the way

| Done | Item | Route | Tests |
|---|---|---|---|
| ✓ | Chapter names in the header, one menu with every chapter and lesson | every page | e2e/nav: menu on phone and laptop |
| ✓ | "Lesson n of m" with the list of lessons | every lesson | e2e/nav: lesson list |
| ✓ | not started, started, done | menu, lesson list, home | nav: stages; e2e/lessons: three solved questions give "done" |
| ✓ | Home: learn from the beginning, practise the sheets, continue where I stopped | `/` | e2e/nav: doors and Continue |
| ✓ | Glossary in English and Arabic, every term leads to its lesson | `/glossary` | nav: every term has both languages and a real lesson; axe |
| ✓ | Symbols on one page | `/symbols` | nav: every symbol has both languages |
| ✓ | Examples grouped by source | Chapters 4, 5 and 6 | UI test |
