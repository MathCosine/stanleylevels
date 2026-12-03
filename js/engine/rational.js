// Exact fractions so answers are checked by value, not by string.
export function gcd(a, b) {
  a = Math.abs(a); b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

export function R(n, d = 1) {
  if (d === 0) throw new Error('division by zero');
  if (!Number.isFinite(n) || !Number.isFinite(d)) throw new Error('bad number');
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d) || 1;
  return { n: n / g, d: d / g };
}

export const add = (a, b) => R(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a, b) => R(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a, b) => R(a.n * b.n, a.d * b.d);
export const div = (a, b) => R(a.n * b.d, a.d * b.n);
export const neg = (a) => R(-a.n, a.d);
export const eq = (a, b) => a.n === b.n && a.d === b.d;
export const isZero = (a) => a.n === 0;
export const isInt = (a) => a.d === 1;
export const toStr = (a) => (a.d === 1 ? String(a.n) : `${a.n}/${a.d}`);

// "0.25" -> 1/4 exactly
export function parseDecimal(text) {
  const [i, f = ''] = text.split('.');
  const scale = 10 ** f.length;
  return R(Number(i || '0') * scale + Number(f || '0'), scale);
}

// Accepts: -12, 3/4, -3/4, 0.5, 2 1/4, -2 1/4. Returns null if not a number.
export function parseNumber(raw) {
  let s = String(raw).trim().replace(/[−–—]/g, '-').replace(/\s+/g, ' ');
  let sign = 1;
  if (s.startsWith('-')) { sign = -1; s = s.slice(1).trim(); }
  else if (s.startsWith('+')) { s = s.slice(1).trim(); }
  let m;
  if ((m = s.match(/^(\d+)$/))) return R(sign * Number(m[1]));
  if ((m = s.match(/^(\d*\.\d+|\d+\.)$/))) { const r = parseDecimal(m[1].endsWith('.') ? m[1] + '0' : m[1]); return R(sign * r.n, r.d); }
  if ((m = s.match(/^(\d+) ?\/ ?(\d+)$/))) { if (+m[2] === 0) return null; return R(sign * Number(m[1]), Number(m[2])); }
  if ((m = s.match(/^(\d+) (\d+) ?\/ ?(\d+)$/))) {
    if (+m[3] === 0) return null;
    const whole = Number(m[1]), n = Number(m[2]), d = Number(m[3]);
    return R(sign * (whole * d + n), d);
  }
  return null;
}

export function toR(v) {
  if (typeof v === 'number') return R(v);
  if (v && typeof v === 'object' && 'n' in v) return v;
  const r = parseNumber(v);
  if (!r) throw new Error('not a number: ' + v);
  return r;
}
