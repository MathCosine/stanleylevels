import { rightTriangle, rhombus, cylinder } from '../visuals.js';
import { H, num, W } from './util.js';

const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15], [12, 16, 20], [20, 21, 29]];

const M10a = {
  id: 'M10a', title: 'Area of triangles and rhombuses',
  lesson: {
    lines: [
      'A triangle is half of a rectangle: area = base × height ÷ 2.',
      'A rhombus splits into triangles: area = diagonal × diagonal ÷ 2.',
    ],
    visual: () => rhombus('8', '6'),
  },
  templates: [
    {
      id: 'M10a1',
      gen(r) {
        let a, b;
        do { a = r.int(2, 20); b = r.int(2, 20); } while ((a * b) % 2);
        const ans = (a * b) / 2;
        return {
          prompt: `A right triangle has legs ${a} cm and ${b} cm. What is its area?`,
          visual: rightTriangle(`${a}`, `${b}`, ''),
          steps: [num(ans, [W(a * b, 'tri_half', 'That is the whole rectangle. A triangle is half of it.'), W(a + b, 'area_add', 'Area multiplies the sides.')], { unit: 'cm²' })],
          hints: [H('Two copies of this triangle make a rectangle.'), H(`The rectangle is ${a} × ${b} = ${a * b}.`), H('Take half.')],
          solution: [`${a} × ${b} ÷ 2 = ${ans}`],
        };
      },
    },
    {
      id: 'M10a2',
      gen(r) {
        let d1, d2;
        do { d1 = r.int(2, 24); d2 = r.int(2, 24); } while ((d1 * d2) % 2 || d1 === d2);
        const ans = (d1 * d2) / 2;
        return {
          prompt: `A rhombus has diagonals ${d1} and ${d2}. What is its area?`,
          visual: rhombus(String(d1), String(d2)),
          steps: [num(ans, [W(d1 * d2, 'rhombus_half', 'The rhombus fills only half of the d₁ × d₂ rectangle around it.')])],
          hints: [H('Draw a rectangle around the rhombus.'), H(`The rectangle is ${d1} × ${d2}.`), H('The rhombus is half of it.')],
          solution: [`${d1} × ${d2} ÷ 2 = ${ans}`],
        };
      },
    },
  ],
};

const M10b = {
  id: 'M10b', title: 'Pythagoras',
  lesson: {
    lines: [
      'In a right triangle: a² + b² = c². c is the long side, opposite the square corner.',
      '3, 4, 5: 9 + 16 = 25. Learn 3-4-5, 5-12-13, 8-15-17 and 7-24-25.',
      'Multiples work too: 6-8-10, 9-12-15.',
    ],
    visual: () => rightTriangle('3', '4', '5'),
  },
  templates: [
    {
      id: 'M10b1',
      gen(r) {
        const [a, b, c] = r.pick(TRIPLES);
        const findC = r.chance(0.6);
        if (findC) {
          return {
            prompt: 'Find the long side (the hypotenuse).',
            visual: rightTriangle(String(a), String(b), '?'),
            steps: [num(c, [W(a + b, 'pyth_add', 'Add the squares, not the sides: a² + b² = c².')])],
            hints: [H('a² + b² = c².'), H(`${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}.`), H(`Which number squared is ${c * c}?`)],
            solution: [`${a * a} + ${b * b} = ${c * c}`, `c = ${c}`],
          };
        }
        return {
          prompt: 'Find the missing short side.',
          visual: rightTriangle(String(a), '?', String(c)),
          steps: [num(b, [W(c - a, 'pyth_leg', 'Subtract the squares, not the sides: b² = c² − a².')])],
          hints: [H('a² + b² = c², so b² = c² − a².'), H(`${c}² − ${a}² = ${c * c} − ${a * a} = ${b * b}.`), H(`Which number squared is ${b * b}?`)],
          solution: [`${c * c} − ${a * a} = ${b * b}`, `b = ${b}`],
        };
      },
    },
  ],
};

const M10c = {
  id: 'M10c', title: 'Cylinders and scaling',
  lesson: {
    lines: [
      'Volume of a cylinder = π × r² × h. Leave π as π.',
      'r = 3, h = 5: π × 9 × 5 = 45π.',
      'Scale lengths by 2: area × 4 (2²), volume × 8 (2³).',
    ],
    visual: () => cylinder('3', '5'),
  },
  templates: [
    {
      id: 'M10c1',
      gen(r) {
        const rad = r.int(1, 7), h = r.int(2, 12);
        const useD = r.chance(0.4);
        const ans = rad * rad * h;
        const wrongs = [W(2 * rad * h, 'cyl_r_squared', 'r² means r × r, not r × 2.'), W(rad * h, 'cyl_r_squared', 'Square the radius first.')];
        if (useD) wrongs.push(W(4 * rad * rad * h, 'cyl_diameter', `The diameter is ${2 * rad}. The radius is half of it: ${rad}.`));
        return {
          prompt: `A cylinder has ${useD ? `diameter ${2 * rad}` : `radius ${rad}`} and height ${h}. What is its volume? Type the number that goes in front of π.`,
          visual: cylinder(useD ? `${2 * rad} ÷ 2` : String(rad), String(h)),
          steps: [num(ans, wrongs, { unit: 'π' })],
          hints: [H('Volume = π × r² × h.'), H(useD ? `Radius = ${2 * rad} ÷ 2 = ${rad}. r² = ${rad * rad}.` : `r² = ${rad} × ${rad} = ${rad * rad}.`), H(`${rad * rad} × ${h} = ?`)],
          solution: [`r = ${rad}, r² = ${rad * rad}`, `${rad * rad} × ${h} = ${ans}, so ${ans}π`],
        };
      },
    },
    {
      id: 'M10c2',
      gen(r) {
        const k = r.int(2, 5), what = r.pick(['area', 'volume']);
        const ans = what === 'area' ? k * k : k * k * k;
        const shape = what === 'area' ? r.pick(['square', 'triangle', 'circle']) : r.pick(['cube', 'box', 'cylinder']);
        return {
          prompt: `Every length of a ${shape} is multiplied by ${k}. Its ${what} is multiplied by what?`,
          steps: [num(ans, [W(k, 'scale_area', `Area uses two lengths${what === 'volume' ? ' and volume uses three' : ''}: each gets × ${k}.`), ...(what === 'volume' ? [W(k * k, 'scale_area', 'Volume uses three lengths: length, width and height.')] : [])])],
          hints: [H(`Try a 1 by 1 square: it becomes ${k} by ${k}.`), H(what === 'area' ? `Area: ${k} × ${k}.` : `A 1 × 1 × 1 cube becomes ${k} × ${k} × ${k}.`), H(what === 'area' ? `${k}² = ?` : `${k}³ = ?`)],
          solution: [what === 'area' ? `${k}² = ${ans}` : `${k}³ = ${ans}`],
        };
      },
    },
  ],
};

export default {
  id: 'M10', title: 'Planet Geometra', subtitle: 'Geometry',
  skills: [M10a, M10b, M10c],
};
