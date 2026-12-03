// Shared numbers for the student map, the tutor dashboard and the report.
import { SKILLS } from './skills/index.js';

export function groupProblems(attempts) {
  const byId = new Map();
  for (const a of attempts) {
    if (!byId.has(a.problem_id)) byId.set(a.problem_id, { id: a.problem_id, skill_id: a.skill_id, template_id: a.template_id, seed: a.seed, is_review: a.is_review, attempts: [], at: a.created_at });
    byId.get(a.problem_id).attempts.push(a);
  }
  const out = [];
  for (const p of byId.values()) {
    const solvedSteps = new Set(p.attempts.filter((a) => a.correct).map((a) => a.step));
    p.solved = solvedSteps.size >= (p.attempts[0].step_count || 1);
    p.hints = Math.max(0, ...p.attempts.map((a) => a.hints_used || 0));
    p.retried = p.attempts.some((a) => a.try_number > 1);
    p.clean = !p.retried && p.hints === 0 && p.attempts.every((a) => a.correct);
    p.fast = p.attempts.some((a) => a.fast);
    out.push(p);
  }
  return out;
}

export function rates(problems) {
  const n = problems.length;
  if (!n) return { n: 0, firstTry: null, hint: null, retry: null };
  const pct = (k) => Math.round((100 * k) / n);
  return {
    n,
    solved: problems.filter((p) => p.solved).length,
    firstTry: pct(problems.filter((p) => p.clean).length),
    hint: pct(problems.filter((p) => p.hints > 0).length),
    retry: pct(problems.filter((p) => p.retried).length),
  };
}

export function dayKey(d) {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

// Consecutive days (ending today or yesterday) with at least one problem done.
export function dayStreak(sessions, now = new Date()) {
  const days = new Set(sessions.filter((s) => (s.problems_done || 0) > 0).map((s) => dayKey(s.started_at)));
  let d = new Date(now);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

// Monday 00:00 local of the week containing d
export function weekStart(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  const dow = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - dow);
  return x;
}

export const minutes = (sessions) => Math.round(sessions.reduce((a, s) => a + (s.active_seconds || 0), 0) / 60);

export function topMistakes(attempts, k = 3) {
  const counts = new Map();
  for (const a of attempts) {
    if (a.correct || !a.mistake_code || a.mistake_code === 'other' || a.mistake_code === 'solution_shown') continue;
    if (!counts.has(a.mistake_code)) counts.set(a.mistake_code, { code: a.mistake_code, n: 0, example: a });
    counts.get(a.mistake_code).n++;
  }
  return [...counts.values()].sort((a, b) => b.n - a.n).slice(0, k);
}

export const skillTitle = (id) => SKILLS[id]?.title || id;
