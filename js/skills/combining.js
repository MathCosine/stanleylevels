import { m, p, ex, sum, term } from '../fmt.js';
import { tiles, tilesFor, sideBySide, areaModel } from '../visuals.js';
import { polyOf, evalPoly, polyEq } from '../engine/expr.js';
import { H, num, expr, choice, W } from './util.js';

const kindOf = (v) => (v === 'x' ? 'x' : v === 'y' ? 'y' : 'xy');

const M2a = {
  id: 'M2a', title: 'Adding the same letter',
  lesson: {
    lines: [
      'x + x = 2x: two x-boxes.',
      '3x + 2x = 5x: count the boxes. The letter stays the same.',
      '5x − 2x = 3x, and 2x − 5x = −3x.',
    ],
    visual: () => tiles([{ n: 3, kind: 'x' }, { n: 2, kind: 'x' }]),
  },
  templates: [
    {
      id: 'M2a1',
      gen(r) {
        const v = r.pick(['x', 'y', 'x', 'n']);
        const ones = r.chance(0.15);
        const a = ones ? 1 : r.int(1, 9), b = ones ? 1 : r.int(1, 9);
        const shown = `${term(a, v)} + ${term(b, v)}`;
        const ans = term(a + b, v);
        const wrongs = [
          W(`${a + b}${v}^2`, 'combine_power', `Adding ${v}'s gives more ${v}'s. The ${v} does not turn into ${v}².`),
          W(`${a + b}`, 'combine_drop_var', `Keep the ${v}: ${a} box${a === 1 ? '' : 'es'} of ${v} plus ${b} more is ${a + b} boxes of ${v}.`),
          W(`${a * b}${v}`, 'combine_mult', `That is multiplying the numbers. Adding means ${a} ${v}'s and ${b} more ${v}'s.`),
        ];
        if (ones) wrongs.unshift(W(`${v}^2`, 'add_as_square', `${v} + ${v} is two ${v}'s: 2${v}. (${v}² is ${v} times ${v}.)`));
        return {
          prompt: `Simplify ${ex(shown)}`,
          steps: [expr(ans, wrongs, { vars: [v] })],
          hints: [
            H('Count the boxes.', tiles([{ n: a, kind: kindOf(v) }, { n: b, kind: kindOf(v) }])),
            H(`How many ${v}'s are there in total?`),
            H('Add the numbers in front. The letter stays the same.'),
          ],
          solution: [`${a} + ${b} = ${a + b} boxes of ${v}`, `${shown} = ${ans}`],
        };
      },
    },
    {
      id: 'M2a2',
      gen(r) {
        const v = r.pick(['x', 'y', 'n']);
        let a, b;
        do { a = r.int(1, 9); b = r.int(1, 9); } while (a === b);
        const shown = `${term(a, v)} - ${term(b, v)}`;
        const ans = term(a - b, v);
        return {
          prompt: `Simplify ${ex(shown)}`,
          steps: [expr(ans, [
            W(term(a + b, v), 'combine_sign', `That is adding. Take ${b} ${v}'s away.`),
            W(`${a - b}`, 'combine_drop_var', `Keep the ${v} in your answer.`),
          ], { vars: [v] })],
          hints: [
            H(`Start with ${a} ${v}'s and take ${b} away.`, tiles([{ n: a, kind: kindOf(v) }, { n: -b, kind: kindOf(v) }])),
            H(a < b ? `You take away more than you have, so the answer is negative.` : 'How many are left?'),
            H(`Work out ${a} − ${b}. Keep the ${v}.`),
          ],
          solution: [`${a} − ${b} = ${m(a - b)}`, `${shown} = ${ans.replace('-', '−')}`],
        };
      },
    },
    {
      id: 'M2a3',
      gen(r) {
        const v = r.pick(['x', 'y']);
        const a = r.int(1, 9), b = r.int(1, 9), c = r.int(1, 9);
        const minus = r.chance(0.5);
        const shown = `${term(a, v)} + ${term(b, v)} ${minus ? '-' : '+'} ${term(c, v)}`;
        const tot = minus ? a + b - c : a + b + c;
        if (tot === 0) return this.gen(r);
        const ans = term(tot, v);
        return {
          prompt: `Simplify ${ex(shown)}`,
          steps: [expr(ans, [
            W(term(minus ? a + b + c : a + b - c, v), 'combine_sign', 'Check the sign in front of each term.'),
            W(`${tot}${v}^3`, 'combine_power', `Adding ${v}'s gives more ${v}'s, not ${v}³.`),
          ], { vars: [v] })],
          hints: [
            H('All the terms have the same letter, so they all combine.'),
            H('Go left to right, adding or taking away the numbers in front.'),
            H(`${a} + ${b} ${minus ? '−' : '+'} ${c} = ?`),
          ],
          solution: [`${a} + ${b} ${minus ? '−' : '+'} ${c} = ${m(tot)}`, `Answer: ${ans.replace('-', '−')}`],
        };
      },
    },
  ],
};

const M2b = {
  id: 'M2b', title: 'Like terms',
  lesson: {
    lines: [
      'Like terms have the same letter and the same power.',
      'x² + 3x² = 4x² (the power stays the same).   4y − y = 3y (y means 1y).',
      'Plain numbers are like terms too: 5 + 7 = 12.',
    ],
    visual: () => tiles([{ n: 1, kind: 'x^2' }, { n: 3, kind: 'x^2' }]),
  },
  templates: [
    {
      id: 'M2b1',
      gen(r) {
        let a, b;
        do { a = r.int(1, 9); b = r.int(1, 9) * r.sign(); } while (a + b === 0);
        const shown = sum([a, 'x^2'], [b, 'x^2']);
        const ans = term(a + b, 'x^2');
        return {
          prompt: `Simplify ${ex(shown)}`,
          steps: [expr(ans, [
            W(`${a + b}x^4`, 'combine_power', 'Same kind adds together, and the power stays the same: x² stays x².'),
            W(`${a + b}x`, 'combine_power', 'Keep the power: these are x² boxes.'),
          ], { vars: ['x'] })],
          hints: [
            H('Each x² is one big square.', tilesFor(shown)),
            H('How many x² squares in total?'),
            H('Add the numbers in front. The x² stays as it is.'),
          ],
          solution: [`${a} ${b < 0 ? '−' : '+'} ${Math.abs(b)} = ${m(a + b)}`, `Answer: ${ans.replace('-', '−').replace('^2', '²')}`],
        };
      },
    },
    {
      id: 'M2b2',
      gen(r) {
        const v = r.pick(['y', 'x', 'n']);
        const a = r.int(3, 9);
        const plus = r.chance(0.4);
        const shown = plus ? `${a}${v} + ${v}` : `${a}${v} - ${v}`;
        const tot = plus ? a + 1 : a - 1;
        return {
          prompt: `Simplify ${ex(shown)}`,
          steps: [expr(term(tot, v), [
            W(`${a}${v}`, 'implicit_one', `${v} by itself means 1${v}.`),
            W(`${tot}`, 'combine_drop_var', `Keep the ${v} in your answer.`),
            W(`${plus ? a - 1 : a + 1}${v}`, 'combine_sign', 'Check the sign.'),
          ], { vars: [v] })],
          hints: [
            H(`A ${v} on its own is one ${v}-box.`),
            H(`So this is ${a}${v} ${plus ? '+' : '−'} 1${v}.`),
            H('Now add or take away the numbers in front.'),
          ],
          solution: [`${v} = 1${v}`, `${a} ${plus ? '+' : '−'} 1 = ${tot}`, `Answer: ${tot}${v}`],
        };
      },
    },
    {
      id: 'M2b3',
      gen(r) {
        const a = r.int(2, 9), c = r.int(1, 9), d = r.int(1, 9);
        const shown = `${a}x + ${c} + ${d}`;
        return {
          prompt: `Simplify ${ex(shown)}`,
          steps: [expr(`${a}x + ${c + d}`, [
            W(`${a + c + d}x`, 'combine_unlike', `${c} and ${d} are plain numbers, and ${a}x is x's. Plain numbers and x's can't be added together.`),
            W(`${a + c}x + ${d}`, 'combine_unlike', `${c} is a plain number, not x's. Only the plain numbers combine with each other.`),
          ], { vars: ['x'] })],
          hints: [
            H('Find the terms of the same kind.', tilesFor(shown)),
            H('The plain numbers go together. The x term stays separate.'),
            H(`${c} + ${d} = ?`),
          ],
          solution: [`${c} + ${d} = ${c + d}`, `Answer: ${a}x + ${c + d}`],
        };
      },
    },
  ],
};

// Can it combine? yes/no, and if yes, simplify.
function combineCase(r) {
  const a = r.int(2, 9), b = r.int(2, 9), c = r.int(1, 9);
  const fam = r.int(0, 7);
  switch (fam) {
    case 0: return { shown: `${a}x + ${b}y`, yes: false, why: `x and y are different kinds, like apples and bananas. ${a}x + ${b}y stays as it is.`, wrong: `${a + b}xy` };
    case 1: return { shown: `${a}x + ${c}`, yes: false, why: `${a}x is x's and ${c} is a plain number. Different kinds, so ${a}x + ${c} stays as it is.`, wrong: `${a + c}x` };
    case 2: return { shown: `${term(a, 'x')} + ${term(b, 'x^2')}`, yes: false, why: 'x and x² are different kinds (different powers), so it stays as it is.', wrong: `${a + b}x^2` };
    case 3: return { shown: `${a}y + ${c}`, yes: false, why: `${a}y is y's and ${c} is a plain number, so it stays as it is.`, wrong: `${a + c}y` };
    case 4: return { shown: `${a}x + ${b}y + ${c}x`, yes: true, answer: `${a + c}x + ${b}y`, wrongs: [W(`${a + b + c}xy`, 'combine_unlike', "Only the x's join together. The y's stay separate: apples and bananas."), W(`${a + b + c}x`, 'combine_unlike', 'The y term is a different kind. It stays separate.')] };
    case 5: return { shown: `${a}x + ${c} + ${b}x`, yes: true, answer: `${a + b}x + ${c}`, wrongs: [W(`${a + b + c}x`, 'combine_unlike', `${c} is a plain number. It can't join the x's.`)] };
    case 6: return { shown: `${a}x^2 + ${b}x + ${c}x^2`, yes: true, answer: `${a + c}x^2 + ${b}x`, wrongs: [W(`${a + b + c}x^2`, 'combine_unlike', 'x and x² are different kinds. Only the x² terms join together.'), W(`${a + b + c}x^3`, 'combine_unlike', 'Only the x² terms join together, and the power stays x².')] };
    default: return { shown: `${a}y + ${c} - ${b}y`, yes: true, answer: sum([a - b, 'y'], [c, '']), wrongs: [W(sum([a - b + c, 'y']), 'combine_unlike', `${c} is a plain number. It can't join the y's.`)] };
  }
}

const M2c = {
  id: 'M2c', title: 'Can it combine?',
  lesson: {
    lines: [
      'You can only add things of the same kind, like apples and apples.',
      '3x + 2x = 5x ✓   but 3x + 2y stays 3x + 2y (apples and bananas).',
      '3x + 4 stays 3x + 4.   x + x² stays x + x².',
    ],
    visual: () => sideBySide('Can combine', tiles([{ n: 3, kind: 'x' }, { n: 2, kind: 'x' }]), "Can't combine", tiles([{ n: 3, kind: 'x' }, { n: 2, kind: 'y' }])),
  },
  templates: [
    {
      id: 'M2c1',
      gen(r) {
        const c = combineCase(r);
        const step1 = choice(['Yes', 'No'], c.yes ? 'Yes' : 'No', [
          c.yes
            ? W('No', 'combine_miss', 'Look again: are there two terms with the same letter and the same power?')
            : W('Yes', 'combine_unlike', c.why),
        ], { label: 'Can any terms be combined?', successMsg: c.yes ? 'Yes! Now simplify it.' : c.why });
        const steps = [step1];
        if (c.yes) steps.push(expr(c.answer, c.wrongs, { label: 'Simplify it.', vars: [...new Set(c.shown.match(/[a-z]/g))] }));
        return {
          prompt: `Look at ${ex(c.shown)}`,
          steps,
          hints: [
            H('Here it is with boxes. Same colour and shape = same kind.', tilesFor(c.shown)),
            H('Like terms: same letter and same power. Plain numbers only join plain numbers.'),
            H('Group the same kinds together, then add the numbers in front.'),
          ],
          solution: c.yes ? [`Same kinds join: ${ex(c.shown)} = ${ex(c.answer)}`] : [c.why],
        };
      },
    },
  ],
};

const M2d = {
  id: 'M2d', title: 'Multiply or add?',
  lesson: {
    lines: [
      'Adding: x + x = 2x.   2x + 3x = 5x.',
      'Multiplying: x · x = x².   2x · 3x = 6x² (2 × 3 = 6, x · x = x²).',
      '2x · 3y = 6xy. But 2x + 3y cannot combine.',
    ],
  },
  templates: [
    {
      id: 'M2d1',
      gen(r) {
        let a, b;
        do { a = r.int(2, 6); b = r.int(2, 6); } while (a * b === a + b);
        const kind = r.int(0, 4);
        let shown, right, wrongs;
        if (kind === 0) { shown = 'x * x'; right = 'x^2'; wrongs = [W('2x', 'mult_vs_add', 'x + x = 2x. But x times x = x².')]; }
        else if (kind === 1) { shown = 'x + x'; right = '2x'; wrongs = [W('x^2', 'add_as_square', 'x + x is two x\'s: 2x. x² is x times x.')]; }
        else if (kind === 2) { shown = `${a}x * ${b}x`; right = `${a * b}x^2`; wrongs = [W(`${a * b}x`, 'mult_power', 'x times x is x², so the answer has x².'), W(`${a + b}x^2`, 'mult_coef_add', `Multiply the numbers too: ${a} × ${b}.`)]; }
        else if (kind === 3) { shown = `${a}x + ${b}x`; right = `${a + b}x`; wrongs = [W(`${a * b}x^2`, 'add_as_mult', 'That is multiplying. Adding x\'s gives more x\'s.'), W(`${a + b}x^2`, 'combine_power', 'Adding x\'s gives more x\'s, not x².')]; }
        else { shown = `${a}x * ${b}y`; right = `${a * b}xy`; wrongs = [W(`${a + b}xy`, 'mult_coef_add', `Multiply the numbers: ${a} × ${b}.`), W(`${a + b}x + y`, 'mult_vs_add', 'This is a multiplication, so everything multiplies together.')]; }
        const choices = r.shuffle([right, ...wrongs.map((w) => w.v)]);
        return {
          prompt: `Which is right? ${ex(shown)} = …`,
          steps: [choice(choices, right, wrongs, { math: true })],
          hints: [
            H(shown.includes('*') ? 'Is this adding or multiplying? Look at the sign.' : 'This is adding. Count the boxes.'),
            H(shown.includes('*') ? 'Multiplying: multiply the numbers, and the letters join together (x · x = x²).' : 'Adding the same kind: add the numbers in front, keep the letter.'),
            H('Try x = 2 in the question and in each choice. Which matches?'),
          ],
          solution: [`${ex(shown)} = ${ex(right)}`],
        };
      },
    },
    {
      id: 'M2d2',
      gen(r) {
        let a, b;
        do { a = r.int(2, 7); b = r.int(2, 7); } while (a * b === a + b);
        const kind = r.int(0, 2);
        let shown, ans, wrongs, vars = ['x'];
        if (kind === 0) {
          shown = `${a}x * ${b}x`; ans = `${a * b}x^2`;
          wrongs = [W(`${a * b}x`, 'mult_power', 'x times x is x², so the answer has x².'), W(`${a + b}x^2`, 'mult_coef_add', `Multiply the numbers too: ${a} × ${b} = ${a * b}.`), W(`${a + b}x`, 'mult_as_add', 'This is multiplying, not adding.')];
        } else if (kind === 1) {
          shown = `${a}x * ${b}y`; ans = `${a * b}xy`; vars = ['x', 'y'];
          wrongs = [W(`${a + b}xy`, 'mult_coef_add', `Multiply the numbers: ${a} × ${b} = ${a * b}.`)];
        } else {
          shown = `${a} * ${b}x`; ans = `${a * b}x`;
          wrongs = [W(`${a + b}x`, 'mult_coef_add', `Multiply: ${a} × ${b} = ${a * b}.`), W(`${a * b}x^2`, 'mult_power', `Only one x here, so the answer has just x.`)];
        }
        return {
          prompt: `Simplify ${ex(shown)}`,
          steps: [expr(ans, wrongs, { vars })],
          hints: [
            H('Multiply the numbers together.'),
            H('Then multiply the letters: x · x = x², x · y = xy.'),
            H(`Numbers: ${a} × ${b} = ?`),
          ],
          solution: [`Numbers: ${a} × ${b} = ${a * b}`, `Answer: ${ex(ans)}`],
        };
      },
    },
    {
      id: 'M2d3',
      gen(r) {
        let a, b;
        do { a = r.int(2, 7); b = r.int(2, 7); } while (a * b === a + b);
        const mult = r.chance(0.5);
        const shown = mult ? `${a}x * ${b}x` : `${a}x + ${b}x`;
        const ans = mult ? `${a * b}x^2` : `${a + b}x`;
        const wrongs = mult
          ? [W(`${a + b}x`, 'mult_as_add', 'This is ×, not +. Multiply.'), W(`${a * b}x`, 'mult_power', 'x times x = x².'), W(`${a + b}x^2`, 'mult_coef_add', `Multiply the numbers: ${a} × ${b}.`)]
          : [W(`${a * b}x^2`, 'add_as_mult', 'This is +, not ×. Count the x\'s.'), W(`${a + b}x^2`, 'combine_power', 'Adding x\'s gives more x\'s, not x².')];
        return {
          prompt: `Simplify ${ex(shown)}`,
          steps: [expr(ans, wrongs, { vars: ['x'] })],
          hints: [
            H('First: is it + or ×?'),
            H(mult ? 'Multiplying: multiply the numbers, and x · x = x².' : 'Adding: count the x\'s.'),
            H(mult ? `${a} × ${b} = ?` : `${a} + ${b} = ?`),
          ],
          solution: [`Answer: ${ex(ans)}`],
        };
      },
    },
  ],
};

const M2e = {
  id: 'M2e', title: 'Brackets with + and −',
  lesson: {
    lines: [
      'Adding a bracket: just take the brackets off. (3x + 5) + (2x − 1) = 5x + 4.',
      'Subtracting a bracket: take away everything inside, so every sign flips.',
      '(4x + 2) − (x + 3) = 4x + 2 − x − 3 = 3x − 1.',
    ],
  },
  templates: [
    {
      id: 'M2e1',
      gen(r) {
        const a = r.int(1, 9), c = r.int(1, 9), b = r.nz(-9, 9), d = r.nz(-9, 9);
        if (b + d === 0) return this.gen(r);
        const A = sum([a, 'x'], [b, '']), B = sum([c, 'x'], [d, '']);
        const ans = sum([a + c, 'x'], [b + d, '']);
        return {
          prompt: `Simplify ${ex(`(${A}) + (${B})`)}`,
          steps: [expr(ans, [W(sum([a + c + b + d, 'x']), 'combine_unlike', "Plain numbers can't join the x's. Keep them separate.")], { vars: ['x'] })],
          hints: [
            H(`Adding a bracket: just take the brackets off. ${ex(`${A} + ${B}`)}`),
            H("Group the x's, then the plain numbers."),
            H(`x's: ${a} + ${c}. Numbers: ${m(b)} + ${p(d)}.`),
          ],
          solution: [ex(`${A} + ${B}`), `= ${ex(ans)}`],
        };
      },
    },
    {
      id: 'M2e2',
      gen(r) {
        const a = r.int(2, 9), c = r.int(1, 9), b = r.nz(-9, 9), d = r.nz(-9, 9);
        if (a === c || b === d) return this.gen(r);
        const A = sum([a, 'x'], [b, '']), B = sum([c, 'x'], [d, '']);
        const ans = sum([a - c, 'x'], [b - d, '']);
        return {
          prompt: `Simplify ${ex(`(${A}) - (${B})`)}`,
          steps: [expr(ans, [
            W(sum([a - c, 'x'], [b + d, '']), 'bracket_sign', `Take away the whole bracket: −(${B.replace(/-/g, '−')}) = ${sum([-c, 'x'], [-d, '']).replace(/-/g, '−')}. Flip every sign inside.`),
            W(sum([a + c, 'x'], [b - d, '']), 'bracket_sign', 'The x term inside the bracket is taken away too.'),
          ], { vars: ['x'] })],
          hints: [
            H('Subtracting a bracket flips every sign inside it.'),
            H(`So −(${ex(B)}) becomes ${ex(sum([-c, 'x'], [-d, '']))}.`),
            H("Now group the x's, then the plain numbers."),
          ],
          solution: [ex(`${A} ${sum([-c, 'x'], [-d, '']).startsWith('-') ? '' : '+ '}${sum([-c, 'x'], [-d, ''])}`), `= ${ex(ans)}`],
        };
      },
    },
  ],
};

const M2f = {
  id: 'M2f', title: 'Expanding brackets',
  lesson: {
    lines: [
      'The number outside multiplies every term inside.',
      '3(x + 2) = 3x + 6.   Not 3x + 2!',
      'Picture a rectangle 3 tall: one part x wide, one part 2 wide.',
    ],
    visual: () => areaModel('3', [{ label: 'x', w: 150 }, { label: '2', w: 80 }], ['3x', '6']),
  },
  templates: [
    {
      id: 'M2f1',
      gen(r) {
        const k = r.int(2, 9), a = r.chance(0.6) ? 1 : r.int(2, 5), b = r.nz(-9, 9);
        const inner = sum([a, 'x'], [b, '']);
        const ans = sum([k * a, 'x'], [k * b, '']);
        return {
          prompt: `Expand ${ex(`${k}(${inner})`)}`,
          steps: [expr(ans, [
            W(sum([k * a, 'x'], [b, '']), 'dist_first', `The ${k} multiplies both terms: ${k} × ${term(a, 'x')} and ${k} × ${p(b)}.`),
            W(sum([a, 'x'], [k * b, '']), 'dist_first', `The ${k} multiplies the x term too.`),
          ], { vars: ['x'] })],
          hints: [
            H(`Picture a rectangle ${k} tall.`, areaModel(String(k), [{ label: term(a, 'x'), w: 150 }, { label: m(b), w: 80 }], ['?', '?'])),
            H(`Multiply ${k} by the first term, then ${k} by the second term.`),
            H(`${k} × ${p(b)} = ?`),
          ],
          solution: [`${k} × ${term(a, 'x')} = ${term(k * a, 'x')}`, `${k} × ${p(b)} = ${m(k * b)}`, `Answer: ${ex(ans)}`],
        };
      },
    },
    {
      id: 'M2f2',
      gen(r) {
        const k = r.int(2, 6), b = r.int(1, 9), c = r.int(1, 9);
        const ans = sum([k + c, 'x'], [k * b, '']);
        return {
          prompt: `Expand and simplify ${ex(`${k}(x + ${b}) + ${c}x`)}`,
          steps: [expr(ans, [
            W(sum([k + c, 'x'], [b, '']), 'dist_first', `The ${k} multiplies both terms in the bracket: ${k} × ${b} = ${k * b}.`),
            W(sum([k + c + k * b, 'x']), 'combine_unlike', "The plain number can't join the x's."),
          ], { vars: ['x'] })],
          hints: [
            H(`First expand: ${k}(x + ${b}) = ?`),
            H(`You should have ${k}x + ${k * b} + ${c}x. Now combine like terms.`),
            H(`x's: ${k} + ${c}.`),
          ],
          solution: [`${k}(x + ${b}) = ${k}x + ${k * b}`, `${k}x + ${k * b} + ${c}x = ${ex(ans)}`],
        };
      },
    },
    {
      id: 'M2f3',
      gen(r) {
        const k = r.int(2, 6), b = r.nz(-9, 9);
        const ans = sum([-k, 'x'], [-k * b, '']);
        return {
          prompt: `Expand ${ex(`-${k}(x ${b < 0 ? '-' : '+'} ${Math.abs(b)})`)}`,
          steps: [expr(ans, [
            W(sum([-k, 'x'], [k * b, '']), 'dist_sign', `−${k} multiplies both terms, so both terms change sign: −${k} × ${p(b)} = ${m(-k * b)}.`),
            W(sum([-k, 'x'], [b, '']), 'dist_first', `−${k} multiplies both terms in the bracket.`),
          ], { vars: ['x'] })],
          hints: [
            H(`Multiply −${k} by x, then −${k} by ${p(b)}.`),
            H('Watch the signs: negative × negative = positive.'),
            H(`−${k} × ${p(b)} = ?`),
          ],
          solution: [`−${k} × x = −${k}x`, `−${k} × ${p(b)} = ${m(-k * b)}`, `Answer: ${ex(ans)}`],
        };
      },
    },
  ],
};

const EQ_FAMILIES = [
  (r) => { const k = r.int(2, 6), b = r.int(1, 9); return { A: `${k}(x + ${b})`, good: `${k}x + ${k * b}`, bad: `${k}x + ${b}` }; },
  (r) => { const a = r.int(2, 6), b = r.int(2, 6); return { A: `${a}x + ${b}x`, good: `${a + b}x`, bad: `${a + b}x^2` }; },
  () => ({ A: 'x + x', good: '2x', bad: 'x^2' }),
  (r) => { const a = r.int(3, 7), b = r.int(1, 6), c = r.int(1, 6); if (b === c) return { A: `(${a}x + ${b}) - (x + ${c + 1})`, good: sum([a - 1, 'x'], [b - c - 1, '']), bad: sum([a - 1, 'x'], [b + c + 1, '']) }; return { A: `(${a}x + ${b}) - (x + ${c})`, good: sum([a - 1, 'x'], [b - c, '']), bad: sum([a - 1, 'x'], [b + c, '']) }; },
  (r) => { const a = r.int(2, 5), b = r.int(2, 5); return { A: `${a}x * ${b}x`, good: `${a * b}x^2`, bad: `${a * b}x` }; },
];

const M2g = {
  id: 'M2g', title: 'Factoring and equal or not?',
  lesson: {
    lines: [
      'Factoring is expanding backwards: 6x + 9 = 3(2x + 3).',
      'Take out the biggest number that divides every term.',
      'Are two expressions equal? Test a number. If the answers differ, they are NOT equal.',
    ],
    visual: () => areaModel('3', [{ label: '2x', w: 150 }, { label: '3', w: 80 }], ['6x', '9']),
  },
  templates: [
    {
      id: 'M2g1',
      gen(r) {
        let k, a, b;
        const g = (x, y) => (y ? g(y, x % y) : x);
        do { k = r.int(2, 6); a = r.int(1, 5); b = r.int(1, 9); } while (g(a, b) !== 1);
        const given = `${term(k * a, 'x')} + ${k * b}`;
        const ans = `${k}(${term(a, 'x')} + ${b})`;
        return {
          prompt: `Factor ${ex(given)}`,
          steps: [expr(ans, [], { form: 'factored', vars: ['x'] })],
          hints: [
            H(`Which numbers divide both ${k * a} and ${k * b}?`),
            H('Take out the biggest one, and write it in front of a bracket.'),
            H(`Check by expanding: your answer should give back ${ex(given)}.`),
          ],
          solution: [`The biggest number that divides ${k * a} and ${k * b} is ${k}.`, `${ex(given)} = ${ex(ans)}`],
        };
      },
    },
    {
      id: 'M2g2',
      multiStep: true,
      gen(r) {
        const fam = r.pick(EQ_FAMILIES)(r);
        const equal = r.chance(0.5);
        const B = equal ? fam.good : fam.bad;
        const pa = polyOf(fam.A), pb = polyOf(B);
        let t = 2;
        if (!equal) t = [2, 3, 5, 4].find((v) => evalPoly(pa, { x: v }).n !== evalPoly(pb, { x: v }).n);
        const va = evalPoly(pa, { x: t }).n, vb = evalPoly(pb, { x: t }).n;
        const same = polyEq(pa, pb);
        return {
          prompt: `Is ${ex(fam.A)} equal to ${ex(B)} for every x? Test it with ${ex(`x = ${t}`)}.`,
          steps: [
            num(va, [], { label: `Put x = ${t} into ${ex(fam.A)}` }),
            num(vb, [], { label: `Put x = ${t} into ${ex(B)}` }),
            choice(['Equal', 'Not equal'], same ? 'Equal' : 'Not equal', [
              same ? W('Not equal', 'equiv_wrong', 'The test matched, and the algebra agrees: they are equal.')
                : W('Equal', 'equiv_wrong', `The test gave ${m(va)} and ${m(vb)}. Different answers mean they are not equal.`),
            ], { label: 'So are they equal?', successMsg: same ? `Yes. ${ex(fam.A)} = ${ex(fam.good)}.` : `Right. ${ex(fam.A)} is really ${ex(fam.good)}.` }),
          ],
          hints: [
            H(`Swap every x for ${t}. Use × where letters were next to numbers.`),
            H('Do brackets first, then × , then + and −.'),
            H('If one test gives different answers, they are not equal.'),
          ],
          solution: [`${ex(fam.A)} at x = ${t}: ${m(va)}`, `${ex(B)} at x = ${t}: ${m(vb)}`, same ? 'Same, and the algebra agrees: equal.' : 'Different → not equal.'],
        };
      },
    },
  ],
};

export default {
  id: 'M2', title: 'Planet Combinia', subtitle: 'Combining and equivalence', icon: '🍎',
  skills: [M2a, M2b, M2c, M2d, M2e, M2f, M2g],
};
