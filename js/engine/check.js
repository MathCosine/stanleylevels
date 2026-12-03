import { parseNumber, toR, eq as req, neg as rneg } from './rational.js';
import { parse, toPoly, polyEq, pneg, formProblem } from './expr.js';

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
    if (req(r, ans)) return { status: 'correct' };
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
  throw new Error('unknown step kind ' + step.kind);
}

// Is a listed wrong answer really different from the right answer?
export function sameAsAnswer(step, v) {
  try {
    if (step.kind === 'choice') return String(v) === String(step.answer);
    if (step.kind === 'number') return req(toR(v), toR(step.answer));
    return polyEq(toPoly(parse(v)), toPoly(parse(step.answer)));
  } catch { return true; }
}
