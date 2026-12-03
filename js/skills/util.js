export const H = (text, visual) => ({ text, visual });
export const num = (answer, wrongs = [], extra = {}) => ({ kind: 'number', answer, wrongs, ...extra });
export const expr = (answer, wrongs = [], extra = {}) => ({ kind: 'expr', answer, wrongs, form: 'simplified', ...extra });
export const choice = (choices, answer, wrongs = [], extra = {}) => ({ kind: 'choice', choices, answer, wrongs, ...extra });
export const W = (v, code, msg) => ({ v, code, msg });
export const abs = Math.abs;
