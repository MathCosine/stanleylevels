import { m, p, ex } from '../fmt.js';
import { tiles } from '../visuals.js';
import { H, num, expr, choice, W } from './util.js';

const VARS = ['x', 'y', 'n', 'a'];

const M0a = {
  id: 'M0a', title: '4x means 4 times x',
  lesson: {
    lines: [
      'A letter like x is a box with a number hidden inside.',
      '4x means 4 times x: four x-boxes.',
      'If x = 5, then 4x = 4 × 5 = 20. (Not 45, and not 4 + 5.)',
    ],
    visual: () => tiles([{ n: 4, kind: 'x' }]),
  },
  templates: [
    {
      id: 'M0a1',
      gen(r) {
        const k = r.int(2, 9), v = r.pick(VARS);
        const right = `${k} × ${v}`, plus = `${k} + ${v}`, minus = `${v} − ${k}`;
        return {
          prompt: `What does ${ex(k + v)} mean?`,
          steps: [choice(r.shuffle([right, plus, minus]), right, [
            W(plus, 'notation_add', `That would be written ${k} + ${v}. A number stuck to a letter means multiply.`),
            W(minus, 'notation_add', `That would be written ${v} − ${k}. A number stuck to a letter means multiply.`),
          ])],
          hints: [
            H('When a number is written right next to a letter, there is a hidden sign.'),
            H(`Picture it: ${k}${v} is ${k} boxes of ${v}.`, tiles([{ n: k, kind: v === 'y' ? 'y' : 'x', label: v }])),
            H('The hidden sign is the same as in 3 groups of 2.'),
          ],
          solution: [`${k}${v} means ${k} × ${v}.`],
        };
      },
    },
    {
      id: 'M0a2',
      gen(r) {
        const k = r.int(2, 9), v = r.pick(VARS), x = r.int(2, 9);
        const ans = k * x;
        return {
          prompt: `If ${ex(`${v} = ${x}`)}, what is ${ex(k + v)}?`,
          steps: [num(ans, [
            W(k + x, 'notation_add', `That is ${v} + ${k}. ${k}${v} means ${k} times ${v}.`),
            W(Number(`${k}${x}`), 'notation_concat', `${k}${v} is not the number ${k}${x}. It means ${k} × ${x}.`),
          ])],
          hints: [
            H(`${k}${v} means ${k} × ${v}.`),
            H(`Put ${x} into the box: ${k} × ${x}.`, tiles([{ n: k, kind: v === 'y' ? 'y' : 'x', label: v }])),
            H(`Each box holds ${x}. There are ${k} boxes. How much in total?`),
          ],
          solution: [`${k}${v} = ${k} × ${x} = ${ans}`],
        };
      },
    },
    {
      id: 'M0a3',
      gen(r) {
        const k = r.int(2, 9), v = r.pick(VARS), x = -r.int(1, 9);
        const ans = k * x;
        return {
          prompt: `If ${ex(`${v} = ${m(x)}`)}, what is ${ex(k + v)}?`,
          steps: [num(ans, [W(k + x, 'notation_add', `That is ${k} + ${v}. ${k}${v} means ${k} × ${v}.`)])],
          hints: [
            H(`${k}${v} means ${k} × ${v}.`),
            H(`Put ${m(x)} into the box: ${k} × ${p(x)}.`),
            H('One negative → the answer is negative.'),
          ],
          solution: [`${k}${v} = ${k} × ${p(x)} = ${m(ans)}`],
        };
      },
    },
  ],
};

const M0b = {
  id: 'M0b', title: 'Writing it the short way',
  lesson: {
    lines: [
      'In algebra we leave out the × sign.',
      '6 times y → 6y.   a times b → ab.   x times x → x².',
      'The number always goes first: 6y, not y6.',
    ],
  },
  templates: [
    {
      id: 'M0b1',
      gen(r) {
        const k = r.int(2, 9), v = r.pick(['x', 'y', 'n']);
        const kind = r.int(0, 4);
        let words, ans, wrongs = [], vars = [v], extra = '';
        if (kind === 0) { words = `${k} times ${v}`; ans = `${k}${v}`; wrongs = [W(`${v}+${k}`, 'notation_add', `That is ${v} plus ${k}. Times means multiply.`)]; }
        else if (kind === 1) { words = `${v} times ${k}`; ans = `${k}${v}`; wrongs = [W(`${v}+${k}`, 'notation_add', 'Times means multiply, not add.')]; extra = ' (Remember: the number goes first.)'; }
        else if (kind === 2) { words = 'a times b'; ans = 'ab'; vars = ['a', 'b']; wrongs = [W('a+b', 'notation_add', 'That is a plus b. Times means multiply.')]; }
        else if (kind === 3) { words = `${v} times ${v}`; ans = `${v}^2`; wrongs = [W(`2${v}`, 'mult_vs_add', `${v} + ${v} = 2${v}. But ${v} times ${v} is ${v}².`)]; }
        else { words = `${k} times x times y`; ans = `${k}xy`; vars = ['x', 'y']; wrongs = [W(`${k}+x+y`, 'notation_add', 'Times means multiply, not add.')]; }
        return {
          prompt: `Write <b>${words}</b> the short way.${extra}`,
          steps: [expr(ans, wrongs, { form: 'short', vars })],
          hints: [
            H('Leave out the × sign. Write the parts next to each other.'),
            H('The number goes first, then the letters.'),
            H('A letter times itself is written with a small 2, like x².'),
          ],
          solution: [`${words} → ${ans.replace('^2', '²')}`],
        };
      },
    },
    {
      id: 'M0b2',
      gen(r) {
        const k = r.int(2, 9), c = r.int(1, 12);
        return {
          prompt: `A number is called n. Write <b>${k} times the number, plus ${c}</b>.`,
          steps: [expr(`${k}n + ${c}`, [
            W(`${k} + n + ${c}`, 'notation_add', `${k} times n is written ${k}n. There is no + between ${k} and n.`),
            W(`${k}(n + ${c})`, 'order_ops', `That is ${k} times (n + ${c}). Here only n is multiplied by ${k}, then ${c} is added.`),
          ], { form: 'short', vars: ['n'] })],
          hints: [
            H(`First write "${k} times the number" the short way.`),
            H(`Then add ${c} on the end.`),
            H('Number first, then the letter: like 4n.'),
          ],
          solution: [`${k} times n → ${k}n`, `plus ${c} → ${k}n + ${c}`],
        };
      },
    },
  ],
};

const M0c = {
  id: 'M0c', title: 'Order of operations',
  lesson: {
    lines: [
      '1. Brackets   2. Powers   3. × and ÷   4. + and −',
      '× and ÷ (and also + and −) go left to right.',
      'Example: 3 + 4 × 2 = 3 + 8 = 11 (not 14).',
    ],
  },
  templates: [
    {
      id: 'M0c1',
      gen(r) {
        const a = r.int(2, 12), b = r.int(2, 9), c = r.int(2, 9);
        const ans = a + b * c;
        return {
          prompt: `Work out ${ex(`${a} + ${b} × ${c}`)}`,
          steps: [num(ans, [W((a + b) * c, 'order_ops', 'Multiply before you add.')])],
          hints: [H('Which comes first: × or +?'), H(`First: ${b} × ${c}.`), H(`Then add ${a}.`)],
          solution: [`${b} × ${c} = ${b * c}`, `${a} + ${b * c} = ${ans}`],
        };
      },
    },
    {
      id: 'M0c2',
      gen(r) {
        const a = r.int(2, 9), b = r.int(2, 9), c = r.int(2, 9);
        const left = r.chance(0.5);
        const shown = left ? `${a} × (${b} + ${c})` : `(${a} + ${b}) × ${c}`;
        const ans = left ? a * (b + c) : (a + b) * c;
        const wrong = left ? a * b + c : a + b * c;
        return {
          prompt: `Work out ${ex(shown)}`,
          steps: [num(ans, [W(wrong, 'order_brackets', 'Brackets first! Work out the bracket, then multiply.')])],
          hints: [H('Brackets come first.'), H(`What is inside the bracket? ${left ? `${b} + ${c}` : `${a} + ${b}`}`), H('Now multiply.')],
          solution: [left ? `${b} + ${c} = ${b + c}` : `${a} + ${b} = ${a + b}`, left ? `${a} × ${b + c} = ${ans}` : `${a + b} × ${c} = ${ans}`],
        };
      },
    },
    {
      id: 'M0c3',
      gen(r) {
        const a = r.int(2, 9), b = r.int(2, 6);
        const plus = r.chance(0.5);
        const shown = plus ? `${a} + ${b}^2` : `${a} × ${b}^2`;
        const ans = plus ? a + b * b : a * b * b;
        const wrongs = plus
          ? [W((a + b) ** 2, 'order_power', `Only ${b} is squared. Square it first, then add.`), W(a + 2 * b, 'square_double', `${b}² means ${b} × ${b}, not ${b} × 2.`)]
          : [W((a * b) ** 2, 'order_power', `Only ${b} is squared. Square it first, then multiply.`), W(a * 2 * b, 'square_double', `${b}² means ${b} × ${b}, not ${b} × 2.`)];
        return {
          prompt: `Work out ${ex(shown)}`,
          steps: [num(ans, wrongs)],
          hints: [H('Powers come before × and +.'), H(`First: ${b}² = ${b} × ${b}.`), H(plus ? `Then add ${a}.` : `Then multiply by ${a}.`)],
          solution: [`${b}² = ${b * b}`, plus ? `${a} + ${b * b} = ${ans}` : `${a} × ${b * b} = ${ans}`],
        };
      },
    },
    {
      id: 'M0c4',
      gen(r) {
        const a = r.int(8, 20), b = r.int(2, 7), c = r.int(1, 9);
        const ans = a - b + c;
        return {
          prompt: `Work out ${ex(`${a} - ${b} + ${c}`)}`,
          steps: [num(ans, [W(a - (b + c), 'order_left_right', `+ and − go left to right: ${a} − ${b} first, then + ${c}.`)])],
          hints: [H('+ and − are equal partners. Go left to right.'), H(`First: ${a} − ${b}.`), H(`Then add ${c}.`)],
          solution: [`${a} − ${b} = ${a - b}`, `${a - b} + ${c} = ${ans}`],
        };
      },
    },
    {
      id: 'M0c5',
      gen(r) {
        const b = r.int(2, 6), k = r.int(2, 6), c = r.int(2, 5);
        const a = b * k * c;
        const ans = (a / b) * c;
        return {
          prompt: `Work out ${ex(`${a} ÷ ${b} × ${c}`)}`,
          steps: [num(ans, [W(a / (b * c), 'order_left_right', `× and ÷ go left to right: ${a} ÷ ${b} first, then × ${c}.`)])],
          hints: [H('× and ÷ are equal partners. Go left to right.'), H(`First: ${a} ÷ ${b}.`), H(`Then × ${c}.`)],
          solution: [`${a} ÷ ${b} = ${a / b}`, `${a / b} × ${c} = ${ans}`],
        };
      },
    },
  ],
};

const M0d = {
  id: 'M0d', title: 'Squares and brackets with letters',
  lesson: {
    lines: [
      'x² means x × x. If x = 4, x² = 16 (not 8).',
      '3x² means 3 × x². Square first, then times 3.',
      '3(x + 2) means 3 times the whole bracket.',
    ],
  },
  templates: [
    {
      id: 'M0d1',
      gen(r) {
        const x = r.int(2, 12);
        return {
          prompt: `If ${ex(`x = ${x}`)}, what is ${ex('x^2')}?`,
          steps: [num(x * x, [W(2 * x, 'square_double', 'x² means x × x, not 2 × x.')])],
          hints: [H('x² means x × x.'), H(`So work out ${x} × ${x}.`), H('A square: a square with sides x has area x × x.')],
          solution: [`x² = ${x} × ${x} = ${x * x}`],
        };
      },
    },
    {
      id: 'M0d2',
      gen(r) {
        const x = r.int(2, 6), a = r.int(2, 5);
        const ans = a * x * x;
        return {
          prompt: `If ${ex(`x = ${x}`)}, what is ${ex(`${a}x^2`)}?`,
          steps: [num(ans, [
            W((a * x) ** 2, 'order_power', `Only x is squared. Square x first, then times ${a}.`),
            W(a * 2 * x, 'square_double', 'x² means x × x, not 2 × x.'),
          ])],
          hints: [H(`${a}x² means ${a} × x².`), H(`First: x² = ${x} × ${x}.`), H(`Then times ${a}.`)],
          solution: [`x² = ${x * x}`, `${a} × ${x * x} = ${ans}`],
        };
      },
    },
    {
      id: 'M0d3',
      gen(r) {
        const x = r.int(1, 9), a = r.int(2, 6), b = r.int(1, 9);
        const ans = a * (x + b);
        return {
          prompt: `If ${ex(`x = ${x}`)}, what is ${ex(`${a}(x + ${b})`)}?`,
          steps: [num(ans, [W(a * x + b, 'dist_first', `The ${a} multiplies the whole bracket: ${a} × (${x} + ${b}).`)])],
          hints: [H('Brackets first.'), H(`x + ${b} = ${x} + ${b} = ?`), H(`Then times ${a}.`)],
          solution: [`x + ${b} = ${x + b}`, `${a} × ${x + b} = ${ans}`],
        };
      },
    },
    {
      id: 'M0d4',
      gen(r) {
        const x = r.int(1, 7), b = r.int(1, 6);
        const ans = (x + b) ** 2;
        return {
          prompt: `If ${ex(`x = ${x}`)}, what is ${ex(`(x + ${b})^2`)}?`,
          steps: [num(ans, [
            W(x * x + b * b, 'square_sum', `(x + ${b})² means (x + ${b}) × (x + ${b}). Add first, then square.`),
            W(2 * (x + b), 'square_double', 'Squared means times itself, not times 2.'),
          ])],
          hints: [H('Brackets first.'), H(`x + ${b} = ${x + b}.`), H(`Now square it: ${x + b} × ${x + b}.`)],
          solution: [`x + ${b} = ${x + b}`, `${x + b}² = ${ans}`],
        };
      },
    },
  ],
};

export default {
  id: 'M0', title: 'Planet Symbolia', subtitle: 'Notation', icon: '🔤',
  skills: [M0a, M0b, M0c, M0d],
};
