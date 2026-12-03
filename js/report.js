import * as db from './db.js';
import { MODULES, SKILL_ORDER, SKILLS } from './skills/index.js';
import { esc } from './fmt.js';
import { groupProblems, rates, minutes, topMistakes, skillTitle, dayKey, weekStart, dayStreak } from './stats.js';
import { mistakeName } from './mistakes.js';
import { SESSION_TARGET, unlockedSkills } from './engine/mastery.js';

const $app = document.getElementById('app');
const fmtDay = (d) => new Date(d).toLocaleDateString([], { month: 'short', day: 'numeric' });
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function trend(now, before, unit = '%') {
  if (now == null || before == null) return '';
  const d = now - before;
  if (d === 0) return '<span class="trend">same as last week</span>';
  return `<span class="trend">${d > 0 ? '▲' : '▼'} ${Math.abs(d)}${unit} vs last week</span>`;
}

// Minutes per day: one series, one hue, values written under each bar (prints without hover).
function minutesChart(perDay) {
  const W = 330, H = 118, base = 88, left = 8, gap = 10;
  const bw = (W - left * 2 - gap * 6) / 7;
  const max = Math.max(30, ...perDay);
  let s = `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Active minutes per day">`;
  s += `<line x1="${left}" y1="${base}" x2="${W - left}" y2="${base}" stroke="#c9d0dc" stroke-width="1"/>`;
  perDay.forEach((v, i) => {
    const x = left + i * (bw + gap);
    const h = v ? Math.max(3, (v / max) * (base - 12)) : 0;
    if (h) {
      const r = Math.min(4, bw / 2, h);
      s += `<path d="M${x} ${base} V${base - h + r} Q${x} ${base - h} ${x + r} ${base - h} H${x + bw - r} Q${x + bw} ${base - h} ${x + bw} ${base - h + r} V${base} Z" fill="#3a5a9c"/>`;
    }
    s += `<text x="${x + bw / 2}" y="${base + 14}" text-anchor="middle" font-size="10" fill="#4a5878">${DAYS[i]}</text>`;
    s += `<text x="${x + bw / 2}" y="${base + 26}" text-anchor="middle" font-size="10" fill="#1e2a44" font-weight="700">${v}</text>`;
  });
  return s + '</svg>';
}

(async function boot() {
  await db.initDb();
  const me = await db.currentProfile().catch(() => null);
  if (!me || me.role !== 'tutor') { location.href = 'index.html'; return; }
  const q = new URLSearchParams(location.search);
  const students = await db.listStudents();
  const sid = q.get('student') || students[0]?.id;
  const student = students.find((s) => s.id === sid);
  if (!student) { $app.innerHTML = '<p>No student found.</p>'; return; }
  const ws = q.get('week') ? weekStart(new Date(q.get('week') + 'T12:00')) : weekStart();
  const we = new Date(ws); we.setDate(we.getDate() + 7);
  const ps = new Date(ws); ps.setDate(ps.getDate() - 7);
  const sunday = new Date(we); sunday.setDate(sunday.getDate() - 1);

  const [sess, att, prevSess, prevAtt, data, note, histSess] = await Promise.all([
    db.listSessions(sid, ws.toISOString(), we.toISOString()),
    db.listAttempts(sid, ws.toISOString(), we.toISOString()),
    db.listSessions(sid, ps.toISOString(), ws.toISOString()),
    db.listAttempts(sid, ps.toISOString(), ws.toISOString()),
    db.loadStudent(sid),
    db.getNote(sid, dayKey(ws)),
    db.listSessions(sid, new Date(ws.getTime() - 60 * 86400000).toISOString(), we.toISOString()),
  ]);

  const probs = groupProblems(att), prevProbs = groupProblems(prevAtt);
  const r = rates(probs), pr = rates(prevProbs);
  const done = sess.filter((s) => s.problems_done >= (s.target || SESSION_TARGET)).length;
  const mins = minutes(sess), prevMins = minutes(prevSess);
  const perDay = [0, 0, 0, 0, 0, 0, 0];
  for (const s of sess) perDay[(new Date(s.started_at).getDay() + 6) % 7] += Math.round((s.active_seconds || 0) / 60);
  const streak = dayStreak(histSess.filter((s) => new Date(s.started_at) < we), new Date(Math.min(Date.now(), sunday.getTime())));

  const masteredThisWeek = SKILL_ORDER.filter((id) => { const p = data.progress[id]; return p?.first_mastered_at && new Date(p.first_mastered_at) >= ws && new Date(p.first_mastered_at) < we; });
  const practised = new Set(att.map((a) => a.skill_id));
  const inProgress = SKILL_ORDER.filter((id) => practised.has(id) && !masteredThisWeek.includes(id) && ['in_progress', 'review'].includes(data.progress[id]?.status));
  const open = unlockedSkills(MODULES, data.progress, data.access || {});
  const notDone = SKILL_ORDER.filter((id) => open.has(id) && data.progress[id]?.status !== 'mastered');
  const nextFocus = [...notDone.filter((id) => data.progress[id]), ...notDone.filter((id) => !data.progress[id])].slice(0, 3);
  const mistakes = topMistakes(att, 3);
  const fast = probs.filter((p) => p.fast).length;
  const hours = sess.map((s) => new Date(s.started_at).getHours());
  const tod = hours.length ? (() => {
    const b = { morning: 0, afternoon: 0, evening: 0, 'late evening': 0 };
    for (const hh of hours) b[hh < 12 ? 'morning' : hh < 17 ? 'afternoon' : hh < 21 ? 'evening' : 'late evening']++;
    return Object.entries(b).sort((a, c) => c[1] - a[1])[0][0];
  })() : null;

  const effort = [];
  effort.push(done >= 4 ? `Completed all ${done} planned sessions. Great consistency.` : `Completed ${done} of 4 planned sessions. Next step: aim for 4 sittings of about 30 minutes.`);
  if (fast) effort.push(`${fast} answer${fast > 1 ? 's' : ''} on multi-step problems came in under 3 seconds. We are working on slowing down and checking.`);
  else if (r.n) effort.push('Took time on multi-step problems (no very fast answers flagged).');
  const solved = att.filter((a) => a.mistake_code === 'solution_shown').length;
  if (solved) effort.push(`Asked to see a worked solution ${solved} time${solved > 1 ? 's' : ''}, each time followed by a fresh problem of the same kind to solve alone.`);
  if (tod) effort.push(`Mostly practised in the ${tod}.`);

  const status = (id) => data.progress[id]?.status || 'not_started';
  const STATUS = { mastered: 'Mastered', in_progress: 'In progress', review: 'Needs review', not_started: 'Not started' };
  // Skill map: planets he has started, in two balanced columns; the rest as one "coming up" line.
  const skillMap = () => {
    const started = MODULES.filter((m) => m.skills.some((s) => status(s.id) !== 'not_started'));
    const later = MODULES.filter((m) => !started.includes(m));
    const rows = (mods) => mods.map((m) => `<tr><td class="mod" colspan="3">${esc(m.subtitle)}</td></tr>${m.skills.map((s) => `<tr><td>${esc(s.title)}</td><td><span class="status"><span class="sq ${status(s.id)}"></span>${STATUS[status(s.id)]}</span></td><td class="num">${data.progress[s.id]?.problems_done || 0}</td></tr>`).join('')}`).join('');
    const table = (mods) => `<table class="map"><tr><th>Skill</th><th>Status</th><th class="num">Done</th></tr>${rows(mods)}</table>`;
    let left = [], right = [], nl = 0, nr = 0;
    const total = started.reduce((a, m) => a + m.skills.length + 1, 0);
    for (const m of started) { if (nl < total / 2) { left.push(m); nl += m.skills.length + 1; } else { right.push(m); nr += m.skills.length + 1; } }
    const body = !started.length ? '<p class="muted">No skills started yet.</p>' : right.length ? `<div class="two map-cols">${table(left)}${table(right)}</div>` : table(left);
    return body + (later.length ? `<p class="coming"><b>Coming up:</b> ${later.map((m) => esc(m.subtitle)).join(', ')}.</p>` : '');
  };
  const short = (t, n = 80) => (t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t);
  const first = esc(student.first_name);
  const list = (ids) => ids.map((id) => esc(skillTitle(id)));
  const joinWords = (a) => (a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
  let lede = `This week ${first} completed ${done} of 4 planned sessions (${mins} active minute${mins === 1 ? '' : 's'}) and solved ${r.n ? r.solved : 0} problem${r.solved === 1 ? '' : 's'}`;
  lede += r.n ? `. Of all problems tried, ${r.firstTry}% were correct on the first try without hints.` : '.';
  if (masteredThisWeek.length) lede += ` ${masteredThisWeek.length === 1 ? 'One new skill was' : `${masteredThisWeek.length} new skills were`} mastered: ${joinWords(list(masteredThisWeek))}.`;
  if (nextFocus.length) lede += ` Next week's focus is ${joinWords(list(nextFocus))}.`;
  const generated = new Date().toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' });
  const head = (n) => `<div class="letterhead"><div class="org">San Francisco Math Academy<small>AMC 8 preparation</small></div><div class="doc"><b>Weekly progress report</b>Page ${n} of 2</div></div>`;
  const foot = `<div class="foot"><span>Practice data recorded by the Stanley Levels practice site.</span><span>Prepared ${generated}</span></div>`;

  $app.innerHTML = `
  <div class="page">
    ${head(1)}
    <h1>${first}</h1>
    <p class="meta">Week of ${fmtDay(ws)} – ${fmtDay(sunday)}, ${sunday.getFullYear()} · Instructor: Thomas</p>
    <p class="lede">${lede}</p>

    <div class="figs">
      <div class="fig"><b>${done}<small> / 4</small></b><span>Sessions completed</span></div>
      <div class="fig"><b>${mins}<small> / 120</small></b><span>Active minutes</span><em>${trend(mins, prevMins, ' min')}</em></div>
      <div class="fig"><b>${r.n ? r.solved : 0}</b><span>Problems solved</span></div>
      <div class="fig"><b>${streak}</b><span>Day streak</span></div>
    </div>
    <div class="figs">
      <div class="fig"><b>${r.firstTry ?? '–'}${r.n ? '<small>%</small>' : ''}</b><span>Correct on first try</span><em>${trend(r.firstTry, pr.firstTry)}</em></div>
      <div class="fig"><b>${r.hint ?? '–'}${r.n ? '<small>%</small>' : ''}</b><span>Used a hint</span><em>${trend(r.hint, pr.hint)}</em></div>
      <div class="fig"><b>${r.retry ?? '–'}${r.n ? '<small>%</small>' : ''}</b><span>Needed a second try</span><em>${trend(r.retry, pr.retry)}</em></div>
      <div class="fig"><b>${masteredThisWeek.length}</b><span>Skills mastered</span></div>
    </div>

    <div class="two">
      <div>
        <h2>Skills</h2>
        <dl>
          <dt>Mastered this week</dt><dd>${masteredThisWeek.length ? list(masteredThisWeek).join(', ') : '<span class="muted">None this week</span>'}</dd>
          <dt>In progress</dt><dd>${inProgress.length ? list(inProgress).join(', ') : '<span class="muted">–</span>'}</dd>
        </dl>
      </div>
      <div>
        <h2>Active minutes by day</h2>
        ${minutesChart(perDay)}
        <dl><dt>Next week's focus</dt><dd>${nextFocus.length ? list(nextFocus).join(', ') : 'Review and the next topic'}</dd></dl>
      </div>
    </div>

    <h2>What we are working on</h2>
    ${mistakes.length ? `<ul>${mistakes.map((m) => `<li><b>${esc(mistakeName(m.code))}</b> (${m.n} time${m.n === 1 ? '' : 's'}). <span class="ex">For example, “${esc(short(m.example.question || ''))}”, answered ${esc(short(m.example.answer, 30))}.</span></li>`).join('')}</ul>` : '<p class="muted">No repeated mistake patterns this week.</p>'}

    <h2>Effort and pace</h2>
    <ul>${effort.map((e) => `<li>${esc(e)}</li>`).join('')}</ul>

    <h2>Instructor's note</h2>
    <textarea class="note no-print" id="note" placeholder="Type a note for the family. It saves automatically.">${esc(note)}</textarea>
    <div class="note print-only" id="note-print">${esc(note)}</div>
    <div class="sign"><b>Thomas</b><span>Instructor, San Francisco Math Academy</span></div>
    ${foot}
  </div>

  <div class="page">
    ${head(2)}
    <h2>Skill map</h2>
    ${skillMap()}
    <h2>Sessions this week</h2>
    ${sess.length ? `<table><tr><th>Day</th><th>Started</th><th>Active minutes</th><th>Problems</th></tr>${sess.map((s) => `<tr><td>${DAYS[(new Date(s.started_at).getDay() + 6) % 7]}, ${fmtDay(s.started_at)}</td><td>${new Date(s.started_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</td><td>${Math.round((s.active_seconds || 0) / 60)}</td><td>${s.problems_done} of ${s.target}</td></tr>`).join('')}</table>` : '<p class="muted">No sessions this week.</p>'}
    <h2>How to read this report</h2>
    <p><b>Correct on first try</b> counts problems solved with no wrong answers and no hints. A skill is <b>mastered</b> after four such problems in a row, and comes back for short reviews after 1, 3 and 7 days. <b>Active minutes</b> count only time spent working; the timer pauses after a minute without activity.</p>
    ${foot}
  </div>`;

  const ta = document.getElementById('note');
  let t;
  ta.addEventListener('input', () => { document.getElementById('note-print').textContent = ta.value; clearTimeout(t); t = setTimeout(() => db.saveNote(sid, dayKey(ws), ta.value), 600); });
  ta.addEventListener('blur', () => db.saveNote(sid, dayKey(ws), ta.value));
  document.getElementById('pdf').onclick = () => window.print();
  document.title = `${student.first_name} weekly report ${dayKey(ws)}`;
})();
