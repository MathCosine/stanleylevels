import { m, fr, mixedHtml } from '../fmt.js';
import { fractionBar } from '../visuals.js';
import { H, num, W } from './util.js';
import { gcd } from '../engine/rational.js';

const red = (n, d) => { const g = gcd(n, d) || 1; return [n / g, d / g]; };
const fs = (n, d) => { const [a, b] = red(n, d); return b === 1 ? String(a) : `${a}/${b}`; };
const F = (answer, wrongs = [], extra = {}) => num(answer, wrongs, { allowFraction: true, lowest: true, ...extra });

const M4a = {
  id: 'M4a', title: 'Equivalent fractions',
  lesson: {
    lines: [
      'Multiply the top and the bottom by the same number: the fraction stays the same size.',
      '3/4 = 6/8 = 9/12.',
      'To simplify, divide top and bottom by the same number: 9/12 = 3/4.',
    ],
    visual: () => fractionBar(3, 4) + fractionBar(6, 8),
  },
  templates: [
    {
      id: 'M4a1',
      gen(r) {
        let a, b;
        do { b = r.int(2, 9); a = r.int(1, b - 1); } while (gcd(a, b) !== 1);
        const k = r.int(2, 6);
        return {
          prompt: `Fill in the missing number: ${fr(a, b)} = ${fr('?', b * k)}`,
          steps: [num(a * k, [W(a + b * k - b, 'frac_equiv_add', `Multiply, don't add: the bottom was multiplied by ${k}, so the top is too.`)])],
          hints: [
            H(`What did ${b} get multiplied by to make ${b * k}?`),
            H('Do the same to the top.'),
            H(`${a} × ${k} = ?`),
          ],
          solution: [`${b} × ${k} = ${b * k}`, `${a} × ${k} = ${a * k}`],
        };
      },
    },
    {
      id: 'M4a2',
      gen(r) {
        let a, b;
        do { b = r.int(2, 9); a = r.int(1, b - 1); } while (gcd(a, b) !== 1);
        const k = r.int(2, 6);
        return {
          prompt: `Simplify ${fr(a * k, b * k)} as far as it goes.`,
          steps: [F(`${a}/${b}`, [W(`${a}/${b * k}`, 'frac_simplify_one', 'Divide the top and the bottom by the same number.'), W(`${a * k}/${b}`, 'frac_simplify_one', 'Divide the top and the bottom by the same number.')])],
          hints: [
            H(`Find a number that divides both ${a * k} and ${b * k}.`),
            H(`Try ${k}.`),
            H('Divide the top and the bottom by it.'),
          ],
          solution: [`Divide top and bottom by ${k}: ${a}/${b}`],
        };
      },
    },
  ],
};

const M4b = {
  id: 'M4b', title: 'Adding and subtracting fractions',
  lesson: {
    lines: [
      'You can only add fractions when the bottoms match.',
      '1/2 + 1/3 = 3/6 + 2/6 = 5/6.',
      'Never add the bottoms: 1/2 + 1/3 is not 2/5.',
    ],
  },
  templates: [
    {
      id: 'M4b1',
      gen(r) {
        let a, b, c, d;
        do { b = r.int(2, 10); d = r.int(2, 10); a = r.int(1, b - 1); c = r.int(1, d - 1); } while (b === d || gcd(a, b) !== 1 || gcd(c, d) !== 1);
        const sub = r.chance(0.4) && a * d > c * b;
        const n = sub ? a * d - c * b : a * d + c * b, den = b * d;
        return {
          prompt: `Work out ${fr(a, b)} ${sub ? '−' : '+'} ${fr(c, d)}. Simplify your answer.`,
          steps: [F(fs(n, den), [W(fs(sub ? a - c : a + c, sub ? Math.abs(b - d) || 1 : b + d), 'frac_add_across', 'Don\'t add (or take) the bottoms. Make the bottoms the same first.')])],
          hints: [
            H(`Find a bottom number that both ${b} and ${d} go into. ${b * d} always works.`),
            H(`Rewrite: ${a}/${b} = ${a * d}/${b * d} and ${c}/${d} = ${c * b}/${b * d}.`),
            H('Now add (or take away) the tops, keep the bottom, then simplify.'),
          ],
          solution: [`${a * d}/${den} ${sub ? '−' : '+'} ${c * b}/${den} = ${n}/${den}`, `Simplified: ${fs(n, den)}`],
        };
      },
    },
  ],
};

const M4c = {
  id: 'M4c', title: 'Mixed numbers',
  lesson: {
    lines: [
      '2 3/4 means 2 wholes and 3 quarters.',
      'Each whole is 4 quarters, so 2 3/4 = 8/4 + 3/4 = 11/4.',
      'Backwards: 11 ÷ 4 = 2 remainder 3, so 11/4 = 2 3/4.',
    ],
    visual: () => fractionBar(11, 4),
  },
  templates: [
    {
      id: 'M4c1',
      gen(r) {
        let n, d;
        do { d = r.int(2, 9); n = r.int(1, d - 1); } while (gcd(n, d) !== 1);
        const w = r.int(1, 6);
        const top = w * d + n;
        return {
          prompt: `Write ${mixedHtml(w, n, d)} as an improper fraction (one fraction).`,
          steps: [F(`${top}/${d}`, [W(`${w * n + d}/${d}`, 'frac_mixed', `Multiply the whole number by the bottom: ${w} × ${d}, then add the top.`), W(`${w + n}/${d}`, 'frac_mixed', `Each whole is ${d}/${d}. So ${w} wholes is ${w * d}/${d}.`)], { improper: true })],
          hints: [
            H(`How many ${d}ths are in one whole? In ${w} wholes?`),
            H(`${w} wholes = ${w * d}/${d}.`),
            H(`Add the extra ${n}/${d}.`),
          ],
          solution: [`${w} × ${d} = ${w * d}`, `${w * d} + ${n} = ${top}`, `${top}/${d}`],
        };
      },
    },
    {
      id: 'M4c2',
      gen(r) {
        let n, d;
        do { d = r.int(2, 9); n = r.int(1, d - 1); } while (gcd(n, d) !== 1);
        const w = r.int(1, 6);
        const top = w * d + n;
        return {
          prompt: `Write ${fr(top, d)} as a mixed number. (Type it like 2 3/4, with a space.)`,
          steps: [F(`${w} ${n}/${d}`, [W(`${n} ${w}/${d}`, 'frac_mixed', 'The whole number is how many times it goes in; the remainder goes on top.'), W(`${w} ${n}/${top}`, 'frac_mixed', `Keep the same bottom number, ${d}.`)], { mixed: true })],
          hints: [
            H(`How many times does ${d} go into ${top}?`),
            H(`${top} ÷ ${d} = ${w} remainder ${n}.`),
            H('The answer is the whole number, then the remainder over the bottom.'),
          ],
          solution: [`${top} ÷ ${d} = ${w} remainder ${n}`, `${w} ${n}/${d}`],
        };
      },
    },
  ],
};

const M4d = {
  id: 'M4d', title: 'Multiplying and dividing fractions',
  lesson: {
    lines: [
      'Multiply: tops times tops, bottoms times bottoms. 2/3 × 3/5 = 6/15 = 2/5.',
      'Divide: flip the second fraction, then multiply. 2/3 ÷ 4/5 = 2/3 × 5/4 = 10/12 = 5/6.',
    ],
  },
  templates: [
    {
      id: 'M4d1',
      gen(r) {
        let a, b, c, d;
        do { b = r.int(2, 9); d = r.int(2, 9); a = r.int(1, b); c = r.int(1, d); } while (a === b || c === d);
        const div = r.chance(0.5);
        const n = div ? a * d : a * c, den = div ? b * c : b * d;
        const wrongs = div
          ? [W(fs(a * c, b * d), 'frac_div_flip', 'To divide, flip the second fraction first, then multiply.')]
          : [W(fs(a * d + c * b, b * d), 'frac_mult_add', 'That is adding. To multiply: tops × tops, bottoms × bottoms.')];
        return {
          prompt: `Work out ${fr(a, b)} ${div ? '÷' : '×'} ${fr(c, d)}. Simplify your answer.`,
          steps: [F(fs(n, den), wrongs)],
          hints: [
            H(div ? `Flip the second fraction: ${c}/${d} becomes ${d}/${c}.` : 'Multiply the tops together.'),
            H(div ? `Now multiply: ${a}/${b} × ${d}/${c}.` : 'Multiply the bottoms together.'),
            H('Simplify at the end.'),
          ],
          solution: div ? [`${a}/${b} × ${d}/${c} = ${n}/${den}`, `= ${fs(n, den)}`] : [`${a} × ${c} = ${n}, ${b} × ${d} = ${den}`, `${n}/${den} = ${fs(n, den)}`],
        };
      },
    },
  ],
};

const M4e = {
  id: 'M4e', title: 'Absolute value and averages',
  lesson: {
    lines: [
      '|x| is the distance from 0, so it is never negative: |−7| = 7, |3| = 3.',
      'Work out the inside first: |3 − 8| = |−5| = 5.',
      'Average = total ÷ how many. Average of 1/2 and 1/3: (1/2 + 1/3) ÷ 2 = 5/6 ÷ 2 = 5/12.',
    ],
  },
  templates: [
    {
      id: 'M4e1',
      gen(r) {
        const kind = r.int(0, 1);
        if (kind === 0) {
          const a = -r.int(1, 12), b = r.int(1, 12) * r.sign();
          const ans = Math.abs(a) + Math.abs(b);
          return {
            prompt: `Work out |${m(a)}| + |${m(b)}|`,
            steps: [num(ans, [W(a + b, 'abs_value', `|${m(a)}| is the distance from 0, which is ${-a}. Distances are never negative.`)])],
            hints: [H('|…| means distance from 0.'), H(`|${m(a)}| = ${-a}.`), H(`|${m(b)}| = ${Math.abs(b)}. Now add.`)],
            solution: [`|${m(a)}| = ${-a}, |${m(b)}| = ${Math.abs(b)}`, `${-a} + ${Math.abs(b)} = ${ans}`],
          };
        }
        let a, b;
        do { a = r.int(1, 10); b = r.int(1, 15); } while (a >= b);
        return {
          prompt: `Work out |${a} − ${b}|`,
          steps: [num(b - a, [W(a - b, 'abs_value', 'Work out the inside, then take the distance from 0. It is never negative.')])],
          hints: [H('Inside first.'), H(`${a} − ${b} = ${m(a - b)}.`), H('Distance from 0 is never negative.')],
          solution: [`${a} − ${b} = ${m(a - b)}`, `|${m(a - b)}| = ${b - a}`],
        };
      },
    },
    {
      id: 'M4e2',
      gen(r) {
        let a, b, c, d;
        do { b = r.int(2, 6); d = r.int(2, 6); a = r.int(1, b - 1); c = r.int(1, d - 1); } while (b === d);
        const n = a * d + c * b, den = 2 * b * d;
        return {
          prompt: `What is the average of ${fr(a, b)} and ${fr(c, d)}? Simplify your answer.`,
          steps: [F(fs(n, den), [W(fs(a + c, b + d), 'frac_add_across', 'Add the fractions properly first (same bottom), then divide by 2.'), W(fs(n, b * d), 'avg_forgot_divide', 'That is the total. The average is the total divided by 2.')])],
          hints: [
            H('Average of two numbers: add them, then divide by 2.'),
            H(`${a}/${b} + ${c}/${d} = ${n}/${b * d}.`),
            H('Dividing by 2 doubles the bottom.'),
          ],
          solution: [`${a}/${b} + ${c}/${d} = ${n}/${b * d}`, `÷ 2 = ${n}/${den} = ${fs(n, den)}`],
        };
      },
    },
  ],
};

export default {
  id: 'M4', title: 'Planet Fractonia', subtitle: 'Fractions',
  skills: [M4a, M4b, M4c, M4d, M4e],
};
