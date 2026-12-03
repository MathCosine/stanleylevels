// Display helpers. Problems are built with ascii math ("3x^2 - 4"),
// shown to the student as HTML (3x² − 4).
export const MINUS = '−';
export const m = (n) => (n < 0 ? MINUS + -n : String(n));
export const p = (n) => (n < 0 ? `(${MINUS}${-n})` : String(n));

export function term(c, v) {
  if (v === '' || v == null) return String(c);
  if (c === 1) return v;
  if (c === -1) return '-' + v;
  return c + v;
}
// sum([3,'x'],[-2,'y'],[5,'']) -> "3x - 2y + 5"
export function sum(...pairs) {
  let s = '';
  for (const [c, v] of pairs) {
    if (c === 0) continue;
    const t = term(Math.abs(c), v);
    if (!s) s = c < 0 ? '-' + t : t;
    else s += c < 0 ? ' - ' + t : ' + ' + t;
  }
  return s || '0';
}
export function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
export function ex(s) {
  return '<span class="math">' + esc(s)
    .replace(/\^(\d+)/g, '<sup>$1</sup>')
    .replace(/\s*\*\s*/g, ' · ')
    .replace(/-/g, MINUS) + '</span>';
}
// ascii math -> plain readable text (for logs and reports)
export function plain(s) {
  return String(s).replace(/\^2/g, '²').replace(/\^3/g, '³').replace(/\s*\*\s*/g, ' · ').replace(/-/g, MINUS);
}
export function htmlToText(html) {
  return String(html)
    .replace(/<sup>2<\/sup>/g, '²').replace(/<sup>3<\/sup>/g, '³').replace(/<sup>(\d+)<\/sup>/g, '^$1')
    .replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim();
}

// Stacked fraction for display. The hidden slash keeps plain-text copies readable.
export const fr = (n, d) => `<span class="frac"><span>${n}</span><i>/</i><span>${d}</span></span>`;
export const mixedHtml = (w, n, d) => `${w}${fr(n, d)}`;
