import { m, ex, sum } from '../fmt.js';
import { areaGrid } from '../visuals.js';
import { H, num, expr, W } from './util.js';

const sup = (n) => `<sup>${n}</sup>`;

const M6a = {
  id: 'M6a', title: 'Exponent rules',
  lesson: {
    lines: [
      'x³ means x · x · x.',
      'Multiply: x² · x³ = (x · x)(x · x · x) = x⁵. Add the powers.',
      'Power of a power: (x²)³ = x² · x² · x² = x⁶. Multiply the powers.',
      'Divide: x⁷ ÷ x³ = x⁴. Take away the powers.',
    ],
  },
  templates: [
    {
      id: 'M6a1',
      gen(r) {
        const kind = r.int(0, 2);
        let a, b;
        do { a = r.int(2, 9); b = r.int(2, 6); } while (a * b === a + b || (kind === 2 && a <= b));
        if (kind === 0) {
          return {
            prompt: `x${sup(a)} · x${sup(b)} = x<sup>?</sup>. What is the power?`,
            steps: [num(a + b, [W(a * b, 'power_mult_add', 'Multiplying means more x’s in a row: add the powers.')])],
            hints: [H(`x${sup(a)} is ${a} x’s multiplied together.`), H(`x${sup(b)} is ${b} more.`), H('How many x’s altogether?')],
            solution: [`${a} x’s and ${b} x’s: ${a} + ${b} = ${a + b}`, `x${sup(a + b)}`],
          };
        }
        if (kind === 1) {
          return {
            prompt: `(x${sup(a)})${sup(b)} = x<sup>?</sup>. What is the power?`,
            steps: [num(a * b, [W(a + b, 'power_of_power', `(x${sup(a)})${sup(b)} is x${sup(a)} written ${b} times: multiply the powers.`)])],
            hints: [H(`(x${sup(a)})${sup(b)} means x${sup(a)} · x${sup(a)} · … (${b} times).`), H(`Each one has ${a} x’s.`), H(`${b} lots of ${a}.`)],
            solution: [`${b} lots of ${a} x’s: ${b} × ${a} = ${a * b}`, `x${sup(a * b)}`],
          };
        }
        return {
          prompt: `x${sup(a)} ÷ x${sup(b)} = x<sup>?</sup>. What is the power?`,
          steps: [num(a - b, a % b === 0 ? [W(a / b, 'power_div', 'Dividing cancels x’s: take away the powers.')] : [W(a + b, 'power_div', 'Dividing cancels x’s: take away the powers, don’t add them.')])],
          hints: [H(`Write x${sup(a)} as a fraction over x${sup(b)}.`), H(`${b} x’s on the bottom cancel ${b} on the top.`), H(`${a} − ${b} = ?`)],
          solution: [`${a} − ${b} = ${a - b}`, `x${sup(a - b)}`],
        };
      },
    },
    {
      id: 'M6a2',
      gen(r) {
        const base = r.pick([2, 3, 5, 10]);
        let a, b;
        do { a = r.int(1, 5); b = r.int(1, 5); } while (a * b === a + b);
        return {
          prompt: `${base}${sup(a)} × ${base}${sup(b)} = ${base}<sup>?</sup>. What is the power?`,
          steps: [num(a + b, [W(a * b, 'power_mult_add', 'Same base: add the powers.')])],
          hints: [H(`${base}${sup(a)} is ${a} ${base}’s multiplied together.`), H(`Then ${b} more ${base}’s.`), H(`${a} + ${b} = ?`)],
          solution: [`${a} + ${b} = ${a + b}`, `${base}${sup(a + b)}`],
        };
      },
    },
  ],
};

const M6b = {
  id: 'M6b', title: 'Squaring brackets',
  lesson: {
    lines: [
      '(2y)² = 2y · 2y = 4y². The 2 gets squared too.',
      '(x + 3)² = (x + 3)(x + 3). It is NOT x² + 9.',
      'Use the area model: x² + 3x + 3x + 9 = x² + 6x + 9.',
    ],
    visual: () => areaGrid(['x', '3'], ['x', '3'], [['x²', '3x'], ['3x', '9']]),
  },
  templates: [
    {
      id: 'M6b1',
      gen(r) {
        const k = r.int(2, 6), v = r.pick(['x', 'y', 'a']);
        return {
          prompt: `Expand ${ex(`(${k}${v})^2`)}`,
          steps: [expr(`${k * k}${v}^2`, [W(`${k}${v}^2`, 'power_coef', `The ${k} is inside the bracket, so it gets squared too: ${k} × ${k}.`), W(`${2 * k}${v}^2`, 'square_double', `Squaring ${k} means ${k} × ${k}, not ${k} × 2.`), W(`${2 * k}${v}`, 'square_double', 'Squaring means times itself, not times 2.')], { vars: [v] })],
          hints: [H(`${ex(`(${k}${v})^2`)} = ${k}${v} · ${k}${v}.`), H(`Numbers: ${k} × ${k}. Letters: ${v} · ${v}.`), H(`${k * k} and ${ex(`${v}^2`)}.`)],
          solution: [`${k}${v} · ${k}${v}`, ex(`${k * k}${v}^2`)],
        };
      },
    },
    {
      id: 'M6b2',
      gen(r) {
        const a = r.nz(-7, 7);
        const inner = sum([1, 'x'], [a, '']);
        const ans = sum([1, 'x^2'], [2 * a, 'x'], [a * a, '']);
        return {
          prompt: `Expand ${ex(`(${inner})^2`)}`,
          visual: areaGrid(['x', m(a)], ['x', m(a)], [['x²', `${m(a)}x`], [`${m(a)}x`, String(a * a)]]),
          steps: [expr(ans, [W(sum([1, 'x^2'], [a * a, '']), 'square_sum', 'Squaring a bracket is not squaring each part. Use the area model: there are two middle pieces.'), W(sum([1, 'x^2'], [a, 'x'], [a * a, '']), 'square_middle', 'There are two middle pieces in the area model, not one.'), W(sum([1, 'x^2'], [-2 * a, 'x'], [a * a, '']), 'sign', 'Check the sign of the middle term.')])],
          hints: [H(`Write it as (${inner.replace('-', '−')})(${inner.replace('-', '−')}).`), H('Fill the four boxes of the area model.'), H(`The two middle boxes are both ${m(a)}x.`)],
          solution: [`x² + ${m(a)}x + ${m(a)}x + ${a * a}`, ex(ans)],
        };
      },
    },
  ],
};

const M6c = {
  id: 'M6c', title: 'Square tricks',
  lesson: {
    lines: [
      'a² − b² = (a + b)(a − b).',
      '53² − 47² = (53 + 47)(53 − 47) = 100 × 6 = 600. No big squaring needed.',
      'Next-door trick: 19 × 21 = (20 − 1)(20 + 1) = 20² − 1 = 399.',
    ],
  },
  templates: [
    {
      id: 'M6c1',
      gen(r) {
        const mid = r.pick([10, 20, 25, 50]), k = r.int(1, mid === 50 ? 5 : 4);
        const a = mid + k, b = mid - k, ans = (a + b) * (a - b);
        return {
          prompt: `Work out ${a}² − ${b}² without squaring the big numbers.`,
          steps: [num(ans, [W((a - b) * (a - b), 'diff_squares', `It is not (${a} − ${b})². Use a² − b² = (a + b)(a − b).`), W(a + b, 'diff_squares', `You found a + b. Now multiply by a − b.`)])],
          hints: [H('a² − b² = (a + b)(a − b).'), H(`a + b = ${a + b}, a − b = ${a - b}.`), H(`${a + b} × ${a - b} = ?`)],
          solution: [`(${a} + ${b})(${a} − ${b})`, `${a + b} × ${a - b} = ${ans}`],
        };
      },
    },
    {
      id: 'M6c2',
      gen(r) {
        const n = r.int(6, 31);
        const ans = n * n;
        return {
          prompt: `Work out ${n - 1} × ${n + 1} + 1.`,
          steps: [num(ans, [W(n, 'gave_root', `${n} is the number being squared. The question asks for the value: ${n}².`), W(n * n - 1, 'diff_squares_one', 'Don’t forget the + 1 at the end.'), W(n * n - 2, 'diff_squares_one', `(${n} − 1)(${n} + 1) = ${n}² − 1. Then add 1.`)])],
          hints: [H(`${n - 1} and ${n + 1} are next to ${n}.`), H(`(${n} − 1)(${n} + 1) = ${n}² − 1.`), H(`So the answer is ${n}² − 1 + 1 = ${n}².`)],
          solution: [`(${n} − 1)(${n} + 1) + 1`, `= ${n}² − 1 + 1 = ${n}²`, `= ${ans}`],
        };
      },
    },
  ],
};

export default {
  id: 'M6', title: 'Planet Powera', subtitle: 'Exponents and squares',
  skills: [M6a, M6b, M6c],
};
