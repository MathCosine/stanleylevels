// Data layer. Supabase when configured; otherwise a local "preview mode"
// so the site can be tried before Supabase is set up (clearly labelled,
// progress stays on that device only).
import { SUPABASE_URL, SUPABASE_ANON_KEY, LOGIN_DOMAIN } from './config.js';

export let mode = 'demo';
let sb = null;

export const uuid = () => (crypto.randomUUID ? crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16); }));

const toEmail = (u) => `${String(u).trim().toLowerCase()}@${LOGIN_DOMAIN}`;
const PROGRESS_COLS = ['skill_id', 'status', 'streak', 'review_stage', 'next_review_at', 'mastered_at', 'first_mastered_at', 'problems_done'];

// ---------------- write queue (survives a dropped connection) ----------------
const QKEY = 'sl_queue';
const qload = () => { try { return JSON.parse(localStorage.getItem(QKEY)) || []; } catch { return []; } };
const qsave = (q) => localStorage.setItem(QKEY, JSON.stringify(q));
export const pendingWrites = () => qload().length;
let onStatus = () => {};
export const setStatusListener = (fn) => { onStatus = fn; };

async function exec(op) {
  const opts = { onConflict: op.onConflict };
  if (op.ignoreDup) opts.ignoreDuplicates = true;
  const { error } = await sb.from(op.table).upsert(op.row, opts);
  if (error) throw error;
}
async function flush() {
  let q = qload();
  if (!q.length) return;
  const rest = [];
  for (const op of q) {
    try { await exec(op); } catch (e) {
      op.tries = (op.tries || 0) + 1;
      if (op.tries < 50) rest.push(op); else console.warn('dropping write after 50 tries', op, e);
    }
  }
  qsave(rest);
  onStatus(rest.length);
}
async function write(op) {
  if (mode === 'demo') return demo.write(op);
  const q = qload();
  if (q.length) { q.push(op); qsave(q); return flush(); }
  try { await exec(op); } catch (e) {
    console.warn('write failed, queued', e);
    q.push(op); qsave(q); onStatus(q.length);
  }
}
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => flush());
  setInterval(() => { if (mode === 'supabase' && qload().length) flush(); }, 20000);
}

// ---------------- preview (demo) store ----------------
const DKEY = 'sl_demo_db';
const demo = {
  db() {
    let d;
    try { d = JSON.parse(localStorage.getItem(DKEY)); } catch { d = null; }
    if (!d) {
      d = {
        users: [
          { email: toEmail('stanley'), password: '123456', id: 'demo-stanley' },
          { email: toEmail('thomas'), password: '123456', id: 'demo-thomas' },
        ],
        profiles: [
          { id: 'demo-stanley', username: 'stanley', first_name: 'Stanley', role: 'student' },
          { id: 'demo-thomas', username: 'thomas', first_name: 'Thomas', role: 'tutor' },
        ],
        student_state: [], skill_progress: [], module_access: [], sessions: [], attempts: [], report_notes: [],
      };
      localStorage.setItem(DKEY, JSON.stringify(d));
    }
    return d;
  },
  save(d) { localStorage.setItem(DKEY, JSON.stringify(d)); },
  write(op) {
    const d = this.db();
    const keys = op.onConflict.split(',');
    const t = d[op.table];
    const i = t.findIndex((r) => keys.every((k) => r[k] === op.row[k]));
    if (i >= 0) { if (!op.ignoreDup) t[i] = { ...t[i], ...op.row }; }
    else t.push({ created_at: new Date().toISOString(), ...op.row });
    this.save(d);
  },
  rows(table, pred = () => true) { return this.db()[table].filter(pred); },
};

// ---------------- public API ----------------
export async function initDb() {
  if (SUPABASE_URL && SUPABASE_ANON_KEY) {
    const { createClient } = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm');
    sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
    mode = 'supabase';
    flush();
  } else mode = 'demo';
  return mode;
}

async function profileFor(id) {
  if (mode === 'demo') return demo.rows('profiles', (p) => p.id === id)[0] || null;
  const { data, error } = await sb.from('profiles').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

export async function signIn(username, password) {
  if (mode === 'demo') {
    const u = demo.db().users.find((x) => x.email === toEmail(username) && x.password === password);
    if (!u) throw new Error('Wrong username or password.');
    localStorage.setItem('sl_demo_user', u.id);
    return profileFor(u.id);
  }
  const { data, error } = await sb.auth.signInWithPassword({ email: toEmail(username), password });
  if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Wrong username or password.' : error.message);
  const prof = await profileFor(data.user.id);
  if (!prof) throw new Error('This account has no profile yet. Ask your tutor.');
  return prof;
}

export async function currentProfile() {
  if (mode === 'demo') { const id = localStorage.getItem('sl_demo_user'); return id ? profileFor(id) : null; }
  const { data } = await sb.auth.getSession();
  if (!data.session) return null;
  return profileFor(data.session.user.id);
}

export async function signOut() {
  if (mode === 'demo') { localStorage.removeItem('sl_demo_user'); return; }
  await sb.auth.signOut();
}

async function select(table, filters = {}, { order, range } = {}) {
  if (mode === 'demo') {
    let rows = demo.rows(table, (r) => Object.entries(filters).every(([k, v]) => {
      if (k.endsWith('>=')) return r[k.slice(0, -2)] >= v;
      if (k.endsWith('<')) return r[k.slice(0, -1)] < v;
      return r[k] === v;
    }));
    if (order) rows.sort((a, b) => (a[order] < b[order] ? -1 : a[order] > b[order] ? 1 : 0));
    return rows;
  }
  const all = [];
  for (let from = 0; ; from += 1000) {
    let q = sb.from(table).select('*');
    for (const [k, v] of Object.entries(filters)) {
      if (k.endsWith('>=')) q = q.gte(k.slice(0, -2), v);
      else if (k.endsWith('<')) q = q.lt(k.slice(0, -1), v);
      else q = q.eq(k, v);
    }
    if (order) q = q.order(order, { ascending: true });
    q = q.range(from, from + 999);
    const { data, error } = await q;
    if (error) throw error;
    all.push(...data);
    if (data.length < 1000 || range === 'first') break;
  }
  return all;
}

export async function loadStudent(studentId) {
  const [progress, state, access] = await Promise.all([
    select('skill_progress', { student_id: studentId }),
    select('student_state', { student_id: studentId }),
    select('module_access', { student_id: studentId }),
  ]);
  const prog = {};
  for (const r of progress) prog[r.skill_id] = r;
  const acc = {};
  for (const r of access) acc[r.module_id] = r.mode;
  return { progress: prog, xp: state[0]?.xp || 0, access: acc };
}

export function saveProgress(studentId, prog) {
  const row = { student_id: studentId, updated_at: new Date().toISOString() };
  for (const c of PROGRESS_COLS) row[c] = prog[c] ?? null;
  return write({ table: 'skill_progress', row, onConflict: 'student_id,skill_id' });
}
export const saveXp = (studentId, xp) => write({ table: 'student_state', row: { student_id: studentId, xp, updated_at: new Date().toISOString() }, onConflict: 'student_id' });
export const logAttempt = (row) => write({ table: 'attempts', row: { id: uuid(), created_at: new Date().toISOString(), ...row }, onConflict: 'id', ignoreDup: true });
export const saveSession = (row) => write({ table: 'sessions', row, onConflict: 'id' });

export const listSessions = (studentId, fromIso, toIso) => select('sessions', { student_id: studentId, 'started_at>=': fromIso, 'started_at<': toIso }, { order: 'started_at' });
export const listAttempts = (studentId, fromIso, toIso) => select('attempts', { student_id: studentId, 'created_at>=': fromIso, 'created_at<': toIso }, { order: 'created_at' });
export const listStudents = async () => (await select('profiles', { role: 'student' })).sort((a, b) => a.first_name.localeCompare(b.first_name));

export const setModuleAccess = (studentId, moduleId, m) => write({ table: 'module_access', row: { student_id: studentId, module_id: moduleId, mode: m }, onConflict: 'student_id,module_id' });

export async function resetSkill(studentId, skillId) {
  if (mode === 'demo') {
    const d = demo.db();
    d.skill_progress = d.skill_progress.filter((r) => !(r.student_id === studentId && r.skill_id === skillId));
    demo.save(d);
    return;
  }
  const { error } = await sb.from('skill_progress').delete().eq('student_id', studentId).eq('skill_id', skillId);
  if (error) throw error;
}

export async function getNote(studentId, weekStart) {
  const rows = await select('report_notes', { student_id: studentId, week_start: weekStart });
  return rows[0]?.note || '';
}
export const saveNote = (studentId, weekStart, note) => write({ table: 'report_notes', row: { student_id: studentId, week_start: weekStart, note, updated_at: new Date().toISOString() }, onConflict: 'student_id,week_start' });

export async function exportAll() {
  const out = { exported_at: new Date().toISOString(), mode };
  for (const t of ['profiles', 'student_state', 'skill_progress', 'module_access', 'sessions', 'attempts', 'report_notes']) out[t] = await select(t);
  return out;
}
