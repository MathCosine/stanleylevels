import { H, num, W } from './util.js';
import { gcd } from '../engine/rational.js';

const M7a = {
  id: 'M7a', title: 'Percent',
  lesson: {
    lines: [
      'Percent means "out of 100". 25% = 25/100 = 1/4.',
      '10% of 80 = 8. So 30% of 80 = 3 × 8 = 24.',
      'Up 20%: you have 100% + 20% = 120% of the start.',
    ],
  },
  templates: [
    {
      id: 'M7a1',
      gen(r) {
        const pct = r.pick([10, 20, 25, 50, 75, 5, 15, 30, 40, 60]);
        const unit = 100 / gcd(pct, 100);
        const N = unit * r.int(1, Math.max(1, Math.floor(400 / unit)));
        const ans = (pct * N) / 100;
        return {
          prompt: `What is ${pct}% of ${N}?`,
          steps: [num(ans, [W(N - ans, 'percent_complement', `That is what is left over. ${pct}% of ${N} is the part itself.`), ...(N % pct === 0 ? [W(N / pct, 'percent_divide', `${pct}% means ${pct} out of 100, not divide by ${pct}.`)] : [])])],
          hints: [H(`${pct}% = ${pct}/100.`), H(`10% of ${N} is ${N / 10}.` + (pct % 10 === 5 ? ` 5% is half of that.` : '')), H(`Build ${pct}% out of 10%s and 5%s.`)],
          solution: [`${pct}/100 × ${N}`, `= ${ans}`],
        };
      },
    },
    {
      id: 'M7a2',
      gen(r) {
        const up = r.chance(0.5);
        const pct = r.pick([10, 20, 25, 50]);
        const unit = 100 / gcd(pct, 100);
        const N = unit * r.int(2, Math.floor(300 / unit));
        const part = (pct * N) / 100, ans = up ? N + part : N - part;
        return {
          prompt: `A price of $${N} goes ${up ? 'up' : 'down'} by ${pct}%. What is the new price?`,
          steps: [num(ans, [W(part, 'percent_forgot_add', `$${part} is the change. Now ${up ? 'add it to' : 'take it away from'} $${N}.`), W(up ? N - part : N + part, 'percent_direction', `The price goes ${up ? 'up' : 'down'}.`)], { unit: 'dollars' })],
          hints: [H(`First find ${pct}% of ${N}.`), H(`${pct}% of ${N} = ${part}.`), H(up ? `Add it on: ${N} + ${part}.` : `Take it off: ${N} − ${part}.`)],
          solution: [`${pct}% of ${N} = ${part}`, `${N} ${up ? '+' : '−'} ${part} = ${ans}`],
        };
      },
    },
    {
      id: 'M7a3',
      multiStep: true,
      gen(r) {
        const [p, q] = r.pick([[10, 10], [20, 20], [50, 50], [20, 10], [10, 20], [25, 20], [50, 20]]);
        const N = 100 * r.int(2, p === 50 ? 6 : 8);
        const mid = (N * (100 + p)) / 100, ans = (mid * (100 - q)) / 100;
        const naive = (N * (100 + p - q)) / 100;
        return {
          prompt: `A bike costs $${N}. The price goes up ${p}%, then the new price goes down ${q}%. What is the final price?`,
          steps: [
            num(mid, [W((N * p) / 100, 'percent_forgot_add', 'That is only the increase. Add it on.')], { label: `Price after going up ${p}%:`, unit: 'dollars' }),
            num(ans, [W(naive, 'percent_successive', `The ${q}% comes off the new price $${mid}, not the old one.`), W((mid * q) / 100, 'percent_forgot_add', 'That is only the decrease. Take it off.')], { label: `Now down ${q}% of the new price:`, unit: 'dollars' }),
          ],
          hints: [H(`${p}% of ${N} is ${(N * p) / 100}.`), H(`New price: ${mid}. The second change is a percent of ${mid}.`), H(`${q}% of ${mid} is ${(mid * q) / 100}.`)],
          solution: [`${N} + ${(N * p) / 100} = ${mid}`, `${q}% of ${mid} = ${(mid * q) / 100}`, `${mid} − ${(mid * q) / 100} = ${ans}`],
        };
      },
    },
  ],
};

const M7b = {
  id: 'M7b', title: 'Ratios',
  lesson: {
    lines: [
      'Share 30 in the ratio 2 : 3. That makes 2 + 3 = 5 equal parts.',
      'One part is 30 ÷ 5 = 6.',
      'So the shares are 2 × 6 = 12 and 3 × 6 = 18.',
    ],
  },
  templates: [
    {
      id: 'M7b1',
      multiStep: true,
      gen(r) {
        let a, b;
        do { a = r.int(1, 6); b = r.int(2, 9); } while (a >= b || gcd(a, b) !== 1);
        const part = r.int(2, 25), T = (a + b) * part;
        const [A, B] = r.shuffle(['Ava', 'Ben']);
        return {
          prompt: `${A} and ${B} share $${T} in the ratio ${a} : ${b}. How much does ${B} get?`,
          steps: [
            num(a + b, [W(a * b, 'ratio_parts', 'Add the parts to get the total number of parts.')], { label: 'How many equal parts altogether?' }),
            num(part, [W(T / 2, 'ratio_equal', 'The parts are equal in size, but there are more than 2 of them.')], { label: 'How much is one part worth?', unit: 'dollars' }),
            num(b * part, [W(a * part, 'ratio_wrong_part', `That is ${A}'s share. ${B} gets ${b} parts.`), W(part, 'ratio_wrong_part', `That is one part. ${B} gets ${b} parts.`)], { label: `How much does ${B} get?`, unit: 'dollars' }),
          ],
          hints: [H(`${a} + ${b} parts altogether.`), H(`One part: ${T} ÷ ${a + b}.`), H(`${B} gets ${b} parts.`)],
          solution: [`${a} + ${b} = ${a + b} parts`, `One part: ${T} ÷ ${a + b} = ${part}`, `${B}: ${b} × ${part} = ${b * part}`],
        };
      },
    },
  ],
};

const SPEEDS = [[30, 60], [20, 30], [40, 60], [10, 15], [12, 24], [60, 90], [3, 6], [4, 12], [6, 12], [15, 30], [30, 45]];
const M7c = {
  id: 'M7c', title: 'Speed, distance, time',
  lesson: {
    lines: [
      'distance = speed × time.',
      'Average speed = total distance ÷ total time. It is NOT the average of the two speeds.',
      'Two people walking toward each other close the gap at the sum of their speeds.',
    ],
  },
  templates: [
    {
      id: 'M7c1',
      multiStep: true,
      gen(r) {
        const [a, b] = r.pick(SPEEDS);
        const D = (a * b) / gcd(a, b);
        const t1 = D / a, t2 = D / b, avg = (2 * D) / (t1 + t2);
        return {
          prompt: `A cyclist rides ${D} km to the lake at ${a} km per hour, then rides back the same way at ${b} km per hour. What is the average speed for the whole trip?`,
          steps: [
            num(t1, [W(D * a, 'speed_formula', 'Time = distance ÷ speed.')], { label: 'Time to the lake (hours):', unit: 'hours' }),
            num(t2, [W(D * b, 'speed_formula', 'Time = distance ÷ speed.')], { label: 'Time back (hours):', unit: 'hours' }),
            num(avg, [W((a + b) / 2, 'avg_speed_mean', 'That is the average of the two speeds. Use total distance ÷ total time.')], { label: 'Average speed = total distance ÷ total time:', unit: 'km/h' }),
          ],
          hints: [H(`Time = distance ÷ speed: ${D} ÷ ${a}.`), H(`Total distance is ${D} + ${D} = ${2 * D} km.`), H(`Total time is ${t1} + ${t2} hours.`)],
          solution: [`There: ${D} ÷ ${a} = ${t1} h`, `Back: ${D} ÷ ${b} = ${t2} h`, `${2 * D} ÷ ${t1 + t2} = ${avg} km/h`],
        };
      },
    },
    {
      id: 'M7c2',
      gen(r) {
        const toward = r.chance(0.5);
        const a = r.int(2, 8), b = a + r.int(1, 6), t = r.int(1, 6);
        if (toward) {
          const D = (a + b) * t;
          return {
            prompt: `Two friends are ${D} km apart. They walk toward each other, one at ${a} km/h and one at ${b} km/h. After how many hours do they meet?`,
            steps: [num(t, [...(D % (b - a) === 0 ? [W(D / (b - a), 'meet_chase', 'Walking toward each other, the gap shrinks by both speeds added together.')] : [])], { unit: 'hours' })],
            hints: [H('Each hour, how much does the gap shrink?'), H(`${a} + ${b} = ${a + b} km every hour.`), H(`${D} ÷ ${a + b} = ?`)],
            solution: [`Gap shrinks ${a + b} km per hour`, `${D} ÷ ${a + b} = ${t} hours`],
          };
        }
        const gap = (b - a) * t;
        return {
          prompt: `A dog is ${gap} m behind a cat. The cat runs at ${a} m/s and the dog at ${b} m/s, the same way. After how many seconds does the dog catch the cat?`,
          steps: [num(t, [...(gap % (a + b) === 0 ? [W(gap / (a + b), 'meet_chase', 'They run the same way, so the gap shrinks by the difference of the speeds.')] : [])], { unit: 'seconds' })],
          hints: [H('Each second, how much does the gap shrink?'), H(`${b} − ${a} = ${b - a} m every second.`), H(`${gap} ÷ ${b - a} = ?`)],
          solution: [`Gap shrinks ${b - a} m per second`, `${gap} ÷ ${b - a} = ${t} seconds`],
        };
      },
    },
  ],
};

export default {
  id: 'M7', title: 'Planet Ratiopolis', subtitle: 'Percent, ratio and rates',
  skills: [M7a, M7b, M7c],
};
