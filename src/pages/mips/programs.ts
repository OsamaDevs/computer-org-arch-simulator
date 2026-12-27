/** Slide programs. Each source line may end in "|c,node": the C lines it implements and the flowchart node it belongs to. */
export interface FlowNode { id: string; kind: 'box' | 'dia' | 'end'; col: number; row: number; text: string }
export interface FlowEdge { a: string; b: string; how: 'down' | 'side' | 'back' | 'skip' | 'hop'; label?: string }
export interface Flow { nodes: FlowNode[]; edges: FlowEdge[] }
export interface Arr { label: string; n: number; index: string }
export interface Program { id: string; src: string; c: string[]; map: Record<number, { c: number[]; f?: string }>; regs: string[]; array?: Arr; array2?: Arr; names?: Record<number, string>; stack?: boolean; hex?: boolean; flow?: Flow; /** C name of each register, such as "a=$t1 b=$t0". */ vars?: string }
type N = [string, FlowNode['kind'], number, number, string]; type E = [string, string, FlowEdge['how'], string?];
const flow = (n: N[], e: E[]): Flow => ({ nodes: n.map(([id, kind, col, row, text]) => ({ id, kind, col, row, text })), edges: e.map(([a, b, how, label]) => ({ a, b, how, label })) });
function P(id: string, text: string, c: string, regs: string, o: Partial<Program> = {}): Program {
  const map: Program['map'] = {};
  const src = text.replace(/^\n+/, '').trimEnd().split('\n').map((l, i) => { const [code, m] = l.split('|'); if (m !== undefined) { const [cs, f] = m.trim().split(','); map[i + 1] = { c: cs ? cs.split(' ').map(Number) : [], f }; } return code.trimEnd(); }).join('\n');
  return { id, src, c: c.trim().split('\n'), map, regs: regs.split(' '), ...o };
}
const ARR = (n: string, v: string) => `.data\n${n}: .word ${v}\n.text`;
const NESTED = (save: boolean) => `
main:
    li   $a0, 3              |5,main
    li   $a1, 5              |5,main
    jal  sumSquare           |5,main
    j    done                |5,done
sumSquare:
    addi $sp, $sp, -12       |2,save
${save ? '    sw   $ra, 8($sp)         |2,save\n' : ''}    sw   $a0, 4($sp)         |2,save
    sw   $a1, 0($sp)         |2,save
    add  $a2, $a0, $zero     |2,save
    jal  mult                |2,call
    lw   $a1, 0($sp)         |2,rest
    lw   $a0, 4($sp)         |2,rest
${save ? '    lw   $ra, 8($sp)         |2,rest\n' : ''}    add  $v0, $v0, $a1       |2,add
    addi $sp, $sp, 12        |2,ret
    jr   $ra                 |2,ret
mult:
    mul  $v0, $a2, $a2       |2,mult
    jr   $ra                 |2,mult
done:`;
const NC = `int sumSquare(int x, int y) {
    return mult(x, x) + y;
}
...
s = sumSquare(3, 5);`;
/** The chart shows what this version of the code does: without the save, $ra is neither pushed nor popped. */
const NF = (save: boolean) => flow([['main', 'box', 0, 0, '$a0 = 3, $a1 = 5\njal sumSquare'], ['save', 'box', 0, 1, save ? 'push $ra, $a0, $a1' : 'push $a0, $a1'], ['call', 'box', 0, 2, 'jal mult'], ['mult', 'box', 1, 3, '$v0 = $a2 × $a2\njr $ra'], ['rest', 'box', 0, 4, save ? 'pop $a1, $a0, $ra' : 'pop $a1, $a0'], ['add', 'box', 0, 5, '$v0 = $v0 + $a1'], ['ret', 'box', 0, 6, 'free 12 bytes\njr $ra'], ['done', 'end', 0, 7, 'done']],
  [['main', 'save', 'down'], ['save', 'call', 'down'], ['call', 'mult', 'side'], ['mult', 'rest', 'side'], ['rest', 'add', 'down'], ['add', 'ret', 'down'], ['ret', 'done', 'down']]);
const LOOPC = `do {
    g = g + A[i];
    i = i + j;
} while (i != h);`;
const LOOP = (l: string) => `${ARR('A', '3, 1, 4, 1, 5, 9')}
main:
    la   $s5, A
    li   $s2, 5
    li   $s4, 1
${l}:
    sll  $t1, $s3, 2         |2,body
    add  $t1, $t1, $s5       |2,body
    lw   $t0, 0($t1)         |2,body
    add  $s1, $s1, $t0       |2,body
    add  $s3, $s3, $s4       |3,inc
    bne  $s3, $s2, ${l}    |4,cond
done:`;
const LF = flow([['body', 'box', 0, 0, 'g = g + A[i]'], ['inc', 'box', 0, 1, 'i = i + j'], ['cond', 'dia', 0, 2, 'i != h ?'], ['end', 'end', 0, 3, 'Exit']], [['body', 'inc', 'down'], ['inc', 'cond', 'down'], ['cond', 'body', 'back', 'yes'], ['cond', 'end', 'down', 'no']]);
const cmp = (op: string, sym: string) => P('b' + op, `
main:
    li   $t0, 5
    li   $t1, 8
    ${op}  $t0, $t1, Yes       |1,cond
    li   $s0, 0              |2,no
    j    done                |2,no
Yes:
    li   $s0, 1              |3,yes
done:`, `if (a ${sym} b) goto Yes;
r = 0; goto done;
Yes: r = 1;`, '$t0 $t1 $at $s0', { flow: flow([['cond', 'dia', 0, 0, `$t0 ${sym} $t1 ?`], ['no', 'box', 0, 1, '$s0 = 0'], ['yes', 'box', 1, 1, '$s0 = 1'], ['end', 'end', 0, 2, 'done']], [['cond', 'no', 'down', 'no'], ['cond', 'yes', 'side', 'yes'], ['no', 'end', 'down'], ['yes', 'end', 'side']]) });
const FN = (data: string, name: string, args: string, body: string) => `${ARR('A', data)}
main:
    la   $s5, A
    move $a0, $s5            |7,main
${args}    jal  ${name}
    move $s0, $v0            |7,done
    j    end                 |7,done
${name}:
    li   $t0, 0              |3,init
    li   $t1, 0              |2,init
Loop:
    bge  $t0, $a1, Done      |3,cond
    sll  $t2, $t0, 2         |4,body
    add  $t2, $t2, $a0       |4,body
    lw   $t3, 0($t2)         |4,body
${body}    addi $t0, $t0, 1         |3,inc
    j    Loop                |3,inc
Done:
    move $v0, $t1            |5,ret
    jr   $ra                 |5,ret
end:`.replace(`jal  ${name}`, `jal  ${name}    |7,main`);
const FF = (body: string) => flow([['main', 'box', 0, 0, 'set $a0, $a1\njal'], ['init', 'box', 0, 1, 'i = 0, $t1 = 0'], ['cond', 'dia', 0, 2, 'i < n ?'], ['body', 'box', 0, 3, body], ['inc', 'box', 0, 4, 'i = i + 1'], ['ret', 'box', 0, 5, '$v0 = $t1\njr $ra'], ['done', 'end', 0, 6, 'end']], [['main', 'init', 'down'], ['init', 'cond', 'down'], ['cond', 'body', 'down', 'yes'], ['body', 'inc', 'down'], ['inc', 'cond', 'back'], ['cond', 'ret', 'skip', 'no'], ['ret', 'done', 'down']]);
const all = [
  P('ex1', `
    li   $t1, 10
    li   $t2, 20
    li   $t3, 5
    li   $t4, 3
    add  $t5, $t1, $t2       |1
    add  $t6, $t3, $t4       |1
    sub  $t0, $t5, $t6       |1`, 'f = (g + h) - (i + j);', '$t0 $t1 $t2 $t3 $t4 $t5 $t6'),
  P('ex2', `${ARR('A', '0, 1, 2, 3, 4, 5, 6, 7, 80, 9')}
main:
    la   $s3, A
    li   $s2, 20
    lw   $t0, 32($s3)        |1
    add  $s1, $s2, $t0       |1`, 'g = h + A[8];', '$s1 $s2 $s3 $t0', { array: { label: 'A', n: 10, index: '' } }),
  P('ex3', `${ARR('A', '0, 1, 2, 3, 4, 5, 6, 7, 80, 9, 10, 11, 12')}
main:
    la   $s3, A
    li   $s2, 20
    lw   $t0, 32($s3)        |1
    add  $t0, $s2, $t0       |1
    sw   $t0, 48($s3)        |1`, 'A[12] = h + A[8];', '$s2 $s3 $t0', { array: { label: 'A', n: 13, index: '' } }),
  P('ex4', `${ARR('A', '0, 1, 22, 3')}
main:
    la   $s1, A
    li   $s2, 20
    lw   $t0, 8($s1)         |1
    add  $t0, $s2, $t0       |1
    sw   $t0, 0($s1)         |1`, 'A[0] = h + A[2];', '$s1 $s2 $t0', { array: { label: 'A', n: 4, index: '' } }),
  P('muldiv', `
    li   $s0, 17
    li   $s1, 5
    mult $s0, $s1            |1
    mflo $t0                 |1
    div  $s0, $s1            |2
    mflo $t1                 |2
    mfhi $t2                 |3`, 'p = a * b;\nq = a / b;\nr = a % b;', '$s0 $s1 $t0 $t1 $t2'),
  P('if', `
main:
    li   $s1, 7
    li   $s2, 4
    li   $s3, 1
    li   $s4, 1
    bne  $s3, $s4, Exit      |1,cond
    add  $s0, $s1, $s2       |2,then
Exit:`, 'if (i == j)\n    f = g + h;', '$s0 $s1 $s2 $s3 $s4', { flow: flow([['cond', 'dia', 0, 0, 'i == j ?'], ['then', 'box', 0, 1, 'f = g + h'], ['end', 'end', 0, 2, 'Exit']], [['cond', 'then', 'down', 'yes'], ['then', 'end', 'down'], ['cond', 'end', 'skip', 'no']]) }),
  P('ifelse', `
main:
    li   $s1, 7
    li   $s2, 4
    li   $s3, 1
    li   $s4, 2
    beq  $s3, $s4, True      |1,cond
    sub  $s0, $s1, $s2       |4,else
    j    False               |4,else
True:
    add  $s0, $s1, $s2       |2,then
False:`, 'if (i == j)\n    f = g + h;\nelse\n    f = g - h;', '$s0 $s1 $s2 $s3 $s4', { flow: flow([['cond', 'dia', 0, 0, 'i == j ?'], ['else', 'box', 0, 1, 'f = g - h'], ['then', 'box', 1, 1, 'f = g + h'], ['end', 'end', 0, 2, 'Exit']], [['cond', 'else', 'down', 'no'], ['cond', 'then', 'side', 'yes'], ['else', 'end', 'down'], ['then', 'end', 'side']]) }),
  P('loop', LOOP('Loop'), `Loop:
    g = g + A[i];
    i = i + j;
    if (i != h) goto Loop;`, '$s1 $s2 $s3 $s4 $s5 $t0 $t1', { array: { label: 'A', n: 6, index: '$s3' }, flow: LF }),
  P('while', `${ARR('save', '7, 7, 7, 2, 7')}
main:
    la   $s6, save
    li   $s5, 7
Loop:
    sll  $t1, $s3, 2         |1,cond
    add  $t1, $t1, $s6       |1,cond
    lw   $t0, 0($t1)         |1,cond
    bne  $t0, $s5, Exit      |1,cond
    addi $s3, $s3, 1         |2,inc
    j    Loop                |2,inc
Exit:`, 'while (save[i] == k)\n    i = i + 1;', '$s3 $s5 $s6 $t0 $t1', { array: { label: 'save', n: 5, index: '$s3' }, flow: flow([['cond', 'dia', 0, 0, 'save[i] == k ?'], ['inc', 'box', 0, 1, 'i = i + 1'], ['end', 'end', 0, 2, 'Exit']], [['cond', 'inc', 'down', 'yes'], ['inc', 'cond', 'back'], ['cond', 'end', 'skip', 'no']]) }),
  P('dowhile', LOOP('L1'), LOOPC, '$s1 $s2 $s3 $s4 $s5 $t0 $t1', { array: { label: 'A', n: 6, index: '$s3' }, flow: LF }),
  P('for', `${ARR('A', '3, 1, 4, 1, 5')}
main:
    la   $s5, A
    li   $s3, 0              |1,init
Loop:
    slti $t2, $s3, 5         |1,cond
    beq  $t2, $zero, Exit    |1,cond
    sll  $t1, $s3, 2         |2,body
    add  $t1, $t1, $s5       |2,body
    lw   $t0, 0($t1)         |2,body
    add  $s1, $s1, $t0       |2,body
    addi $s3, $s3, 1         |1,inc
    j    Loop                |1,inc
Exit:`, 'for (i = 0; i < 5; i = i + 1)\n    g = g + A[i];', '$s1 $s3 $s5 $t0 $t1 $t2', { array: { label: 'A', n: 5, index: '$s3' }, flow: flow([['init', 'box', 0, 0, 'i = 0'], ['cond', 'dia', 0, 1, 'i < 5 ?'], ['body', 'box', 0, 2, 'g = g + A[i]'], ['inc', 'box', 0, 3, 'i = i + 1'], ['end', 'end', 0, 4, 'Exit']], [['init', 'cond', 'down'], ['cond', 'body', 'down', 'yes'], ['body', 'inc', 'down'], ['inc', 'cond', 'back'], ['cond', 'end', 'skip', 'no']]) }),
  P('slt', `
main:
    li   $s0, 3
    li   $s1, 9
    slt  $t0, $s0, $s1       |1,cond
    bne  $t0, $zero, Less    |1,cond
    li   $s2, 0              |2,no
    j    done                |2,no
Less:
    li   $s2, 1              |3,yes
done:`, 'if (g < h) goto Less;\nr = 0; goto done;\nLess: r = 1;', '$s0 $s1 $t0 $s2', { flow: flow([['cond', 'dia', 0, 0, 'g < h ?'], ['no', 'box', 0, 1, 'r = 0'], ['yes', 'box', 1, 1, 'r = 1'], ['end', 'end', 0, 2, 'done']], [['cond', 'no', 'down', 'no'], ['cond', 'yes', 'side', 'yes'], ['no', 'end', 'down'], ['yes', 'end', 'side']]) }),
  P('slti', `
main:
    li   $s0, 3
Loop:
    addi $s0, $s0, -1        |1,body
    slti $t0, $s0, 1         |2,cond
    beq  $t0, $zero, Loop    |2,cond
done:`, 'Loop: g = g - 1;\n      if (g >= 1) goto Loop;', '$s0 $t0', { flow: flow([['body', 'box', 0, 0, 'g = g - 1'], ['cond', 'dia', 0, 1, 'g >= 1 ?'], ['end', 'end', 0, 2, 'done']], [['body', 'cond', 'down'], ['cond', 'body', 'back', 'yes'], ['cond', 'end', 'down', 'no']]) }),
  cmp('blt', '<'), cmp('ble', '<='), cmp('bgt', '>'), cmp('bge', '>='),
  P('gp', `
    li   $t0, 42
    sw   $t0, 0x20($gp)      |1
    lw   $v0, 0x20($gp)      |2`, 'global = 42;\nreturn global;', '$gp $t0 $v0'),
  P('swap', `.data
v:  .word 10, 20, 30, 40, 50
.text
main:
    la   $a0, v              |6,main
    li   $a1, 1              |6,main
    jal  swap                |6,main
    j    done                |6,done
swap:
    sll  $t0, $a1, 2         |3,addr
    add  $t0, $t0, $a0       |3,addr
    lw   $t1, 0($t0)         |3,load
    lw   $t2, 4($t0)         |4,load
    sw   $t2, 0($t0)         |4,store
    sw   $t1, 4($t0)         |5,store
    jr   $ra                 |5,ret
done:`, `void swap(int v[], int k) {
    int temp;
    temp = v[k];
    v[k] = v[k+1];
    v[k+1] = temp; }
swap(v, 1);`, '$a0 $a1 $ra $t0 $t1 $t2', { array: { label: 'v', n: 5, index: '$a1' }, flow: flow([['main', 'box', 0, 0, '$a0 = v, $a1 = 1\njal swap'], ['addr', 'box', 0, 1, '$t0 = v + 4k'], ['load', 'box', 0, 2, 'load v[k], v[k+1]'], ['store', 'box', 0, 3, 'store them swapped'], ['ret', 'box', 0, 4, 'jr $ra'], ['done', 'end', 0, 5, 'done']], [['main', 'addr', 'down'], ['addr', 'load', 'down'], ['load', 'store', 'down'], ['store', 'ret', 'down'], ['ret', 'done', 'down']]) }),
  P('stack', `
main:
    li   $s0, 11
    li   $s1, 22
    addi $sp, $sp, -4        |1,p1
    sw   $s0, 0($sp)         |1,p1
    addi $sp, $sp, -4        |2,p2
    sw   $s1, 0($sp)         |2,p2
    lw   $t0, 0($sp)         |3,q1
    addi $sp, $sp, 4         |3,q1
    lw   $t1, 0($sp)         |4,q2
    addi $sp, $sp, 4         |4,q2`, 'push $s0\npush $s1\npop $t0\npop $t1', '$s0 $s1 $sp $t0 $t1', { stack: true, names: { 4: '$s0', 8: '$s1' }, flow: flow([['p1', 'box', 0, 0, 'push $s0'], ['p2', 'box', 0, 1, 'push $s1'], ['q1', 'box', 0, 2, 'pop $t0'], ['q2', 'box', 0, 3, 'pop $t1']], [['p1', 'p2', 'down'], ['p2', 'q1', 'down'], ['q1', 'q2', 'down']]) }),
  P('nested', NESTED(true), NC, '$a0 $a1 $a2 $v0 $ra $sp', { stack: true, names: { 4: '$ra', 8: '$a0', 12: '$a1' }, flow: NF(true) }),
  P('nestedBad', NESTED(false), NC, '$a0 $a1 $a2 $v0 $ra $sp', { stack: true, names: { 8: '$a0', 12: '$a1' }, flow: NF(false) }),
  // Sheet 3
  P('s3q2a', `
    li   $s1, 5
    li   $t0, 7
    li   $t1, 2
    sll  $t2, $t1, 5         |1
    add  $s0, $s1, $t0       |1
    add  $s0, $s0, $t2       |1`, 'f = g + h + 32 * i;', '$s0 $s1 $t0 $t1 $t2'),
  P('s3q2b', `
    li   $s1, 3
    li   $t1, 10
    sub  $t0, $t1, $s1       |1
    sll  $t0, $t0, 4         |1`, 'h = 16 * (i - g);', '$t0 $s1 $t1'),
  P('s3q3', `
    li   $t0, 0x00AAFFFF
    li   $t1, 0xFF000000
    sll  $t2, $t0, 8
    andi $t4, $t2, 0xFF0A
    srl  $t4, $t4, 2
    or   $t4, $t4, $t1`, '', '$t0 $t1 $t2 $t4', { hex: true }),
  P('s3q5a', `${ARR('B', '0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 30')}
main:
    la   $t1, B
    li   $s1, 50
    li   $s2, 8
    lw   $t2, 40($t1)        |1
    add  $s0, $s1, $s2       |1
    sub  $s0, $s0, $t2       |1`, 'f = g + h - B[10];', '$s0 $s1 $s2 $t1 $t2', { array: { label: 'B', n: 11, index: '' } }),
  P('s3q5b', `.data
A: .word 0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16
B: .word 0,0,0,0,0
.text
main:
    la   $t0, A
    la   $t1, B
    li   $s1, 50
    lw   $t2, 64($t0)        |1
    sub  $t2, $s1, $t2       |1
    sw   $t2, 16($t1)        |1`, 'B[4] = g - A[16];', '$s1 $t0 $t1 $t2', { array: { label: 'A', n: 17, index: '' }, array2: { label: 'B', n: 5, index: '' } }),
  P('s3q5c', `.data
A: .word 0,0,0,0,0,0,0,0,0,0,0
B: .word 0,1,2,3,4,5,6
.text
main:
    la   $t0, A
    la   $t1, B
    li   $s1, 200
    lw   $t2, 24($t1)        |1
    sll  $t3, $t2, 4         |1
    sll  $t4, $t2, 1         |1
    add  $t3, $t3, $t4       |1
    sub  $t3, $s1, $t3       |1
    sw   $t3, 40($t0)        |1`, 'A[10] = g - 18 * B[6];', '$s1 $t0 $t1 $t2 $t3 $t4', { array: { label: 'A', n: 11, index: '' }, array2: { label: 'B', n: 7, index: '' } }),
  // Sheet 4
  P('s4if', `
main:
    li   $s0, 3
    li   $s1, 3
    beq  $s0, $s1, L1        |1,cond
    addi $s1, $s1, -1        |4,else
    j    L2                  |4,else
L1: addi $s0, $s0, 1         |2,then
L2: add  $s1, $s1, $s0       |5,join`, 'if (i == j)\n    i++;\nelse\n    j--;\nj += i;', '$s0 $s1', { flow: flow([['cond', 'dia', 0, 0, 'i == j ?'], ['else', 'box', 0, 1, 'j--'], ['then', 'box', 1, 1, 'i++'], ['join', 'box', 0, 2, 'j += i']], [['cond', 'else', 'down', 'no'], ['cond', 'then', 'side', 'yes'], ['else', 'join', 'down'], ['then', 'join', 'side']]) }),
  P('s4abs', `${ARR('A', '4, -7, 0, -2, 9, -1, 3, -8, 6, -5')}
main:
    la   $s0, A
    li   $s1, 10             |1,init
    li   $t0, 0              |2,init
Loop:
    bge  $t0, $s1, Done      |2,cond
    sll  $t2, $t0, 2         |3,neg
    add  $t2, $t2, $s0       |3,neg
    lw   $t1, 0($t2)         |3,neg
    bge  $t1, $0, Skip       |3,neg
    sub  $t1, $0, $t1        |4,abs
    sw   $t1, 0($t2)         |4,abs
Skip:
    addi $t0, $t0, 1         |2,inc
    j    Loop                |2,inc
Done:`, 'L = 10;\nfor (i = 0; i < L; i++) {\n    if (A[i] < 0)\n        A[i] = |A[i]|;\n}', '$s0 $s1 $t0 $t1 $t2 $at', { array: { label: 'A', n: 10, index: '$t0' }, flow: flow([['init', 'box', 0, 0, 'L = 10, i = 0'], ['cond', 'dia', 0, 1, 'i < L ?'], ['neg', 'dia', 0, 2, 'A[i] < 0 ?'], ['abs', 'box', 0, 3, 'A[i] = -A[i]'], ['inc', 'box', 0, 4, 'i = i + 1'], ['end', 'end', 0, 5, 'Done']], [['init', 'cond', 'down'], ['cond', 'neg', 'down', 'yes'], ['neg', 'abs', 'down', 'yes'], ['abs', 'inc', 'down'], ['neg', 'inc', 'hop', 'no'], ['inc', 'cond', 'back'], ['cond', 'end', 'skip', 'no']]) }),
  P('s4sq', `.data
A: .word 0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15
B: .space 64
.text
main:
    la   $s0, A
    la   $s1, B
    li   $t0, 0              |1,init
    li   $t1, 15             |1,init
Loop:
    sll  $t2, $t0, 2         |3,body
    add  $t3, $s0, $t2       |3,body
    lw   $t4, 0($t3)         |3,body
    mul  $t4, $t4, $t4       |3,body
    add  $t5, $s1, $t2       |3,body
    sw   $t4, 0($t5)         |3,body
    addi $t0, $t0, 1         |4,inc
    ble  $t0, $t1, Loop      |5,cond`, 'i = 0; h = 15;\ndo {\n    B[i] = A[i] * A[i];\n    i = i + 1;\n} while (i <= h);', '$s0 $s1 $t0 $t1 $t2 $t3 $t4 $t5 $at', { array: { label: 'A', n: 16, index: '$t0' }, array2: { label: 'B', n: 16, index: '$t0' }, flow: flow([['init', 'box', 0, 0, 'i = 0, h = 15'], ['body', 'box', 0, 1, 'B[i] = A[i]²'], ['inc', 'box', 0, 2, 'i = i + 1'], ['cond', 'dia', 0, 3, 'i <= h ?'], ['end', 'end', 0, 4, 'Exit']], [['init', 'body', 'down'], ['body', 'inc', 'down'], ['inc', 'cond', 'down'], ['cond', 'body', 'back', 'yes'], ['cond', 'end', 'down', 'no']]) }),
  P('s4q2', `
main:
    li   $t0, 8
    li   $t1, 5
    li   $s4, 2
LOOP:
    slt  $t5, $t1, $t0       |1,cond
    beq  $t5, $0, NEXT       |1,cond
    addi $t1, $t1, 1         |2,body
    sll  $s4, $s4, 1         |3,body
    j    LOOP                |4,body
NEXT:`, 'while (a < b) {\n    a = a + 1;\n    s = s * 2;\n}', '$t0 $t1 $t5 $s4', { flow: flow([['cond', 'dia', 0, 0, '$t1 < $t0 ?'], ['body', 'box', 0, 1, '$t1 + 1, $s4 × 2'], ['end', 'end', 0, 2, 'NEXT']], [['cond', 'body', 'down', 'yes'], ['body', 'cond', 'back'], ['cond', 'end', 'skip', 'no']]) }),
  P('s4sum', FN('10, 20, 30, 40, 50', 'sumArray', '    li   $a1, 5              |7,main\n', '    add  $t1, $t1, $t3       |4,body\n'), `int sumArray(int A[], int n) {
    int sum = 0;
    for (int i = 0; i < n; i++)
        sum += A[i];
    return sum;
}
result = sumArray(A, 5);`, '$a0 $a1 $s0 $v0 $ra $t0 $t1 $t3', { array: { label: 'A', n: 5, index: '$t0' }, flow: FF('$t1 = $t1 + A[i]') }),
  P('s4count', FN('3, 1, 3, 7, 3, 9, 3, 2', 'countOccurrences', '    li   $a1, 8              |7,main\n    li   $a2, 3              |7,main\n', '    bne  $t3, $a2, Skip      |4,body\n    addi $t1, $t1, 1         |4,body\nSkip:\n'), `int countOccurrences(int A[], int n, int key) {
    int count = 0;
    for (int i = 0; i < n; i++)
        if (A[i] == key) count++;
    return count;
}
result = countOccurrences(A, 8, 3);`, '$a0 $a1 $a2 $s0 $v0 $ra $t0 $t1 $t3', { array: { label: 'A', n: 8, index: '$t0' }, flow: FF('A[i] == key: count++') }),
  P('s4leaf', `
main:
    li   $a0, 9              |5,main
    li   $a1, 6              |5,main
    li   $a2, 4              |5,main
    li   $a3, 1              |5,main
    li   $s1, 111
    li   $s2, 222
    jal  leaf                |5,main
    j    done                |5,done
leaf:
    addi $sp, $sp, -8        |1,save
    sw   $s1, 4($sp)         |1,save
    sw   $s2, 0($sp)         |1,save
    add  $s1, $a0, $a1       |2,work
    add  $s2, $a2, $a3       |2,work
    sub  $v0, $s1, $s2       |2,work
    lw   $s1, 4($sp)         |3,rest
    lw   $s2, 0($sp)         |3,rest
    addi $sp, $sp, 8         |3,rest
    jr   $ra                 |3,rest
done:`, 'int leaf(int g, int h, int i, int j) {\n    f = (g + h) - (i + j);\n    return f;\n}\nf = leaf(g, h, i, j);', '$a0 $a1 $a2 $a3 $s1 $s2 $v0 $ra $sp', { stack: true, names: { 4: '$s1', 8: '$s2' }, flow: flow([['main', 'box', 0, 0, 'jal leaf'], ['save', 'box', 0, 1, 'push $s1, $s2'], ['work', 'box', 0, 2, '$v0 = (g+h)-(i+j)'], ['rest', 'box', 0, 3, 'pop $s2, $s1\njr $ra'], ['done', 'end', 0, 4, 'done']], [['main', 'save', 'down'], ['save', 'work', 'down'], ['work', 'rest', 'down'], ['rest', 'done', 'down']]) }),
  P('s4double', `${ARR('A', '1, 2, 3, 4, 5')}
main:
    la   $a0, A              |8,main
    li   $a1, 5              |8,main
    jal  doubleArray         |8,main
    j    end                 |8,done
doubleArray:
    addi $sp, $sp, -12       |4,save
    sw   $ra, 8($sp)         |4,save
    sw   $a0, 4($sp)         |4,save
    sw   $a1, 0($sp)         |4,save
    li   $t0, 0              |5,save
Loop:
    bge  $t0, $a1, Done      |5,cond
    sll  $t1, $t0, 2         |6,call
    add  $t1, $t1, $a0       |6,call
    lw   $a2, 0($t1)         |6,call
    jal  doubleValue         |6,call
    sll  $t1, $t0, 2         |6,store
    add  $t1, $t1, $a0       |6,store
    sw   $v0, 0($t1)         |6,store
    addi $t0, $t0, 1         |5,store
    j    Loop                |5,store
Done:
    lw   $ra, 8($sp)         |7,rest
    lw   $a0, 4($sp)         |7,rest
    lw   $a1, 0($sp)         |7,rest
    addi $sp, $sp, 12        |7,rest
    jr   $ra                 |7,rest
doubleValue:
    sll  $v0, $a2, 1         |2,dbl
    jr   $ra                 |2,dbl
end:`, `int doubleValue(int x) {
    return 2 * x;
}
void doubleArray(int A[], int n) {
    for (int i = 0; i < n; i++)
        A[i] = doubleValue(A[i]);
}
doubleArray(A, 5);`, '$a0 $a1 $a2 $v0 $ra $sp $t0 $t1', { array: { label: 'A', n: 5, index: '$t0' }, stack: true, names: { 4: '$ra', 8: '$a0', 12: '$a1' }, flow: flow([['main', 'box', 0, 0, 'jal doubleArray'], ['save', 'box', 0, 1, 'push $ra, $a0, $a1'], ['cond', 'dia', 0, 2, 'i < n ?'], ['call', 'box', 0, 3, 'jal doubleValue'], ['dbl', 'box', 1, 4, '$v0 = $a2 × 2\njr $ra'], ['store', 'box', 0, 5, 'A[i] = $v0\ni = i + 1'], ['rest', 'box', 0, 6, 'pop, jr $ra'], ['done', 'end', 0, 7, 'end']], [['main', 'save', 'down'], ['save', 'cond', 'down'], ['cond', 'call', 'down', 'yes'], ['call', 'dbl', 'side'], ['dbl', 'store', 'side'], ['store', 'cond', 'back'], ['cond', 'rest', 'skip', 'no'], ['rest', 'done', 'down']]) }),
  P('hello', `# Write MIPS assembly here, then press Assemble.
.data
A:  .word 10, 20, 30, 40
.text
main:
    la   $s1, A
    lw   $t0, 8($s1)
    addi $t0, $t0, 5
    sw   $t0, 12($s1)`, '', '$s1 $t0'),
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
  loop: 'g=$s1 h=$s2 i=$s3 j=$s4 A=$s5',
  'while': 'i=$s3 k=$s5 save=$s6',
  dowhile: 'g=$s1 h=$s2 i=$s3 j=$s4 A=$s5',
  'for': 'g=$s1 i=$s3 A=$s5',
  slt: 'g=$s0 h=$s1 r=$s2',
  slti: 'g=$s0',
  blt: 'a=$t0 b=$t1 r=$s0',
  ble: 'a=$t0 b=$t1 r=$s0',
  bgt: 'a=$t0 b=$t1 r=$s0',
  bge: 'a=$t0 b=$t1 r=$s0',
  swap: 'v=$a0 k=$a1 temp=$t1',
  nested: 'x=$a0 y=$a1',
  nestedBad: 'x=$a0 y=$a1',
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
