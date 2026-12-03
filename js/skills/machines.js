import { m, p, ex } from '../fmt.js';
import { machine } from '../visuals.js';
import { H, num, W } from './util.js';

const RECIPES = [
  { def: 'a ★ b = 2a + b', f: (a, b) => 2 * a + b, sub: (a, b) => `2 × ${p(a)} + ${p(b)}` },
  { def: 'a ★ b = a × b - a', f: (a, b) => a * b - a, sub: (a, b) => `${p(a)} × ${p(b)} − ${p(a)}` },
  { def: 'a ★ b = a^2 + b', f: (a, b) => a * a + b, sub: (a, b) => `${p(a)}² + ${p(b)}` },
  { def: 'a ★ b = 3a - b', f: (a, b) => 3 * a - b, sub: (a, b) => `3 × ${p(a)} − ${p(b)}` },
  { def: 'a ◆ b = (a + b) × b', f: (a, b) => (a + b) * b, sub: (a, b) => `(${p(a)} + ${p(b)}) × ${p(b)}` },
];
const sym = (r) => (r.def.includes('◆') ? '◆' : '★');

const M3a = {
  id: 'M3a', title: 'Function machines',
  lesson: {
    lines: [
      'A function machine does the same steps to every number you put in.',
      'Do the steps in order, left to right.',
      'Input 4 → × 3 → + 2: first 4 × 3 = 12, then 12 + 2 = 14.',
    ],
    visual: () => machine('4', ['× 3', '+ 2'], '14'),
  },
  templates: [
    {
      id: 'M3a1',
      gen(r) {
        const x = r.int(1, 9), a = r.int(2, 6), b = r.int(1, 12);
        const addFirst = r.chance(0.4), minus = r.chance(0.3);
        const opB = minus ? `− ${b}` : `+ ${b}`;
        const ops = addFirst ? [opB, `× ${a}`] : [`× ${a}`, opB];
        const applyB = (v) => (minus ? v - b : v + b);
        const ans = addFirst ? applyB(x) * a : applyB(x * a);
        const swapped = addFirst ? applyB(x * a) : applyB(x) * a;
        return {
          prompt: 'What comes out of the machine?',
          visual: machine(String(x), ops, '?'),
          steps: [num(ans, [W(swapped, 'machine_order', 'Do the steps in the order the machine shows them, left to right.')])],
          hints: [
            H(`Start with ${x}. Do the first box only.`),
            H(`After the first box you have ${m(addFirst ? applyB(x) : x * a)}.`),
            H('Now do the second box to that number.'),
          ],
          solution: [`${x} → ${addFirst ? `${x} ${opB} = ${m(applyB(x))}` : `${x} × ${a} = ${x * a}`}`, `→ ${addFirst ? `${m(applyB(x))} × ${a} = ${m(ans)}` : `${x * a} ${opB} = ${m(ans)}`}`],
        };
      },
    },
    {
      id: 'M3a2',
      gen(r) {
        const a = r.int(2, 6), b = r.int(1, 12), x = r.int(1, 10);
        const out = a * x + b;
        return {
          prompt: `The machine gave out <b>${out}</b>. What number went in?`,
          visual: machine('?', [`× ${a}`, `+ ${b}`], String(out)),
          steps: [num(x, [
            W(a * out + b, 'machine_backwards', 'Going backwards, undo each step: undo + by subtracting, undo × by dividing.'),
            ...((out + b) % a === 0 ? [W((out + b) / a, 'machine_backwards', `Undo + ${b} by subtracting ${b}, not adding.`)] : []),
            W(out - b, 'machine_backwards', `You undid + ${b}. Now undo × ${a} too.`),
          ])],
          hints: [
            H('Work backwards from the output, from the last box to the first.'),
            H(`The last box added ${b}. Undo it: ${out} − ${b} = ?`),
            H(`The first box multiplied by ${a}. Undo it by dividing by ${a}.`),
          ],
          solution: [`Undo + ${b}: ${out} − ${b} = ${out - b}`, `Undo × ${a}: ${out - b} ÷ ${a} = ${x}`, `Check: ${x} × ${a} + ${b} = ${out} ✓`],
        };
      },
    },
  ],
};

const M3b = {
  id: 'M3b', title: 'Made-up operations',
  lesson: {
    lines: [
      'A made-up operation is a recipe. a is the first number, b is the second.',
      'If a ★ b = 2a + b, then 3 ★ 5 means: a = 3, b = 5.',
      'So 3 ★ 5 = 2 × 3 + 5 = 11.',
    ],
    visual: () => machine('3, 5', ['2a + b'], '11'),
  },
  templates: [
    {
      id: 'M3b1',
      gen(r) {
        const rec = r.pick(RECIPES);
        let x, y;
        do { x = r.int(1, 7); y = r.int(1, 9); } while (x === y);
        const ans = rec.f(x, y);
        const wrongs = [];
        if (rec.f(y, x) !== ans) wrongs.push(W(rec.f(y, x), 'op_swap', `Order matters: a is the first number (${x}) and b is the second (${y}).`));
        return {
          prompt: `If ${ex(rec.def)}, what is ${ex(`${x} ${sym(rec)} ${y}`)}?`,
          steps: [num(ans, wrongs)],
          hints: [
            H(`a is the first number: a = ${x}. b is the second: b = ${y}.`),
            H(`Put them into the recipe: ${rec.sub(x, y)}`),
            H('Now work it out. Brackets and powers first, then ×, then + and −.'),
          ],
          solution: [`a = ${x}, b = ${y}`, `${rec.sub(x, y)} = ${m(ans)}`],
        };
      },
    },
    {
      id: 'M3b2',
      gen(r) {
        const rec = r.pick(RECIPES.slice(0, 4));
        const x = -r.int(1, 5), y = r.int(1, 8) * r.sign();
        const ans = rec.f(x, y);
        const wrongs = [];
        if (rec.f(y, x) !== ans) wrongs.push(W(rec.f(y, x), 'op_swap', 'Order matters: a is the first number, b is the second.'));
        return {
          prompt: `If ${ex(rec.def)}, what is ${ex(`${p(x)} ${sym(rec)} ${p(y)}`)}?`,
          steps: [num(ans, wrongs)],
          hints: [
            H(`a = ${m(x)} and b = ${m(y)}. Keep the brackets when you put them in.`),
            H(`${rec.sub(x, y)}`),
            H('Careful with the signs: negative × negative is positive.'),
          ],
          solution: [`${rec.sub(x, y)} = ${m(ans)}`],
        };
      },
    },
  ],
};

const M3c = {
  id: 'M3c', title: 'Nested and backwards',
  lesson: {
    lines: [
      'Brackets first: (2 ★ 3) ★ 1 means work out 2 ★ 3, then use the answer as the new a.',
      'Backwards: if x ★ 4 = 18 and a ★ b = 2a + b, then 2x + 4 = 18, so x = 7.',
    ],
  },
  templates: [
    {
      id: 'M3c1',
      multiStep: true,
      gen(r) {
        const rec = RECIPES[r.pick([0, 3])];
        const x = r.int(1, 5), y = r.int(1, 5), z = r.int(1, 5);
        const inner = rec.f(x, y), outer = rec.f(inner, z);
        const other = rec.f(x, rec.f(y, z));
        return {
          prompt: `If ${ex(rec.def)}, find ${ex(`(${x} ★ ${y}) ★ ${z}`)}.`,
          steps: [
            num(inner, [W(rec.f(y, x), 'op_swap', 'Order matters: a is the first number.')], { label: `First the bracket: ${x} ★ ${y} = ?` }),
            num(outer, other !== outer ? [W(other, 'op_nested', 'Use your bracket answer as the first number now.')] : [], { label: `Now ${m(inner)} ★ ${z} = ?` }),
          ],
          hints: [
            H('Work out the bracket first.'),
            H('Your bracket answer becomes the new a. The last number is b.'),
            H(`The recipe: ${rec.def.replace('-', '−')}`),
          ],
          solution: [`${x} ★ ${y} = ${rec.sub(x, y)} = ${m(inner)}`, `${m(inner)} ★ ${z} = ${rec.sub(inner, z)} = ${m(outer)}`],
        };
      },
    },
    {
      id: 'M3c2',
      gen(r) {
        const rec = RECIPES[r.pick([0, 3])];
        const x = r.int(1, 9), y = r.int(1, 9);
        const out = rec.f(x, y);
        const k = rec === RECIPES[0] ? 2 : 3;
        const sign = rec === RECIPES[0] ? '+' : '−';
        return {
          prompt: `If ${ex(rec.def)} and ${ex(`x ★ ${y} = ${out}`)}, what is x?`,
          steps: [num(x, [W(rec.f(out, y), 'machine_backwards', 'Here x is the unknown first number. Write the equation, then solve it.')])],
          hints: [
            H(`x is a, and b = ${y}. Put them into the recipe.`),
            H(`That gives ${k}x ${sign} ${y} = ${m(out)}.`),
            H(`Undo ${sign} ${y} first, then divide by ${k}.`),
          ],
          solution: [`${k}x ${sign} ${y} = ${m(out)}`, `${k}x = ${m(sign === '+' ? out - y : out + y)}`, `x = ${m(x)}`],
        };
      },
    },
  ],
};

export default {
  id: 'M3', title: 'Planet Machina', subtitle: 'Function machines and made-up operations',
  skills: [M3a, M3b, M3c],
};
