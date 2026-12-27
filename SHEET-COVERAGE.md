# Sheet coverage

The closed-book test: for every step of every sheet question, which lesson teaches it?

- **Taught**: a lesson shows the step and says why.
- Every step below is taught. Until December 2026 seven steps of Sheet 1 were explained only inside the question.

Questions live in `src/engine/sheets/`. Every expected answer is asserted in `tests/sheets.test.ts`. The numbering is the paper's (Sheet 2 has no Q4).

"New numbers" means that *Try a similar one* makes a new question, and the engine computes and checks its answer.

## Sheet 1 — `/sheets/1` (Chapter 4)

| Question | Workspace | New numbers | Step | Where it is taught |
|---|---|---|---|---|
| Q1 Swap `yT2` | drawing tray, checked | yes | A comma means at the same clock edge; both read the old values | Taught: `/ch4/rtl` |
| | | | A register is a box with a name | Taught: `/ch4/registers` |
| | | | `yT2` is one AND gate that goes to both LD inputs | Taught: `/ch4/rtl` (stop 4, and "Draw the hardware", added in Phase 6) |
| Q2 if / else | two statements | yes | `P:` in front of a transfer is its condition | Taught: `/ch4/rtl` |
| | | | "else" needs `P'` | Taught: `/ch4/rtl` (stop 5 and question 2, added in Phase 6) |
| | self-check | no | Why `P'Q` and not `Q` | Taught: `/ch4/rtl` (stop 5, added in Phase 6) |
| Q3 Memory in words | self-check | yes | Read and write, AR holds the address | Taught: `/ch4/memory-transfer` |
| | | | `R5 ← M[R5]`: address and destination are one register | Taught: `/ch4/memory-transfer` (stops 4 and 5, question 3, added in Phase 6) |
| Q4 `x + yz: AR ← AR + BR` | drawing tray, checked | yes | The adder and its feedback to AR | Taught: `/ch4/adder`, `/ch4/rtl` |
| | | | `+` left of the colon is OR, right of it is ADD | Taught: `/ch4/rtl` (stop 6 and "Draw the hardware", added in Phase 6) |
| Q5 Adder-subtractor | S and C4 for each row | yes | M = 1 gives A + B' + 1 | Taught: `/ch4/adder`, `/ch3/subtraction` |
| Q6 Arithmetic circuit | MUX inputs | yes | Which Y gives each operation; Cin as a select line | Taught: `/ch4/arithmetic` (circuit "Sheet 1, Q6") |
| | paper + checklist | yes | How a 4×1 MUX is wired | Taught: `/ch2/multiplexer` |
| Q7 Four shifts | four 8-bit boxes | yes | Which bit enters in shl, cir, shr, cil | Taught: `/ch4/shifts` |

## Sheet 2 — `/sheets/2` (Chapter 5)

| Question | Workspace | New numbers | Step | Where it is taught |
|---|---|---|---|---|
| Q1 Instruction word | field sizes, bit numbers, memory inputs | yes | 2^18 words need 18 address bits; the rest is the opcode | Taught: `/ch5/field-sizes` |
| | | | Part c: data inputs and address inputs of the memory | Taught: `/ch5/field-sizes` (added in Phase 2) |
| | | | Bit numbers from left to right | Taught: `/ch5/format` |
| Q2 Memory references | pick each reference | no | Direct 2, indirect 3 | Taught: `/ch5/addressing` |
| Q3 Signals → transfer | write the transfer | yes | Bus codes, LD, Read | Taught: `/ch5/bus-trainer` (direction "Signals → transfer", added in Phase 3) |
| Q3 again Transfer → signals | bus code, LD, memory, adder | yes | The same, the other way | Taught: `/ch5/bus-trainer` |
| Q5 Not in one pulse | pulses in order | yes | What the bus system cannot do at once | Taught: `/ch5/bus-trainer` |
| Q6 Binary → instruction | hex, instruction, meaning | yes | Bit 15 is I, bits 14–12 are the opcode | Taught: `/ch5/format` |
| Q7 ADD I at 3AF | decode, binary sum, registers | yes | The fetch and the indirect cycle, with a reason for every pulse | Taught: `/ch5/slow-motion`, `/ch5/machine`, `/ch5/addressing` |
| | | | 7EC3 + 8B9F worked in binary, carry into E | Taught: `/ch5/machine` (part Watch, and "Show this in binary", added in Phase 3) |
| Q8 BSA program | trace table | yes | BSA, CIL, CMA, BUN I | Taught: `/ch5/machine` |
| | | | Filling a trace table by hand | Taught: `/ch5/machine` (Register trace table, added in Phase 3) |
| Q9 Program at 010 | order, AC, PC, IR | yes | CLA, ADD, BUN, AND, HLT | Taught: `/ch5/machine` |
| | | | C1A5 ∧ 93C6 worked in binary | Taught: `/ch5/machine` ("Show this in binary", added in Phase 3) |
| Q10 WRITE line | tick the table rows, write the expression | yes | Rows that contain `M[AR] ←` become gates | Taught: `/ch5/control-logic` |
| | paper + checklist | yes | Finding the rows yourself in the full table, then OR, factor, draw | Taught: `/ch5/control-logic` (five steps, added in Phase 3) |

## Sheet 3 — `/sheets/3` (Chapter 6)

| Question | Workspace | New numbers | Step | Where it is taught |
|---|---|---|---|---|
| Q1 Short answers | self-check | no | ISA, CISC and RISC, parts of a computer, registers and memory | Taught: `/ch6/isa`, `/ch6/registers` |
| Q2 C → MIPS | program, run and checked | yes | One instruction adds two values; `sll` multiplies by 2ⁿ | Taught: `/ch6/arithmetic`, `/ch6/shifts`, `/ch6/examples` (recipe: list, load, compute, store) |
| Q3 Follow the bits | hex after each step | yes | `sll`, `andi` with a zero upper half, `srl`, `or` | Taught: `/ch6/logic`, `/ch6/shifts` |
| Q4 Comment and machine code | pick the comment, fill the fields | yes | Field order; rd is written first and stands fourth | Taught: `/ch6/encoder`, `/ch6/registers` |
| Q5 Arrays | program, run and checked | yes | Offset = index × 4; `lw`, compute, `sw` | Taught: `/ch6/load-store`, `/ch6/examples` |
| | | | 18 × B = 16 × B + 2 × B | Taught: `/ch6/shifts` |
| Q6 Machine word → instruction | type and instruction | yes | Cut into fields, look up opcode and funct | Taught: `/ch6/encoder` |

## Sheet 4 — `/sheets/4` (Chapter 7)

| Question | Workspace | New numbers | Step | Where it is taught |
|---|---|---|---|---|
| Q1 if-else and two loops | program, run and checked | yes | `bne`, `beq`, `j`; index × 4 | Taught: `/ch7/decisions`, `/ch7/loops`, `/ch7/compare` |
| | | | Why the branch tests the opposite condition | Taught: `/ch7/decisions` (part Watch, and the table "Which branch skips the body?", added in Phase 4) |
| Q2 Trace a loop | trace table | yes | `slt` and `beq … $0` leave the loop | Taught: `/ch7/loops`, `/ch7/compare` |
| | | | Filling a trace table by hand | Taught: `/ch7/loops` ("while (a < b): trace", with other numbers, added in Phase 4) |
| Q3 sumArray and countOccurrences | program, run and checked | yes | `jal`, `$a0`–`$a3`, `$v0`, `jr $ra` | Taught: `/ch7/functions`, `/ch7/loops` |
| Q4 doubleArray | program, run and checked | yes | Save `$ra` before the inner `jal` | Taught: `/ch7/nested`, `/ch7/stack` |
| | | | The address is computed again after `jal doubleValue` | Taught: `/ch7/nested` (last stop, and `A[i] = addFive(A[i])` with and without the second address, added in Phase 4) |
| | paper + checklist | no | Stack before, inside and after | Taught: `/ch7/stack` and `/ch7/nested` (stops 1 to 6, and Before / After next to every push and pop, added in Phase 4) |
| Q5 leaf | program, run and checked | yes | Push and pop `$s1`, `$s2` | Taught: `/ch7/stack`, `/ch7/functions` |
| | paper + checklist | no | Stack before, inside and after | As Q4 |

## What the check looks for

| Kind of answer | How it is checked |
|---|---|
| Number, bits, register name | Compared with the engine's value. `0x`, spaces and missing leading zeros in hex are accepted. |
| Transfer or control signals | Compared as control lines, so `DR ← AC, AC ← DR` in any order is right. |
| Boolean expression | Compared over all inputs, so any equal expression is right. |
| Pulses in order | Run on the registers of the basic computer. |
| MIPS program | Assembled and run on MARS with several inputs. Registers and memory are compared, never the text. |
| Register transfer hardware (Sheet 1 Q1 and Q4) | The parts and wires are compared with the statement. The gates are compared over all values of the control signals, so any equal circuit is right. |
| Other written or drawn answer | Not graded. The student compares it with a model answer and a checklist. |
