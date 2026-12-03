// For every template: 1000 random seeds. The checker must accept the
// solver's answer, reject each listed wrong answer, and answers must be clean.
import { MODULES, SKILLS, generate } from '../js/skills/index.js';
import { checkStep } from '../js/engine/check.js';
import { toR } from '../js/engine/rational.js';
import { MISTAKES } from '../js/mistakes.js';
import { LESSONS } from '../js/lessons.js';
import { applyResult, blankProgress, unlockedSkills, pickSkill } from '../js/engine/mastery.js';
import { makeRng } from '../js/engine/rng.js';
import { polyToStr, polyOf } from '../js/engine/expr.js';

const SEEDS = 1000;
let failures = 0, checks = 0;
const fail = (msg) => { failures++; if (failures <= 40) console.error('FAIL', msg); };
const unknownCodes = new Set();

for (const mod of MODULES) {
  for (const skill of mod.skills) {
    if (!skill.lesson || !skill.lesson.lines?.length) fail(`${skill.id}: no lesson`);
    const L = LESSONS[skill.id];
    if (!L || !L.idea || !L.why || !L.check || !L.trap || !Array.isArray(L.steps) || L.steps.length < 2) fail(`${skill.id}: guided lesson needs idea, why, check, 2+ steps and a trap (js/lessons.js)`);
    if (L && L.words && !L.words.every((w) => Array.isArray(w) && w.length === 2 && w[0] && w[1])) fail(`${skill.id}: each key word needs a word and a meaning`);
    checks++;
    for (const t of skill.templates) {
      let wrongTotal = 0;
      for (let seed = 1; seed <= SEEDS; seed++) {
        const where = `${skill.id}/${t.id} seed ${seed}`;
        let pr;
        try { pr = generate(skill.id, t.id, seed); } catch (e) { fail(`${where}: generator threw ${e.message}`); continue; }
        const again = generate(skill.id, t.id, seed);
        if (JSON.stringify(again.steps) !== JSON.stringify(pr.steps)) fail(`${where}: not deterministic`);
        if (!pr.prompt) fail(`${where}: no prompt`);
        if (!Array.isArray(pr.hints) || pr.hints.length !== 3) fail(`${where}: needs 3 hints`);
        if (!Array.isArray(pr.solution) || !pr.solution.length) fail(`${where}: no solution`);
        if (/undefined|NaN/.test(pr.prompt + JSON.stringify(pr.steps) + pr.hints.map((h) => h.text).join() + pr.solution.join())) fail(`${where}: undefined/NaN in text: ${pr.prompt}`);
        // Shown text writes negative numbers with a real minus sign (−), not a hyphen.
        const shown = [pr.prompt, ...pr.solution, ...pr.hints.map((h) => h.text), ...pr.steps.flatMap((x) => [x.label || '', x.successMsg || '', ...x.wrongs.map((w) => w.msg)])];
        const hy = shown.map((x) => String(x).replace(/<[^>]+>/g, '')).find((x) => /(^|[\s(×÷=:+])-\d/.test(x));
        if (hy) fail(`${where}: hyphen used as a minus sign: ${hy}`);
        for (const step of pr.steps) {
          checks++;
          const ansText = step.kind === 'expr' ? polyToStr(polyOf(step.answer)) : String(step.answer);
          const res = checkStep(step, step.kind === 'expr' ? step.answer : step.answer);
          if (res.status !== 'correct') fail(`${where}: answer ${step.answer} rejected (${res.status} ${res.msg})`);
          if (step.kind === 'number') {
            const r = toR(step.answer);
            if (r.d !== 1 && !step.allowFraction) fail(`${where}: non-integer answer ${ansText}`);
            if (Math.abs(r.n) > 1000) fail(`${where}: ugly answer ${ansText}`);
          }
          if (step.kind === 'choice' && !step.choices.map(String).includes(String(step.answer))) fail(`${where}: answer not among choices`);
          if (step.kind === 'choice' && new Set(step.choices.map(String)).size !== step.choices.length) fail(`${where}: duplicate choices ${step.choices}`);
          for (const w of step.wrongs) {
            wrongTotal++;
            checks++;
            const wr = checkStep(step, String(w.v));
            if (wr.status !== 'wrong') fail(`${where}: wrong answer ${w.v} not rejected (${wr.status})`);
            else if (wr.code !== w.code && !wr.formOnly) fail(`${where}: wrong answer ${w.v} got code ${wr.code}, expected ${w.code}`);
            if (!MISTAKES[w.code]) unknownCodes.add(w.code);
          }
        }
      }
      if (wrongTotal === 0 && !['M2g1'].includes(t.id)) fail(`${skill.id}/${t.id}: no known wrong answers at all`);
    }
  }
}
if (unknownCodes.size) fail('mistake codes missing from js/mistakes.js: ' + [...unknownCodes].join(', '));

// Mastery rules
{
  let pr = blankProgress('N1');
  for (let i = 0; i < 3; i++) pr = applyResult(pr, true).prog;
  if (pr.status === 'mastered') fail('mastered after 3');
  pr = applyResult(pr, false).prog;
  if (pr.streak !== 0) fail('miss did not reset streak');
  let ev;
  for (let i = 0; i < 4; i++) ({ prog: pr, event: ev } = applyResult(pr, true));
  if (pr.status !== 'mastered' || ev !== 'mastered') fail('not mastered after 4 clean');
  const later = new Date(Date.now() + 2 * 86400000);
  ({ prog: pr, event: ev } = applyResult(pr, true, later));
  if (ev !== 'review_passed' || pr.review_stage !== 2) fail('review not passed');
  ({ prog: pr, event: ev } = applyResult(pr, false, later));
  if (pr.status !== 'review') fail('failed review should need review');
  pr = applyResult(pr, true).prog; pr = applyResult(pr, true).prog;
  if (pr.status !== 'mastered') fail('re-mastery should take 2');
  checks += 6;
}
{
  const progress = {};
  const u = unlockedSkills(MODULES, progress, {});
  if (!u.has('N1') || u.has('N2') || u.has('M0a')) fail('unlock: only N1 at start');
  const u2 = unlockedSkills(MODULES, progress, { M0: 'open' });
  if (!u2.has('M0a') || u2.has('M0b')) fail('unlock: open module gives its first skill');
  const pick = pickSkill({ modules: MODULES, progress, access: {}, index: 0, rng: makeRng(1) });
  if (pick.skillId !== 'N1') fail('first pick should be N1');
  checks += 3;
}

console.log(`${Object.keys(SKILLS).length} skills, ${MODULES.flatMap((m) => m.skills).reduce((a, s) => a + s.templates.length, 0)} templates, ${checks} checks, ${failures} failures`);
process.exit(failures ? 1 : 0);
