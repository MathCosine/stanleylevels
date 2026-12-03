// Small algebra engine: parse what the student typed, turn it into a
// canonical polynomial (so 2x+8 and 8+2x are equal), and check the form
// (simplified, factored, number written first, ...).
import { R, add as radd, mul as rmul, neg as rneg, div as rdiv, eq as req, isZero, parseDecimal, gcd } from './rational.js';

export class ExprError extends Error {}

export function normalize(s) {
  return String(s).toLowerCase()
    .replace(/[−–—]/g, '-').replace(/[×·∙⋅]/g, '*').replace(/÷/g, '/')
    .replace(/²/g, '^2').replace(/³/g, '^3').replace(/\s+/g, '');
}

function tokenize(s) {
  const out = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (/[0-9.]/.test(c)) {
      let j = i;
      while (j < s.length && /[0-9.]/.test(s[j])) j++;
      const text = s.slice(i, j);
      if (!/^(\d+(\.\d+)?|\.\d+)$/.test(text)) throw new ExprError('bad number');
      out.push({ t: 'num', v: parseDecimal(text) });
      i = j;
    } else if (/[a-z]/.test(c)) { out.push({ t: 'var', v: c }); i++; }
    else if ('+-*/^()'.includes(c)) { out.push({ t: 'op', v: c }); i++; }
    else throw new ExprError('bad char');
  }
  return out;
}

export function parse(str) {
  const toks = tokenize(normalize(str));
  if (!toks.length) throw new ExprError('empty');
  let pos = 0;
  const peek = () => toks[pos];
  const next = () => toks[pos++];
  const isOp = (t, v) => t && t.t === 'op' && t.v === v;

  function expr() {
    let a = unary();
    while (isOp(peek(), '+') || isOp(peek(), '-')) {
      const o = next().v;
      const b = unary();
      a = { k: o === '+' ? 'add' : 'sub', a, b };
    }
    return a;
  }
  function unary() {
    if (isOp(peek(), '-')) { next(); return { k: 'neg', a: unary() }; }
    if (isOp(peek(), '+')) { next(); return unary(); }
    return term();
  }
  function term() {
    let a = power();
    for (;;) {
      const t = peek();
      if (isOp(t, '*') || isOp(t, '/')) {
        next();
        let b;
        if (isOp(peek(), '-')) { next(); b = { k: 'neg', a: power() }; } else b = power();
        a = { k: t.v === '*' ? 'mul' : 'div', a, b, explicit: true };
      } else if (t && (t.t === 'var' || t.t === 'num' || isOp(t, '('))) {
        a = { k: 'mul', a, b: power(), implicit: true };
      } else break;
    }
    return a;
  }
  function power() {
    const base = atom();
    if (isOp(peek(), '^')) {
      next();
      let negExp = false;
      if (isOp(peek(), '-')) { next(); negExp = true; }
      const e = atom();
      return { k: 'pow', a: base, b: negExp ? { k: 'neg', a: e } : e };
    }
    return base;
  }
  function atom() {
    const t = next();
    if (!t) throw new ExprError('unexpected end');
    if (t.t === 'num') return { k: 'num', v: t.v };
    if (t.t === 'var') return { k: 'var', v: t.v };
    if (isOp(t, '(')) {
      const e = expr();
      if (!isOp(next(), ')')) throw new ExprError('missing )');
      return { k: 'paren', a: e };
    }
    throw new ExprError('unexpected');
  }
  const ast = expr();
  if (pos < toks.length) throw new ExprError('extra input');
  return ast;
}

// ---------- polynomials: { monomialKey: rational } ----------
function monoKey(m) {
  return Object.keys(m).filter((v) => m[v] !== 0).sort().map((v) => (m[v] === 1 ? v : v + '^' + m[v])).join('*');
}
function keyToMono(k) {
  const m = {};
  if (!k) return m;
  for (const part of k.split('*')) { const [v, e] = part.split('^'); m[v] = e ? +e : 1; }
  return m;
}
const pconst = (r) => (isZero(r) ? {} : { '': r });
function padd(a, b) {
  const out = { ...a };
  for (const k in b) {
    const s = k in out ? radd(out[k], b[k]) : b[k];
    if (isZero(s)) delete out[k]; else out[k] = s;
  }
  return out;
}
export function pneg(a) { const o = {}; for (const k in a) o[k] = rneg(a[k]); return o; }
function pmul(a, b) {
  let out = {};
  for (const ka in a) for (const kb in b) {
    const m = keyToMono(ka), mb = keyToMono(kb);
    for (const v in mb) m[v] = (m[v] || 0) + mb[v];
    out = padd(out, { [monoKey(m)]: rmul(a[ka], b[kb]) });
  }
  return out;
}

export function toPoly(n) {
  switch (n.k) {
    case 'num': return pconst(n.v);
    case 'var': return { [n.v]: R(1) };
    case 'paren': return toPoly(n.a);
    case 'neg': return pneg(toPoly(n.a));
    case 'add': return padd(toPoly(n.a), toPoly(n.b));
    case 'sub': return padd(toPoly(n.a), pneg(toPoly(n.b)));
    case 'mul': return pmul(toPoly(n.a), toPoly(n.b));
    case 'div': {
      const d = toPoly(n.b);
      const ks = Object.keys(d);
      if (ks.length !== 1 || ks[0] !== '') throw new ExprError('not a polynomial');
      return pmul(toPoly(n.a), { '': rdiv(R(1), d['']) });
    }
    case 'pow': {
      const e = toPoly(n.b);
      const ks = Object.keys(e);
      let ev;
      if (ks.length === 0) ev = 0;
      else if (ks.length === 1 && ks[0] === '' && e[''].d === 1 && e[''].n >= 0 && e[''].n <= 12) ev = e[''].n;
      else throw new ExprError('not a polynomial');
      const b = toPoly(n.a);
      let r = { '': R(1) };
      for (let i = 0; i < ev; i++) r = pmul(r, b);
      return r;
    }
  }
  throw new ExprError('unknown node');
}

export function polyEq(a, b) {
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => k in b && req(a[k], b[k]));
}

export const polyOf = (s) => toPoly(parse(s));

export function evalPoly(p, vals) {
  let total = R(0);
  for (const k in p) {
    let t = p[k];
    const m = keyToMono(k);
    for (const v in m) for (let i = 0; i < m[v]; i++) t = rmul(t, R(vals[v]));
    total = radd(total, t);
  }
  return total;
}

export function varsOf(p) {
  const s = new Set();
  for (const k in p) for (const v in keyToMono(k)) s.add(v);
  return [...s];
}

// ---------- form checks ----------
function flattenSum(n, sign = 1, out = []) {
  if (n.k === 'add') { flattenSum(n.a, sign, out); flattenSum(n.b, sign, out); }
  else if (n.k === 'sub') { flattenSum(n.a, sign, out); flattenSum(n.b, -sign, out); }
  else if (n.k === 'neg' && out.length === 0) { flattenSum(n.a, -sign, out); }
  else out.push({ sign, node: n });
  return out;
}
function flattenMul(n, out = []) {
  if (n.k === 'mul') { flattenMul(n.a, out); flattenMul(n.b, out); }
  else out.push(n);
  return out;
}
function hasNode(n, pred) {
  if (!n || typeof n !== 'object') return false;
  if (pred(n)) return true;
  return hasNode(n.a, pred) || hasNode(n.b, pred);
}

function termInfo(node) {
  while (node.k === 'neg') node = node.a;
  const f = flattenMul(node);
  const info = { plain: true, numberAfterLetter: false, repeatedVar: false, paren: false, star: false, numCount: 0 };
  info.paren = hasNode(node, (x) => x.k === 'paren');
  info.star = hasNode(node, (x) => x.k === 'mul' && x.explicit);
  const seen = new Set();
  let sawLetter = false;
  for (const x of f) {
    if (x.k === 'num') { info.numCount++; if (sawLetter) info.numberAfterLetter = true; }
    else if (x.k === 'var' || (x.k === 'pow' && x.a.k === 'var' && x.b.k === 'num')) {
      const v = x.k === 'var' ? x.v : x.a.v;
      if (seen.has(v)) info.repeatedVar = true;
      seen.add(v);
      sawLetter = true;
    } else info.plain = false;
  }
  if (info.numCount > 1) info.plain = false;
  return info;
}

// Returns null if the form is fine, otherwise { code, msg }.
export function formProblem(ast, form = 'simplified') {
  if (!form || form === 'any') return null;
  if (form === 'factored') return factoredProblem(ast);
  const terms = flattenSum(ast);
  const keys = new Set();
  for (const { node } of terms) {
    const info = termInfo(node);
    if (info.paren) return { code: 'form_brackets', msg: 'Equal, but not finished. Get rid of the brackets by multiplying them out.' };
    if (info.numberAfterLetter) return { code: 'notation_order', msg: 'Write the number first: 4x, not x4.' };
    if (info.repeatedVar) return { code: 'form_power', msg: 'Equal, but use a power: x·x is written x².' };
    if (!info.plain) return { code: 'form_simplify', msg: 'Equal, but not finished. Multiply the numbers into one number.' };
    if (form === 'short' && info.star) return { code: 'form_star', msg: 'Right value! The short way leaves out the × sign: write 6y, not 6×y.' };
    const p = toPoly(node);
    const pk = Object.keys(p);
    if (pk.length === 0) { if (terms.length > 1) return { code: 'form_simplify', msg: 'Equal, but a term that is 0 can be left out.' }; continue; }
    if (keys.has(pk[0])) return { code: 'form_combine', msg: 'Equal, but not finished. You can still combine like terms.' };
    keys.add(pk[0]);
  }
  return null;
}

function factoredProblem(ast) {
  const notFactored = { code: 'form_factor', msg: 'Equal, but write it as a number times a bracket, like 3(x + 2).' };
  const terms = flattenSum(ast);
  if (terms.length !== 1 || terms[0].sign < 0) return notFactored;
  const f = flattenMul(terms[0].node);
  const nums = f.filter((x) => x.k === 'num');
  const parens = f.filter((x) => x.k === 'paren');
  if (f.length !== 2 || nums.length !== 1 || parens.length !== 1) return notFactored;
  if (f[0].k !== 'num') return { code: 'notation_order', msg: 'Write the number in front of the bracket: 3(x + 2).' };
  const inner = toPoly(parens[0].a);
  const coefs = Object.values(inner);
  if (coefs.length < 2) return notFactored;
  if (coefs.some((c) => c.d !== 1)) return notFactored;
  const g = coefs.reduce((acc, c) => gcd(acc, c.n), 0);
  if (g > 1) return { code: 'factor_bigger', msg: 'Equal, but you can take out a bigger number. What is the biggest number that divides every term?' };
  return null;
}

// Pretty ascii form of a polynomial, e.g. "3x^2 + 2xy - 5"
export function polyToStr(p) {
  const deg = (k) => Object.values(keyToMono(k)).reduce((a, b) => a + b, 0);
  const keys = Object.keys(p).sort((a, b) => deg(b) - deg(a) || (a < b ? -1 : 1));
  let s = '';
  for (const k of keys) {
    const c = p[k];
    const neg = c.n < 0;
    const abs = { n: Math.abs(c.n), d: c.d };
    const mono = keyToMono(k);
    const vars = Object.keys(mono).sort().map((v) => (mono[v] === 1 ? v : v + '^' + mono[v])).join('');
    let coef = abs.d === 1 ? String(abs.n) : `${abs.n}/${abs.d}`;
    if (vars && abs.n === 1 && abs.d === 1) coef = '';
    const t = coef + vars;
    s += s ? (neg ? ' - ' : ' + ') + t : (neg ? '-' : '') + t;
  }
  return s || '0';
}
