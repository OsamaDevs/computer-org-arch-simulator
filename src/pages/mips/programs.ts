import type { LoopSpec } from '../../engine/mips/loop';
/** Slide and sheet programs. Every line has a comment. A line may end in "|c,node": the C lines it implements and the flowchart node (or recipe step) it belongs to. "|s" marks a line that only prepares the demo. */
/** Comments line up. A long data line does not push the others away. */
function tidy(src: string) { const l = src.split('\n').map((s) => /^(.*?\S)\s+(#.*)$/.exec(s)); const data = (s: string) => /\.(word|space|data|text)\b/.test(s); const w = Math.max(0, ...l.map((m) => (m && !data(m[1]) ? m[1].length : 0))) + 2; return src.split('\n').map((s, i) => (l[i] ? (data(l[i]![1]) ? l[i]![1] + '  ' : l[i]![1].padEnd(w)) + l[i]![2] : s)).join('\n'); }
export interface FlowNode { id: string; kind: 'box' | 'dia' | 'end'; col: number; row: number; text: string }
export interface FlowEdge { a: string; b: string; how: 'down' | 'side' | 'back' | 'skip' | 'hop'; label?: string }
export interface Flow { nodes: FlowNode[]; edges: FlowEdge[] }
export interface Arr { label: string; n: number; index: string }
export interface Program { id: string; src: string; c: string[]; map: Record<number, { c: number[]; f?: string }>; regs: string[]; array?: Arr; array2?: Arr; stack?: boolean; hex?: boolean; flow?: Flow; /** C name of each register, such as "a=$t1 b=$t0". */ vars?: string; /** Lines that prepare the demo and are not part of the answer. */ setup: number[]; /** The node of a line is a step of the recipe: load, calc or store. */ recipe?: boolean; /** Loop with the trace table of Sheet 4 Q2. */ trace?: LoopSpec }
export type Why = 'opp' | 'x4' | 'ra' | 'again' | 'room' | 'free' | 'skip' | 'loop' | 'load' | 'store' | 'bool' | 'ret' | 'saves' | 'savea' | 'stop';
/** The reason behind a line, read from the line and its comment. */
const WHY: [RegExp, Why][] = [[/^sll .*(i|k) \* 4$/, 'x4'], [/^sll .*again$/, 'again'], [/^sw \$ra/, 'ra'], [/^sw \$s\d, \d+\(\$sp\) # push \$s[12]$/, 'saves'], [/^sw \$a\d, \d+\(\$sp\)/, 'savea'], [/^addi \$sp, \$sp, -/, 'room'], [/^addi \$sp, \$sp, \d/, 'free'], [/^jr \$ra/, 'ret'], [/^slti? /, 'bool'], [/^b\w+ .*(skip|leave|Else$)/, 'opp'], [/^j .*skip/, 'skip'], [/^j .*(again|next pass)/, 'loop'], [/^j .*stop main/, 'stop'], [/^lw .*= [A-Za-z]+\[\w+\]$/, 'load'], [/^sw .*# [A-Za-z]+\[\w+\] = /, 'store']];
export const whyOf = (p: Program, line: number): Why | undefined => { if (p.setup.includes(line) || !p.map[line]) return; const s = p.src.split('\n')[line - 1].replace(/^\s*\w+:\s*/, '').trim().replace(/\s+/g, ' '); const w = WHY.find(([r]) => r.test(s))?.[1]; return w === 'saves' && !p.src.includes('jal') ? undefined : w; };
type N = [string, FlowNode['kind'], number, number, string]; type E = [string, string, FlowEdge['how'], string?];
const flow = (n: N[], e: E[]): Flow => ({ nodes: n.map(([id, kind, col, row, text]) => ({ id, kind, col, row, text })), edges: e.map(([a, b, how, label]) => ({ a, b, how, label })) });
function P(id: string, text: string, c: string, regs: string, o: Partial<Program> = {}): Program {
  const map: Program['map'] = {}, setup: number[] = [];
  const src = tidy(text.replace(/^\n+/, '').trimEnd().split('\n').map((l, i) => { const [code, m] = l.split('|'); if (m?.trim() === 's') setup.push(i + 1); else if (m !== undefined) { const [cs, f] = m.trim().split(','); map[i + 1] = { c: cs ? cs.split(' ').map(Number) : [], f }; } return code.trimEnd(); }).join('\n'));
  return { id, src, c: c.trim().split('\n'), map, setup, regs: regs.split(' '), ...o };
}
/** The array and the start of the program. `own`: the student has to write these lines too. */
const ARR = (n: string, v: string, own = false) => { const m = own ? '' : ' |s'; return `.data  # data in memory${m}\n${n}: .word ${v}  # the array ${n}${m}\n.text  # the program${m}`; };
const NESTED = (save: boolean) => `
main:
    li   $a0, 3  # x = 3 |5,main
    li   $a1, 5  # y = 5 |5,main
    jal  sumSquare  # call it |5,main
    j    done  # stop main here |5,done
sumSquare:
    addi $sp, $sp, -12  # room for 3 words |2,save
${save ? '    sw   $ra, 8($sp)  # save $ra |2,save\n' : ''}    sw   $a0, 4($sp)  # save x |2,save
    sw   $a1, 0($sp)  # save y |2,save
    add  $a2, $a0, $zero  # argument = x |2,save
    jal  mult  # overwrites $ra |2,call
    lw   $a1, 0($sp)  # y back |2,rest
    lw   $a0, 4($sp)  # x back |2,rest
${save ? '    lw   $ra, 8($sp)  # $ra back |2,rest\n' : ''}    add  $v0, $v0, $a1  # x * x + y |2,add
    addi $sp, $sp, 12  # free 3 words |2,ret
    jr   $ra  # go back |2,ret
mult:
    mul  $v0, $a2, $a2  # x * x |2,mult
    jr   $ra  # go back |2,mult
done:`;
const NC = `int sumSquare(int x, int y) {
    return mult(x, x) + y;
}
...
s = sumSquare(3, 5);`;
/** The chart shows what this version of the code does: without the save, $ra is neither pushed nor popped. */
const NF = (save: boolean) => flow([['main', 'box', 0, 0, '$a0 = 3, $a1 = 5\njal sumSquare'], ['save', 'box', 0, 1, save ? 'push $ra, $a0, $a1' : 'push $a0, $a1'], ['call', 'box', 0, 2, 'jal mult'], ['mult', 'box', 1, 3, '$v0 = $a2 × $a2\njr $ra'], ['rest', 'box', 0, 4, save ? 'pop $a1, $a0, $ra' : 'pop $a1, $a0'], ['add', 'box', 0, 5, '$v0 = $v0 + $a1'], ['ret', 'box', 0, 6, 'free 12 bytes\njr $ra'], ['done', 'end', 0, 7, 'done']],
  [['main', 'save', 'down'], ['save', 'call', 'down'], ['call', 'mult', 'side'], ['mult', 'rest', 'side'], ['rest', 'add', 'down'], ['add', 'ret', 'down'], ['ret', 'done', 'down']]);
/** A[i] = addFive(A[i]). addFive uses $t1 for itself. Without `again` the caller trusts the address it left in $t1. */
const PLUS = (again: boolean) => `${ARR('A', '10, 20, 30')}
main:
    la   $a0, A  # address of A |7,main
    li   $a1, 3  # n = 3 |7,main
    jal  addAll  # call it |7,main
    j    end  # stop main here |7,done
addAll:
    addi $sp, $sp, -4  # room for 1 word |4,save
    sw   $ra, 0($sp)  # save $ra |4,save
    li   $t0, 0  # i = 0 |5,save
Loop:
    bge  $t0, $a1, Done  # i >= n? leave |5,cond
    sll  $t1, $t0, 2  # $t1 = i * 4 |6,call
    add  $t1, $t1, $a0  # address of A[i] |6,call
    lw   $a2, 0($t1)  # x = A[i] |6,call
    jal  addFive  # may change $t1 |6,call
${again ? '    sll  $t1, $t0, 2  # i * 4 again |6,store\n    add  $t1, $t1, $a0  # A[i] again |6,store\n' : ''}    sw   $v0, 0($t1)  # A[i] = $v0 |6,store
    addi $t0, $t0, 1  # i++ |5,store
    j    Loop  # next pass |5,store
Done:
    lw   $ra, 0($sp)  # $ra back |7,rest
    addi $sp, $sp, 4  # free the word |7,rest
    jr   $ra  # go back |7,rest
addFive:
    li   $t1, 5  # $t1 = 5 |2,five
    add  $v0, $a2, $t1  # x + 5 |2,five
    jr   $ra  # go back |2,five
end:`;
const PC = `int addFive(int x) {
    return x + 5;
}
void addAll(int A[], int n) {
    for (int i = 0; i < n; i++)
        A[i] = addFive(A[i]);
}   // addAll(A, 3)`;
const PF = (again: boolean) => flow([['main', 'box', 0, 0, 'jal addAll'], ['save', 'box', 0, 1, 'push $ra, i = 0'], ['cond', 'dia', 0, 2, 'i < n ?'], ['call', 'box', 0, 3, '$t1 = &A[i]\njal addFive'], ['five', 'box', 1, 4, '$v0 = x + 5\njr $ra'], ['store', 'box', 0, 5, again ? '$t1 = &A[i] again\nA[i] = $v0' : 'A[i] = $v0\ni = i + 1'], ['rest', 'box', 0, 6, 'pop $ra, jr $ra'], ['done', 'end', 0, 7, 'end']],
  [['main', 'save', 'down'], ['save', 'cond', 'down'], ['cond', 'call', 'down', 'yes'], ['call', 'five', 'side'], ['five', 'store', 'side'], ['store', 'cond', 'back'], ['cond', 'rest', 'skip', 'no'], ['rest', 'done', 'down']]);
const LOOPC = `do {
    g = g + A[i];
    i = i + j;
} while (i != h);`;
const LOOP = (l: string) => `${ARR('A', '3, 1, 4, 1, 5, 9')}
main: |s
    la   $s5, A  # base of A |s
    li   $s2, 5  # h = 5 |s
    li   $s4, 1  # j = 1 |s
${l}:
    sll  $t1, $s3, 2  # $t1 = i * 4 |2,body
    add  $t1, $t1, $s5  # address of A[i] |2,body
    lw   $t0, 0($t1)  # $t0 = A[i] |2,body
    add  $s1, $s1, $t0  # g = g + A[i] |2,body
    add  $s3, $s3, $s4  # i = i + j |3,inc
    bne  $s3, $s2, ${l}  # i != h? go back |4,cond
done:`;
const LF = flow([['body', 'box', 0, 0, 'g = g + A[i]'], ['inc', 'box', 0, 1, 'i = i + j'], ['cond', 'dia', 0, 2, 'i != h ?'], ['end', 'end', 0, 3, 'Exit']], [['body', 'inc', 'down'], ['inc', 'cond', 'down'], ['cond', 'body', 'back', 'yes'], ['cond', 'end', 'down', 'no']]);
const cmp = (op: string, sym: string) => P('b' + op, `
main: |s
    li   $t0, 5  # a = 5 |s
    li   $t1, 8  # b = 8 |s
    ${op}  $t0, $t1, Yes  # a ${sym} b? go to Yes |1,cond
    li   $s0, 0  # r = 0 |2,no
    j    done  # skip Yes |2,no
Yes:
    li   $s0, 1  # r = 1 |3,yes
done:`, `if (a ${sym} b) goto Yes;
r = 0; goto done;
Yes: r = 1;`, '$t0 $t1 $at $s0', { flow: flow([['cond', 'dia', 0, 0, `$t0 ${sym} $t1 ?`], ['no', 'box', 0, 1, '$s0 = 0'], ['yes', 'box', 1, 1, '$s0 = 1'], ['end', 'end', 0, 2, 'done']], [['cond', 'no', 'down', 'no'], ['cond', 'yes', 'side', 'yes'], ['no', 'end', 'down'], ['yes', 'end', 'side']]) });
/** A function over an array. `own`: main and the data belong to the question. */
const FN = (data: string, name: string, own: boolean, args: string, start: string, body: string) => `${ARR('A', data, own)}
main:${own ? '' : ' |s'}
    la   $a0, A  # address of A |${own ? '7,main' : 's'}
${args}    jal  ${name}  # call it |${own ? '7,main' : 's'}
    move $s0, $v0  # result = $v0 |${own ? '7,done' : 's'}
    j    end  # stop main here |${own ? '7,done' : 's'}
${name}:
    li   $t0, 0  # i = 0 |3,init
    li   $t1, 0  # ${start} = 0 |2,init
Loop:
    bge  $t0, $a1, Done  # i >= n? leave |3,cond
    sll  $t2, $t0, 2  # $t2 = i * 4 |4,body
    add  $t2, $t2, $a0  # address of A[i] |4,body
    lw   $t3, 0($t2)  # $t3 = A[i] |4,body
${body}    addi $t0, $t0, 1  # i++ |3,inc
    j    Loop  # next pass |3,inc
Done:
    move $v0, $t1  # return ${start} |5,ret
    jr   $ra  # go back |5,ret
end:`;
const FF = (body: string) => flow([['main', 'box', 0, 0, 'set $a0, $a1\njal'], ['init', 'box', 0, 1, 'i = 0, $t1 = 0'], ['cond', 'dia', 0, 2, 'i < n ?'], ['body', 'box', 0, 3, body], ['inc', 'box', 0, 4, 'i = i + 1'], ['ret', 'box', 0, 5, '$v0 = $t1\njr $ra'], ['done', 'end', 0, 6, 'end']], [['main', 'init', 'down'], ['init', 'cond', 'down'], ['cond', 'body', 'down', 'yes'], ['body', 'inc', 'down'], ['inc', 'cond', 'back'], ['cond', 'ret', 'skip', 'no'], ['ret', 'done', 'down']]);
const TR = (a: number, b: number, s: number, sh: number) => `
main: |s
    li   $t0, ${a}  # b = ${a} |s
    li   $t1, ${b}  # a = ${b} |s
    li   $s4, ${s}  # s = ${s} |s
LOOP:
    slt  $t5, $t1, $t0  # a < b? 1 or 0 |1,cond
    beq  $t5, $0, NEXT  # 0? leave the loop |1,cond
    addi $t1, $t1, 1  # a = a + 1 |2,body
    sll  $s4, $s4, ${sh}  # s = s * ${2 ** sh} |3,body
    j    LOOP  # check again |4,body
NEXT:`;
const TF = (sh: number) => flow([['cond', 'dia', 0, 0, '$t1 < $t0 ?'], ['body', 'box', 0, 1, `$t1 + 1, $s4 × ${2 ** sh}`], ['end', 'end', 0, 2, 'NEXT']], [['cond', 'body', 'down', 'yes'], ['body', 'cond', 'back'], ['cond', 'end', 'skip', 'no']]);
const all = [
  P('ex1', `
    li   $t1, 10  # g = 10 |s
    li   $t2, 20  # h = 20 |s
    li   $t3, 5  # i = 5 |s
    li   $t4, 3  # j = 3 |s
    add  $t5, $t1, $t2  # $t5 = g + h |1,calc
    add  $t6, $t3, $t4  # $t6 = i + j |1,calc
    sub  $t0, $t5, $t6  # f = $t5 - $t6 |1,calc`, 'f = (g + h) - (i + j);', '$t0 $t1 $t2 $t3 $t4 $t5 $t6', { recipe: true }),
  P('ex2', `${ARR('A', '0, 1, 2, 3, 4, 5, 6, 7, 80, 9')}
main: |s
    la   $s3, A  # base of A |s
    li   $s2, 20  # h = 20 |s
    lw   $t0, 32($s3)  # $t0 = A[8] |1,load
    add  $s1, $s2, $t0  # g = h + $t0 |1,calc`, 'g = h + A[8];', '$s1 $s2 $s3 $t0', { recipe: true, array: { label: 'A', n: 10, index: '' } }),
  P('ex3', `${ARR('A', '0, 1, 2, 3, 4, 5, 6, 7, 80, 9, 10, 11, 12')}
main: |s
    la   $s3, A  # base of A |s
    li   $s2, 20  # h = 20 |s
    lw   $t0, 32($s3)  # $t0 = A[8] |1,load
    add  $t0, $s2, $t0  # $t0 = h + A[8] |1,calc
    sw   $t0, 48($s3)  # A[12] = $t0 |1,store`, 'A[12] = h + A[8];', '$s2 $s3 $t0', { recipe: true, array: { label: 'A', n: 13, index: '' } }),
  P('ex4', `${ARR('A', '0, 1, 22, 3')}
main: |s
    la   $s1, A  # base of A |s
    li   $s2, 20  # h = 20 |s
    lw   $t0, 8($s1)  # $t0 = A[2] |1,load
    add  $t0, $s2, $t0  # $t0 = h + A[2] |1,calc
    sw   $t0, 0($s1)  # A[0] = $t0 |1,store`, 'A[0] = h + A[2];', '$s1 $s2 $t0', { recipe: true, array: { label: 'A', n: 4, index: '' } }),
  P('muldiv', `
    li   $s0, 17  # a = 17 |s
    li   $s1, 5  # b = 5 |s
    mult $s0, $s1  # hi, lo = a * b |1
    mflo $t0  # p = lo |1
    div  $s0, $s1  # lo = a / b, hi = a % b |2
    mflo $t1  # q = lo |2
    mfhi $t2  # r = hi |3`, 'p = a * b;\nq = a / b;\nr = a % b;', '$s0 $s1 $t0 $t1 $t2'),
  P('if', `
main: |s
    li   $s1, 7  # g = 7 |s
    li   $s2, 4  # h = 4 |s
    li   $s3, 1  # i = 1 |s
    li   $s4, 1  # j = 1 |s
    bne  $s3, $s4, Exit  # i != j? skip the body |1,cond
    add  $s0, $s1, $s2  # f = g + h |2,then
Exit:`, 'if (i == j)\n    f = g + h;', '$s0 $s1 $s2 $s3 $s4', { flow: flow([['cond', 'dia', 0, 0, 'i == j ?'], ['then', 'box', 0, 1, 'f = g + h'], ['end', 'end', 0, 2, 'Exit']], [['cond', 'then', 'down', 'yes'], ['then', 'end', 'down'], ['cond', 'end', 'skip', 'no']]) }),
  P('ifelse', `
main: |s
    li   $s1, 7  # g = 7 |s
    li   $s2, 4  # h = 4 |s
    li   $s3, 1  # i = 1 |s
    li   $s4, 2  # j = 2 |s
    beq  $s3, $s4, True  # i == j? go to True |1,cond
    sub  $s0, $s1, $s2  # f = g - h |4,else
    j    False  # skip the other part |4,else
True:
    add  $s0, $s1, $s2  # f = g + h |2,then
False:`, 'if (i == j)\n    f = g + h;\nelse\n    f = g - h;', '$s0 $s1 $s2 $s3 $s4', { flow: flow([['cond', 'dia', 0, 0, 'i == j ?'], ['else', 'box', 0, 1, 'f = g - h'], ['then', 'box', 1, 1, 'f = g + h'], ['end', 'end', 0, 2, 'Exit']], [['cond', 'else', 'down', 'no'], ['cond', 'then', 'side', 'yes'], ['else', 'end', 'down'], ['then', 'end', 'side']]) }),
  P('ifelse2', `
main: |s
    li   $s1, 7  # g = 7 |s
    li   $s2, 4  # h = 4 |s
    li   $s3, 1  # i = 1 |s
    li   $s4, 2  # j = 2 |s
    bne  $s3, $s4, Else  # i != j? go to Else |1,cond
    add  $s0, $s1, $s2  # f = g + h |2,then
    j    Exit  # skip the else part |2,then
Else:
    sub  $s0, $s1, $s2  # f = g - h |4,else
Exit:`, 'if (i == j)\n    f = g + h;\nelse\n    f = g - h;', '$s0 $s1 $s2 $s3 $s4', { flow: flow([['cond', 'dia', 0, 0, 'i == j ?'], ['then', 'box', 0, 1, 'f = g + h'], ['else', 'box', 1, 1, 'f = g - h'], ['end', 'end', 0, 2, 'Exit']], [['cond', 'then', 'down', 'yes'], ['cond', 'else', 'side', 'no'], ['then', 'end', 'down'], ['else', 'end', 'side']]) }),
  P('loop', LOOP('Loop'), `Loop:
    g = g + A[i];
    i = i + j;
    if (i != h) goto Loop;`, '$s1 $s2 $s3 $s4 $s5 $t0 $t1', { array: { label: 'A', n: 6, index: '$s3' }, flow: LF }),
  P('while', `${ARR('save', '7, 7, 7, 2, 7')}
main: |s
    la   $s6, save  # base of save |s
    li   $s5, 7  # k = 7 |s
Loop:
    sll  $t1, $s3, 2  # $t1 = i * 4 |1,cond
    add  $t1, $t1, $s6  # address of save[i] |1,cond
    lw   $t0, 0($t1)  # $t0 = save[i] |1,cond
    bne  $t0, $s5, Exit  # save[i] != k? leave |1,cond
    addi $s3, $s3, 1  # i = i + 1 |2,inc
    j    Loop  # test again |2,inc
Exit:`, 'while (save[i] == k)\n    i = i + 1;', '$s3 $s5 $s6 $t0 $t1', { array: { label: 'save', n: 5, index: '$s3' }, flow: flow([['cond', 'dia', 0, 0, 'save[i] == k ?'], ['inc', 'box', 0, 1, 'i = i + 1'], ['end', 'end', 0, 2, 'Exit']], [['cond', 'inc', 'down', 'yes'], ['inc', 'cond', 'back'], ['cond', 'end', 'skip', 'no']]) }),
  P('dowhile', LOOP('L1'), LOOPC, '$s1 $s2 $s3 $s4 $s5 $t0 $t1', { array: { label: 'A', n: 6, index: '$s3' }, flow: LF }),
  P('for', `${ARR('A', '3, 1, 4, 1, 5')}
main: |s
    la   $s5, A  # base of A |s
    li   $s3, 0  # i = 0 |1,init
Loop:
    slti $t2, $s3, 5  # i < 5? 1 or 0 |1,cond
    beq  $t2, $zero, Exit  # 0? leave the loop |1,cond
    sll  $t1, $s3, 2  # $t1 = i * 4 |2,body
    add  $t1, $t1, $s5  # address of A[i] |2,body
    lw   $t0, 0($t1)  # $t0 = A[i] |2,body
    add  $s1, $s1, $t0  # g = g + A[i] |2,body
    addi $s3, $s3, 1  # i = i + 1 |1,inc
    j    Loop  # test again |1,inc
Exit:`, 'for (i = 0; i < 5; i = i + 1)\n    g = g + A[i];', '$s1 $s3 $s5 $t0 $t1 $t2', { array: { label: 'A', n: 5, index: '$s3' }, flow: flow([['init', 'box', 0, 0, 'i = 0'], ['cond', 'dia', 0, 1, 'i < 5 ?'], ['body', 'box', 0, 2, 'g = g + A[i]'], ['inc', 'box', 0, 3, 'i = i + 1'], ['end', 'end', 0, 4, 'Exit']], [['init', 'cond', 'down'], ['cond', 'body', 'down', 'yes'], ['body', 'inc', 'down'], ['inc', 'cond', 'back'], ['cond', 'end', 'skip', 'no']]) }),
  P('trace', TR(4, 2, 3, 2), 'while (a < b) {\n    a = a + 1;\n    s = s * 4;\n}', '$t0 $t1 $t5 $s4', { flow: TF(2), trace: { a: 2, b: 4, s: 3, sh: 2 } }),
  P('slt', `
main: |s
    li   $s0, 3  # g = 3 |s
    li   $s1, 9  # h = 9 |s
    slt  $t0, $s0, $s1  # g < h? 1 or 0 |1,cond
    bne  $t0, $zero, Less  # 1? go to Less |1,cond
    li   $s2, 0  # r = 0 |2,no
    j    done  # skip Less |2,no
Less:
    li   $s2, 1  # r = 1 |3,yes
done:`, 'if (g < h) goto Less;\nr = 0; goto done;\nLess: r = 1;', '$s0 $s1 $t0 $s2', { flow: flow([['cond', 'dia', 0, 0, 'g < h ?'], ['no', 'box', 0, 1, 'r = 0'], ['yes', 'box', 1, 1, 'r = 1'], ['end', 'end', 0, 2, 'done']], [['cond', 'no', 'down', 'no'], ['cond', 'yes', 'side', 'yes'], ['no', 'end', 'down'], ['yes', 'end', 'side']]) }),
  P('slti', `
main: |s
    li   $s0, 3  # g = 3 |s
Loop:
    addi $s0, $s0, -1  # g = g - 1 |1,body
    slti $t0, $s0, 1  # g < 1? 1 or 0 |2,cond
    beq  $t0, $zero, Loop  # 0? go back |2,cond
done:`, 'Loop: g = g - 1;\n      if (g >= 1) goto Loop;', '$s0 $t0', { flow: flow([['body', 'box', 0, 0, 'g = g - 1'], ['cond', 'dia', 0, 1, 'g >= 1 ?'], ['end', 'end', 0, 2, 'done']], [['body', 'cond', 'down'], ['cond', 'body', 'back', 'yes'], ['cond', 'end', 'down', 'no']]) }),
  cmp('blt', '<'), cmp('ble', '<='), cmp('bgt', '>'), cmp('bge', '>='),
  P('gp', `
    li   $t0, 42  # $t0 = 42 |1
    sw   $t0, 0x20($gp)  # global = 42 |1
    lw   $v0, 0x20($gp)  # $v0 = global |2`, 'global = 42;\nreturn global;', '$gp $t0 $v0'),
  P('swap', `.data  # data in memory |s
v:  .word 10, 20, 30, 40, 50  # the array v |s
.text  # the program |s
main:
    la   $a0, v  # address of v |6,main
    li   $a1, 1  # k = 1 |6,main
    jal  swap  # call it |6,main
    j    done  # stop main here |6,done
swap:
    sll  $t0, $a1, 2  # $t0 = k * 4 |3,addr
    add  $t0, $t0, $a0  # address of v[k] |3,addr
    lw   $t1, 0($t0)  # temp = v[k] |3,load
    lw   $t2, 4($t0)  # $t2 = v[k+1] |4,load
    sw   $t2, 0($t0)  # v[k] = $t2 |4,store
    sw   $t1, 4($t0)  # v[k+1] = temp |5,store
    jr   $ra  # go back |5,ret
done:`, `void swap(int v[], int k) {
    int temp;
    temp = v[k];
    v[k] = v[k+1];
    v[k+1] = temp; }
swap(v, 1);`, '$a0 $a1 $ra $t0 $t1 $t2', { array: { label: 'v', n: 5, index: '$a1' }, flow: flow([['main', 'box', 0, 0, '$a0 = v, $a1 = 1\njal swap'], ['addr', 'box', 0, 1, '$t0 = v + 4k'], ['load', 'box', 0, 2, 'load v[k], v[k+1]'], ['store', 'box', 0, 3, 'store them swapped'], ['ret', 'box', 0, 4, 'jr $ra'], ['done', 'end', 0, 5, 'done']], [['main', 'addr', 'down'], ['addr', 'load', 'down'], ['load', 'store', 'down'], ['store', 'ret', 'down'], ['ret', 'done', 'down']]) }),
  P('stack', `
main: |s
    li   $s0, 11  # a value to push |s
    li   $s1, 22  # another value |s
    addi $sp, $sp, -4  # room for 1 word |1,p1
    sw   $s0, 0($sp)  # push $s0 |1,p1
    addi $sp, $sp, -4  # room for 1 word |2,p2
    sw   $s1, 0($sp)  # push $s1 |2,p2
    lw   $t0, 0($sp)  # pop: read the top |3,q1
    addi $sp, $sp, 4  # and free the word |3,q1
    lw   $t1, 0($sp)  # pop: read the top |4,q2
    addi $sp, $sp, 4  # and free the word |4,q2`, 'push $s0\npush $s1\npop $t0\npop $t1', '$s0 $s1 $sp $t0 $t1', { stack: true, flow: flow([['p1', 'box', 0, 0, 'push $s0'], ['p2', 'box', 0, 1, 'push $s1'], ['q1', 'box', 0, 2, 'pop $t0'], ['q2', 'box', 0, 3, 'pop $t1']], [['p1', 'p2', 'down'], ['p2', 'q1', 'down'], ['q1', 'q2', 'down']]) }),
  P('nested', NESTED(true), NC, '$a0 $a1 $a2 $v0 $ra $sp', { stack: true, flow: NF(true) }),
  P('nestedBad', NESTED(false), NC, '$a0 $a1 $a2 $v0 $ra $sp', { stack: true, flow: NF(false) }),
  P('plus', PLUS(true), PC, '$a0 $a1 $a2 $v0 $ra $sp $t0 $t1', { array: { label: 'A', n: 3, index: '$t0' }, stack: true, flow: PF(true) }),
  P('plusBad', PLUS(false), PC, '$a0 $a1 $a2 $v0 $ra $sp $t0 $t1', { array: { label: 'A', n: 3, index: '$t0' }, stack: true, flow: PF(false) }),
  // Sheet 3
  P('s3q2a', `
    li   $s1, 5  # g = 5 |s
    li   $t0, 7  # h = 7 |s
    li   $t1, 2  # i = 2 |s
    sll  $t2, $t1, 5  # $t2 = 32 * i |1,calc
    add  $s0, $s1, $t0  # f = g + h |1,calc
    add  $s0, $s0, $t2  # f = f + $t2 |1,calc`, 'f = g + h + 32 * i;', '$s0 $s1 $t0 $t1 $t2', { recipe: true }),
  P('s3q2b', `
    li   $s1, 3  # g = 3 |s
    li   $t1, 10  # i = 10 |s
    sub  $t0, $t1, $s1  # h = i - g |1,calc
    sll  $t0, $t0, 4  # h = h * 16 |1,calc`, 'h = 16 * (i - g);', '$t0 $s1 $t1', { recipe: true }),
  P('s3q3', `
    li   $t0, 0x00AAFFFF  # start value |s
    li   $t1, 0xFF000000  # start value |s
    sll  $t2, $t0, 8  # 8 places left
    andi $t4, $t2, 0xFF0A  # keep the mask bits
    srl  $t4, $t4, 2  # 2 places right
    or   $t4, $t4, $t1  # set the first 8 bits`, '', '$t0 $t1 $t2 $t4', { hex: true }),
  P('s3q5a', `${ARR('B', '0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 30')}
main: |s
    la   $t1, B  # base of B |s
    li   $s1, 50  # g = 50 |s
    li   $s2, 8  # h = 8 |s
    lw   $t2, 40($t1)  # $t2 = B[10] |1,load
    add  $s0, $s1, $s2  # f = g + h |1,calc
    sub  $s0, $s0, $t2  # f = f - B[10] |1,calc`, 'f = g + h - B[10];', '$s0 $s1 $s2 $t1 $t2', { recipe: true, array: { label: 'B', n: 11, index: '' } }),
  P('s3q5b', `.data  # data in memory |s
A: .word 0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16  # the array A |s
B: .word 0,0,0,0,0  # the array B |s
.text  # the program |s
main: |s
    la   $t0, A  # base of A |s
    la   $t1, B  # base of B |s
    li   $s1, 50  # g = 50 |s
    lw   $t2, 64($t0)  # $t2 = A[16] |1,load
    sub  $t2, $s1, $t2  # $t2 = g - A[16] |1,calc
    sw   $t2, 16($t1)  # B[4] = $t2 |1,store`, 'B[4] = g - A[16];', '$s1 $t0 $t1 $t2', { recipe: true, array: { label: 'A', n: 17, index: '' }, array2: { label: 'B', n: 5, index: '' } }),
  P('s3q5c', `.data  # data in memory |s
A: .word 0,0,0,0,0,0,0,0,0,0,0  # the array A |s
B: .word 0,1,2,3,4,5,6  # the array B |s
.text  # the program |s
main: |s
    la   $t0, A  # base of A |s
    la   $t1, B  # base of B |s
    li   $s1, 200  # g = 200 |s
    lw   $t2, 24($t1)  # $t2 = B[6] |1,load
    sll  $t3, $t2, 4  # $t3 = 16 * B[6] |1,calc
    sll  $t4, $t2, 1  # $t4 = 2 * B[6] |1,calc
    add  $t3, $t3, $t4  # $t3 = 18 * B[6] |1,calc
    sub  $t3, $s1, $t3  # $t3 = g - $t3 |1,calc
    sw   $t3, 40($t0)  # A[10] = $t3 |1,store`, 'A[10] = g - 18 * B[6];', '$s1 $t0 $t1 $t2 $t3 $t4', { recipe: true, array: { label: 'A', n: 11, index: '' }, array2: { label: 'B', n: 7, index: '' } }),
  // Sheet 4
  P('s4if', `
main: |s
    li   $s0, 3  # i = 3 |s
    li   $s1, 3  # j = 3 |s
    beq  $s0, $s1, L1  # i == j? go to L1 |1,cond
    addi $s1, $s1, -1  # j-- |4,else
    j    L2  # skip i++ |4,else
L1: addi $s0, $s0, 1  # i++ |2,then
L2: add  $s1, $s1, $s0  # j = j + i |5,join`, 'if (i == j)\n    i++;\nelse\n    j--;\nj += i;', '$s0 $s1', { flow: flow([['cond', 'dia', 0, 0, 'i == j ?'], ['else', 'box', 0, 1, 'j--'], ['then', 'box', 1, 1, 'i++'], ['join', 'box', 0, 2, 'j += i']], [['cond', 'else', 'down', 'no'], ['cond', 'then', 'side', 'yes'], ['else', 'join', 'down'], ['then', 'join', 'side']]) }),
  P('s4abs', `${ARR('A', '4, -7, 0, -2, 9, -1, 3, -8, 6, -5')}
main: |s
    la   $s0, A  # base of A |s
    li   $s1, 10  # L = 10 |1,init
    li   $t0, 0  # i = 0 |2,init
Loop:
    bge  $t0, $s1, Done  # i >= L? leave |2,cond
    sll  $t2, $t0, 2  # $t2 = i * 4 |3,neg
    add  $t2, $t2, $s0  # address of A[i] |3,neg
    lw   $t1, 0($t2)  # $t1 = A[i] |3,neg
    bge  $t1, $0, Skip  # A[i] >= 0? skip |3,neg
    sub  $t1, $0, $t1  # $t1 = 0 - A[i] |4,abs
    sw   $t1, 0($t2)  # A[i] = $t1 |4,abs
Skip:
    addi $t0, $t0, 1  # i++ |2,inc
    j    Loop  # next pass |2,inc
Done:`, 'L = 10;\nfor (i = 0; i < L; i++) {\n    if (A[i] < 0)\n        A[i] = |A[i]|;\n}', '$s0 $s1 $t0 $t1 $t2 $at', { array: { label: 'A', n: 10, index: '$t0' }, flow: flow([['init', 'box', 0, 0, 'L = 10, i = 0'], ['cond', 'dia', 0, 1, 'i < L ?'], ['neg', 'dia', 0, 2, 'A[i] < 0 ?'], ['abs', 'box', 0, 3, 'A[i] = -A[i]'], ['inc', 'box', 0, 4, 'i = i + 1'], ['end', 'end', 0, 5, 'Done']], [['init', 'cond', 'down'], ['cond', 'neg', 'down', 'yes'], ['neg', 'abs', 'down', 'yes'], ['abs', 'inc', 'down'], ['neg', 'inc', 'hop', 'no'], ['inc', 'cond', 'back'], ['cond', 'end', 'skip', 'no']]) }),
  P('s4sq', `.data  # data in memory |s
A: .word 0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15  # the array A |s
B: .space 64  # room for B |s
.text  # the program |s
main: |s
    la   $s0, A  # base of A |s
    la   $s1, B  # base of B |s
    li   $t0, 0  # i = 0 |1,init
    li   $t1, 15  # h = 15 |1,init
Loop:
    sll  $t2, $t0, 2  # $t2 = i * 4 |3,body
    add  $t3, $s0, $t2  # address of A[i] |3,body
    lw   $t4, 0($t3)  # $t4 = A[i] |3,body
    mul  $t4, $t4, $t4  # $t4 = A[i] * A[i] |3,body
    add  $t5, $s1, $t2  # address of B[i] |3,body
    sw   $t4, 0($t5)  # B[i] = $t4 |3,body
    addi $t0, $t0, 1  # i = i + 1 |4,inc
    ble  $t0, $t1, Loop  # i <= h? go back |5,cond`, 'i = 0; h = 15;\ndo {\n    B[i] = A[i] * A[i];\n    i = i + 1;\n} while (i <= h);', '$s0 $s1 $t0 $t1 $t2 $t3 $t4 $t5 $at', { array: { label: 'A', n: 16, index: '$t0' }, array2: { label: 'B', n: 16, index: '$t0' }, flow: flow([['init', 'box', 0, 0, 'i = 0, h = 15'], ['body', 'box', 0, 1, 'B[i] = A[i]²'], ['inc', 'box', 0, 2, 'i = i + 1'], ['cond', 'dia', 0, 3, 'i <= h ?'], ['end', 'end', 0, 4, 'Exit']], [['init', 'body', 'down'], ['body', 'inc', 'down'], ['inc', 'cond', 'down'], ['cond', 'body', 'back', 'yes'], ['cond', 'end', 'down', 'no']]) }),
  P('s4q2', TR(8, 5, 2, 1), 'while (a < b) {\n    a = a + 1;\n    s = s * 2;\n}', '$t0 $t1 $t5 $s4', { flow: TF(1), trace: { a: 5, b: 8, s: 2, sh: 1 } }),
  P('s4sum', FN('10, 20, 30, 40, 50', 'sumArray', true, '    li   $a1, 5  # n = 5 |7,main\n', 'sum', '    add  $t1, $t1, $t3  # sum += A[i] |4,body\n'), `int sumArray(int A[], int n) {
    int sum = 0;
    for (int i = 0; i < n; i++)
        sum += A[i];
    return sum;
}
result = sumArray(A, 5);`, '$a0 $a1 $s0 $v0 $ra $t0 $t1 $t2 $t3', { array: { label: 'A', n: 5, index: '$t0' }, flow: FF('$t1 = $t1 + A[i]') }),
  P('s4count', FN('3, 1, 3, 7, 3, 9, 3, 2', 'countOccurrences', false, '    li   $a1, 8  # n = 8 |s\n    li   $a2, 3  # key = 3 |s\n', 'count', '    bne  $t3, $a2, Skip  # not key? skip |4,body\n    addi $t1, $t1, 1  # count++ |4,body\nSkip:\n'), `int countOccurrences(int A[], int n, int key) {
    int count = 0;
    for (int i = 0; i < n; i++)
        if (A[i] == key) count++;
    return count;
}
result = countOccurrences(A, 8, 3);`, '$a0 $a1 $a2 $s0 $v0 $ra $t0 $t1 $t2 $t3', { array: { label: 'A', n: 8, index: '$t0' }, flow: FF('A[i] == key: count++') }),
  P('s4leaf', `
main:
    li   $s1, 111  # an old value of main |s
    li   $s2, 222  # another old value |s
    li   $a0, 9  # g = 9 |5,main
    li   $a1, 6  # h = 6 |5,main
    li   $a2, 4  # i = 4 |5,main
    li   $a3, 1  # j = 1 |5,main
    jal  leaf  # call it |5,main
    j    done  # stop main here |5,done
leaf:
    addi $sp, $sp, -8  # room for 2 words |1,save
    sw   $s1, 4($sp)  # push $s1 |1,save
    sw   $s2, 0($sp)  # push $s2 |1,save
    add  $s1, $a0, $a1  # $s1 = g + h |2,work
    add  $s2, $a2, $a3  # $s2 = i + j |2,work
    sub  $v0, $s1, $s2  # f = $s1 - $s2 |2,work
    lw   $s1, 4($sp)  # pop $s1 |3,rest
    lw   $s2, 0($sp)  # pop $s2 |3,rest
    addi $sp, $sp, 8  # free 2 words |3,rest
    jr   $ra  # go back |3,rest
done:`, 'int leaf(int g, int h, int i, int j) {\n    f = (g + h) - (i + j);\n    return f;\n}\nf = leaf(g, h, i, j);', '$a0 $a1 $a2 $a3 $s1 $s2 $v0 $ra $sp', { stack: true, flow: flow([['main', 'box', 0, 0, 'jal leaf'], ['save', 'box', 0, 1, 'push $s1, $s2'], ['work', 'box', 0, 2, '$v0 = (g+h)-(i+j)'], ['rest', 'box', 0, 3, 'pop $s2, $s1\njr $ra'], ['done', 'end', 0, 4, 'done']], [['main', 'save', 'down'], ['save', 'work', 'down'], ['work', 'rest', 'down'], ['rest', 'done', 'down']]) }),
  P('s4double', `${ARR('A', '1, 2, 3, 4, 5', true)}
main:
    la   $a0, A  # address of A |8,main
    li   $a1, 5  # n = 5 |8,main
    jal  doubleArray  # call it |8,main
    j    end  # stop main here |8,done
doubleArray:
    addi $sp, $sp, -12  # room for 3 words |4,save
    sw   $ra, 8($sp)  # save $ra |4,save
    sw   $a0, 4($sp)  # save $a0 |4,save
    sw   $a1, 0($sp)  # save $a1 |4,save
    li   $t0, 0  # i = 0 |5,save
Loop:
    bge  $t0, $a1, Done  # i >= n? leave |5,cond
    sll  $t1, $t0, 2  # $t1 = i * 4 |6,call
    add  $t1, $t1, $a0  # address of A[i] |6,call
    lw   $a2, 0($t1)  # x = A[i] |6,call
    jal  doubleValue  # may change $t1 |6,call
    sll  $t1, $t0, 2  # i * 4 again |6,store
    add  $t1, $t1, $a0  # A[i] again |6,store
    sw   $v0, 0($t1)  # A[i] = $v0 |6,store
    addi $t0, $t0, 1  # i++ |5,store
    j    Loop  # next pass |5,store
Done:
    lw   $ra, 8($sp)  # $ra back |7,rest
    lw   $a0, 4($sp)  # $a0 back |7,rest
    lw   $a1, 0($sp)  # $a1 back |7,rest
    addi $sp, $sp, 12  # free 3 words |7,rest
    jr   $ra  # go back |7,rest
doubleValue:
    sll  $v0, $a2, 1  # $v0 = 2 * x |2,dbl
    jr   $ra  # go back |2,dbl
end:`, `int doubleValue(int x) {
    return 2 * x;
}
void doubleArray(int A[], int n) {
    for (int i = 0; i < n; i++)
        A[i] = doubleValue(A[i]);
}
doubleArray(A, 5);`, '$a0 $a1 $a2 $v0 $ra $sp $t0 $t1', { array: { label: 'A', n: 5, index: '$t0' }, stack: true, flow: flow([['main', 'box', 0, 0, 'jal doubleArray'], ['save', 'box', 0, 1, 'push $ra, $a0, $a1'], ['cond', 'dia', 0, 2, 'i < n ?'], ['call', 'box', 0, 3, 'jal doubleValue'], ['dbl', 'box', 1, 4, '$v0 = $a2 × 2\njr $ra'], ['store', 'box', 0, 5, 'A[i] = $v0\ni = i + 1'], ['rest', 'box', 0, 6, 'pop, jr $ra'], ['done', 'end', 0, 7, 'end']], [['main', 'save', 'down'], ['save', 'cond', 'down'], ['cond', 'call', 'down', 'yes'], ['call', 'dbl', 'side'], ['dbl', 'store', 'side'], ['store', 'cond', 'back'], ['cond', 'rest', 'skip', 'no'], ['rest', 'done', 'down']]) }),
  P('hello', `# Write MIPS assembly here, then press Assemble.
.data  # data in memory
A:  .word 10, 20, 30, 40  # the array A
.text  # the program
main:
    la   $s1, A  # base of A
    lw   $t0, 8($s1)  # $t0 = A[2]
    addi $t0, $t0, 5  # $t0 = $t0 + 5
    sw   $t0, 12($s1)  # A[3] = $t0`, '', '$s1 $t0'),
] as const;
/** Where each C variable lives, so the C code and the registers can be read together. */
const VARS: Record<string, string> = {
  ex1: 'f=$t0 g=$t1 h=$t2 i=$t3 j=$t4',
  ex2: 'g=$s1 h=$s2 A=$s3',
  ex3: 'h=$s2 A=$s3',
  ex4: 'h=$s2 A=$s1',
  muldiv: 'a=$s0 b=$s1 p=$t0 q=$t1 r=$t2',
  'if': 'f=$s0 g=$s1 h=$s2 i=$s3 j=$s4',
  ifelse: 'f=$s0 g=$s1 h=$s2 i=$s3 j=$s4',
  ifelse2: 'f=$s0 g=$s1 h=$s2 i=$s3 j=$s4',
  trace: 'a=$t1 b=$t0 s=$s4',
  loop: 'g=$s1 h=$s2 i=$s3 j=$s4 A=$s5',
  'while': 'i=$s3 k=$s5 save=$s6',
  dowhile: 'g=$s1 h=$s2 i=$s3 j=$s4 A=$s5',
  'for': 'g=$s1 i=$s3 A=$s5',
  slt: 'g=$s0 h=$s1 r=$s2',
  slti: 'g=$s0',
  bblt: 'a=$t0 b=$t1 r=$s0',
  bble: 'a=$t0 b=$t1 r=$s0',
  bbgt: 'a=$t0 b=$t1 r=$s0',
  bbge: 'a=$t0 b=$t1 r=$s0',
  swap: 'v=$a0 k=$a1 temp=$t1',
  nested: 'x=$a0 y=$a1',
  nestedBad: 'x=$a0 y=$a1',
  plus: 'A=$a0 n=$a1 i=$t0 x=$a2',
  plusBad: 'A=$a0 n=$a1 i=$t0 x=$a2',
  s3q2a: 'f=$s0 g=$s1 h=$t0 i=$t1',
  s3q2b: 'g=$s1 h=$t0 i=$t1',
  s3q5a: 'B=$t1 f=$s0 g=$s1 h=$s2',
  s3q5b: 'A=$t0 B=$t1 g=$s1',
  s3q5c: 'A=$t0 B=$t1 g=$s1',
  s4if: 'i=$s0 j=$s1',
  s4abs: 'A=$s0 L=$s1 i=$t0',
  s4sq: 'A=$s0 B=$s1 i=$t0 h=$t1',
  s4q2: 'a=$t1 b=$t0 s=$s4',
  s4sum: 'A=$a0 n=$a1 i=$t0 sum=$t1 result=$s0',
  s4count: 'A=$a0 n=$a1 key=$a2 i=$t0 count=$t1 result=$s0',
  s4leaf: 'g=$a0 h=$a1 i=$a2 j=$a3 f=$v0',
  s4double: 'A=$a0 n=$a1 i=$t0 x=$a2',
};
export const PROGRAMS: Record<string, Program> = Object.fromEntries(all.map((p) => [p.id, { ...p, vars: VARS[p.id] }]));
/** What a student gets before the first attempt: the task as comments and the setup lines, never a line of the answer. A tracing question has no program to write. */
export function starterOf(p: Program, title: string): string | null {
  if (p.id === 's4q2' || p.id === 's3q3') return null;
  const src = p.src.split('\n'); const fns = [...new Set(src.flatMap((l) => /^\s*jal\s+(\w+)/.exec(l)?.[1] ?? []))].sort((a, b) => src.indexOf(a + ':') - src.indexOf(b + ':')); const here = '    # Write your program here';
  const data = src.filter((l) => /^(\.data|\.text|\w+:\s*\.(word|space))/.test(l)); const set = src.filter((l, i) => p.setup.includes(i + 1) && !data.includes(l) && !/^main:/.test(l)); const stop = src.find((l) => /^\s*j\s+(end|done)\b/.test(l)); const whole = set.some((l) => /^\s*jal/.test(l));
  const names = (p.vars ?? '').split(' ').map((v) => v.replace('=', ' = ')); const regs = ['# Registers:', ...Array.from({ length: Math.ceil(names.length / 3) }, (_, i) => `#   ${names.slice(3 * i, 3 * i + 3).join(', ')}`)];
  return [`# ${title}`, ...p.c.map((l) => `# ${l}`), ...regs, ...data, 'main:', ...set, ...(whole && fns.length ? [] : [here]), ...(fns.length ? [...(stop && !set.includes(stop) ? [stop] : []), ...fns.flatMap((f) => [f + ':', here]), /\bdone\b/.test(stop ?? '') ? 'done:' : 'end:'] : [])].join('\n') + '\n';
}
