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
function tile(kind, negative, name) {
  const label = name || (kind === '1' ? '1' : kind.replace('^2', '²'));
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
    for (let i = 0; i < show; i++) t += tile(g.kind, g.n < 0, g.label);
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
export function sideBySide(leftTitle, leftHtml, rightTitle, rightHtml, { neutral = false } = {}) {
  const [g, b] = neutral ? ['', ''] : [' good', ' bad'];
  return `<div class="vis side"><div><div class="side-t${g}">${leftTitle}</div>${leftHtml}</div><div><div class="side-t${b}">${rightTitle}</div>${rightHtml}</div></div>`;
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

// ---------- more visuals ----------
// Function machine: input → [op] → [op] → output
export function machine(input, ops, output) {
  const boxW = 86, gap = 34, h = 54, y = 18;
  const items = [{ t: input, kind: 'io' }, ...ops.map((o) => ({ t: o, kind: 'op' })), { t: output, kind: 'io' }];
  let x = 6, s = '';
  items.forEach((it, i) => {
    const w = it.kind === 'io' ? 64 : boxW;
    if (it.kind === 'op') {
      s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#14213d"/>`;
      s += `<circle cx="${x + 12}" cy="${y + 12}" r="3" fill="#e07a1f"/><circle cx="${x + w - 12}" cy="${y + 12}" r="3" fill="#e07a1f"/>`;
      s += `<text x="${x + w / 2}" y="${y + h / 2 + 7}" text-anchor="middle" font-size="20" font-weight="700" fill="#fff">${esc(it.t)}</text>`;
    } else {
      s += `<rect x="${x}" y="${y + 6}" width="${w}" height="${h - 12}" rx="21" fill="#fff" stroke="#14213d" stroke-width="2"/>`;
      s += `<text x="${x + w / 2}" y="${y + h / 2 + 7}" text-anchor="middle" font-size="20" font-weight="700" fill="${it.t === '?' ? C.b : C.ink}">${esc(it.t)}</text>`;
    }
    if (i < items.length - 1) s += `<path d="M${x + w + 6} ${y + h / 2} h${gap - 14}" stroke="${C.soft}" stroke-width="2.5"/><path d="M${x + w + gap - 6} ${y + h / 2} l-8 -5 v10 z" fill="${C.soft}"/>`;
    x += w + gap;
  });
  return `<svg class="vis" viewBox="0 0 ${x - gap + 12} ${h + 36}" style="max-width:${x - gap + 12}px">${s}</svg>`;
}

// Fraction bar: n of d parts shaded
export function fractionBar(n, d, { color = C.a, label = true } = {}) {
  const W = 300, H = 34;
  let s = '';
  const whole = Math.max(1, Math.ceil(n / d));
  for (let b = 0; b < whole; b++) {
    for (let i = 0; i < d; i++) {
      const filled = b * d + i < n;
      s += `<rect x="${b * (W + 12) + (i * W) / d}" y="2" width="${W / d}" height="${H}" fill="${filled ? color : '#fff'}" stroke="${C.ink}" stroke-width="1.5"/>`;
    }
  }
  const total = whole * (W + 12);
  if (label) s += `<text x="${total}" y="${H / 2 + 8}" font-size="18" font-weight="700" fill="${C.ink}">${n}/${d}</text>`;
  return `<svg class="vis" viewBox="0 0 ${total + 50} ${H + 6}" style="max-width:${total + 50}px">${s}</svg>`;
}

// Balance scale with labels on each pan
export function balance(left, right) {
  const s = `<line x1="200" y1="30" x2="200" y2="150" stroke="${C.ink}" stroke-width="4"/>
    <path d="M170 150 h60 l-10 14 h-40 z" fill="${C.ink}"/>
    <line x1="60" y1="40" x2="340" y2="40" stroke="${C.ink}" stroke-width="4" stroke-linecap="round"/>
    <circle cx="200" cy="40" r="7" fill="${C.b}"/>
    <line x1="80" y1="40" x2="60" y2="96" stroke="${C.soft}" stroke-width="2"/><line x1="80" y1="40" x2="100" y2="96" stroke="${C.soft}" stroke-width="2"/>
    <line x1="320" y1="40" x2="300" y2="96" stroke="${C.soft}" stroke-width="2"/><line x1="320" y1="40" x2="340" y2="96" stroke="${C.soft}" stroke-width="2"/>
    <path d="M20 96 h120 a60 22 0 0 1 -120 0 z" fill="#dce8fb" stroke="${C.ink}" stroke-width="2"/>
    <path d="M260 96 h120 a60 22 0 0 1 -120 0 z" fill="#fdebd8" stroke="${C.ink}" stroke-width="2"/>
    <text x="80" y="88" text-anchor="middle" font-size="20" font-weight="700" fill="${C.ink}" font-family="Georgia, serif">${esc(left)}</text>
    <text x="320" y="88" text-anchor="middle" font-size="20" font-weight="700" fill="${C.ink}" font-family="Georgia, serif">${esc(right)}</text>`;
  return `<svg class="vis" viewBox="0 0 400 170" style="max-width:400px">${s}</svg>`;
}

// Counting slots: [{label, count}] -> boxes with the number of choices underneath
export function slots(list) {
  const w = 70, gap = 16;
  let s = '';
  list.forEach((sl, i) => {
    const x = 8 + i * (w + gap);
    s += `<rect x="${x}" y="8" width="${w}" height="56" rx="6" fill="#fff" stroke="${C.ink}" stroke-width="2"/>`;
    s += `<text x="${x + w / 2}" y="44" text-anchor="middle" font-size="22" font-weight="700" fill="${C.b}">${esc(sl.count)}</text>`;
    s += `<text x="${x + w / 2}" y="84" text-anchor="middle" font-size="13" fill="${C.soft}">${esc(sl.label)}</text>`;
    if (i < list.length - 1) s += `<text x="${x + w + gap / 2}" y="44" text-anchor="middle" font-size="18" fill="${C.soft}">×</text>`;
  });
  return `<svg class="vis" viewBox="0 0 ${16 + list.length * (w + gap)} 92" style="max-width:${16 + list.length * (w + gap)}px">${s}</svg>`;
}

// 6x6 dice table, optionally highlighting cells whose sum is `sum`
export function diceTable(sum = null) {
  let s = '<table class="dice"><tr><th></th>' + [1, 2, 3, 4, 5, 6].map((b) => `<th>${b}</th>`).join('') + '</tr>';
  for (let a = 1; a <= 6; a++) {
    s += `<tr><th>${a}</th>` + [1, 2, 3, 4, 5, 6].map((b) => `<td class="${sum !== null && a + b === sum ? 'hit' : ''}">${a + b}</td>`).join('') + '</tr>';
  }
  return `<div class="vis">${s}</table></div>`;
}

export function rightTriangle(a, b, c) {
  const s = `<path d="M40 150 L40 30 L250 150 Z" fill="#dce8fb" stroke="${C.ink}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M40 132 h18 v18" fill="none" stroke="${C.ink}" stroke-width="2"/>
    <text x="24" y="96" text-anchor="end" font-size="20" font-weight="700" fill="${C.ink}">${esc(a)}</text>
    <text x="145" y="176" text-anchor="middle" font-size="20" font-weight="700" fill="${C.ink}">${esc(b)}</text>
    <text x="158" y="80" font-size="20" font-weight="700" fill="${C.b}">${esc(c)}</text>`;
  return `<svg class="vis" viewBox="0 0 280 186" style="max-width:280px">${s}</svg>`;
}

export function rhombus(d1, d2) {
  const s = `<path d="M150 10 L270 95 L150 180 L30 95 Z" fill="#e3f1ea" stroke="${C.ink}" stroke-width="2.5"/>
    <line x1="30" y1="95" x2="270" y2="95" stroke="${C.b}" stroke-width="2" stroke-dasharray="6 5"/>
    <line x1="150" y1="10" x2="150" y2="180" stroke="${C.a}" stroke-width="2" stroke-dasharray="6 5"/>
    <text x="210" y="88" text-anchor="middle" font-size="18" font-weight="700" fill="${C.b}">${esc(d1)}</text>
    <text x="160" y="140" font-size="18" font-weight="700" fill="${C.a}">${esc(d2)}</text>`;
  return `<svg class="vis" viewBox="0 0 300 190" style="max-width:300px">${s}</svg>`;
}

export function cylinder(r, h) {
  const s = `<ellipse cx="110" cy="40" rx="70" ry="18" fill="#dce8fb" stroke="${C.ink}" stroke-width="2.5"/>
    <path d="M40 40 V150 A70 18 0 0 0 180 150 V40" fill="#dce8fb" stroke="${C.ink}" stroke-width="2.5"/>
    <path d="M40 150 A70 18 0 0 1 180 150" fill="none" stroke="${C.ink}" stroke-width="1.5" stroke-dasharray="5 5"/>
    <line x1="110" y1="40" x2="180" y2="40" stroke="${C.b}" stroke-width="2.5"/>
    <text x="145" y="32" text-anchor="middle" font-size="17" font-weight="700" fill="${C.b}">r = ${esc(r)}</text>
    <text x="194" y="100" font-size="17" font-weight="700" fill="${C.ink}">h = ${esc(h)}</text>`;
  return `<svg class="vis" viewBox="0 0 260 180" style="max-width:260px">${s}</svg>`;
}

// Two-by-two area model for (a + b)(c + d): rows/cols are labels, cells[r][c] the products.
export function areaGrid(rows, cols, cells) {
  const w = [140, 80], h = [80, 50], left = 50, top = 30;
  let s = '';
  let y = top;
  rows.forEach((rl, i) => {
    let x = left;
    s += `<text x="${left - 12}" y="${y + h[i] / 2 + 7}" text-anchor="end" font-size="18" font-weight="700" fill="${C.ink}">${esc(rl)}</text>`;
    cols.forEach((cl, j) => {
      if (i === 0) s += `<text x="${x + w[j] / 2}" y="${top - 8}" text-anchor="middle" font-size="18" font-weight="700" fill="${C.ink}">${esc(cl)}</text>`;
      const fill = i === j ? (i ? '#fdebd8' : '#dce8fb') : '#e3f1ea';
      s += `<rect x="${x}" y="${y}" width="${w[j]}" height="${h[i]}" fill="${fill}" stroke="${C.ink}" stroke-width="2"/>`;
      s += `<text x="${x + w[j] / 2}" y="${y + h[i] / 2 + 7}" text-anchor="middle" font-size="18" font-weight="700" fill="${C.ink}">${esc(cells[i][j])}</text>`;
      x += w[j];
    });
    y += h[i];
  });
  return `<svg class="vis" viewBox="0 0 ${left + 240} ${top + 144}" style="max-width:${left + 240}px">${s}</svg>`;
}

// ---------- lesson diagrams ----------
// Working shown as a chain of lines, each step joined by an arrow with a short note.
export function chain(lines, notes = []) {
  const W = 480, box = 46, gap = 30, row = box + gap;
  let s = '';
  lines.forEach((t, i) => {
    const y = 6 + i * row;
    const last = i === lines.length - 1;
    s += `<rect x="16" y="${y}" width="${W - 32}" height="${box}" rx="10" fill="${last ? '#e6f2ea' : '#fff'}" stroke="${last ? C.good : '#d9d1c1'}" stroke-width="1.5"/>`;
    s += `<text x="36" y="${y + 30}" font-size="20" font-family="Iowan Old Style, Palatino, Georgia, serif" fill="${last ? '#1f5c3a' : C.ink}" font-weight="${last ? 700 : 400}">${esc(t)}</text>`;
    if (!last) {
      s += `<path d="M46 ${y + box + 3} V${y + row - 6}" fill="none" stroke="${C.b}" stroke-width="2.5" stroke-linecap="round"/>`;
      s += `<path d="M40 ${y + row - 11} L46 ${y + row - 3} L52 ${y + row - 11}" fill="none" stroke="${C.b}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
      if (notes[i]) s += `<text x="64" y="${y + box + 20}" font-size="14" font-weight="700" fill="${C.b}">${esc(notes[i])}</text>`;
    }
  });
  const H = 12 + lines.length * row - gap;
  return `<svg class="vis" viewBox="0 0 ${W} ${H}" style="max-width:${W}px">${s}</svg>`;
}

// A bar split into 10 tenths with p% shaded.
export function percentBar(p, label = `${p}%`) {
  const W = 500, x0 = 20, y = 30, h = 40;
  let s = `<rect x="${x0}" y="${y}" width="${(W * p) / 100}" height="${h}" fill="${C.b}" opacity="0.85"/>`;
  for (let i = 0; i < 10; i++) s += `<rect x="${x0 + (i * W) / 10}" y="${y}" width="${W / 10}" height="${h}" fill="none" stroke="${C.ink}" stroke-width="1.2"/>`;
  s += `<text x="${x0}" y="${y + h + 22}" font-size="14" fill="${C.soft}">0%</text><text x="${x0 + W / 2}" y="${y + h + 22}" text-anchor="middle" font-size="14" fill="${C.soft}">50%</text><text x="${x0 + W}" y="${y + h + 22}" text-anchor="end" font-size="14" fill="${C.soft}">100%</text>`;
  s += `<text x="${x0 + (W * p) / 200}" y="${y - 10}" text-anchor="middle" font-size="17" font-weight="700" fill="${C.b}">${esc(label)}</text>`;
  return `<svg class="vis" viewBox="0 0 ${W + 40} ${y + h + 30}" style="max-width:${W + 40}px">${s}</svg>`;
}

// Ratio a : b of a total, drawn as equal parts.
export function ratioBar(a, b, total, names = ['A', 'B']) {
  const n = a + b, W = 520, x0 = 20, y = 34, h = 42, part = total / n, w = W / n;
  let s = '';
  for (let i = 0; i < n; i++) {
    const mine = i < a;
    s += `<rect x="${x0 + i * w}" y="${y}" width="${w}" height="${h}" fill="${mine ? '#dce8fb' : '#fdebd8'}" stroke="${C.ink}" stroke-width="1.5"/>`;
    s += `<text x="${x0 + i * w + w / 2}" y="${y + 27}" text-anchor="middle" font-size="16" font-weight="700" fill="${C.ink}">${part}</text>`;
  }
  s += `<text x="${x0 + (a * w) / 2}" y="${y - 10}" text-anchor="middle" font-size="15" font-weight="700" fill="${C.a}">${esc(names[0])}: ${a} parts = ${a * part}</text>`;
  s += `<text x="${x0 + a * w + (b * w) / 2}" y="${y - 10}" text-anchor="middle" font-size="15" font-weight="700" fill="${C.b}">${esc(names[1])}: ${b} parts = ${b * part}</text>`;
  s += `<text x="${x0 + W / 2}" y="${y + h + 24}" text-anchor="middle" font-size="14" fill="${C.soft}">${total} shared into ${n} equal parts of ${part}</text>`;
  return `<svg class="vis" viewBox="0 0 ${W + 40} ${y + h + 34}" style="max-width:${W + 40}px">${s}</svg>`;
}

// Two movers on a road: toward each other (meet) or the same way (chase).
export function roadDiagram(gap, a, b, { chase = false, unit = 'km' } = {}) {
  const W = 560, y = 60, L = 60, R = 500;
  let s = `<line x1="20" y1="${y}" x2="${W - 20}" y2="${y}" stroke="#c9c0ad" stroke-width="6" stroke-linecap="round"/>`;
  s += `<circle cx="${L}" cy="${y}" r="13" fill="${C.a}"/><circle cx="${R}" cy="${y}" r="13" fill="${C.b}"/>`;
  s += `<path d="M${L + 20} ${y - 26} h70" fill="none" stroke="${C.a}" stroke-width="3" stroke-linecap="round"/><path d="M${L + 82} ${y - 32} l10 6 l-10 6" fill="none" stroke="${C.a}" stroke-width="3"/>`;
  s += chase
    ? `<path d="M${R + 6} ${y - 26} h40" fill="none" stroke="${C.b}" stroke-width="3" stroke-linecap="round"/><path d="M${R + 38} ${y - 32} l10 6 l-10 6" fill="none" stroke="${C.b}" stroke-width="3"/>`
    : `<path d="M${R - 20} ${y - 26} h-70" fill="none" stroke="${C.b}" stroke-width="3" stroke-linecap="round"/><path d="M${R - 82} ${y - 32} l-10 6 l10 6" fill="none" stroke="${C.b}" stroke-width="3"/>`;
  s += `<text x="${L}" y="${y + 38}" text-anchor="middle" font-size="15" font-weight="700" fill="${C.a}">${a} ${unit}/h</text><text x="${R}" y="${y + 38}" text-anchor="middle" font-size="15" font-weight="700" fill="${C.b}">${b} ${unit}/h</text>`;
  s += `<text x="${(L + R) / 2}" y="${y + 38}" text-anchor="middle" font-size="15" fill="${C.ink}">${gap} ${unit} apart</text>`;
  s += `<text x="${(L + R) / 2}" y="${y + 64}" text-anchor="middle" font-size="15" font-weight="700" fill="${C.ink}">The gap shrinks by ${chase ? `${a} − ${b}` : `${a} + ${b}`} = ${chase ? a - b : a + b} ${unit} every hour</text>`;
  return `<svg class="vis" viewBox="0 0 ${W} ${y + 76}" style="max-width:${W}px">${s}</svg>`;
}

// Items in a repeating cycle, placed around a circle. centre: a label, or a list of lines.
export function cycleWheel(items, centre = '') {
  const cx = 130, cy = 110, r = 78, n = items.length;
  let s = `<path d="M${cx} ${cy - r} A${r} ${r} 0 1 1 ${cx - 0.1} ${cy - r}" fill="none" stroke="#d9d1c1" stroke-width="3"/>`;
  items.forEach((t, i) => {
    const ang = -Math.PI / 2 + (2 * Math.PI * i) / n;
    const x = cx + r * Math.cos(ang), y = cy + r * Math.sin(ang);
    s += `<circle cx="${x}" cy="${y}" r="22" fill="${i === 0 ? C.b : '#fff'}" stroke="${C.ink}" stroke-width="2"/>`;
    s += `<text x="${x}" y="${y + 7}" text-anchor="middle" font-size="19" font-weight="700" fill="${i === 0 ? '#fff' : C.ink}">${esc(t)}</text>`;
  });
  const lines = [].concat(centre || []);
  lines.forEach((t, i) => { s += `<text x="${cx}" y="${cy + 6 + (i - (lines.length - 1) / 2) * 19}" text-anchor="middle" font-size="15" font-weight="700" fill="${C.soft}">${esc(t)}</text>`; });
  return `<svg class="vis" viewBox="0 0 260 220" style="max-width:260px">${s}</svg>`;
}

// Every divisor of p^a · q^b, laid out as a grid (rows: powers of p, columns: powers of q).
export function divisorGrid(p, a, q, b) {
  let s = `<table class="vtable"><tr><th>×</th>${Array.from({ length: b + 1 }, (_, j) => `<th>${q ** j}</th>`).join('')}</tr>`;
  for (let i = 0; i <= a; i++) s += `<tr><th>${p ** i}</th>${Array.from({ length: b + 1 }, (_, j) => `<td>${p ** i * q ** j}</td>`).join('')}</tr>`;
  return `<div class="vis">${s}</table><p class="vis-note">${a + 1} rows × ${b + 1} columns = ${(a + 1) * (b + 1)} divisors of ${p ** a * q ** b}</p></div>`;
}

// The sign rule for × and ÷.
export function signGrid(op = '×') {
  return `<div class="vis"><table class="vtable signs"><tr><th>${op}</th><th>+</th><th>−</th></tr><tr><th>+</th><td class="pos">+</td><td class="neg">−</td></tr><tr><th>−</th><td class="neg">−</td><td class="pos">+</td></tr></table><p class="vis-note">Same signs: positive. Different signs: negative.</p></div>`;
}
