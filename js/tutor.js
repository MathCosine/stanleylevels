import * as db from './db.js';
import { MODULES, SKILLS } from './skills/index.js';
import { blankProgress, MASTER_STREAK, SESSION_TARGET } from './engine/mastery.js';
import { esc } from './fmt.js';
import { groupProblems, rates, weekStart, minutes, topMistakes, skillTitle, dayKey } from './stats.js';
import { mistakeName } from './mistakes.js';

const $app = document.getElementById('app');
const T = { me: null, students: [], sid: null, tab: 'overview', timer: null };

const fmtTime = (d) => new Date(d).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const fmtDay = (d) => new Date(d).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
const STATUS = { mastered: 'Mastered', in_progress: 'In progress', review: 'Needs review', not_started: 'Not started' };

(async function boot() {
  await db.initDb();
  T.me = await db.currentProfile().catch(() => null);
  if (!T.me || T.me.role !== 'tutor') { location.href = 'index.html'; return; }
  T.students = await db.listStudents();
  T.sid = new URLSearchParams(location.search).get('student') || T.students[0]?.id || null;
  render();
})();

function shell(inner) {
  const opts = T.students.map((s) => `<option value="${s.id}" ${s.id === T.sid ? 'selected' : ''}>${esc(s.first_name)} (${esc(s.username)})</option>`).join('');
  const tabs = [['overview', 'This week'], ['skills', 'Skill map'], ['sessions', 'Sessions'], ['mistakes', 'Mistake log'], ['report', 'Weekly report'], ['settings', 'Data & privacy']]
    .map(([k, l]) => `<button class="tab ${T.tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('');
  return `${db.mode === 'demo' ? '<div class="banner">Preview mode: data is on this device only.</div>' : ''}
  <div class="t-head"><h1>Stanley Levels · Tutor</h1>
    <div>${T.students.length ? `<select id="stu">${opts}</select>` : 'No students yet'} <button class="mini" id="out">Sign out</button></div></div>
  <nav class="tabs">${tabs}</nav>
  <div class="t-wrap"><div class="panel" id="panel">${inner}</div></div>`;
}

async function render() {
  clearInterval(T.timer);
  if (!T.sid) { $app.innerHTML = shell('<p>No student accounts yet. See README: “Create the accounts”.</p>'); wire(); return; }
  $app.innerHTML = shell('<p class="muted">Loading…</p>');
  wire();
  const panel = document.getElementById('panel');
  try {
    panel.innerHTML = await ({ overview, skills, sessions, mistakes, report, settings })[T.tab]();
    wirePanel();
  } catch (e) {
    console.error(e);
    panel.innerHTML = `<p class="no">Could not load: ${esc(e.message || e)}</p>`;
  }
  if (T.tab === 'overview') T.timer = setInterval(async () => { const p = document.getElementById('panel'); if (p) { p.innerHTML = await overview(); wirePanel(); } }, 20000);
}

function wire() {
  document.querySelectorAll('[data-tab]').forEach((b) => { b.onclick = () => { T.tab = b.dataset.tab; render(); }; });
  const stu = document.getElementById('stu');
  if (stu) stu.onchange = () => { T.sid = stu.value; render(); };
  document.getElementById('out').onclick = async () => { await db.signOut(); location.href = 'index.html'; };
}

// ---------- overview ----------
async function overview() {
  const ws = weekStart();
  const now = new Date();
  const end = new Date(now.getTime() + 86400000);
  const [sess, att] = await Promise.all([db.listSessions(T.sid, ws.toISOString(), end.toISOString()), db.listAttempts(T.sid, ws.toISOString(), end.toISOString())]);
  const probs = groupProblems(att);
  const r = rates(probs);
  const complete = sess.filter((s) => s.problems_done >= (s.target || SESSION_TARGET)).length;
  const fast = probs.filter((p) => p.fast).length;
  const last = sess[sess.length - 1];
  const liveNow = last && !last.ended_at && last.last_active_at && now - new Date(last.last_active_at) < 3 * 60000;
  const lastAtt = att[att.length - 1];
  const recent = att.slice(-40).reverse();
  return `
  <p>${liveNow ? `<span class="live">Practising now: ${esc(skillTitle(lastAtt?.skill_id))} · ${last.problems_done}/${last.target} problems</span>` : `<span class="muted">Not practising right now.${last ? ' Last session: ' + fmtTime(last.started_at) : ''}</span>`}</p>
  <div class="kpis">
    <div class="kpi"><b>${complete} / 4</b><span>sessions completed (week of ${fmtDay(ws)})</span></div>
    <div class="kpi"><b>${minutes(sess)} / 120</b><span>active minutes</span></div>
    <div class="kpi"><b>${r.solved ?? 0}</b><span>problems solved</span></div>
    <div class="kpi"><b>${r.firstTry ?? '–'}%</b><span>right first try, no hints</span></div>
    <div class="kpi"><b>${r.hint ?? '–'}%</b><span>needed a hint</span></div>
    <div class="kpi"><b>${fast}</b><span>very fast answers on multi-step problems (&lt; 3 s)</span></div>
  </div>
  <h3>Latest answers</h3>
  ${recent.length ? `<table class="t"><tr><th>When</th><th>Skill</th><th>Question</th><th>Answer</th><th></th><th>Hints</th><th>Time</th></tr>
  ${recent.map((a) => `<tr><td>${fmtTime(a.created_at)}</td><td>${esc(skillTitle(a.skill_id))}${a.is_review ? ' <span class="st review">review</span>' : ''}</td><td>${esc(a.question || '')}${a.step_count > 1 ? ` <span class="muted">(part ${a.step + 1})</span>` : ''}</td><td>${esc(a.answer)}</td><td>${a.correct ? '<span class="ok">✓</span>' : `<span class="no">✗</span> <span class="muted">${esc(mistakeName(a.mistake_code))}</span>`}</td><td>${a.hints_used || 0}</td><td>${Math.round((a.time_ms || 0) / 1000)} s${a.fast ? ' <span class="flag">fast</span>' : ''}</td></tr>`).join('')}</table>` : '<p class="muted">Nothing yet this week.</p>'}`;
}

// ---------- skill map ----------
async function skills() {
  const data = await db.loadStudent(T.sid);
  T.data = data;
  return MODULES.map((mod) => `
    <h3>${mod.icon} ${esc(mod.title)} <span class="muted">· ${esc(mod.subtitle)}</span>
      <select data-access="${mod.id}" title="Module access">
        ${['auto', 'open', 'locked'].map((m) => `<option value="${m}" ${(data.access[mod.id] || 'auto') === m ? 'selected' : ''}>${{ auto: 'Auto (opens after the previous planet)', open: 'Open now', locked: 'Locked' }[m]}</option>`).join('')}
      </select></h3>
    <table class="t"><tr><th>Skill</th><th>Status</th><th>Streak</th><th>Problems</th><th>Next review</th><th></th></tr>
    ${mod.skills.map((s) => {
      const p = data.progress[s.id] || blankProgress(s.id);
      return `<tr><td>${esc(s.title)}</td><td><span class="st ${p.status}">${STATUS[p.status]}</span></td><td>${p.status === 'mastered' ? '–' : `${p.streak || 0}/${p.status === 'review' ? 2 : MASTER_STREAK}`}</td><td>${p.problems_done || 0}</td><td>${p.next_review_at ? fmtDay(p.next_review_at) : '–'}</td>
      <td>${p.status !== 'mastered' ? `<button class="mini" data-master="${s.id}">Mark mastered</button>` : ''} ${p.status !== 'not_started' ? `<button class="mini" data-reset="${s.id}">Reset</button>` : ''}</td></tr>`;
    }).join('')}</table>`).join('') + '<p class="muted small">Skills open one at a time inside a planet. “Mark mastered” skips a skill; “Reset” starts it again from zero.</p>';
}

// ---------- sessions ----------
async function sessions() {
  const from = new Date(Date.now() - 35 * 86400000);
  const [sess, att] = await Promise.all([db.listSessions(T.sid, from.toISOString(), new Date(Date.now() + 86400000).toISOString()), db.listAttempts(T.sid, from.toISOString(), new Date(Date.now() + 86400000).toISOString())]);
  const bySession = new Map();
  for (const a of att) { if (!bySession.has(a.session_id)) bySession.set(a.session_id, []); bySession.get(a.session_id).push(a); }
  const rows = sess.slice().reverse().map((s) => {
    const r = rates(groupProblems(bySession.get(s.id) || []));
    return `<tr><td>${fmtTime(s.started_at)}</td><td>${Math.round((s.active_seconds || 0) / 60)} min</td><td>${s.problems_done}/${s.target}</td><td>${r.firstTry ?? '–'}%</td><td>${r.hint ?? '–'}%</td><td>${s.ended_at ? 'finished' : s.problems_done ? 'stopped early' : 'not started'}</td></tr>`;
  }).join('');
  return rows ? `<table class="t"><tr><th>Started</th><th>Active time</th><th>Problems</th><th>First try</th><th>Hints</th><th></th></tr>${rows}</table>` : '<p class="muted">No sessions in the last 5 weeks.</p>';
}

// ---------- mistakes ----------
async function mistakes() {
  const from = new Date(Date.now() - 28 * 86400000);
  const att = await db.listAttempts(T.sid, from.toISOString(), new Date(Date.now() + 86400000).toISOString());
  const groups = new Map();
  for (const a of att) {
    if (a.correct) continue;
    const k = a.mistake_code || 'other';
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(a);
  }
  const sorted = [...groups.entries()].sort((a, b) => b[1].length - a[1].length);
  if (!sorted.length) return '<p class="muted">No wrong answers in the last 4 weeks.</p>';
  return '<p class="muted">Last 4 weeks, most common first. “Replay” opens the same problem (same numbers) to go over it live. Nothing is saved in replay.</p>' + sorted.map(([code, list]) => `
    <h3>${esc(mistakeName(code))} <span class="muted">· ${list.length}×</span></h3>
    <table class="t"><tr><th>When</th><th>Question</th><th>He answered</th><th>Template · seed</th><th></th></tr>
    ${list.slice(-5).reverse().map((a) => `<tr><td>${fmtTime(a.created_at)}</td><td>${esc(a.question || '')}</td><td>${esc(a.answer)}</td><td class="muted">${esc(a.template_id)} · ${a.seed}</td><td><a class="mini" target="_blank" href="index.html?replay=${encodeURIComponent(`${a.skill_id}:${a.template_id}:${a.seed}`)}">Replay</a></td></tr>`).join('')}
    </table>`).join('');
}

// ---------- report ----------
async function report() {
  const ws = weekStart();
  const prev = new Date(ws); prev.setDate(prev.getDate() - 7);
  const link = (d) => `report.html?student=${T.sid}&week=${dayKey(d)}`;
  return `<p>The weekly report opens as a printable page. Add your note there, then click <b>Download PDF</b>.</p>
  <p><a class="btn primary" href="${link(ws)}" target="_blank">This week (from ${fmtDay(ws)})</a> <a class="btn" href="${link(prev)}" target="_blank">Last week (from ${fmtDay(prev)})</a></p>
  <p>Other week, starting Monday: <input type="date" id="wk" value="${dayKey(ws)}"> <button class="mini" id="openwk">Open</button></p>`;
}

// ---------- settings ----------
async function settings() {
  return `<h3>Backup</h3><p>Download everything (accounts' first names and usernames, progress, sessions, every answer) as one JSON file.</p>
  <button class="btn primary" id="export">Download backup</button>
  <div class="note-box"><b>Privacy note (plain language)</b><br>
  This site stores only what it needs: a first name, a username, and practice data (answers, time spent, progress). No email address, no surname, no ads and no trackers.
  The data sits in our own Supabase database, readable only by the student's own login and the tutor's login.
  The student's parent or guardian can ask at any time to see a copy of the data or to have it deleted.</div>`;
}

function wirePanel() {
  document.querySelectorAll('[data-access]').forEach((sel) => {
    sel.onchange = async () => { await db.setModuleAccess(T.sid, sel.dataset.access, sel.value); render(); };
  });
  document.querySelectorAll('[data-master]').forEach((b) => {
    b.onclick = async () => {
      const id = b.dataset.master;
      if (!confirm(`Mark “${SKILLS[id].title}” as mastered?`)) return;
      const p = { ...(T.data.progress[id] || blankProgress(id)) };
      const now = new Date().toISOString();
      Object.assign(p, { status: 'mastered', streak: 0, mastered_at: now, first_mastered_at: p.first_mastered_at || now, review_stage: 1, next_review_at: new Date(Date.now() + 86400000).toISOString() });
      await db.saveProgress(T.sid, p);
      render();
    };
  });
  document.querySelectorAll('[data-reset]').forEach((b) => {
    b.onclick = async () => {
      if (!confirm(`Reset “${SKILLS[b.dataset.reset].title}”? Its streak and mastery start over. His past answers stay in the log.`)) return;
      await db.resetSkill(T.sid, b.dataset.reset);
      render();
    };
  });
  const ow = document.getElementById('openwk');
  if (ow) ow.onclick = () => { const v = document.getElementById('wk').value; if (v) window.open(`report.html?student=${T.sid}&week=${dayKey(weekStart(new Date(v + 'T12:00')))}`, '_blank'); };
  const ex = document.getElementById('export');
  if (ex) ex.onclick = async () => {
    const data = await db.exportAll();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = `backup-stanleylevels-${dayKey(new Date())}.json`;
    a.click();
  };
}
