# Decisions

## Slide errors that are corrected
Where a student might compare with the slides, the page shows a small "Slide note".

| Chapter | On the slide | In the simulator |
|---|---|---|
| 1 | SR table: SR = 01 gives 1, SR = 10 gives 2 | 0 (clear) and 1 (set) |
| 1 | D flip-flop: "no change: Q(t+1) = D" | Q(t+1) = D; D has no "no change" case |
| 1 | Table 1-1, identity 14: `x + yx` | `x + yz = (x + y)(x + z)` |
| 2 | Fig. 2-3 draws A0 on the enable lines | A2 drives the enables, so outputs keep their order |
| 2 | Memory table: "Hex" column shows binary | Column labelled as what it holds |
| 2 | Universal shift register: table says S1 S2, figure says S1 S0 | S1 S2, as in the table |
| 2 | ROM: n lines called "data input" | Data output |
| 4 | "16 × 1 MUX 8" for 8 registers of 16 bits | Sixteen 8 × 1 MUXes |
| 4 | ALSU figure: A(i−1) on shr, A(i+1) on shl | shr takes A(i+1), shl takes A(i−1) |
| 5 | READ gate uses D3T4, and x7 the same | (D0 + D1 + D2 + D6)T4 |
| 5 | B7 = 007, B6 = 006 | Bi is bit i of IR: CIR = 7080, CIL = 7040 |
| 5 | rB6 described as "shr AC" | shl AC |
| 5 | "CMS" (also in Sheet 2) | CMA |
| 6 | `lui` = "load unsigned immediate"; `ssl` | load *upper* immediate; `sll` |
| 7 | bgt and bge expansion | The real expansion made by MARS |
| Sheet 3 | Table heads I-type opcodes "Funct" | opcode |
| Sheet 3 Q4 | `lw $s3, 25($s0)` | Can be encoded, but 25 is not a multiple of 4, so it cannot run |
| Sheet 4 Q3 | Second part repeats the C code of sumArray | countOccurrences |

Not errors, kept as printed: Fig. 4-9 uses S1S0 = 00 for addition while the ALSU table uses 0000 for transfer A (two different circuits), and MARS starts the stack, data and `$gp` at its own addresses.

## Hardware choices
- **Highlighting.** The machine highlights the clock pulse that has just run and names the next one.
- **Indirect addressing** is shown as `ADD I 32E`, as in Sheet 2. `ADD 32E I` is accepted as input and means the same.
- **Flowchart (Fig. 5-15)** lights the whole path the instruction has taken so far, not only the current box. The rule is in `src/engine/flow.ts`.
- **IR** is always shown in hex with its instruction, whatever base the other registers use.
- **Printer.** The output device finishes after 8 clock pulses. FGO starts at 1.
- **Keyboard.** A key is refused while FGI = 1, because it would overwrite INPR.
- **Interrupt demo.** Starts at PC = 254 with ION, in decimal, to match the slide.
- **Shifts of R = 11011101.** One chained sequence: shl, then cir, shr, cil (as in Sheet 1 Q7).
- **ALSU serial inputs** are 0.
- **Register clear** acts at the clock pulse.
- **RTL playground** uses 8-bit registers and an 8-word memory. `R3 ← M[R3]` stands for the sheet's `R5 ← M[R5]`. BR was added, so the page can run Sheet 1 Q4 as it is printed.
- **Common bus** destination registers are R0–R3, as on the slide.
- **Sheet 1 Q6** is a second mode of the arithmetic circuit page.
- **Base converter.** Decimal fractions are not converted to other bases (not in the course). Octal is included.

## Lesson choices (Chapter 5, December 2026)
- **Five parts on one page**: The problem, Watch, Try, Predict, Check yourself. "Go straight to Try" hides the first two on every lesson and is remembered.
- **"Talks" and "listens"** stand for "puts its word on the bus" and "loads from the bus". The names LD, Read and S2 S1 S0 come right after.
- **Slow motion** draws seven parts only. The timing name (T0…) is shown, and SC is explained after the last pulse.
- **Beginner view of the machine.** Flowchart, timing signals and flip-flops start switched off and the choice is remembered. On the input-output page the flip-flops start switched on, because the page is about them.
- **The first program** of the machine is a small one (ADD 016, AND 017), not a sheet question. Sheet 2 Q7, Q8 and Q9 are one tap away, under "From Sheet 2".
- **Phones.** The machine has five tabs: Machine, Trace, Flowchart, Memory, Program. The pulse, its reason and the Step button stay at the bottom of the screen.
- **Binary working** is shown for ADD and AND only, the two operations Sheet 2 asks for.
- **Control logic.** The encoder is not found by scanning rows, so it opens as a finished circuit. "Show the finished circuit" gives the old page.
- **Lesson questions** never use the numbers of the paper, and they do not count in the progress of the sheets.
- **Signals → transfer** uses the same nine transfers as the other direction, from one word on the bus to two at once.

## Lesson choices (Chapters 6 and 7, December 2026)
- **Pictures are data.** Every stop of a lesson has one scene: code, registers, memory, stack or call. The last picture of the loop lesson, and the answers of the questions that can be run, are compared with MARS in `tests/teach.test.ts`.
- **Every line has a comment**, and a line with a special reason also says why ("We jump over the body when the condition is false."). The comments are in English in both languages, like on paper.
- **Setup lines** (array, start values) stand in a grey block, "Setup, not part of your answer". "Run the setup lines" runs them in one go.
- **Register usage** lists each register once. A register without a C name shows its job, such as "temporary".
- **The slide's if-else** tests `beq … True`, the same condition as in C. A second version with `bne` was added under "More practice", because Sheet 4 uses the opposite test.
- **The trace lesson** uses a = 2, b = 4, s = 3 and a shift of 2, so it does not show the numbers of Sheet 4 Q2.
- **Sheet 4 Q2** now has the full table: before, comparison, `$t5`, jump, after. A phone shows one check per column.
- **addFive** is not in the course. It is a small function that uses `$t1` for itself, so the lost address of Sheet 4 Q4 can be seen. The course version `doubleValue` never touches `$t1`, so its program would work by luck.
- **Caller and called function** stand side by side. The green box is the line after `jal`; the arrow follows the real value of `$ra`.
- **Sheet programs on `/mips`** load only the task and the setup lines until the question was tried. The two questions without a program to write (Sheet 3 Q3, Sheet 4 Q2) leave the editor as it is.
- **Run** goes at 5 lines per second in long programs and 2 in short ones, because a phone has no room for the speed menu.
- **Code ligatures are off**, so `!=` and `>=` look the way they are typed.

## Lesson choices (Chapters 1 to 4, December 2026)
- **Drawing tray.** It has only the parts that register transfer needs: AND, OR, registers, an adder and the clock. A wire is drawn with two taps, start and end, because dragging is hard on a phone and impossible with a keyboard.
- **What the tray refuses.** A wire that makes no sense at all (a clock into a gate) is refused at once, with the reason. A wire that is only wrong for this statement is allowed, and Check names it.
- **Two AND gates for `yT2`** are accepted, with the remark that one is enough.
- **A register that is not needed** is offered for the swap, because a third register is the usual first idea.
- **"I fill them in"** is the first choice on the pages with written steps: base converter, complements, subtraction, signed numbers, flip-flops and the RTL playground. "Show them" gives the old page. The choice is remembered.
- **Not everywhere.** ASCII and "One pattern, many meanings" are tables to look at, so they have no steps to fill in. Conversions with more than 9 divisions show their steps directly.
- **K-map.** A tap on a cell first "draws my own group". Changing the cells and seeing the answer is the second choice.
- **Full adder** opens on design step 1, not on the finished circuit.
- **Small circuits in Watch** stand closer together on a phone, so they fit without a swipe. The circuits in Try keep their size, because their inputs are tapped.
- **Arabic names.** Each idea has one Arabic name on all pages: المتمم الأول, المتمم الثاني, مفكك الترميز, الناخب, الحمل, قلّاب.
- **"You meet it again"** closes a lesson of Chapters 1 to 4 when a later chapter uses the same idea.

## MIPS choices
- **Engine.** `@specy/mips` 4.3.0, exactly pinned. It loads on `/mips` and on the Chapter 6 and 7 pages that run code, and only one instance is live at a time.
- **Long programs** run in chunks and pause after 5 million instructions.
- **Highlighting.** Yellow is the line that has just run; the blue marker is the next one.
- **Your line first.** A step shows the line as typed. The real instruction is under "What the assembler wrote".
- **Forgotten `$ra`.** The lesson stops at the first `jr $ra` that goes to the wrong place and says why. In `/mips` the same program is free to loop.
- **Typing mistakes.** `src/engine/mips/friendly.ts` turns a MARS message into the likely mistake. The MARS message stays visible below it.
- **`shamt`** is the name used for the field the slides call `sa`.
- **Editor comments** and the `Hex / Decimal / Binary` labels stay in English in Arabic mode.

## Sheet choices
- **Wording.** Questions are shortened. The numbers and the numbering are the paper's. The PDFs are not in the build.
- **The solution waits for a try.** A first press on Full solution asks for a try; "Show me anyway" opens it. An empty Check does not count as a try.
- **Status.** A part is done when Check passes, or when every line of the checklist is ticked. If the solution was opened first, it says "Solution opened" until a similar question is solved.
- **Mixed practice** uses new numbers and does not change the progress of the sheets.
- **MIPS answers are run**, on several inputs, and compared by registers and memory. A word after each array guards against one pass too many. The run stops after 4000 steps.
- **Saved registers.** A function that changes `$s0`–`$s7` or `$sp` without restoring it is not accepted, even if the sum is right.
- **Sheet 2 Q3** appears twice on the paper with two directions, so the site calls the second one "Q3 again".
- **Sheet 3 Q4** asks for a comment. The site offers three comments to choose from, because free text is not graded.
- **Sheet 4 Q4** follows the slide and passes `x` in `$a2`. Your own program may use another register, as long as both functions agree.
- **Solved sheet programs** in Chapters 6 and 7 stay closed until the matching question was tried.

## Interface choices
- **Dictionaries.** One source of `[English, Arabic]` pairs; the `en` and `ar` dictionaries are derived from it. A test fails on a missing text or a different set of live values.
- **Sentence box headings.** "Before you start" until something has run, then "What just happened", then "Result" when the run is over. Pages without a clock say "Result" or "About this part".
- **Arabic glosses** for function names and table words are in `src/i18n/words.ts`. The English term always stays.
- **Colours** are reserved for signals: data, control, address, clock.
- **Phones.** Diagrams get a narrow layout where the figure allows it. The wider ones (encoder, MUX, Fig. 1-25, some Boolean circuits) scroll inside their own frame.
- **Routing.** Cloudflare Pages serves `index.html` for unknown paths when there is no `404.html`, so deep links work without a redirect file.
- **Offline.** After a chapter's first load its simulators need no network. There is no service worker, so a full page reload does.

## Finding the way
- **Started** means that something was pressed or typed in the lesson. Opening a page and reading it does not count.
- **Done** means that the three questions of "Check yourself" were solved. A solution that was opened first does not count.
- **Chapter names** stand in the header from 1280 px. Below that they are in the menu, where every name fits on one line.
- **The Glossary** always shows English and Arabic together, because the exam uses the English words.
- **Sources of examples.** An example is marked "From the slides" or "From Sheet n" only when its numbers are really there. All others are under "More examples".
