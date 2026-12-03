import * as db from './db.js';
import { MODULES, SKILLS, generate } from './skills/index.js';
import { checkStep } from './engine/check.js';
import { applyResult, blankProgress, unlockedSkills, pickSkill, pickTemplate, needed, isDue, SESSION_TARGET } from './engine/mastery.js';
import { makeRng, randomSeed } from './engine/rng.js';
import { ex, esc, htmlToText } from './fmt.js';
import { ActiveTimer } from './timer.js';
import { dayStreak, weekStart, minutes } from './stats.js';
import { star, mark, PLANET_COLORS } from './icons.js';

const $app = document.getElementById('app');
const timer = new ActiveTimer();
const rng = makeRng(randomSeed());
const touch = matchMedia('(pointer: coarse)').matches;

const S = {
  profile: null, progress: {}, access: {}, xp: 0,
  session: null, problem: null, lastTemplate: null,
  lessonSeen: new Set(), sessionEvents: [], sessionXp: 0, sessionClean: 0,
  weekMinutes: 0, streakDays: 0,
};

// ---------- helpers ----------
const h = (strings, ...vals) => strings.reduce((a, s, i) => a + s + (i < vals.length ? vals[i] : ''), '');
function banner() {
  if (db.mode === 'demo') return '<div class="banner">Preview mode: progress is saved only on this device. Set up Supabase (see README) to save it online.</div>';
  return '';
}
function stars(n, of, popAt = -1) {
  let s = `<span class="dots" aria-label="streak ${n} of ${of}">`;
  for (let i = 0; i < of; i++) s += `<span class="dot${i < n ? ' on' : ''}${i === popAt ? ' pop' : ''}"></span>`;
  return s + '</span>';
}
const statusOf = (id) => S.progress[id]?.status || 'not_started';

// ---------- login ----------
function renderLogin(msg = '') {
  $app.innerHTML = h`${banner()}
  <div class="login">
    <div class="login-sky" aria-hidden="true">${routeArt()}</div>
    <div class="login-card">
      <div class="wordmark">${mark(40, { light: false })}<span>Orbit</span></div>
      <p class="muted">Math practice, one planet at a time.</p>
      <form id="login">
        <label>Username<input name="u" autocomplete="username" autocapitalize="off" spellcheck="false" required></label>
        <label>Password<input name="p" type="password" autocomplete="current-password" required></label>
        <button class="btn big primary" type="submit">Sign in</button>
        <p class="err">${esc(msg)}</p>
      </form>
      ${db.mode === 'demo' ? '<p class="muted small">Preview logins: student / 123456, thomas / 123456 (tutor)</p>' : ''}
    </div>
  </div>`;
  document.getElementById('login').onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    f.querySelector('button').disabled = true;
    try {
      const prof = await db.signIn(f.u.value, f.p.value);
      await afterLogin(prof);
    } catch (err) {
      renderLogin(err.message || 'Could not sign in.');
    }
  };
}

async function afterLogin(prof) {
  S.profile = prof;
  if (prof.role === 'tutor') { location.href = 'tutor.html'; return; }
  const data = await db.loadStudent(prof.id);
  S.progress = data.progress; S.xp = data.xp; S.access = data.access;
  try {
    const since = new Date(Date.now() - 60 * 86400000).toISOString();
    const sessions = await db.listSessions(prof.id, since, new Date(Date.now() + 86400000).toISOString());
    S.streakDays = dayStreak(sessions);
    S.weekMinutes = minutes(sessions.filter((s) => new Date(s.started_at) >= weekStart()));
  } catch (e) { console.warn(e); }
  renderMap();
}

// ---------- mission map ----------
const shortName = (mod) => mod.title.replace(/^Planet\s+/, '');
const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };

// The whole route as one orbit line, planets placed along it.
function routeSvg(unlocked, focusIds) {
  const n = MODULES.length, W = 1000, H = 200;
  const pts = MODULES.map((m, i) => ({ x: 48 + (i * (W - 96)) / (n - 1), y: 92 + Math.sin(i * 0.85 + 0.4) * 40 }));
  let d = `M${pts[0].x} ${pts[0].y}`;
  for (let i = 1; i < n; i++) {
    const a = pts[i - 1], b = pts[i], mx = (a.x + b.x) / 2;
    d += ` C${mx} ${a.y} ${mx} ${b.y} ${b.x} ${b.y}`;
  }
  let s = `<path d="${d}" fill="none" stroke="#ffffff2e" stroke-width="2" stroke-dasharray="1 9" stroke-linecap="round"/>`;
  MODULES.forEach((mod, i) => {
    const { x, y } = pts[i];
    const total = mod.skills.length;
    const done = mod.skills.filter((sk) => statusOf(sk.id) === 'mastered').length;
    const open = mod.skills.some((sk) => unlocked.has(sk.id) || statusOf(sk.id) !== 'not_started');
    const focus = mod.skills.some((sk) => focusIds.has(sk.id));
    const col = PLANET_COLORS[mod.id] || '#3a66c4';
    const r = focus ? 17 : 13;
    const C = 2 * Math.PI * (r + 7);
    if (open) s += `<circle cx="${x}" cy="${y}" r="${r + 7}" fill="none" stroke="#ffffff1a" stroke-width="3"/>`;
    if (done) s += `<circle cx="${x}" cy="${y}" r="${r + 7}" fill="none" stroke="#e2b04a" stroke-width="3" stroke-linecap="round" stroke-dasharray="${(C * done) / total} ${C}" transform="rotate(-90 ${x} ${y})"/>`;
    s += open
      ? `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}"/><path d="M${x - r * 0.62} ${y - r * 0.2} a${r} ${r} 0 0 1 ${r * 0.62} ${-r * 0.62}" stroke="#ffffff70" stroke-width="2.4" fill="none" stroke-linecap="round"/>`
      : `<circle cx="${x}" cy="${y}" r="${r - 2}" fill="#0f1b2d" stroke="#ffffff38" stroke-width="1.5" stroke-dasharray="3 3"/>`;
    if (focus) s += `<circle class="you" cx="${x}" cy="${y}" r="${r + 13}" fill="none" stroke="#e8692c" stroke-width="2"/>`;
    const below = i % 2 === 0 ? y + r + 30 : y - r - 20;
    s += `<text x="${x}" y="${below}" text-anchor="middle" class="rl${open ? ' on' : ''}">${esc(shortName(mod))}</text>`;
  });
  return `<svg class="route" viewBox="0 0 ${W} ${H}" role="img" aria-label="Your route through the planets">${s}</svg>`;
}
function routeArt() {
  const unlocked = new Set();
  return routeSvg(unlocked, new Set());
}

function renderMap() {
  timer.stop();
  const unlocked = unlockedSkills(MODULES, S.progress, S.access);
  const now = new Date();
  const resume = loadResumable();
  const focusIds = new Set(MODULES.map((m) => m.skills.find((sk) => unlocked.has(sk.id) && statusOf(sk.id) !== 'mastered')?.id).filter(Boolean));
  const openMods = [], ahead = [];
  MODULES.forEach((mod) => (mod.skills.some((sk) => unlocked.has(sk.id) || statusOf(sk.id) !== 'not_started') ? openMods : ahead).push(mod));
  const cards = openMods.map((mod, mi) => {
    const mastered = mod.skills.filter((sk) => statusOf(sk.id) === 'mastered').length;
    const items = mod.skills.map((sk, si) => {
      const st = statusOf(sk.id);
      const pr = S.progress[sk.id];
      let badge, cls = '';
      if (st === 'mastered') { badge = isDue(pr, now) ? '<span class="tag-s due">Review due</span>' : star(16, '#d39a2c'); cls = 'm'; }
      else if (st === 'review') badge = '<span class="tag-s due">Practise again</span>';
      else if (!unlocked.has(sk.id)) { badge = ''; cls = 'locked'; }
      else if (st === 'in_progress') { badge = stars(pr.streak || 0, needed(pr)); cls = 'cur'; }
      else { badge = '<span class="tag-s new">Next</span>'; cls = 'cur'; }
      return `<li class="${cls}"><span class="n">${String(si + 1).padStart(2, '0')}</span><span class="t">${esc(sk.title)}</span>${badge}</li>`;
    }).join('');
    const col = PLANET_COLORS[mod.id] || '#3a66c4';
    return `<section class="planet" style="--i:${mi};--c:${col}"><header><span class="pdot"></span><div><h2>${esc(shortName(mod))}</h2><p>${esc(mod.subtitle)}</p></div><span class="count">${mastered}<small>/${mod.skills.length}</small></span></header><ol class="skills">${items}</ol></section>`;
  }).join('');
  const nothing = !pickSkill({ modules: MODULES, progress: S.progress, access: S.access, index: 0, rng });
  $app.innerHTML = h`${banner()}
  <header class="topbar"><div class="topbar-in">
    <div class="wordmark">${mark(28)}<span>Orbit</span></div>
    <div class="stats-row">
      <span><b>${S.xp}</b> XP</span>
      <span><b>${S.streakDays}</b> day streak</span>
      <span><b>${S.weekMinutes}</b>/120 min this week</span>
      <button class="link" id="out">Sign out</button>
    </div>
  </div></header>
  <section class="sky"><div class="sky-in">
    <div class="launch">
      <div><h1>${greeting()}, ${esc(S.profile.first_name)}.</h1>
      <p>${nothing ? 'Everything open is done. Thomas will open the next planet soon.' : resume ? `You are ${resume.problems_done} of ${resume.target} into today's session.` : `Today: ${SESSION_TARGET} problems, about 30 minutes.`}</p></div>
      ${nothing ? '' : `<button class="btn huge accent" id="go">${resume ? 'Continue' : 'Start session'}</button>`}
    </div>
    ${routeSvg(unlocked, focusIds)}
  </div></section>
  <main class="map">
    <h3 class="eyebrow">On your route</h3>
    <div class="planets">${cards}</div>
    ${ahead.length ? `<h3 class="eyebrow">Further out</h3><ul class="ahead">${ahead.map((mod) => `<li style="--c:${PLANET_COLORS[mod.id]}"><span class="pdot"></span>${esc(shortName(mod))}<small>${esc(mod.subtitle)}</small></li>`).join('')}</ul><p class="muted small">Thomas opens new planets as you go.</p>` : ''}
  </main>`;
  document.getElementById('out').onclick = async () => { await db.signOut(); renderLogin(); };
  const go = document.getElementById('go');
  if (go) go.onclick = startSession;
}

// ---------- sessions ----------
const resumeKey = () => `sl_session_${S.profile.id}`;
function loadResumable() {
  try {
    const s = JSON.parse(localStorage.getItem(resumeKey()));
    if (s && !s.ended_at && s.problems_done < s.target && new Date(s.started_at).toDateString() === new Date().toDateString()) return s;
  } catch {}
  return null;
}
function persistSession() {
  S.session.active_seconds = timer.seconds;
  S.session.last_active_at = new Date().toISOString();
  localStorage.setItem(resumeKey(), JSON.stringify(S.session));
  db.saveSession({ ...S.session });
}
setInterval(() => { if (S.session && timer.running) persistSession(); }, 30000);

function startSession() {
  const resume = loadResumable();
  S.session = resume || { id: db.uuid(), student_id: S.profile.id, started_at: new Date().toISOString(), last_active_at: new Date().toISOString(), ended_at: null, active_seconds: 0, problems_done: 0, target: SESSION_TARGET };
  S.sessionEvents = []; S.sessionXp = 0; S.sessionClean = 0;
  timer.start(S.session.active_seconds || 0);
  persistSession();
  nextProblem();
}

function nextProblem() {
  if (S.session.problems_done >= S.session.target) return endSession();
  const pick = pickSkill({ modules: MODULES, progress: S.progress, access: S.access, index: S.session.problems_done, rng });
  if (!pick) return endSession();
  const skill = SKILLS[pick.skillId];
  if (!pick.isReview && statusOf(skill.id) === 'not_started' && !S.lessonSeen.has(skill.id)) {
    S.lessonSeen.add(skill.id);
    return renderLesson(skill, () => launchProblem(skill, pick.isReview));
  }
  launchProblem(skill, pick.isReview);
}

function launchProblem(skill, isReview, fixed = null) {
  const templateId = fixed ? fixed.templateId : pickTemplate(skill, S.lastTemplate, rng);
  const seed = fixed ? fixed.seed : randomSeed();
  S.lastTemplate = templateId;
  const pr = generate(skill.id, templateId, seed);
  S.problem = {
    pr, skill, isReview, uid: db.uuid(), stepIdx: 0, triesThisStep: 0, hintsShown: 0,
    clean: true, stepShownAt: Date.now(), done: false, doneSteps: [], replay: !!fixed?.replay, input: '',
    question: htmlToText(pr.prompt), twin: !!fixed?.twin, entered: false,
  };
  renderProblem();
}

function endSession() {
  timer.stop();
  S.session.ended_at = new Date().toISOString();
  persistSession();
  localStorage.removeItem(resumeKey());
  const mins = Math.round(timer.seconds / 60);
  S.weekMinutes += Math.max(0, mins - Math.round((S.session._countedMin || 0)));
  const mastered = S.sessionEvents.filter((e) => e.event === 'mastered');
  const done = S.session.problems_done;
  $app.innerHTML = h`${banner()}
  <main class="center">
    <div class="card summary">
      ${star(56)}
      <h1>Session done. Nice work.</h1>
      <div class="sum-grid">
        <div><b>${done}</b><span>problems solved</span></div>
        <div><b>${done ? Math.round((100 * S.sessionClean) / Math.max(1, S.sessionEvents.length)) : 0}%</b><span>right first try</span></div>
        <div><b>+${S.sessionXp}</b><span>XP</span></div>
        <div><b>${mins}</b><span>active minutes</span></div>
      </div>
      ${mastered.length ? `<p class="good">Mastered today: ${mastered.map((e) => esc(SKILLS[e.skillId].title)).join(', ')}</p>` : ''}
      <button class="btn big primary" id="back">Back to the map</button>
    </div>
  </main>`;
  S.session = null;
  document.getElementById('back').onclick = () => { S.streakDays = Math.max(S.streakDays, 1); renderMap(); };
}

// ---------- lesson ----------
function renderLesson(skill, then) {
  const t = skill.templates[0];
  const example = generate(skill.id, t.id, 7);
  $app.innerHTML = h`${banner()}
  <main class="center">
    <div class="card lesson">
      <div class="tag">New skill</div>
      <h1>${esc(skill.title)}</h1>
      <ul class="lesson-lines">${skill.lesson.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>
      ${skill.lesson.visual ? skill.lesson.visual() : ''}
      <div class="example">
        <div class="tag soft">Worked example</div>
        <div class="q">${example.prompt}</div>
        ${example.visual || ''}
        <ol>${example.solution.map((l) => `<li>${l}</li>`).join('')}</ol>
      </div>
      <button class="btn big primary" id="ok">Got it</button>
    </div>
  </main>`;
  document.getElementById('ok').onclick = then;
}

// ---------- problem ----------
function keypad(step) {
  if (step.kind === 'choice') return '';
  const keys = step.kind === 'number'
    ? ['7', '8', '9', '4', '5', '6', '1', '2', '3', '−', '0', '⌫'].concat(step.allowFraction ? ['/', ' '] : [])
    : step.kind === 'equation'
      ? ['7', '8', '9', '+', '4', '5', '6', '−', '1', '2', '3', '(', '0', ...(step.vars || ['x']), ')', '=', '⌫']
      : ['7', '8', '9', '+', '4', '5', '6', '−', '1', '2', '3', '(', '0', ...(step.vars || ['x']), '²', ')', '⌫'];
  return `<div class="keypad ${step.kind}">${keys.map((k) => `<button type="button" class="key${k === '⌫' ? ' back' : ''}" data-key="${esc(k)}"${k === '⌫' ? ' aria-label="delete"' : ''}>${k === ' ' ? 'space' : esc(k)}</button>`).join('')}</div>`;
}

function renderProblem() {
  const P = S.problem;
  const { pr, skill } = P;
  const step = pr.steps[P.stepIdx];
  const prog = S.progress[skill.id] || blankProgress(skill.id);
  const n = S.session ? S.session.problems_done : 0;
  const target = S.session ? S.session.target : 1;
  const hints = pr.hints.slice(0, P.hintsShown).map((hh, i) => `<div class="hint${i === P.hintsShown - 1 && P.newHint ? ' fresh' : ''}"><span class="hn">Hint ${i + 1} <i>of 3</i></span><div>${hh.text}${hh.visual || ''}</div></div>`).join('');
  P.newHint = false;
  const fillFrom = S.lastFill ?? (100 * n) / target;
  const fillTo = (100 * n) / target;
  S.lastFill = fillTo;
  const solution = P.solutionShown
    ? `<div class="worked reveal"><span class="hn">Worked solution</span><ol>${pr.solution.map((l, i) => `<li style="--i:${i}">${l}</li>`).join('')}</ol><p class="muted">Read each line. Next you get one like it with new numbers.</p></div>`
    : '';
  const solveBtn = !P.done && P.hintsShown >= 3 && !P.replay;
  const doneSteps = P.doneSteps.map((d) => `<div class="done-step">✓ ${d.label ? d.label + ': ' : ''}<b>${d.shown}</b></div>`).join('');
  let inputArea = '';
  if (!P.done) {
    if (step.kind === 'choice') {
      inputArea = `<div class="choices">${step.choices.map((c) => `<button type="button" class="btn choice" data-choice="${esc(c)}">${step.math ? ex(c) : esc(c)}</button>`).join('')}</div>`;
    } else {
      inputArea = `<form id="ansform" class="answer-row" autocomplete="off">
        <input id="ans" ${touch ? 'inputmode="none"' : ''} autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(P.input)}" placeholder="Your answer" aria-label="Your answer">
        ${step.unit ? `<span class="unit">${esc(step.unit)}</span>` : ''}
        <button class="btn big primary" type="submit">Check</button>
      </form>
      ${step.kind === 'expr' || step.kind === 'equation' ? `<div class="preview">You wrote: <span id="pv">${P.input ? ex(P.input) : '…'}</span></div>` : ''}
      ${keypad(step)}`;
    }
  }
  $app.innerHTML = h`${banner()}
  <header class="topbar"><div class="bar-in">
    ${mark(28)}
    ${P.replay ? '<span>Replay for the tutor. Nothing is saved.</span>' : `
    <div class="track" title="${n} of ${target}"><div class="fill" data-to="${fillTo}" style="width:${fillFrom}%"></div></div>
    <span><b>${n}</b> of ${target}</span><span><b>${S.xp}</b> XP</span>`}
  </div></header>
  <main class="play">
    <div class="skill-line">
      <span class="skill-name">${P.isReview ? '<span class="tag-s due">REVIEW</span> ' : ''}${esc(skill.title)}</span>
      ${!P.isReview && !P.replay ? stars(prog.streak || 0, needed(prog), P.done && P.popDot != null ? P.popDot : -1) : ''}
    </div>
    ${P.twin && !P.done ? '<div class="twin-banner">Your turn: same kind of problem, new numbers.</div>' : ''}
    <div class="card problem${P.entered ? '' : ' enter'}">
      <div class="q">${pr.prompt}</div>
      ${pr.visual || ''}
      ${doneSteps}
      ${!P.done && step.label ? `<div class="step-label">${step.label}</div>` : ''}
      ${inputArea}
      <div id="fb" class="feedback"></div>
      ${hints ? `<div class="hints">${hints}</div>` : ''}
      <div id="example">${solution}${solveBtn && P.offerSolution ? '<div class="offer"><p>Still stuck? That is fine. Let\'s look at the solution together.</p><button class="btn primary" id="solve">Show me the solution</button></div>' : ''}</div>
      <div class="tools">
        ${!P.done ? (solveBtn ? (P.offerSolution ? '' : '<button class="btn ghost" id="solve">Show me the solution</button>') : `<button class="btn ghost" id="stuck">I'm stuck, show a hint</button>`) : ''}
        <button class="btn ghost" id="lesson">See the lesson again</button>
        ${P.replay ? '<button class="btn ghost" id="sol">Show solution</button>' : ''}
      </div>
      ${P.done ? `<div class="next-row">${P.doneMsg || ''}<button class="btn huge primary" id="next">${P.solutionShown ? 'Try one like it' : S.session && S.session.problems_done >= S.session.target ? 'Finish' : 'Next'}</button></div>` : ''}
    </div>
  </main>`;
  P.entered = true;
  const fill = $app.querySelector('.fill');
  if (fill && fillFrom !== fillTo) requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = fillTo + '%'; }));
  $app.querySelectorAll('[data-count]').forEach(countUp);
  wireProblem();
}

function setFeedback(kind, html) {
  const fb = document.getElementById('fb');
  fb.className = 'feedback';
  void fb.offsetWidth; // restart the slide-in animation
  fb.className = 'feedback ' + kind;
  fb.innerHTML = html;
}
// Count a number up from 0 (XP gains). Skipped when Reduce Motion is on.
function countUp(el) {
  const to = Number(el.dataset.count);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !to) { el.textContent = '+' + to; return; }
  const t0 = performance.now(), dur = 600;
  const tick = (t) => {
    const k = Math.min(1, (t - t0) / dur);
    el.textContent = '+' + Math.round(to * (1 - (1 - k) ** 3));
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
function shake(el) {
  if (!el) return;
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}

function wireProblem() {
  const P = S.problem;
  const step = P.pr.steps[P.stepIdx];
  const inp = document.getElementById('ans');
  const pv = document.getElementById('pv');
  const syncPreview = () => { P.input = inp.value; if (pv) pv.innerHTML = inp.value ? ex(inp.value.replace(/²/g, '^2')) : '…'; };
  if (inp) {
    inp.addEventListener('input', syncPreview);
    if (!touch) inp.focus();
    document.getElementById('ansform').onsubmit = (e) => { e.preventDefault(); submit(inp.value); };
    document.querySelectorAll('.key').forEach((b) => {
      b.onclick = () => {
        const k = b.dataset.key;
        if (k === '⌫') inp.value = inp.value.slice(0, -1);
        else inp.value += k;
        syncPreview();
      };
    });
  }
  document.querySelectorAll('[data-choice]').forEach((b) => { b.onclick = () => submit(b.dataset.choice, b); });
  const stuck = document.getElementById('stuck');
  if (stuck) stuck.onclick = () => { if (P.hintsShown < 3) { P.hintsShown++; P.newHint = true; P.clean = false; renderProblem(); } };
  const solve = document.getElementById('solve');
  if (solve) solve.onclick = showSolution;
  document.getElementById('lesson').onclick = () => showLessonOverlay(P.skill);
  const sol = document.getElementById('sol');
  if (sol) sol.onclick = () => { document.getElementById('example').innerHTML = `<div class="worked"><b>Solution</b><ol>${P.pr.solution.map((l) => `<li>${l}</li>`).join('')}</ol></div>`; };
  const next = document.getElementById('next');
  if (next) next.onclick = () => {
    if (P.replay) return launchProblem(P.skill, false, { templateId: P.pr.templateId, seed: randomSeed(), replay: true });
    if (P.solutionShown) return launchProblem(P.skill, P.isReview, { templateId: P.pr.templateId, seed: randomSeed(), twin: true });
    nextProblem();
  };
}

// After all three hints and another miss: walk through the solution, then give a twin
// problem (same template, new numbers) that he has to solve himself.
function showSolution() {
  const P = S.problem;
  if (P.done) return;
  P.solutionShown = true;
  P.done = true;
  P.clean = false;
  if (!P.replay && S.session) {
    db.logAttempt({
      student_id: S.profile.id, session_id: S.session.id, problem_id: P.uid,
      skill_id: P.skill.id, template_id: P.pr.templateId, seed: P.pr.seed,
      step: P.stepIdx, step_count: P.pr.steps.length, try_number: P.triesThisStep + 1,
      answer: '(asked for the solution)', correct: false, hints_used: P.hintsShown, time_ms: Date.now() - P.stepShownAt,
      mistake_code: 'solution_shown', fast: false, is_review: P.isReview,
      question: P.question.slice(0, 300),
    });
    const id = P.skill.id;
    const { prog, event } = applyResult(S.progress[id] || blankProgress(id), false);
    S.progress[id] = prog;
    db.saveProgress(S.profile.id, prog);
    S.sessionEvents.push({ skillId: id, event, clean: false });
    persistSession();
  }
  P.doneMsg = '';
  renderProblem();
}

function showLessonOverlay(skill) {
  const div = document.createElement('div');
  div.className = 'overlay';
  div.innerHTML = `<div class="card lesson"><h2>${esc(skill.title)}</h2><ul class="lesson-lines">${skill.lesson.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>${skill.lesson.visual ? skill.lesson.visual() : ''}<button class="btn big primary">Close</button></div>`;
  div.querySelector('button').onclick = () => div.remove();
  document.body.appendChild(div);
}

function submit(raw, btn) {
  const P = S.problem;
  if (P.done) return;
  const step = P.pr.steps[P.stepIdx];
  const res = checkStep(step, raw);
  if (res.status === 'empty' || res.status === 'invalid') { setFeedback('info', esc(res.msg)); return; }
  const now = Date.now();
  const timeMs = now - P.stepShownAt;
  P.triesThisStep++;
  const correct = res.status === 'correct';
  const fast = P.pr.multiStep && timeMs < 3000;
  if (!P.replay && S.session) {
    db.logAttempt({
      student_id: S.profile.id, session_id: S.session.id, problem_id: P.uid,
      skill_id: P.skill.id, template_id: P.pr.templateId, seed: P.pr.seed,
      step: P.stepIdx, step_count: P.pr.steps.length, try_number: P.triesThisStep,
      answer: String(raw).slice(0, 200), correct, hints_used: P.hintsShown, time_ms: timeMs,
      mistake_code: correct ? null : res.code || 'other', fast, is_review: P.isReview,
      question: P.question.slice(0, 300),
    });
  }
  if (correct) {
    const shown = step.kind === 'choice' ? (step.math ? ex(raw) : esc(raw)) : step.kind === 'expr' || step.kind === 'equation' ? ex(String(raw).replace(/²/g, '^2')) : esc(raw);
    P.doneSteps.push({ label: step.label, shown });
    P.input = '';
    P.offerSolution = false;
    if (P.stepIdx < P.pr.steps.length - 1) {
      P.stepIdx++; P.triesThisStep = 0; P.stepShownAt = now;
      renderProblem();
      document.querySelector('.done-step:last-of-type')?.classList.add('pop');
      setFeedback('good', step.successMsg || 'Right. Now the next part.');
      return;
    }
    return finishProblem(step.successMsg);
  }
  P.clean = false;
  const before = P.hintsShown;
  if (P.triesThisStep >= 2) P.hintsShown = Math.min(3, Math.max(P.hintsShown, P.triesThisStep - 1));
  // A miss with all three hints already on screen: offer the solution.
  const offerNow = before >= 3 && !P.replay && !P.offerSolution;
  if (offerNow) P.offerSolution = true;
  const lead = P.triesThisStep === 1 ? 'Not yet. ' : '';
  if (P.hintsShown !== before || offerNow) { P.newHint = P.hintsShown !== before; renderProblem(); }
  if (btn) document.querySelector(`[data-choice="${CSS.escape(btn.dataset.choice)}"]`)?.classList.add('picked-wrong');
  shake(document.getElementById('ans') || document.querySelector('.choices'));
  setFeedback('wrong', `${lead}${res.msg ? esc(res.msg) : 'Try again.'}${P.hintsShown > before ? ' <b>A hint is below.</b>' : ''}`);
}

function finishProblem(successMsg) {
  const P = S.problem;
  P.done = true;
  if (P.replay) { P.doneMsg = '<p class="good big-msg">✓ Correct!</p>'; return renderProblem(); }
  const id = P.skill.id;
  const prev = S.progress[id] || blankProgress(id);
  const { prog, event } = applyResult(prev, P.clean);
  S.progress[id] = prog;
  P.popDot = P.clean && !P.isReview && prog.status !== 'mastered' ? (prog.streak || 0) - 1 : null;
  db.saveProgress(S.profile.id, prog);
  let gain = P.clean ? 10 : 5;
  if (event === 'mastered') gain += 25;
  if (event === 'review_passed') gain += 5;
  S.xp += gain; S.sessionXp += gain;
  db.saveXp(S.profile.id, S.xp);
  S.sessionEvents.push({ skillId: id, event, clean: P.clean });
  if (P.clean) S.sessionClean++;
  S.session.problems_done++;
  persistSession();
  const praise = P.clean ? rng.pick(['Correct.', 'Right.', 'Yes, that\'s it.', 'Correct, nice work.']) : 'Solved.';
  let extra = '';
  if (event === 'review_failed') extra = '<p class="muted">This one needs a bit more practice. It will come back soon.</p>';
  else if (!P.clean && !P.isReview) extra = `<p class="muted">To count toward mastery it has to be right the first time, with no hints. Here comes another one like it.</p>`;
  P.doneMsg = `<p class="good big-msg">${P.twin && P.clean ? 'You did it yourself.' : praise} <span class="xp"><span data-count="${gain}">+${gain}</span> XP</span></p>${successMsg ? `<p>${successMsg}</p>` : ''}${extra}`;
  renderProblem();
  if (event === 'mastered') celebrate(P.skill);
}

function celebrate(skill) {
  const div = document.createElement('div');
  div.className = 'overlay';
  const rays = Array.from({ length: 12 }, (_, i) => `<i style="--a:${i * 30}deg"></i>`).join('');
  div.innerHTML = `<div class="card celebrate"><div class="burst">${rays}${star(64)}</div><h1>Skill mastered</h1><p>Four in a row with no hints: <b>${esc(skill.title)}</b> is done. It will come back for a quick review in a day.</p><p class="xp">+25 XP</p><button class="btn big primary">Continue</button></div>`;
  div.querySelector('button').onclick = () => div.remove();
  document.body.appendChild(div);
}

// ---------- replay (for the tutor, from the mistake log) ----------
function startReplay(spec) {
  const [skillId, templateId, seed] = spec.split(':');
  const skill = SKILLS[skillId];
  if (!skill) { $app.innerHTML = '<p class="center">Unknown problem.</p>'; return; }
  S.profile = S.profile || { id: 'replay', first_name: '' };
  launchProblem(skill, false, { templateId, seed: Number(seed), replay: true });
}

// ---------- boot ----------
(async function boot() {
  await db.initDb();
  const params = new URLSearchParams(location.search);
  if (params.get('replay')) return startReplay(params.get('replay'));
  let prof = null;
  try { prof = await db.currentProfile(); } catch (e) { console.warn(e); }
  if (prof) await afterLogin(prof); else renderLogin();
})();
