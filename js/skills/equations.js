import { m, ex, sum } from '../fmt.js';
import { balance } from '../visuals.js';
import { H, num, choice, W } from './util.js';

const eq = (answer, wrongs = [], extra = {}) => ({ kind: 'equation', answer, wrongs, vars: ['x'], ...extra });
const NAMES = [['Joe', 'Sam'], ['Ana', 'Ben'], ['Ravi', 'Kim'], ['Lucy', 'Omar'], ['Mia', 'Leo'], ['Nora', 'Theo']];

const M5a = {
  id: 'M5a', title: 'One-step equations',
  lesson: {
    lines: [
      'An equation is a balance: both sides weigh the same.',
      'Whatever you do to one side, do to the other side too.',
      'x + 5 = 12: take 5 off both sides, so x = 7.',
      '3x = 21: divide both sides by 3, so x = 7.',
    ],
    visual: () => balance('x + 5', '12'),
  },
  templates: [
    {
      id: 'M5a1',
      gen(r) {
        const kind = r.int(0, 3);
        const x = r.int(-9, 12), a = r.int(2, 9);
        let left, right, wrongs, h2;
        if (kind === 0) {
          left = `x + ${a}`; right = x + a;
          wrongs = [W(x + 2 * a, 'eq_inverse', `To undo + ${a}, take ${a} away from both sides.`)];
          h2 = `Take ${a} away from both sides.`;
        } else if (kind === 1) {
          left = `x - ${a}`; right = x - a;
          wrongs = [W(x - 2 * a, 'eq_inverse', `To undo − ${a}, add ${a} to both sides.`)];
          h2 = `Add ${a} to both sides.`;
        } else if (kind === 2) {
          left = `${a}x`; right = a * x;
          wrongs = [W(a * x - a, 'eq_inverse', `${a}x means ${a} times x. Undo it by dividing, not by subtracting.`), W(a * a * x, 'eq_inverse', `Undo × ${a} by dividing by ${a}.`)];
          h2 = `Divide both sides by ${a}.`;
        } else {
          left = `x/${a}`; right = x;
          const xx = a * x;
          wrongs = [W(x - a, 'eq_inverse', `x is divided by ${a}. Undo it by multiplying by ${a}.`)];
          return {
            prompt: `Solve: ${ex(`x ÷ ${a} = ${x}`)}`,
            visual: balance(`x ÷ ${a}`, m(x)),
            steps: [num(xx, wrongs, { label: 'x = ?' })],
            hints: [H('What is being done to x?'), H(`x is divided by ${a}. Multiply both sides by ${a}.`), H(`${m(x)} × ${a} = ?`)],
            solution: [`x ÷ ${a} = ${m(x)}`, `x = ${m(x)} × ${a} = ${m(xx)}`],
          };
        }
        return {
          prompt: `Solve: ${ex(`${left} = ${right}`)}`,
          visual: balance(left.replace('-', '−'), m(right)),
          steps: [num(x, wrongs, { label: 'x = ?' })],
          hints: [H('What is being done to x? Undo it.'), H(h2), H('Check: put your answer back in. Do both sides match?')],
          solution: [`${ex(`${left} = ${right}`)}`, h2, `x = ${m(x)}`],
        };
      },
    },
  ],
};

const M5b = {
  id: 'M5b', title: 'Two-step equations',
  lesson: {
    lines: [
      'Undo things in reverse order, like taking off shoes before socks.',
      '3x + 4 = 19. First take 4 off both sides: 3x = 15.',
      'Then divide both sides by 3: x = 5.',
    ],
    visual: () => balance('3x + 4', '19'),
  },
  templates: [
    {
      id: 'M5b1',
      multiStep: true,
      gen(r) {
        const x = r.int(-6, 10), a = r.int(2, 7), b = r.nz(-15, 15);
        const c = a * x + b;
        const left = sum([a, 'x'], [b, '']);
        const undo = b > 0 ? `Take ${b} away from both sides.` : `Add ${-b} to both sides.`;
        return {
          prompt: `Solve: ${ex(`${left} = ${c}`)}`,
          visual: balance(left.replace(/-/g, '−'), m(c)),
          steps: [
            num(c - b, [W(c + b, 'eq_undo_sign', b > 0 ? `To undo + ${b}, take ${b} away.` : `To undo − ${-b}, add ${-b}.`)], { label: `First get ${a}x alone. ${a}x = ?` }),
            num(x, [W((c - b) * a, 'eq_inverse', `${a}x means ${a} times x. Undo it by dividing by ${a}.`)], { label: 'Now x = ?' }),
          ],
          hints: [H(undo), H(`That leaves ${a}x = ${m(c - b)}.`), H(`Divide both sides by ${a}.`)],
          solution: [`${ex(`${left} = ${c}`)}`, `${a}x = ${m(c - b)}`, `x = ${m(c - b)} ÷ ${a} = ${m(x)}`],
        };
      },
    },
  ],
};

const M5c = {
  id: 'M5c', title: 'Letters on both sides',
  lesson: {
    lines: [
      'Get all the x terms on one side first.',
      '5x + 3 = 2x + 15. Take 2x off both sides: 3x + 3 = 15.',
      'Now it is a two-step equation: 3x = 12, so x = 4.',
    ],
    visual: () => balance('5x + 3', '2x + 15'),
  },
  templates: [
    {
      id: 'M5c1',
      multiStep: true,
      gen(r) {
        const x = r.int(-5, 9), c = r.int(1, 5), a = c + r.int(1, 4), b = r.int(-10, 10);
        const d = (a - c) * x + b;
        const left = sum([a, 'x'], [b, '']), right = sum([c, 'x'], [d, '']);
        const k = a - c;
        return {
          prompt: `Solve: ${ex(`${left} = ${right}`)}`,
          visual: balance(left.replace(/-/g, '−'), right.replace(/-/g, '−')),
          steps: [
            num(k, [W(a + c, 'eq_both_sides', `Take ${c}x away from both sides: ${a}x − ${c}x.`)], { label: `Take ${c}x off both sides. How many x are left on the left?` }),
            num(x, [...((d - b) % (a + c) === 0 ? [W((d - b) / (a + c), 'eq_both_sides', `Taking ${c}x off leaves ${k}x, not ${a + c}x.`)] : [])], { label: 'Now solve: x = ?' }),
          ],
          hints: [H(`Take ${c}x away from both sides.`), H(`That gives ${ex(`${sum([k, 'x'], [b, ''])} = ${d}`)}.`), H('Now undo the number, then divide.')],
          solution: [`${ex(`${sum([k, 'x'], [b, ''])} = ${d}`)}`, `${k}x = ${m(d - b)}`, `x = ${m(x)}`],
        };
      },
    },
  ],
};

const M5d = {
  id: 'M5d', title: 'Equations with brackets',
  lesson: {
    lines: [
      '4(x + 3) = 28. The bracket is multiplied by 4.',
      'Divide both sides by 4 first: x + 3 = 7.',
      'Then x = 4. (Or expand: 4x + 12 = 28.)',
    ],
    visual: () => balance('4(x + 3)', '28'),
  },
  templates: [
    {
      id: 'M5d1',
      multiStep: true,
      gen(r) {
        const x = r.int(-5, 10), a = r.int(2, 6), b = r.nz(-8, 8);
        const c = a * (x + b);
        const inner = sum([1, 'x'], [b, '']);
        return {
          prompt: `Solve: ${ex(`${a}(${inner}) = ${c}`)}`,
          visual: balance(`${a}(${inner.replace('-', '−')})`, m(c)),
          steps: [
            num(x + b, [W(c - a, 'eq_inverse', `The bracket is multiplied by ${a}. Divide by ${a}.`)], { label: `Divide both sides by ${a}. ${ex(inner)} = ?` }),
            num(x, [...((c - b) % a === 0 ? [W((c - b) / a, 'dist_first', `The ${a} multiplies the whole bracket, the ${Math.abs(b)} as well.`)] : [])], { label: 'Now x = ?' }),
          ],
          hints: [H(`Divide both sides by ${a}.`), H(`${ex(inner)} = ${m(x + b)}.`), H(b > 0 ? `Take ${b} away.` : `Add ${-b}.`)],
          solution: [`${ex(`${inner} = ${x + b}`)}`, `x = ${m(x)}`],
        };
      },
    },
  ],
};

const M5e = {
  id: 'M5e', title: 'Word problems, step by step',
  lesson: {
    lines: [
      'Step 1: What is the question asking for? Read the last sentence.',
      'Step 2: Let x be one unknown. Write the other one using x.',
      'Step 3: Write an equation, then solve it.',
      'Step 4: Answer the question that was asked. x may not be the answer!',
    ],
  },
  templates: [
    {
      id: 'M5e1',
      multiStep: true,
      gen(r) {
        const [A, B] = r.shuffle(r.pick(NAMES));
        const kind = r.int(0, 2);
        const item = r.pick(['marbles', 'stickers', 'cards', 'shells']);
        let s, k, total, ansA, story, eqAns, eqWrongs, aExpr;
        if (kind === 0) {
          s = r.int(4, 30); k = r.int(2, 12); ansA = s + k; total = s + ansA;
          story = `${A} has ${k} more ${item} than ${B}. Together they have ${total}.`;
          eqAns = `x + (x + ${k}) = ${total}`; aExpr = `x + ${k}`;
          eqWrongs = [W(`x + ${k} = ${total}`, 'eq_missing_part', `Together means ${B}'s x plus ${A}'s x + ${k}.`), W(`x + (x - ${k}) = ${total}`, 'eq_more_less', `${A} has more, so ${A} has x + ${k}.`)];
        } else if (kind === 1) {
          s = r.int(3, 30); k = r.int(2, 4); ansA = k * s; total = s + ansA;
          const times = k === 2 ? 'twice as many' : k === 3 ? 'three times as many' : 'four times as many';
          story = `${A} has ${times} ${item} as ${B}. Together they have ${total}.`;
          eqAns = `x + ${k}x = ${total}`; aExpr = `${k}x`;
          eqWrongs = [W(`x + (x + ${k}) = ${total}`, 'eq_times_plus', `"${times}" means ${k} times, so ${A} has ${k}x.`), W(`${k}x = ${total}`, 'eq_missing_part', `Together means ${B}'s x plus ${A}'s ${k}x.`)];
        } else {
          k = r.int(2, 9); s = k + r.int(3, 25); ansA = s - k; total = s + ansA;
          story = `${A} has ${k} fewer ${item} than ${B}. Together they have ${total}.`;
          eqAns = `x + (x - ${k}) = ${total}`; aExpr = `x - ${k}`;
          eqWrongs = [W(`x + (x + ${k}) = ${total}`, 'eq_more_less', `Fewer means ${A} has x − ${k}.`), W(`x - ${k} = ${total}`, 'eq_missing_part', `Together means ${B}'s x plus ${A}'s x − ${k}.`)];
        }
        const qA = `How many ${A} has`, qB = `How many ${B} has`, qT = 'How many they have together';
        return {
          prompt: `${story} How many ${item} does <b>${A}</b> have?`,
          steps: [
            choice(r.shuffle([qA, qB, qT]), qA, [W(qB, 'question_asked', `Read the last sentence again: it asks about ${A}.`), W(qT, 'question_asked', `We already know the total. The question asks about ${A}.`)], { label: 'What is the question asking for?' }),
            eq(eqAns, eqWrongs, { label: `Let x be how many ${B} has. Then ${A} has ${ex(aExpr)}. Write an equation.` }),
            num(s, [], { label: `Solve it. x = ?` }),
            num(ansA, [W(s, 'answer_wrong_quantity', `That is x, which is ${B}'s number. The question asks about ${A}: ${aExpr.replace('-', '−')}.`), W(total, 'answer_wrong_quantity', `That is the total for both. The question asks about ${A} only.`)], { label: `Answer the question: how many does ${A} have?`, successMsg: `${A} has ${ansA} and ${B} has ${s}. Check: ${ansA} + ${s} = ${total}.` }),
          ],
          hints: [
            H(`The question asks about ${A}. Let x be ${B}'s number.`),
            H(`${A} has ${aExpr.replace('-', '−')}. Together: x + ${A}'s amount = ${total}.`),
            H(`The equation is ${ex(eqAns)}. Collect the x's, then solve.`),
          ],
          solution: [`Asking for: ${A}'s ${item}`, `x = ${B}'s ${item}`, ex(eqAns), `x = ${s}`, `${A}: ${ex(aExpr.replace('x', String(s)))} = ${ansA}`],
        };
      },
    },
    {
      id: 'M5e2',
      multiStep: true,
      gen(r) {
        const n = r.int(3, 40), S = 3 * n + 3;
        return {
          prompt: `Three whole numbers in a row (like 7, 8, 9) add up to ${S}. What is the <b>largest</b> one?`,
          steps: [
            eq(`x + (x + 1) + (x + 2) = ${S}`, [W(`3x = ${S}`, 'eq_missing_part', 'The numbers are x, x + 1 and x + 2. Add all three.'), W(`x + x + x = ${S}`, 'eq_missing_part', 'They are not all the same: x, x + 1, x + 2.')], { label: 'Let x be the smallest. Write an equation.' }),
            num(n, [W(n + 1, 'answer_wrong_quantity', 'That is the middle number. x is the smallest.')], { label: 'Solve it. x = ?' }),
            num(n + 2, [W(n, 'answer_wrong_quantity', 'That is the smallest. The question asks for the largest: x + 2.'), W(n + 1, 'answer_wrong_quantity', 'That is the middle one. The largest is x + 2.')], { label: 'Answer the question: the largest number is?' }),
          ],
          hints: [H('The numbers are x, x + 1 and x + 2.'), H(`So 3x + 3 = ${S}.`), H('The question wants the largest one, x + 2.')],
          solution: [ex(`x + (x + 1) + (x + 2) = ${S}`), `3x + 3 = ${S}, so x = ${n}`, `Numbers: ${n}, ${n + 1}, ${n + 2}. Largest: ${n + 2}`],
        };
      },
    },
  ],
};

export default {
  id: 'M5', title: 'Planet Balancia', subtitle: 'Equations and word problems',
  skills: [M5a, M5b, M5c, M5d, M5e],
};
