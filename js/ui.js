import { esc } from './fmt.js';

// On-screen keypad for a step (used in practice and in lesson checkpoints).
export function keypad(step) {
  if (step.kind === 'choice') return '';
  const keys = step.kind === 'number'
    ? ['7', '8', '9', '4', '5', '6', '1', '2', '3', '−', '0', '⌫'].concat(step.allowFraction ? ['/', ' '] : [])
    : step.kind === 'equation'
      ? ['7', '8', '9', '+', '4', '5', '6', '−', '1', '2', '3', '(', '0', ...(step.vars || ['x']), ')', '=', '⌫']
      : ['7', '8', '9', '+', '4', '5', '6', '−', '1', '2', '3', '(', '0', ...(step.vars || ['x']), '²', ')', '⌫'];
  return `<div class="keypad ${step.kind}">${keys.map((k) => `<button type="button" class="key${k === '⌫' ? ' back' : ''}" data-key="${esc(k)}"${k === '⌫' ? ' aria-label="delete"' : ''}>${k === ' ' ? 'space' : esc(k)}</button>`).join('')}</div>`;
}

// How a correct answer is shown once a step is done.
export function shownAnswer(step, raw, ex) {
  if (step.kind === 'choice') return step.math ? ex(raw) : esc(raw);
  if (step.kind === 'expr' || step.kind === 'equation') return ex(String(raw).replace(/²/g, '^2'));
  return esc(raw);
}
