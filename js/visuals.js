// Pictures first: small inline SVG/HTML visuals, one palette.
import { m, p, esc } from './fmt.js';
import { parse, toPoly } from './engine/expr.js';

const C = {
  ink: '#1e2a44', soft: '#8a94a8', a: '#2f6fe4', b: '#f08a24', good: '#21a366', bad: '#d64545',
  x: '#2f6fe4', y: '#f08a24', x2: '#16a37f', one: '#8a94a8', xy: '#8b5cf6',
};

// Number line from min to max. points: [{v, label?, color?}], jump: {from, to}
export function numberLine({ min, max, points = [], jump = null, highlightZero = true }) {
  const W = 640, pad = 28, y = 70;
  const n = max - min;
  const sx = (v) => pad + ((v - min) / n) * (W - 2 * pad);
  const every = n <= 24 ? 1 : n <= 48 ? 2 : 5;
  let s = `<svg class="vis" viewBox="0 0 ${W} 110" role="img" aria-label="number line">`;
  s += `<line x1="${pad - 14}" y1="${y}" x2="${W - pad + 14}" y2="${y}" stroke="${C.ink}" stroke-width="2.5"/>`;
  s += `<path d="M${W - pad + 14} ${y} l-10 -6 v12 z" fill="${C.ink}"/><path d="M${pad - 14} ${y} l10 -6 v12 z" fill="${C.ink}"/>`;
  for (let v = min; v <= max; v++) {
    const x = sx(v);
    const big = v % every === 0;
    s += `<line x1="${x}" y1="${y - (big ? 8 : 5)}" x2="${x}" y2="${y + (big ? 8 : 5)}" stroke="${C.ink}" stroke-width="${v === 0 && highlightZero ? 3 : 1.5}"/>`;
    if (big) s += `<text x="${x}" y="${y + 28}" text-anchor="middle" font-size="16" fill="${v === 0 ? C.ink : C.soft}" font-weight="${v === 0 ? 700 : 400}">${m(v)}</text>`;
  }
  if (jump) {
    const x1 = sx(jump.from), x2 = sx(jump.to);
    const mid = (x1 + x2) / 2;
    const h = Math.min(50, 14 + Math.abs(x2 - x1) / 4);
    s += `<path d="M${x1} ${y - 6} Q${mid} ${y - 6 - h * 1.6} ${x2} ${y - 6}" fill="none" stroke="${C.b}" stroke-width="3"/>`;
    const dir = x2 > x1 ? -1 : 1;
    s += `<path d="M${x2} ${y - 6} l${dir * 10} -8 l${dir * 2} 10 z" fill="${C.b}"/>`;
    if (jump.label) s += `<text x="${mid}" y="${y - 10 - h * 0.85}" text-anchor="middle" font-size="16" font-weight="700" fill="${C.b}">${esc(jump.label)}</text>`;
  }
  for (const pt of points) {
    const x = sx(pt.v);
    s += `<circle cx="${x}" cy="${y}" r="8" fill="${pt.color || C.a}"/>`;
    if (pt.label) s += `<text x="${x}" y="${y - 16}" text-anchor="middle" font-size="16" font-weight="700" fill="${pt.color || C.a}">${esc(pt.label)}</text>`;
  }
  return s + '</svg>';
}

// Pattern table that shows why negative × negative is positive.
// rows: list of b values; hideLast: show "?" on the last row.
export function multPattern(a, rows, { hideLast = false, note = '' } = {}) {
  let s = '<table class="pattern">';
  rows.forEach((b, i) => {
    const last = i === rows.length - 1;
    const val = hideLast && last ? '?' : m(a * b);
    const cls = a * b < 0 ? 'neg' : a * b > 0 ? 'pos' : '';
    s += `<tr><td>${p(a)}</td><td>×</td><td>${p(b)}</td><td>=</td><td class="${hideLast && last ? 'q' : cls}">${val}</td></tr>`;
  });
  s += '</table>';
  if (note) s += `<p class="vis-note">${note}</p>`;
  return `<div class="vis">${s}</div>`;
}

// Algebra tiles. groups: [{n, kind}] where kind is 'x', 'y', 'x^2', '1', 'xy', ...
function tile(kind, negative) {
  const label = kind === '1' ? '1' : kind.replace('^2', '²');
  const size = kind === '1' ? 26 : kind.includes('^2') ? 58 : 44;
  const color = kind === '1' ? C.one : kind === 'x^2' ? C.x2 : kind === 'x' ? C.x : kind === 'y' ? C.y : C.xy;
  const fs = kind === '1' ? 13 : 18;
  return `<span class="tile${negative ? ' negt' : ''}" style="width:${size}px;height:${size}px;--c:${color};font-size:${fs}px">${negative ? '−' : ''}${esc(label)}</span>`;
}
export function tiles(groups, { cap = 12 } = {}) {
  const parts = groups.map((g) => {
    const k = Math.abs(g.n);
    const show = Math.min(k, cap);
    let t = '';
    for (let i = 0; i < show; i++) t += tile(g.kind, g.n < 0);
    if (k > cap) t += `<span class="tile-more">… ${k} in all</span>`;
    return `<span class="tile-group">${t}</span>`;
  });
  return `<div class="vis tiles">${parts.join('<span class="tile-plus">+</span>')}</div>`;
}

// Tiles straight from an expression, keeping its terms in the order written.
export function tilesFor(expr) {
  const groups = [];
  const walk = (n, sign) => {
    if (n.k === 'add') { walk(n.a, sign); walk(n.b, sign); }
    else if (n.k === 'sub') { walk(n.a, sign); walk(n.b, -sign); }
    else if (n.k === 'paren') walk(n.a, sign);
    else {
      const poly = toPoly(n);
      for (const key in poly) {
        const c = poly[key].n * sign;
        groups.push({ n: c, kind: key === '' ? '1' : key.replace('*', '') });
      }
    }
  };
  walk(parse(expr), 1);
  return tiles(groups);
}

// Two panels side by side: "can combine" vs "cannot".
export function sideBySide(leftTitle, leftHtml, rightTitle, rightHtml) {
  return `<div class="vis side"><div><div class="side-t good">${leftTitle}</div>${leftHtml}</div><div><div class="side-t bad">${rightTitle}</div>${rightHtml}</div></div>`;
}

// Area model for k(a + b): parts = [{label, w}] widths in px, inside = labels or '?'
export function areaModel(k, parts, inside) {
  const H = 80, left = 50, top = 30;
  let x = left, s = '';
  const total = parts.reduce((a, b) => a + b.w, 0);
  parts.forEach((pt, i) => {
    s += `<rect x="${x}" y="${top}" width="${pt.w}" height="${H}" fill="${i % 2 ? '#fdebd8' : '#dce8fb'}" stroke="${C.ink}" stroke-width="2"/>`;
    s += `<text x="${x + pt.w / 2}" y="${top - 8}" text-anchor="middle" font-size="18" font-weight="700" fill="${C.ink}">${esc(pt.label)}</text>`;
    s += `<text x="${x + pt.w / 2}" y="${top + H / 2 + 7}" text-anchor="middle" font-size="20" font-weight="700" fill="${C.ink}">${esc(inside[i])}</text>`;
    x += pt.w;
  });
  s += `<text x="${left - 12}" y="${top + H / 2 + 7}" text-anchor="end" font-size="20" font-weight="700" fill="${C.ink}">${esc(k)}</text>`;
  return `<svg class="vis" viewBox="0 0 ${left + total + 20} ${top + H + 14}" style="max-width:${left + total + 20}px">${s}</svg>`;
}

// Small table (used for tables of values).
export function valueTable(rule, xs, ys) {
  let s = `<table class="vtable"><tr><th>x</th>${xs.map((x) => `<td>${m(x)}</td>`).join('')}</tr>`;
  s += `<tr><th>${rule}</th>${ys.map((y) => `<td>${y}</td>`).join('')}</tr></table>`;
  return `<div class="vis">${s}</div>`;
}
