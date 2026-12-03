import { m, p, ex } from '../fmt.js';
import { numberLine, multPattern } from '../visuals.js';
import { H, num, choice, W, abs } from './util.js';

const lineAround = (vals, pts = []) => {
  const lo = Math.min(...vals, 0), hi = Math.max(...vals, 0);
  return numberLine({ min: Math.min(lo - 1, -2), max: Math.max(hi + 1, 2), points: pts });
};

const N1 = {
  id: 'N1', title: 'Comparing numbers',
  lesson: {
    lines: [
      'Numbers get bigger as you move right on the number line.',
      '−2 is bigger than −5, because −2 is further right.',
      'Any negative number is smaller than 0 and smaller than every positive number.',
    ],
    visual: () => numberLine({ min: -6, max: 6, points: [{ v: -5, label: '−5', color: '#f08a24' }, { v: -2, label: '−2' }] }),
  },
  templates: [
    {
      id: 'N1a',
      gen(r) {
        let a, b;
        do { a = r.int(-12, 12); b = r.int(-12, 12); } while (a === b || (a >= 0 && b >= 0));
        const big = Math.max(a, b), small = Math.min(a, b);
        const both = big < 0;
        const msg = both
          ? `${m(small)} looks bigger because ${-small} is bigger than ${-big}. But ${m(small)} is further left, so it is smaller.`
          : 'Any negative number is smaller than 0 and every positive number.';
        return {
          prompt: `Which number is bigger: ${ex(m(a))} or ${ex(m(b))}?`,
          steps: [choice([m(a), m(b)], m(big), [W(m(small), both ? 'neg_compare' : 'neg_compare_mixed', msg)])],
          hints: [
            H('Picture the number line. Bigger numbers are further to the right.'),
            H('Think about money: owing $7 is worse than owing $3. So −7 is smaller than −3.'),
            H('Here are both numbers. Which one is further right?', lineAround([a, b], [{ v: a, label: m(a) }, { v: b, label: m(b), color: '#f08a24' }])),
          ],
          solution: [`${m(big)} is further right on the number line, so ${m(big)} is bigger.`],
        };
      },
    },
    {
      id: 'N1b',
      gen(r) {
        let v;
        do { v = [r.int(-15, 10), r.int(-15, 10), r.int(-15, 10)]; } while (new Set(v).size < 3 || v.filter((x) => x < 0).length < 2);
        const smallest = Math.min(...v);
        const closest = v.filter((x) => x < 0).sort((x, y) => y - x)[0];
        const wrongs = [];
        if (closest !== smallest) wrongs.push(W(m(closest), 'neg_compare', `${m(closest)} is the negative closest to 0. The smallest number is the one furthest left.`));
        return {
          prompt: 'Which number is the <b>smallest</b>?',
          steps: [choice(v.map(m), m(smallest), wrongs)],
          hints: [
            H('Smallest means furthest to the left on the number line.'),
            H('Among negative numbers, the one furthest from 0 is the smallest.'),
            H('Here they are on the line.', lineAround(v, v.map((x, i) => ({ v: x, label: m(x), color: ['#2f6fe4', '#f08a24', '#16a37f'][i] })))),
          ],
          solution: [`${m(smallest)} is furthest left, so it is the smallest.`],
        };
      },
    },
  ],
};

function addHints(a, b) {
  return [
    H(`Start at ${m(a)} on the number line.`, lineAround([a, a + b], [{ v: a, label: 'start' }])),
    H(b > 0 ? `Adding ${b} means moving ${b} steps to the right.` : `Adding ${m(b)} means moving ${-b} steps to the left.`),
    H(`Think of money. ${a < 0 ? `You owe $${-a}` : `You have $${a}`}, then you ${b < 0 ? `borrow $${-b} more` : `get $${b}`}. Where do you end up?`),
  ];
}
function addWrongs(a, b) {
  const ans = a + b;
  const out = [];
  if (a < 0 && b < 0) {
    out.push(W(-ans, 'neg_add_sign', 'Adding a negative moves you left, so the answer gets more negative.'));
    out.push(W(a - b, 'neg_add_sub', `You took away. Adding ${m(b)} means moving ${-b} more steps to the left.`));
    out.push(W(-(a - b), 'neg_add_sub', `You took away. Adding ${m(b)} means moving ${-b} more steps to the left.`));
  } else {
    const bigger = abs(a) > abs(b) ? Math.sign(a) : Math.sign(b);
    out.push(W(bigger * (abs(a) + abs(b)), 'neg_add_total', 'A positive and a negative pull in opposite directions. Find the difference, not the total.'));
    out.push(W(-bigger * (abs(a) + abs(b)), 'neg_add_total', 'A positive and a negative pull in opposite directions. Find the difference, not the total.'));
    out.push(W(-ans, 'neg_add_sign', 'The size is right. Which number is stronger, the positive or the negative? The answer takes its sign.'));
  }
  return out;
}

const N2 = {
  id: 'N2', title: 'Adding negatives',
  lesson: {
    lines: [
      'Adding a positive number: move right.',
      'Adding a negative number: move left.',
      'Example: −2 + 5. Start at −2, move 5 right, land on 3.',
    ],
    visual: () => numberLine({ min: -5, max: 5, points: [{ v: -2, label: 'start' }, { v: 3, label: '3', color: '#16a37f' }], jump: { from: -2, to: 3, label: '+5' } }),
  },
  templates: [
    {
      id: 'N2a',
      gen(r) {
        const form = r.int(0, 2);
        let a, b;
        if (form === 0) { a = -r.int(1, 12); b = r.int(1, 12); }
        else if (form === 1) { a = r.int(1, 12); b = -r.int(1, 12); }
        else { a = -r.int(1, 12); b = -r.int(1, 12); }
        const ans = a + b;
        return {
          prompt: `Work out ${ex(`${m(a)} + ${p(b)}`)}`,
          steps: [num(ans, addWrongs(a, b))],
          hints: addHints(a, b),
          solution: [`Start at ${m(a)}.`, `Move ${abs(b)} ${b > 0 ? 'right' : 'left'}.`, `You land on ${m(ans)}.`],
        };
      },
    },
    {
      id: 'N2b',
      gen(r) {
        const t = -r.int(1, 15);
        const warmer = r.chance(0.6);
        const d = r.int(2, 20);
        const b = warmer ? d : -d;
        const ans = t + b;
        return {
          prompt: `In the morning it is ${m(t)}°C. By noon it is ${d} degrees ${warmer ? 'warmer' : 'colder'}. What is the temperature at noon?`,
          steps: [num(ans, addWrongs(t, b), { unit: '°C' })],
          hints: [
            H(`Start at ${m(t)} on a thermometer.`, lineAround([t, ans], [{ v: t, label: 'start' }])),
            H(warmer ? `Warmer means go up (right) ${d}.` : `Colder means go down (left) ${d}.`),
            H(`So work out ${m(t)} + ${p(b)}.`),
          ],
          solution: [`${m(t)} + ${p(b)} = ${m(ans)}`, `It is ${m(ans)}°C at noon.`],
        };
      },
    },
  ],
};

const N3 = {
  id: 'N3', title: 'Subtracting negatives',
  lesson: {
    lines: [
      'Subtracting a positive: move left. 3 − 8: start at 3, go 8 left, land on −5.',
      'Subtracting a negative is the same as adding: 5 − (−3) = 5 + 3 = 8.',
      'Taking away a debt of $3 is like getting $3.',
    ],
    visual: () => numberLine({ min: -6, max: 4, points: [{ v: 3, label: 'start' }, { v: -5, label: '−5', color: '#16a37f' }], jump: { from: 3, to: -5, label: '−8' } }),
  },
  templates: [
    {
      id: 'N3a',
      gen(r) {
        let a, b;
        do { a = r.int(-10, 10); b = r.int(1, 12); } while (a - b >= 0);
        const ans = a - b;
        const wrongs = [W(b - a, 'neg_sub_order', `Order matters. Start at ${m(a)} and go ${b} to the left.`)];
        if (a < 0) wrongs.push(W(a + b, 'neg_sub_dir', `Subtracting moves left. From ${m(a)}, go ${b} more to the left.`));
        return {
          prompt: `Work out ${ex(`${m(a)} - ${b}`)}`,
          steps: [num(ans, wrongs)],
          hints: [
            H(`Start at ${m(a)}.`, lineAround([a, ans], [{ v: a, label: 'start' }])),
            H(`Subtracting ${b} means moving ${b} steps to the left.`),
            H(a >= 0 ? `First go down to 0 (that uses ${a} steps). How many steps are left to go below 0?` : `You are already below 0. Going left makes it more negative.`),
          ],
          solution: [`Start at ${m(a)}.`, `Move ${b} left.`, `You land on ${m(ans)}.`],
        };
      },
    },
    {
      id: 'N3b',
      gen(r) {
        const a = r.int(-10, 10), b = r.int(1, 12);
        const ans = a + b;
        return {
          prompt: `Work out ${ex(`${m(a)} - (-${b})`)}`,
          steps: [num(ans, [W(a - b, 'neg_sub_neg', `Subtracting a negative is the same as adding: ${m(a)} − (−${b}) = ${m(a)} + ${b}.`)])],
          hints: [
            H('Two minus signs side by side: − (−3) becomes + 3.'),
            H(`So rewrite it as an addition: ${m(a)} + ${b}.`),
            H('Taking away a debt is like getting money. Which way do you move?'),
          ],
          solution: [`${m(a)} − (−${b}) = ${m(a)} + ${b}`, `= ${m(ans)}`],
        };
      },
    },
  ],
};

function signWrongs(a, b, ans) {
  const negs = (a < 0) + (b < 0);
  const out = [];
  if (ans !== 0) {
    out.push(negs === 2
      ? W(-ans, 'neg_mult_two', 'Negative × negative = positive.')
      : W(-ans, 'neg_mult_one', 'One negative sign makes the answer negative.'));
  }
  out.push(W(a + b, 'mult_add', 'That is adding. × means multiply.'));
  return out;
}

const N4 = {
  id: 'N4', title: 'Multiplying negatives',
  lesson: {
    lines: [
      'Multiply the numbers as usual. Then fix the sign.',
      'positive × negative = negative.   negative × negative = positive.',
      'Why? Look at the pattern: each answer goes up by 3, so (−3) × (−1) = 3.',
    ],
    visual: () => multPattern(-3, [2, 1, 0, -1, -2], { note: 'The second number goes down by 1 each row, so the answer goes up by 3.' }),
  },
  templates: [
    {
      id: 'N4a',
      gen(r) {
        let a, b;
        do { a = r.int(1, 12) * r.sign(); b = r.int(2, 12) * r.sign(); } while (a > 0 && b > 0);
        const ans = a * b;
        const rows = b < 0 ? [2, 1, 0, -1].filter((x) => x > b) : null;
        return {
          prompt: `Work out ${ex(`${p(a)} × ${p(b)}`)}`,
          steps: [num(ans, signWrongs(a, b, ans))],
          hints: [
            H(`Ignore the signs first. What is ${abs(a)} × ${abs(b)}?`),
            H('Now the sign. Count the minus signs: one → negative, two → positive.'),
            b < 0
              ? H('Look at the pattern. What happens to the answer each row?', multPattern(a, rows))
              : H(`${p(a)} × ${b} means ${b} groups of ${p(a)}. Is that a debt or money you have?`),
          ],
          solution: [`${abs(a)} × ${abs(b)} = ${abs(ans)}`, `${(a < 0) + (b < 0) === 2 ? 'Two negatives → positive' : 'One negative → negative'}`, `Answer: ${m(ans)}`],
        };
      },
    },
    {
      id: 'N4b',
      gen(r) {
        let f;
        do { f = [r.int(1, 6) * r.sign(), r.int(2, 5) * r.sign(), r.int(1, 5) * r.sign()]; } while (!f.some((x) => x < 0));
        const ans = f[0] * f[1] * f[2];
        const negs = f.filter((x) => x < 0).length;
        return {
          prompt: `Work out ${ex(f.map(p).join(' × '))}`,
          steps: [num(ans, [W(-ans, 'neg_mult_count', 'Count the minus signs: an odd number → negative, an even number → positive.')])],
          hints: [
            H(`Ignore the signs first: ${f.map(abs).join(' × ')} = ?`),
            H('Count the minus signs.'),
            H('Odd number of minus signs → negative. Even → positive.'),
          ],
          solution: [`${f.map(abs).join(' × ')} = ${abs(ans)}`, `${negs} minus sign${negs > 1 ? 's' : ''} → ${negs % 2 ? 'negative' : 'positive'}`, `Answer: ${m(ans)}`],
        };
      },
    },
    {
      id: 'N4c',
      gen(r) {
        const k = r.int(2, 4);
        let f;
        do { f = Array.from({ length: k }, () => r.int(2, 9) * r.sign()); } while (!f.some((x) => x < 0));
        const negs = f.filter((x) => x < 0).length;
        const ans = negs % 2 ? 'negative' : 'positive';
        const other = negs % 2 ? 'positive' : 'negative';
        return {
          prompt: `No need to work it out. Is the answer <b>positive</b> or <b>negative</b>?<br>${ex(f.map(p).join(' × '))}`,
          steps: [choice(['positive', 'negative'], ans, [W(other, 'neg_mult_count', `Count the minus signs: there ${negs === 1 ? 'is 1' : `are ${negs}`}. ${negs % 2 ? 'Odd' : 'Even'} → ${ans}.`)])],
          hints: [
            H('Count the minus signs.'),
            H('Each pair of negatives makes a positive.'),
            H('Odd number of minus signs → negative. Even → positive.'),
          ],
          solution: [`${negs} minus sign${negs > 1 ? 's' : ''}, which is ${negs % 2 ? 'odd' : 'even'}, so the answer is ${ans}.`],
        };
      },
    },
  ],
};

const N5 = {
  id: 'N5', title: 'Dividing negatives',
  lesson: {
    lines: [
      'Dividing uses the same sign rule as multiplying.',
      'Same signs → positive: (−12) ÷ (−3) = 4.',
      'Different signs → negative: 12 ÷ (−3) = −4.',
    ],
  },
  templates: [
    {
      id: 'N5a',
      gen(r) {
        let q, d;
        do { q = r.int(1, 12) * r.sign(); d = r.int(2, 9) * r.sign(); } while (q > 0 && d > 0);
        const n = q * d;
        return {
          prompt: `Work out ${ex(`${p(n)} ÷ ${p(d)}`)}`,
          steps: [num(q, [W(-q, 'neg_div_sign', 'Same sign rule as multiplying: same signs → positive, different signs → negative.')])],
          hints: [
            H(`Ignore the signs first: ${abs(n)} ÷ ${abs(d)} = ?`),
            H('Now the sign. Are the two signs the same or different?'),
            H('Same signs → positive. Different signs → negative.'),
          ],
          solution: [`${abs(n)} ÷ ${abs(d)} = ${abs(q)}`, `${(n < 0) === (d < 0) ? 'Same signs → positive' : 'Different signs → negative'}`, `Answer: ${m(q)}`],
        };
      },
    },
    {
      id: 'N5b',
      gen(r) {
        let a, b;
        do { a = r.int(2, 9) * r.sign(); b = r.int(1, 9) * r.sign(); } while (a > 0 && b > 0);
        const c = a * b;
        return {
          prompt: `What number goes in the box?<br>${ex(`${p(a)} × □ = ${m(c)}`)}`,
          steps: [num(b, [W(-b, 'neg_div_sign', `Check: ${p(a)} × ${p(-b)} = ${m(-c)}, not ${m(c)}. Fix the sign.`)])],
          hints: [
            H(`Ignore the signs first: ${abs(a)} × ? = ${abs(c)}`),
            H(`Now try your number with a + sign and with a − sign. Which one gives ${m(c)}?`),
            H(`It is the same as ${m(c)} ÷ ${p(a)}.`),
          ],
          solution: [`${m(c)} ÷ ${p(a)} = ${m(b)}`, `Check: ${p(a)} × ${p(b)} = ${m(c)} ✓`],
        };
      },
    },
  ],
};

const N6 = {
  id: 'N6', title: 'Powers and mixed',
  lesson: {
    lines: [
      '(−3)² means (−3) × (−3) = 9. Two negatives → positive.',
      '(−2)³ = (−2) × (−2) × (−2) = −8. Three negatives → negative.',
      'Order: brackets and powers first, then × and ÷, then + and −.',
    ],
  },
  templates: [
    {
      id: 'N6a',
      gen(r) {
        const kind = r.int(0, 2);
        let a, e;
        if (kind === 0) { a = -r.int(2, 12); e = 2; }
        else if (kind === 1) { a = -r.int(2, 5); e = 3; }
        else { a = -1; e = r.int(2, 9); }
        const ans = a ** e;
        const wrongs = [W(-ans, 'neg_power_sign', e % 2 === 0
          ? `${p(a)}${e === 2 ? '²' : '^' + e} has an even number of negatives multiplied, so it is positive.`
          : `${p(a)}${e === 3 ? '³' : '^' + e} has an odd number of negatives multiplied, so it is negative.`)];
        if (a !== -1) wrongs.push(W(a * e, 'square_double', `A power means times itself: ${p(a)}${e === 2 ? '²' : '³'} = ${Array(e).fill(p(a)).join(' × ')}, not ${p(a)} × ${e}.`));
        return {
          prompt: `Work out ${ex(`${p(a)}^${e}`)}`,
          steps: [num(ans, wrongs)],
          hints: [
            H(`Write it out: ${Array(Math.min(e, 4)).fill(p(a)).join(' × ')}${e > 4 ? ' × …' : ''}`),
            H(`First the size: ${abs(a)}${e === 2 ? '²' : e === 3 ? '³' : '^' + e} = ?`),
            H(`Now count the negatives: there are ${e}. Odd → negative, even → positive.`),
          ],
          solution: [`${Array(Math.min(e, 4)).fill(p(a)).join(' × ')}${e > 4 ? ' × …' : ''}`, `${e} negatives → ${e % 2 ? 'negative' : 'positive'}`, `Answer: ${m(ans)}`],
        };
      },
    },
    {
      id: 'N6b',
      multiStep: true,
      gen(r) {
        const form = r.int(0, 2);
        const a = r.int(2, 9) * r.sign(), b = r.int(2, 9) * r.sign(), c = r.int(1, 12) * r.sign();
        let shown, ans, wrongs = [], first;
        if (form === 0) {
          shown = `${p(a)} × ${p(b)} + ${p(c)}`; ans = a * b + c; first = `${p(a)} × ${p(b)} = ${m(a * b)}`;
          wrongs.push(W(a * (b + c), 'order_ops', 'Multiply first, then add.'));
        } else if (form === 1) {
          shown = `${p(c)} + ${p(a)} × ${p(b)}`; ans = c + a * b; first = `${p(a)} × ${p(b)} = ${m(a * b)}`;
          wrongs.push(W((c + a) * b, 'order_ops', 'Multiply before you add, even when the × comes second.'));
        } else {
          shown = `${p(a * b)} ÷ ${p(b)} - ${p(c)}`; ans = a - c; first = `${p(a * b)} ÷ ${p(b)} = ${m(a)}`;
          wrongs.push(W(a + c, 'neg_sub_neg', 'Careful with the minus in front of the last number.'));
        }
        if (ans !== 0) wrongs.push(W(-ans, 'sign', 'Check the signs step by step.'));
        return {
          prompt: `Work out ${ex(shown)}`,
          steps: [num(ans, wrongs.filter((w) => w.v !== ans))],
          hints: [
            H('Do × and ÷ before + and −.'),
            H(`First: ${first}.`),
            H('Now finish the + or − part. Use the number line if it helps.'),
          ],
          solution: [first, `Then: ${m(ans)}`],
        };
      },
    },
  ],
};

export default {
  id: 'N', title: 'Planet Negativa', subtitle: 'Negative numbers', icon: '🪐',
  skills: [N1, N2, N3, N4, N5, N6],
};
