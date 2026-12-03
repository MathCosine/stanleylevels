import { m, p, ex, sum } from '../fmt.js';
import { tiles, valueTable } from '../visuals.js';
import { H, num, W } from './util.js';

const M1a = {
  id: 'M1a', title: 'Substitution',
  lesson: {
    lines: [
      'Substitute means: put the number into the box.',
      'If x = 4, then 3x + 2 = 3 × 4 + 2 = 14.',
      'Write the × in when you put the number in.',
    ],
    visual: () => tiles([{ n: 3, kind: 'x' }, { n: 2, kind: '1' }]),
  },
  templates: [
    {
      id: 'M1a1',
      gen(r) {
        const a = r.int(2, 9), b = r.int(1, 20), x = r.int(2, 10);
        const minus = r.chance(0.35);
        const e = minus ? `${a}x - ${b}` : `${a}x + ${b}`;
        const ans = minus ? a * x - b : a * x + b;
        return {
          prompt: `If ${ex(`x = ${x}`)}, what is ${ex(e)}?`,
          steps: [num(ans, [
            W(minus ? a + x - b : a + x + b, 'notation_add', `${a}x means ${a} × x, not ${a} + x.`),
            W(minus ? a * (x - b) : a * (x + b), 'order_ops', `Multiply first: ${a} × ${x}, then ${minus ? 'take away' : 'add'} ${b}.`),
          ])],
          hints: [
            H(`Swap x for ${x}: ${a} × ${x} ${minus ? '−' : '+'} ${b}.`),
            H('Multiply before you add or subtract.'),
            H(`${a} × ${x} = ?`),
          ],
          solution: [`${a} × ${x} ${minus ? '−' : '+'} ${b}`, `= ${a * x} ${minus ? '−' : '+'} ${b}`, `= ${m(ans)}`],
        };
      },
    },
  ],
};

const M1b = {
  id: 'M1b', title: 'Substituting negatives',
  lesson: {
    lines: [
      'Put negative numbers in with brackets: if x = −3, then 2x = 2 × (−3) = −6.',
      'x² with x = −3: (−3) × (−3) = 9. Positive!',
      '−x means the opposite of x. If x = −5, then −x = 5.',
    ],
  },
  templates: [
    {
      id: 'M1b1',
      gen(r) {
        const a = r.int(2, 9), b = r.int(1, 15), x = -r.int(1, 9);
        const ans = a * x + b;
        return {
          prompt: `If ${ex(`x = ${m(x)}`)}, what is ${ex(`${a}x + ${b}`)}?`,
          steps: [num(ans, [W(a * -x + b, 'neg_sub_sign', `x is negative: ${a} × ${p(x)} = ${m(a * x)}.`)])],
          hints: [H(`Put ${m(x)} in with brackets: ${a} × ${p(x)} + ${b}.`), H(`${a} × ${p(x)} = ?`), H(`Then add ${b}. Use the number line if it helps.`)],
          solution: [`${a} × ${p(x)} + ${b}`, `= ${m(a * x)} + ${b}`, `= ${m(ans)}`],
        };
      },
    },
    {
      id: 'M1b2',
      gen(r) {
        const x = -r.int(2, 9), c = r.int(1, 12) * r.sign();
        const ans = x * x + c;
        return {
          prompt: `If ${ex(`x = ${m(x)}`)}, what is ${ex(sum([1, 'x^2'], [c, '']))}?`,
          steps: [num(ans, [W(-x * x + c, 'neg_square', `${p(x)}² = ${p(x)} × ${p(x)} = ${x * x}, positive.`), W(2 * x + c, 'square_double', 'x² means x × x, not 2 × x.')])],
          hints: [H(`x² = ${p(x)} × ${p(x)}`), H('Two negatives multiplied → positive.'), H(`Then ${c > 0 ? 'add' : 'take away'} ${Math.abs(c)}.`)],
          solution: [`x² = ${p(x)} × ${p(x)} = ${x * x}`, `${x * x} ${c > 0 ? '+' : '−'} ${Math.abs(c)} = ${m(ans)}`],
        };
      },
    },
    {
      id: 'M1b3',
      gen(r) {
        const x = r.int(1, 12) * r.sign();
        const two = r.chance(0.5);
        const b = r.int(1, 9);
        const e = two ? `${b} - x` : '-x';
        const ans = two ? b - x : -x;
        return {
          prompt: `If ${ex(`x = ${m(x)}`)}, what is ${ex(e)}?`,
          steps: [num(ans, [two ? W(b + x, 'neg_sub_neg', `${b} − ${p(x)}: ${x < 0 ? 'taking away a negative means adding.' : 'take away ' + x + '.'}`) : W(x, 'neg_opposite', `−x means the opposite of x. The opposite of ${m(x)} is ${m(-x)}.`)])],
          hints: [H(`Put ${m(x)} in with brackets: ${two ? `${b} − ${p(x)}` : `−${p(x)}`}.`), H('−(−5) means the opposite of −5.'), H('Two minus signs together make a plus.')],
          solution: [two ? `${b} − ${p(x)} = ${m(ans)}` : `−${p(x)} = ${m(ans)}`],
        };
      },
    },
  ],
};

const M1c = {
  id: 'M1c', title: 'Two letters',
  lesson: {
    lines: [
      'Each letter gets its own number.',
      'If a = 3 and b = 4, then ab = 3 × 4 = 12, and 2a + b = 6 + 4 = 10.',
    ],
  },
  templates: [
    {
      id: 'M1c1',
      gen(r) {
        const a = r.int(2, 9), b = r.int(2, 9), c = r.int(1, 12);
        const ans = a * b + c;
        return {
          prompt: `If ${ex(`a = ${a}`)} and ${ex(`b = ${b}`)}, what is ${ex(`ab + ${c}`)}?`,
          steps: [num(ans, [W(a + b + c, 'notation_add', 'ab means a × b.'), W(Number(`${a}${b}`) + c, 'notation_concat', `ab is not the number ${a}${b}. It means ${a} × ${b}.`)])],
          hints: [H('ab means a × b.'), H(`${a} × ${b} = ?`), H(`Then add ${c}.`)],
          solution: [`${a} × ${b} + ${c}`, `= ${a * b} + ${c} = ${ans}`],
        };
      },
    },
    {
      id: 'M1c2',
      gen(r) {
        const a = r.int(1, 9) * r.sign(), b = r.int(1, 9) * r.sign(), k = r.int(2, 5);
        const ans = k * a - b;
        const wrongs = [];
        if (b < 0) wrongs.push(W(k * a + b, 'neg_sub_neg', `b is negative: ${m(k * a)} − ${p(b)} = ${m(k * a)} + ${-b}.`));
        wrongs.push(W(k + a - b, 'notation_add', `${k}a means ${k} × a.`));
        return {
          prompt: `If ${ex(`a = ${m(a)}`)} and ${ex(`b = ${m(b)}`)}, what is ${ex(`${k}a - b`)}?`,
          steps: [num(ans, wrongs)],
          hints: [H(`Put the numbers in with brackets: ${k} × ${p(a)} − ${p(b)}.`), H(`${k} × ${p(a)} = ${m(k * a)}`), H(`Now ${m(k * a)} − ${p(b)}. Subtracting a negative means adding.`)],
          solution: [`${k} × ${p(a)} − ${p(b)}`, `= ${m(k * a)} − ${p(b)}`, `= ${m(ans)}`],
        };
      },
    },
    {
      id: 'M1c3',
      gen(r) {
        const a = r.int(2, 9) * r.sign(), b = r.int(1, 9) * r.sign();
        const ans = a * a + b;
        return {
          prompt: `If ${ex(`a = ${m(a)}`)} and ${ex(`b = ${m(b)}`)}, what is ${ex('a^2 + b')}?`,
          steps: [num(ans, [W(2 * a + b, 'square_double', 'a² means a × a, not 2 × a.'), W(-a * a + b, 'neg_square', `${p(a)}² = ${a * a}, positive.`)])],
          hints: [H(`a² = ${p(a)} × ${p(a)}`), H('A square is never negative.'), H(`Then add ${p(b)}.`)],
          solution: [`a² = ${a * a}`, `${a * a} + ${p(b)} = ${m(ans)}`],
        };
      },
    },
  ],
};

const M1d = {
  id: 'M1d', title: 'Tables of values',
  lesson: {
    lines: [
      'A rule like y = 2x + 1 turns each x into a y.',
      'x = 3 → y = 2 × 3 + 1 = 7.',
      'Fill the table one column at a time.',
    ],
    visual: () => valueTable('y = 2x + 1', [0, 1, 2, 3], [1, 3, 5, 7]),
  },
  templates: [
    {
      id: 'M1d1',
      multiStep: true,
      gen(r) {
        const a = r.int(2, 5) * (r.chance(0.25) ? -1 : 1), b = r.int(-9, 9);
        const start = r.pick([-2, -1, 0, 1]);
        const xs = [start, start + 1, start + 2, start + 3];
        const rule = `y = ${sum([a, 'x'], [b, ''])}`;
        const ys = xs.map((x) => a * x + b);
        return {
          prompt: `Fill in the table for ${ex(rule)}.`,
          visual: valueTable('y', xs, xs.map(() => '?')),
          steps: xs.map((x, i) => num(ys[i], [
            W(a + x + b, 'notation_add', `${m(a)}x means ${m(a)} × x.`),
            ...(x < 0 ? [W(-a * x + b, 'neg_sub_sign', `x is negative here: ${m(a)} × ${p(x)} = ${m(a * x)}.`)] : []),
          ], { label: `x = ${m(x)} → y = ?` })),
          hints: [
            H('Do one column at a time. Put the x number into the rule.'),
            H('Use brackets for negative numbers: 2 × (−1).'),
            H('Multiply first, then add.'),
          ],
          solution: xs.map((x, i) => `x = ${m(x)}: ${m(a)} × ${p(x)} ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${m(ys[i])}`),
        };
      },
    },
  ],
};

export default {
  id: 'M1', title: 'Planet Variablon', subtitle: 'Variables and substitution', icon: '📦',
  skills: [M1a, M1b, M1c, M1d],
};
