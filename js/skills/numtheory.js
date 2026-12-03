import { H, num, choice, W } from './util.js';
import { gcd } from '../engine/rational.js';

const PRIMES = [2, 3, 5, 7, 11, 13];
const factorStr = (n) => {
  const parts = [];
  for (const p of [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31]) {
    let e = 0;
    while (n % p === 0) { n /= p; e++; }
    if (e) parts.push(e > 1 ? `${p}<sup>${e}</sup>` : String(p));
  }
  if (n > 1) parts.push(String(n));
  return parts.join(' × ');
};
const divisors = (n) => { let c = 0; for (let i = 1; i <= n; i++) if (n % i === 0) c++; return c; };
const isPrime = (n) => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; };

const M8a = {
  id: 'M8a', title: 'Counting divisors',
  lesson: {
    lines: [
      'Break the number into primes: 72 = 2³ × 3².',
      'A divisor picks how many 2s (0 to 3: 4 ways) and how many 3s (0 to 2: 3 ways).',
      'So 72 has 4 × 3 = 12 divisors. Add 1 to each power, then multiply.',
    ],
  },
  templates: [
    {
      id: 'M8a1',
      gen(r) {
        let p, q, a, b, n;
        do {
          [p, q] = r.shuffle(PRIMES.slice(0, 4)).slice(0, 2);
          a = r.int(1, 4); b = r.int(1, 3); n = p ** a * q ** b;
        } while (n > 1000 || (a + 1) * (b + 1) === a * b);
        const ans = (a + 1) * (b + 1);
        return {
          prompt: `How many divisors does ${n} have? (Count 1 and ${n} too.)`,
          steps: [num(ans, [W(a * b, 'divisor_count', 'Add 1 to each power first: you can also pick zero of a prime.'), W(a + b + 2, 'divisor_count', 'Multiply the choices, don’t add them.')])],
          hints: [H(`Break ${n} into primes.`), H(`${n} = ${factorStr(n)}.`), H(`Add 1 to each power, then multiply: (${a} + 1) × (${b} + 1).`)],
          solution: [`${n} = ${factorStr(n)}`, `(${a} + 1)(${b} + 1) = ${ans}`],
        };
      },
    },
  ],
};

const M8b = {
  id: 'M8b', title: 'GCD and LCM',
  lesson: {
    lines: [
      'GCD: the biggest number that divides both. GCD(12, 18) = 6.',
      'LCM: the smallest number both divide into. LCM(4, 6) = 12, not 24.',
      'Handy fact: GCD × LCM = the two numbers multiplied.',
    ],
  },
  templates: [
    {
      id: 'M8b1',
      gen(r) {
        let g, x, y;
        do { g = r.int(2, 12); x = r.int(1, 7); y = r.int(1, 9); } while (x === y || gcd(x, y) !== 1 || g * x * y > 600);
        const A = g * x, B = g * y, L = g * x * y;
        const askG = r.chance(0.5);
        return askG ? {
          prompt: `What is the greatest common divisor (GCD) of ${A} and ${B}?`,
          steps: [num(g, [W(L, 'gcd_lcm_mix', 'That is the LCM (a multiple of both). The GCD divides both.'), ...(g % 2 === 0 && g > 2 ? [W(g / 2, 'gcd_not_greatest', 'That divides both, but is there a bigger one?')] : [])])],
          hints: [H(`${A} = ${factorStr(A)}.`), H(`${B} = ${factorStr(B)}.`), H('Take the primes they share.')],
          solution: [`${A} = ${factorStr(A)}, ${B} = ${factorStr(B)}`, `GCD = ${g}`],
        } : {
          prompt: `What is the least common multiple (LCM) of ${A} and ${B}?`,
          steps: [num(L, [W(A * B, 'lcm_product', 'A × B is a common multiple, but not the smallest one.'), W(g, 'gcd_lcm_mix', 'That is the GCD. The LCM is a multiple of both numbers.')])],
          hints: [H(`List multiples of ${Math.max(A, B)} until ${Math.min(A, B)} divides one.`), H(`GCD(${A}, ${B}) = ${g}.`), H(`LCM = ${A} × ${B} ÷ ${g}.`)],
          solution: [`GCD = ${g}`, `LCM = ${A} × ${B} ÷ ${g} = ${L}`],
        };
      },
    },
  ],
};

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const M8c = {
  id: 'M8c', title: 'Remainders and cycles',
  lesson: {
    lines: [
      'Days repeat every 7. 100 days from Monday: 100 = 14 × 7 + 2, so 2 days after Monday: Wednesday.',
      'Last digits repeat too. Powers of 2 end in 2, 4, 8, 6, 2, 4, 8, 6, …',
      '2²⁰: 20 ÷ 4 leaves 0, so it is the last in the cycle: 6.',
    ],
  },
  templates: [
    {
      id: 'M8c1',
      gen(r) {
        const start = r.int(0, 6), n = r.int(15, 400);
        let rem = n % 7;
        if (rem === 0) rem = r.int(1, 6);
        const N = Math.floor(n / 7) * 7 + rem;
        const ans = DAYS[(start + rem) % 7];
        const wrongDay = DAYS[(start + rem + 6) % 7];
        return {
          prompt: `Today is ${DAYS[start]}. What day of the week will it be in ${N} days?`,
          steps: [choice(DAYS, ans, [W(wrongDay, 'remainder_off_by_one', 'Count on from tomorrow: 1 day after Monday is Tuesday.')])],
          hints: [H('The days repeat every 7 days.'), H(`${N} = ${Math.floor(N / 7)} × 7 + ${rem}.`), H(`So it is the same as ${rem} day${rem > 1 ? 's' : ''} after ${DAYS[start]}.`)],
          solution: [`${N} ÷ 7 = ${Math.floor(N / 7)} remainder ${rem}`, `${rem} after ${DAYS[start]}: ${ans}`],
        };
      },
    },
    {
      id: 'M8c2',
      gen(r) {
        const b = r.pick([2, 3, 7, 8]), n = r.int(5, 99);
        const cyc = [];
        let v = b % 10;
        for (let i = 0; i < 4; i++) { cyc.push(v); v = (v * b) % 10; }
        const ans = cyc[(n - 1) % 4];
        const wrongs = [W(cyc[0], 'units_cycle', `${b} to the power 1 ends in ${cyc[0]}, but the cycle moves on. Use the remainder when ${n} is divided by 4.`)];
        if (n % 4 === 0) wrongs.push(W(1, 'units_cycle_zero', 'A remainder of 0 means the last number in the cycle, not the first.'));
        return {
          prompt: `What is the last digit of ${b}<sup>${n}</sup>?`,
          steps: [num(ans, wrongs)],
          hints: [H(`Last digits of ${b}, ${b}², ${b}³, ${b}⁴: ${cyc.join(', ')}. Then it repeats.`), H(`The cycle has 4. ${n} ÷ 4 leaves ${n % 4}.`), H(n % 4 === 0 ? 'Remainder 0 means the 4th in the cycle.' : `Remainder ${n % 4} means number ${n % 4} in the cycle.`)],
          solution: [`Cycle: ${cyc.join(', ')}`, `${n} ÷ 4 leaves ${n % 4} → ${ans}`],
        };
      },
    },
  ],
};

const M8d = {
  id: 'M8d', title: 'Primes and zeros',
  lesson: {
    lines: [
      'A prime has exactly two divisors: 1 and itself. 1 is not prime.',
      'To test n, try primes up to the square root of n.',
      'Zeros at the end of 30! come from 10 = 2 × 5. Count the 5s: 30 ÷ 5 = 6, plus one more for 25: 7 zeros.',
    ],
  },
  templates: [
    {
      id: 'M8d1',
      gen(r) {
        let n;
        const wantPrime = r.chance(0.5);
        do { n = r.int(31, 199); } while (isPrime(n) !== wantPrime || (!wantPrime && (n % 2 === 0 || n % 5 === 0)));
        let f = 0;
        if (!wantPrime) for (let i = 3; i * i <= n; i++) if (n % i === 0) { f = i; break; }
        return {
          prompt: `Is ${n} prime?`,
          steps: [choice(['Prime', 'Not prime'], wantPrime ? 'Prime' : 'Not prime', [wantPrime
            ? W('Not prime', 'prime_check', `Try ${PRIMES.filter((p) => p * p <= n).join(', ')}: none of them divide ${n}. So it is prime.`)
            : W('Prime', 'prime_check', `${n} = ${f} × ${n / f}.`)])],
          hints: [H(`Only check primes up to about ${Math.floor(Math.sqrt(n))} (since ${Math.floor(Math.sqrt(n)) + 1}² is bigger than ${n}).`), H('It is odd, so 2 does not work. Add the digits to test 3.'), H('Try 7, 11 and 13 too.')],
          solution: wantPrime ? [`No prime up to ${Math.floor(Math.sqrt(n))} divides ${n}`, 'Prime'] : [`${n} = ${f} × ${n / f}`, 'Not prime'],
        };
      },
    },
    {
      id: 'M8d2',
      gen(r) {
        const n = r.int(10, 130);
        const ans = Math.floor(n / 5) + Math.floor(n / 25) + Math.floor(n / 125);
        const wrongs = [W(Math.floor(n / 10), 'zeros_ten', 'Zeros come from pairs of 2 and 5. Count the 5s, not the 10s.')];
        if (n >= 25) wrongs.push(W(Math.floor(n / 5), 'zeros_25', '25, 50, 75, … each give an extra 5.'));
        return {
          prompt: `How many zeros are at the end of ${n}! ?  (${n}! = ${n} × ${n - 1} × … × 2 × 1)`,
          steps: [num(ans, wrongs)],
          hints: [H('Each zero at the end comes from a 2 × 5. There are plenty of 2s, so count the 5s.'), H(`Multiples of 5 up to ${n}: ${Math.floor(n / 5)}.`), H(n >= 25 ? `Multiples of 25 give one extra 5 each: ${Math.floor(n / 25)} more.` : 'No multiples of 25 here.')],
          solution: [`${n} ÷ 5 → ${Math.floor(n / 5)}`, ...(n >= 25 ? [`${n} ÷ 25 → ${Math.floor(n / 25)}`] : []), ...(n >= 125 ? ['125 → 1'] : []), `Total: ${ans}`],
        };
      },
    },
  ],
};

export default {
  id: 'M8', title: 'Planet Primeon', subtitle: 'Number theory',
  skills: [M8a, M8b, M8c, M8d],
};
export { divisors };
