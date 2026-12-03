// Mastery gating and spaced review. Pure functions, no UI or database.
export const MASTER_STREAK = 4;   // correct in a row, first try, no hints
export const REMASTER_STREAK = 2; // after a missed review
export const REVIEW_DAYS = [1, 3, 7];
export const SESSION_TARGET = 20; // problems per sitting
const DAY = 86400000;

export function blankProgress(skillId) {
  return { skill_id: skillId, status: 'not_started', streak: 0, review_stage: 0, next_review_at: null, mastered_at: null, first_mastered_at: null, problems_done: 0 };
}

const isMastered = (pr) => pr && pr.status === 'mastered';
export const everMastered = (pr) => !!(pr && pr.first_mastered_at);
export const isDue = (pr, now) => isMastered(pr) && pr.next_review_at && new Date(pr.next_review_at) <= now;

// clean = every step right on the first try with no hints.
// Returns { prog, event } where event is 'mastered' | 'review_passed' | 'review_failed' | null
export function applyResult(prev, clean, now = new Date()) {
  const prog = { ...prev, problems_done: (prev.problems_done || 0) + 1 };
  const iso = now.toISOString();
  if (prog.status === 'mastered') {
    if (clean) {
      if (isDue(prev, now)) {
        const stage = (prog.review_stage || 1) + 1;
        prog.review_stage = stage;
        prog.next_review_at = stage <= REVIEW_DAYS.length ? new Date(now.getTime() + REVIEW_DAYS[stage - 1] * DAY).toISOString() : null;
        return { prog, event: 'review_passed' };
      }
      return { prog, event: null };
    }
    prog.status = 'review';
    prog.streak = 0;
    prog.next_review_at = null;
    return { prog, event: 'review_failed' };
  }
  if (prog.status === 'not_started') prog.status = 'in_progress';
  prog.streak = clean ? (prog.streak || 0) + 1 : 0;
  const need = prog.status === 'review' ? REMASTER_STREAK : MASTER_STREAK;
  if (prog.streak >= need) {
    prog.status = 'mastered';
    prog.streak = 0;
    prog.mastered_at = iso;
    prog.first_mastered_at = prog.first_mastered_at || iso;
    prog.review_stage = 1;
    prog.next_review_at = new Date(now.getTime() + REVIEW_DAYS[0] * DAY).toISOString();
    return { prog, event: 'mastered' };
  }
  return { prog, event: null };
}

export const needed = (pr) => (pr && pr.status === 'review' ? REMASTER_STREAK : MASTER_STREAK);

// Which skills can be practised. access: { moduleId: 'auto' | 'open' | 'locked' }
export function unlockedSkills(modules, progress, access = {}) {
  const out = new Set();
  let prevModuleDone = true;
  for (const mod of modules) {
    const mode = access[mod.id] || 'auto';
    const open = mode === 'open' || (mode === 'auto' && prevModuleDone);
    let prevSkillDone = true;
    for (const s of mod.skills) {
      if (open && prevSkillDone) out.add(s.id);
      prevSkillDone = everMastered(progress[s.id]);
    }
    prevModuleDone = mod.skills.every((s) => everMastered(progress[s.id]));
  }
  return out;
}

// Pick the next problem's skill. index = problems done this session.
export function pickSkill({ modules, progress, access, now = new Date(), index, rng }) {
  const order = modules.flatMap((m) => m.skills.map((s) => s.id));
  const unlocked = unlockedSkills(modules, progress, access);
  // One focus skill per open planet (its first unmastered skill). When Thomas has opened
  // more than one planet, rotate between them in blocks of 5 problems, starting on a
  // different planet each day, so older topics stay fresh.
  const focusList = modules
    .map((m) => m.skills.map((s) => s.id).find((id) => unlocked.has(id) && !isMastered(progress[id])))
    .filter(Boolean);
  const day = Math.floor(now.getTime() / 86400000);
  const focus = focusList.length ? focusList[(Math.floor(index / 5) + day) % focusList.length] : undefined;
  const mastered = order.filter((id) => isMastered(progress[id]));
  const due = mastered.filter((id) => isDue(progress[id], now));
  const reviewTurn = index % 4 === 3;
  if (due.length && (reviewTurn || index % 2 === 1 || !focus)) return { skillId: due[0], isReview: true };
  if ((reviewTurn || !focus) && mastered.length) return { skillId: rng.pick(mastered), isReview: true };
  if (focus) return { skillId: focus, isReview: false };
  return null;
}

export function pickTemplate(skill, lastTemplateId, rng) {
  const options = skill.templates.length > 1 ? skill.templates.filter((t) => t.id !== lastTemplateId) : skill.templates;
  return rng.pick(options).id;
}
