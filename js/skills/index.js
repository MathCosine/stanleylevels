import negatives from './negatives.js';
import notation from './notation.js';
import variables from './variables.js';
import combining from './combining.js';
import { makeRng } from '../engine/rng.js';
import { sameAsAnswer } from '../engine/check.js';

// Curriculum order. Add new modules here.
export const MODULES = [negatives, notation, variables, combining];

export const SKILLS = {};
export const SKILL_ORDER = [];
for (const mod of MODULES) for (const s of mod.skills) { s.module = mod.id; SKILLS[s.id] = s; SKILL_ORDER.push(s.id); }

export function findTemplate(skillId, templateId) {
  const s = SKILLS[skillId];
  if (!s) return null;
  return s.templates.find((t) => t.id === templateId) || null;
}

// Build a problem from a template and a seed. Same seed → same problem.
export function generate(skillId, templateId, seed) {
  const t = findTemplate(skillId, templateId);
  if (!t) throw new Error(`unknown template ${skillId}/${templateId}`);
  const pr = t.gen(makeRng(seed));
  for (const step of pr.steps) {
    const seen = new Set();
    step.wrongs = (step.wrongs || []).filter((w) => {
      const key = String(w.v);
      if (seen.has(key) || sameAsAnswer(step, w.v)) return false;
      seen.add(key);
      return true;
    });
  }
  return { ...pr, skillId, templateId, seed, multiStep: !!(t.multiStep || pr.steps.length > 1) };
}
