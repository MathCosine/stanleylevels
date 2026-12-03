import { slots, diceTable } from '../visuals.js';
import { H, num, W } from './util.js';
import { gcd } from '../engine/rational.js';

const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
const fs = (n, d) => { const g = gcd(n, d); return d / g === 1 ? String(n / g) : `${n / g}/${d / g}`; };

const M9a = {
  id: 'M9a', title: 'Counting with slots',
  lesson: {
    lines: [
      'Draw a slot for each choice you make. Write how many options go in each slot.',
      '3 shirts and 4 pants: 3 × 4 = 12 outfits. Multiply, don’t add.',
      'Fill the fussy slot first: the one with a rule.',
    ],
    visual: () => slots([{ label: 'shirt', count: 3 }, { label: 'pants', count: 4 }]),
  },
  templates: [
    {
      id: 'M9a1',
      gen(r) {
        const a = r.int(2, 6), b = r.int(2, 6), c = r.int(2, 5);
        const ans = a * b * c;
        return {
          prompt: `A café has ${a} kinds of bread, ${b} fillings and ${c} drinks. A lunch is one bread, one filling and one drink. How many different lunches are there?`,
          steps: [num(ans, [W(a + b + c, 'count_add', 'Each bread goes with every filling and every drink: multiply.')])],
          hints: [H('Draw three slots: bread, filling, drink.', slots([{ label: 'bread', count: a }, { label: 'filling', count: b }, { label: 'drink', count: c }])), H('Every choice in one slot goes with every choice in the others.'), H(`${a} × ${b} × ${c} = ?`)],
          solution: [`${a} × ${b} × ${c} = ${ans}`],
        };
      },
    },
    {
      id: 'M9a2',
      multiStep: true,
      gen(r) {
        let digits;
        do { digits = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, r.int(4, 6)).sort((x, y) => x - y); } while (!digits.some((d) => d % 2 === 0) || digits.every((d) => d % 2 === 0));
        const k = digits.length, e = digits.filter((d) => d % 2 === 0).length;
        const ans = e * (k - 1) * (k - 2);
        return {
          prompt: `Using the digits ${digits.join(', ')}, each at most once, how many 3-digit <b>even</b> numbers can you make?`,
          steps: [
            num(e, [W(k, 'count_ignore_rule', 'The number must be even, so the last digit has to be even.')], { label: 'The last digit is the fussy slot. How many choices for it?' }),
            num(k - 1, [W(k, 'count_repeat', 'One digit is already used in the last slot.')], { label: 'Then how many choices for the first digit?' }),
            num(ans, [W(k * (k - 1) * (k - 2), 'count_ignore_rule', 'Don’t forget the number must be even.'), W(e + (k - 1) + (k - 2), 'count_add', 'Multiply the slots.')], { label: 'Total:' }),
          ],
          hints: [H('Fill the fussy slot (the last digit) first.', slots([{ label: 'first', count: '?' }, { label: 'middle', count: '?' }, { label: 'last (even)', count: e }])), H(`${e} even digits for the last slot. Then ${k - 1} left for the first slot.`), H(`Then ${k - 2} for the middle. Multiply.`)],
          solution: [`Last: ${e} ways`, `First: ${k - 1}, middle: ${k - 2}`, `${e} × ${k - 1} × ${k - 2} = ${ans}`],
        };
      },
    },
  ],
};

const M9b = {
  id: 'M9b', title: 'Arrangements',
  lesson: {
    lines: [
      '5 people in a row: 5 × 4 × 3 × 2 × 1 = 5! = 120 ways.',
      'Two friends must sit together: glue them into one block. Then 4 things: 4! = 24. The two can swap: × 2 = 48.',
      'Must NOT sit together: all ways minus together ways: 120 − 48 = 72.',
    ],
  },
  templates: [
    {
      id: 'M9b1',
      gen(r) {
        const n = r.int(4, 6);
        const together = 2 * fact(n - 1), all = fact(n);
        const apart = r.chance(0.5);
        if (!apart) {
          return {
            prompt: `${n} friends line up for a photo. Two of them, Ava and Ben, must stand next to each other. How many ways can they line up?`,
            steps: [num(together, [W(fact(n - 1), 'glue_swap', 'Ava and Ben can swap places inside the block: multiply by 2.'), W(all, 'count_ignore_rule', 'That counts every line-up. Ava and Ben must be together.')])],
            hints: [H('Glue Ava and Ben into one block.'), H(`Now there are ${n - 1} things to line up: ${n - 1}! = ${fact(n - 1)}.`), H('Inside the block, Ava and Ben can swap.')],
            solution: [`Block + ${n - 2} others = ${n - 1} things: ${fact(n - 1)}`, `× 2 for swapping = ${together}`],
          };
        }
        return {
          prompt: `${n} friends line up for a photo. Ava and Ben must <b>not</b> stand next to each other. How many ways can they line up?`,
          multiStep: true,
          steps: [
            num(all, [], { label: `All line-ups with no rule (${n}!):` }),
            num(together, [W(fact(n - 1), 'glue_swap', 'They can swap inside the block: × 2.')], { label: 'Line-ups where they ARE together:' }),
            num(all - together, [W(together, 'complement_forgot', 'That is the "together" count. Take it away from all line-ups.')], { label: 'So NOT together:' }),
          ],
          hints: [H('Count all line-ups, then take away the bad ones.'), H(`All: ${n}! = ${all}.`), H(`Together: glue them, ${n - 1}! × 2 = ${together}.`)],
          solution: [`All: ${all}`, `Together: ${together}`, `${all} − ${together} = ${all - together}`],
        };
      },
    },
    {
      id: 'M9b2',
      gen(r) {
        const words = { LEVEL: [2, 2], BOOK: [2], MOON: [2, 2], APPLE: [2], TOOTH: [2, 2], SEES: [3], DEED: [2, 2], PEPPER: [3, 2], BANANA: [3, 2], COOKIE: [2], LETTER: [2, 2], PIZZA: [2], GOOSE: [2], ADDED: [3] };
        const w = r.pick(Object.keys(words));
        const n = w.length;
        const div = words[w].reduce((a, k) => a * fact(k), 1);
        const ans = fact(n) / div;
        return {
          prompt: `How many different ways can you arrange the letters of ${w}?`,
          steps: [num(ans, [W(fact(n), 'repeat_letters', 'Swapping two letters that are the same gives the same word. Divide for the repeats.')])],
          hints: [H(`If all ${n} letters were different: ${n}! = ${fact(n)}.`), H('Which letters repeat, and how many times?'), H(`Divide by the ways to shuffle each repeated letter: ${words[w].map((k) => `${k}!`).join(' × ')} = ${div}.`)],
          solution: [`${n}! = ${fact(n)}`, `÷ ${div} for repeats = ${ans}`],
        };
      },
    },
  ],
};

const M9c = {
  id: 'M9c', title: 'Dice and probability',
  lesson: {
    lines: [
      'Two dice give 6 × 6 = 36 equally likely results.',
      'Sums are NOT equally likely: 7 happens 6 ways, 2 happens only 1 way.',
      'Probability = good results ÷ all results.',
    ],
    visual: () => diceTable(7),
  },
  templates: [
    {
      id: 'M9c1',
      gen(r) {
        const s = r.int(2, 12);
        const ways = 6 - Math.abs(s - 7);
        const askProb = r.chance(0.6);
        if (!askProb) {
          return {
            prompt: `You roll two dice. In how many of the 36 results is the sum ${s}?`,
            steps: [num(ways, [...(s - 1 !== ways ? [W(s - 1, 'dice_count', 'Above 7 there are fewer ways. Use the table.')] : [])])],
            hints: [H('Make the 6 × 6 table of sums.', diceTable(null)), H(`Look for every ${s}.`, diceTable(s)), H('Count the shaded squares.')],
            solution: [`Ways to make ${s}: ${ways}`],
          };
        }
        return {
          prompt: `You roll two dice. What is the probability that the sum is ${s}? Give a fraction.`,
          steps: [num(fs(ways, 36), [W('1/11', 'dice_equal', 'There are 11 sums, but they are not equally likely. Count out of 36.'), ...(ways !== 1 ? [W(`1/36`, 'dice_count', `There is more than one way to make ${s}.`)] : [])], { allowFraction: true, lowest: true })],
          hints: [H('There are 36 equally likely results.', diceTable(null)), H(`Count the ways to make ${s}.`, diceTable(s)), H(`${ways} out of 36. Simplify.`)],
          solution: [`${ways} ways out of 36`, `${ways}/36 = ${fs(ways, 36)}`],
        };
      },
    },
  ],
};

export default {
  id: 'M9', title: 'Planet Countara', subtitle: 'Counting and probability',
  skills: [M9a, M9b, M9c],
};
