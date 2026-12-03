import negatives from './negatives.js';
import notation from './notation.js';
import variables from './variables.js';
import combining from './combining.js';
import machines from './machines.js';
import fractions from './fractions.js';
import equations from './equations.js';
import powers from './powers.js';
import rates from './rates.js';
import numtheory from './numtheory.js';
import counting from './counting.js';
import geometry from './geometry.js';
import pairs from './pairs.js';
import { makeRng } from '../engine/rng.js';
import { sameAsAnswer } from '../engine/check.js';

// Curriculum order. Add new modules here.
export const MODULES = [negatives, notation, variables, combining, machines, fractions, equations, powers, rates, numtheory, counting, geometry, pairs];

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
    // Drop wrong answers that equal the answer or an earlier wrong answer.
    const kept = [];
    for (const w of step.wrongs || []) {
      if (sameAsAnswer(step, w.v)) continue;
      if (kept.some((k) => String(k.v) === String(w.v) || sameAsAnswer({ ...step, answer: k.v }, w.v))) continue;
      kept.push(w);
    }
    step.wrongs = kept;
  }
  return { ...pr, skillId, templateId, seed, multiStep: !!(t.multiStep || pr.steps.length > 1) };
}
