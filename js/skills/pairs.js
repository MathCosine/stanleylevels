import { ex, sum } from '../fmt.js';
import { H, num, W } from './util.js';

const divs = (n) => { const out = []; for (let i = 1; i <= n; i++) if (n % i === 0) out.push(i); return out; };

const M11a = {
  id: 'M11a', title: 'Factor pairs',
  lesson: {
    lines: [
      'xy = 12 with positive whole numbers: x can be any divisor of 12.',
      '(1, 12), (2, 6), (3, 4), (4, 3), (6, 2), (12, 1): 6 ordered pairs.',
      'Ordered means (2, 6) and (6, 2) both count.',
    ],
  },
  templates: [
    {
      id: 'M11a1',
      gen(r) {
        const n = r.pick([12, 18, 20, 24, 28, 30, 36, 40, 42, 45, 48, 50, 60, 64, 72, 100]);
        const d = divs(n).length;
        return {
          prompt: `How many ordered pairs of positive whole numbers (x, y) have ${ex('xy')} = ${n}?`,
          steps: [num(d, [W(Math.ceil(d / 2), 'pairs_unordered', 'Ordered pairs: (2, 6) and (6, 2) are different. Count both.')])],
          hints: [H(`x must divide ${n}.`), H(`List the divisors of ${n}.`), H('Each divisor x gives exactly one y.')],
          solution: [`Divisors of ${n}: ${divs(n).join(', ')}`, `${d} pairs`],
        };
      },
    },
  ],
};

const M11b = {
  id: 'M11b', title: 'Factoring trick (SFFT)',
  lesson: {
    lines: [
      'xy + 2x + 3y = 18 does not factor yet. Add 6 (= 2 × 3) to both sides:',
      'xy + 2x + 3y + 6 = 24, which is (x + 3)(y + 2) = 24.',
      'Now list factor pairs of 24 and solve for x and y.',
    ],
  },
  templates: [
    {
      id: 'M11b1',
      multiStep: true,
      gen(r) {
        let a, b, c, N, count;
        do {
          a = r.int(1, 5); b = r.int(1, 5);
          N = r.pick([12, 18, 20, 24, 30, 36, 40, 48, 60]);
          c = N - a * b;
          count = divs(N).filter((u) => u > b && N / u > a).length;
        } while (count < 1 || c <= 0 || count === divs(N).length);
        const left = sum([1, 'xy'], [a, 'x'], [b, 'y']);
        return {
          prompt: `x and y are positive whole numbers with ${ex(`${left} = ${c}`)}. How many pairs (x, y) work?`,
          steps: [
            num(a * b, [W(a + b, 'sfft_add', `To factor, add ${a} × ${b}, not ${a} + ${b}.`)], { label: 'What number do you add to both sides so the left side factors?' }),
            num(N, [W(c, 'sfft_add', 'Add it to the right side too.')], { label: `Then (x + ${b})(y + ${a}) = ?` }),
            num(count, [W(divs(N).length, 'sfft_positive', `x and y must be positive, so x + ${b} must be more than ${b} and y + ${a} more than ${a}.`)], { label: 'How many pairs (x, y) of positive whole numbers?' }),
          ],
          hints: [H(`Try (x + ${b})(y + ${a}). Expand it: what extra number appears?`), H(`(x + ${b})(y + ${a}) = ${left} + ${a * b}. So add ${a * b}.`), H(`List factor pairs of ${N}. x + ${b} must be at least ${b + 1}, y + ${a} at least ${a + 1}.`)],
          solution: [`Add ${a * b}: (x + ${b})(y + ${a}) = ${N}`, `Factor pairs of ${N} with x + ${b} > ${b} and y + ${a} > ${a}`, `${count} pair${count > 1 ? 's' : ''}`],
        };
      },
    },
  ],
};

const M11c = {
  id: 'M11c', title: 'Sum and difference',
  lesson: {
    lines: [
      'If x + y = 10 and x − y = 4: add them, 2x = 14, so x = 7, y = 3.',
      'x² − y² = (x + y)(x − y). If x² − y² = 40 and x + y = 10, then x − y = 4.',
      'Always check: put x and y back in.',
    ],
  },
  templates: [
    {
      id: 'M11c1',
      multiStep: true,
      gen(r) {
        let x, y;
        do { x = r.int(3, 20); y = r.int(1, 15); } while (x <= y);
        const s = x + y, d = x - y, P = s * d;
        return {
          prompt: `${ex(`x^2 - y^2 = ${P}`)} and ${ex(`x + y = ${s}`)}. Find x and y.`,
          steps: [
            num(d, [W(P - s, 'diff_squares_system', 'x² − y² = (x + y)(x − y). Divide, don’t subtract.')], { label: 'x − y = ?' }),
            num(x, [W(s + d, 'system_half', `Adding gives 2x = ${s + d}. Halve it.`)], { label: 'x = ?' }),
            num(y, [W(s, 'answer_wrong_quantity', 'That is x + y. Find y on its own.')], { label: 'y = ?', successMsg: `Check: ${x}² − ${y}² = ${x * x} − ${y * y} = ${P}.` }),
          ],
          hints: [H('x² − y² = (x + y)(x − y).'), H(`So ${s} × (x − y) = ${P}.`), H('Now you know x + y and x − y. Add the two equations.')],
          solution: [`x − y = ${P} ÷ ${s} = ${d}`, `2x = ${s} + ${d}, x = ${x}`, `y = ${s} − ${x} = ${y}`],
        };
      },
    },
  ],
};

export default {
  id: 'M11', title: 'Planet Factoria', subtitle: 'Factor tricks and pairs',
  skills: [M11a, M11b, M11c],
};
