import { parseNumber, toR, eq as req, neg as rneg, gcd, div as rdiv } from './rational.js';
import { parse, toPoly, polyEq, pneg, formProblem, varsOf } from './expr.js';

// "3x + 5 = 20" -> polynomial of (left - right)
function eqPoly(text) {
  const parts = String(text).split('=');
  if (parts.length !== 2 || !parts[0].trim() || !parts[1].trim()) return null;
  return subtract(toPoly(parse(parts[0])), toPoly(parse(parts[1])));
}
function subtract(l, r) {
  const out = { ...l };
  for (const k in r) {
    const v = k in out ? { n: out[k].n * r[k].d - r[k].n * out[k].d, d: out[k].d * r[k].d } : { n: -r[k].n, d: r[k].d };
    if (v.n === 0) delete out[k]; else { const g = gcd(v.n, v.d) || 1; out[k] = { n: v.n / g, d: v.d / g }; }
  }
  return out;
}
// Same equation if one side-difference is a non-zero multiple of the other.
function sameEquation(a, b) {
  const ka = Object.keys(a), kb = Object.keys(b);
  if (!ka.length || ka.length !== kb.length || !ka.every((k) => k in b)) return false;
  const k = rdiv(a[ka[0]], b[ka[0]]);
  return ka.every((key) => req(rdiv(a[key], b[key]), k));
}
// Is the typed fraction in lowest terms? (decimals and whole numbers pass)
function lowestTerms(raw) {
  const m = String(raw).trim().match(/(\d+)\s*\/\s*(\d+)\s*$/);
  if (!m) return true;
  return gcd(Number(m[1]), Number(m[2])) === 1;
}

// Check one step of a problem.
// status: 'correct' | 'wrong' | 'invalid' (could not read; not counted) | 'empty'
export function checkStep(step, raw) {
  raw = String(raw ?? '').trim();
  if (!raw) return { status: 'empty', msg: 'Type your answer first.' };

  if (step.kind === 'choice') {
    if (raw === String(step.answer)) return { status: 'correct' };
    const w = (step.wrongs || []).find((x) => String(x.v) === raw);
    return { status: 'wrong', code: w ? w.code : 'choice', msg: w ? w.msg : 'Not this one. Have another look.' };
  }

  if (step.kind === 'number') {
    const r = parseNumber(raw);
    if (!r) return { status: 'invalid', msg: 'Type a number, like −12, 3/4 or 2 1/4.' };
    const ans = toR(step.answer);
    if (req(r, ans)) {
      if (step.lowest && !lowestTerms(raw)) return { status: 'wrong', code: 'frac_simplify', msg: 'Right value! Now simplify the fraction as far as it goes.', formOnly: true };
      if (step.improper && /\d\s+\d/.test(raw.trim())) return { status: 'wrong', code: 'frac_form', msg: 'Same value! Now write it as one fraction, like 11/4.', formOnly: true };
      if (step.mixed && !/^-?\d+\s+\d+\s*\/\s*\d+$/.test(raw.trim().replace(/[−–]/g, '-'))) return { status: 'wrong', code: 'frac_form', msg: 'Same value! Now write it as a mixed number, like 2 3/4.', formOnly: true };
      return { status: 'correct' };
    }
    for (const w of step.wrongs || []) if (req(r, toR(w.v))) return { status: 'wrong', code: w.code, msg: w.msg };
    if (ans.n !== 0 && req(r, rneg(ans))) return { status: 'wrong', code: 'sign', msg: 'Close! The size is right, but check the sign.' };
    return { status: 'wrong', code: 'other', msg: 'Not quite. Try again.' };
  }

  if (step.kind === 'expr') {
    let ast, p;
    try { ast = parse(raw); p = toPoly(ast); }
    catch { return { status: 'invalid', msg: "I can't read that yet. Check the signs and brackets." }; }
    const ans = toPoly(parse(step.answer));
    if (polyEq(p, ans)) {
      const fp = formProblem(ast, step.form || 'simplified');
      if (fp) return { status: 'wrong', code: fp.code, msg: fp.msg, formOnly: true };
      return { status: 'correct' };
    }
    for (const w of step.wrongs || []) {
      let wp;
      try { wp = toPoly(parse(w.v)); } catch { continue; }
      if (polyEq(p, wp)) return { status: 'wrong', code: w.code, msg: w.msg };
    }
    if (Object.keys(ans).length && polyEq(p, pneg(ans))) return { status: 'wrong', code: 'sign', msg: 'Close! Check the signs.' };
    return { status: 'wrong', code: 'other', msg: 'Not quite. Try again.' };
  }
  if (step.kind === 'equation') {
    let p;
    try { p = eqPoly(raw); } catch { p = undefined; }
    if (p === null) return { status: 'invalid', msg: 'Write an equation with one = sign, like 2x + 3 = 15.' };
    if (p === undefined) return { status: 'invalid', msg: "I can't read that yet. Check the signs and brackets." };
    if (!varsOf(p).length) return { status: 'invalid', msg: 'Your equation needs the letter in it.' };
    const ans = eqPoly(step.answer);
    if (sameEquation(p, ans)) return { status: 'correct' };
    for (const w of step.wrongs || []) {
      let wp;
      try { wp = eqPoly(w.v); } catch { continue; }
      if (wp && sameEquation(p, wp)) return { status: 'wrong', code: w.code, msg: w.msg };
    }
    return { status: 'wrong', code: 'equation_setup', msg: 'That equation does not match the story. Read it again one sentence at a time.' };
  }
  throw new Error('unknown step kind ' + step.kind);
}

// Check one step inside a multi-step problem. If the answer isn't one we know for this
// step but is right for a later step (usually the final answer typed into the first
// box), say so instead of "Not quite": status 'ahead' is not counted as a try.
export function checkInProblem(pr, stepIdx, raw) {
  const res = checkStep(pr.steps[stepIdx], raw);
  if (res.status !== 'wrong' || res.code !== 'other') return res;
  const later = pr.steps.slice(stepIdx + 1).findIndex((s) => s.kind === pr.steps[stepIdx].kind && checkStep(s, raw).status === 'correct');
  if (later < 0) return res;
  const last = stepIdx + 1 + later === pr.steps.length - 1;
  return {
    status: 'ahead',
    msg: `${last ? 'That is the answer to the whole problem, nice!' : 'That is the answer to a later part, nice!'} This box asks for one part first: the question just above the box. Type that answer here, then you'll put in the rest.`,
  };
}

// Is a listed wrong answer really different from the right answer?
export function sameAsAnswer(step, v) {
  try {
    if (step.kind === 'choice') return String(v) === String(step.answer);
    if (step.kind === 'number') return req(toR(v), toR(step.answer));
    if (step.kind === 'equation') return sameEquation(eqPoly(v), eqPoly(step.answer));
    return polyEq(toPoly(parse(v)), toPoly(parse(step.answer)));
  } catch { return true; }
}
