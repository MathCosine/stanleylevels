// Guided lesson for one skill: big idea → why it works → method → worked example →
// checkpoint → watch out → one more worked example and checkpoint for each other kind of
// problem (up to 3 in all) → summary.
// Checkpoints use the real answer checker and mistake messages but are not scored.
// The first time through, nothing can be skipped. Reopened later (review), he can move freely.
import { generate } from './skills/index.js';
import { checkInProblem } from './engine/check.js';
import { randomSeed } from './engine/rng.js';
import { LESSONS } from './lessons.js';
import { mistakeName } from './mistakes.js';
import { ex, esc } from './fmt.js';
import { keypad, shownAnswer } from './ui.js';
import { build } from './anim.js';

export let current = null; // the lesson on screen (read by the automated test)

const STAGE_NAMES = { idea: 'Big idea', why: 'Why it works', method: 'How to', example: 'Example', check: 'Checkpoint', trap: 'Watch out', ready: 'Summary' };

function newCheckpoint(skill, templateId) {
  return { pr: generate(skill.id, templateId, randomSeed()), stepIdx: 0, tries: 0, hints: 0, doneSteps: [], input: '', solved: false, showSol: false, fb: null, misses: 0 };
}

function wrongShown(step, v) {
  return step.kind === 'expr' || step.kind === 'equation' ? ex(String(v)) : esc(String(v));
}

// saveKey (first time only): where the lesson remembers how far he got, so a reload or a
// closed tab picks up at the same step instead of starting the whole lesson again.
export function runLesson({ root, skill, review = false, onDone, onClose, saveKey = null }) {
  const L = LESSONS[skill.id] || { idea: '', steps: [], trap: '' };
  const tpls = skill.templates;
  // One worked example and checkpoint per kind of problem: up to 3, spread across the
  // skill's templates, and always at least 2.
  const k = Math.min(3, tpls.length);
  const picks = k === 1 ? [tpls[0], tpls[0]] : Array.from({ length: k }, (_, i) => tpls[Math.round((i * (tpls.length - 1)) / (k - 1))]);
  // Pick worked examples that show the whole method: the seed (from a fixed list, so
  // the lesson is the same every time) with the most solution lines and real numbers in
  // it, so the example is never a bare case like x + x.
  const richest = (tid, avoid) => {
    let best = null, score = -1;
    for (let seed = 1; seed <= 40; seed++) {
      const pr = generate(skill.id, tid, seed);
      if (avoid.some((a) => a.prompt === pr.prompt)) continue;
      const text = pr.prompt.replace(/<sup>.*?<\/sup>/g, '').replace(/<[^>]+>/g, '');
      const nums = (text.match(/\d+/g) || []).filter((d) => d !== '1').length;
      const wrongs = pr.steps.reduce((a, x) => a + x.wrongs.length, 0);
      const sc = pr.solution.length * 10 + Math.min(nums, 4) * 4 + Math.min(wrongs, 4) * 2 + Math.min(5, text.length / 20);
      if (sc > score) { score = sc; best = pr; }
    }
    return best;
  };
  const examples = [];
  for (const t of picks) examples.push(richest(t.id, examples));
  const stages = [{ kind: 'idea' }, { kind: 'why' }, { kind: 'method' }];
  examples.forEach((pr, i) => {
    stages.push({ kind: 'example', pr, n: i + 1, shown: 1 }, { kind: 'check', tpl: picks[i].id, n: i + 1 });
    if (i === 0) stages.push({ kind: 'trap' });
  });
  stages.push({ kind: 'ready' });

  // The wrong answers each worked example points out ("Why not …?"): the first known
  // wrong answer of each step, at most 2.
  const whyNot = (pr) => pr.steps.filter((x) => x.wrongs[0]).slice(0, 2).map((x) => ({ step: x, v: x.wrongs[0].v, msg: x.wrongs[0].msg, code: x.wrongs[0].code }));
  const st = { i: 0, freshCard: true };
  const keep = !review && saveKey && typeof localStorage !== 'undefined';
  const saved = () => { try { return Number(JSON.parse(localStorage.getItem(saveKey))?.i) || 0; } catch { return 0; } };
  // Keeps the furthest step reached. A finished lesson stays at its summary, so a reload
  // before the first practice problem is one tap ("Start practising"), not the whole lesson.
  const remember = () => { if (keep) try { localStorage.setItem(saveKey, JSON.stringify({ i: Math.max(st.i, saved()), at: new Date().toISOString() })); } catch {} };
  // Back in a lesson he already started: every step before the one he reached counts as
  // done, so he can still go Back and look without redoing it.
  if (keep) {
    st.i = Math.min(stages.length - 1, Math.max(0, saved()));
    for (const s of stages.slice(0, st.i)) { s.passed = true; if (s.kind === 'example') s.shown = s.pr.solution.length; }
  }
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

  // Common mistakes, taken from the real wrong answers the checker knows about. The ones
  // the first worked example already showed are left out.
  const traps = [];
  const shownCodes = new Set(whyNot(examples[0]).map((w) => w.code));
  const pool = [...examples, ...picks.map((t, i) => generate(skill.id, t.id, 41 + 6 * i))];
  for (const pr of pool) {
    for (const step of pr.steps) {
      for (const w of step.wrongs) {
        if (traps.length < 3 && !shownCodes.has(w.code) && !traps.some((t) => t.code === w.code)) traps.push({ code: w.code, v: w.v, msg: w.msg, step, prompt: pr.prompt, label: step.label });
      }
    }
  }

  const stage = () => stages[st.i];
  const canGoOn = () => {
    const s = stage();
    if (review || s.passed) return true;
    if (s.kind === 'example') return s.shown >= s.pr.solution.length;
    if (s.kind === 'check') return !!(s.cp && s.cp.solved);
    return true;
  };

  current = {
    stage: () => stage().kind,
    peek: () => {
      const s = stage();
      if (s.kind !== 'check' || !s.cp || s.cp.solved) return null;
      const step = s.cp.pr.steps[s.cp.stepIdx];
      return { kind: step.kind, answer: String(step.answer), choices: step.choices || null, wrong: step.wrongs[0] ? String(step.wrongs[0].v) : null };
    },
  };

  function exampleHtml(s) {
    const pr = s.pr;
    // When each solution line answers one step, show the step's question above its line:
    // it is the question to ask yourself at that point.
    const asks = pr.steps.length > 1 && pr.steps.length === pr.solution.length && pr.steps.every((x) => x.label);
    const lines = pr.solution.map((l, i) => `<li class="${i < s.shown ? 'on' : ''}${i === pr.solution.length - 1 ? ' last' : ''}"><span class="num">${i + 1}</span><span>${asks ? `<span class="ask">${pr.steps[i].label}</span>` : ''}<span class="ln">${l}</span></span></li>`).join('');
    const more = s.shown < pr.solution.length;
    const nots = whyNot(pr).map((w) => `<div class="whynot">${w.step.label && pr.steps.length > 1 ? `<span class="ask">${w.step.label}</span>` : ''}<div class="trap-w"><span class="x">✗</span> ${wrongShown(w.step, w.v)}</div><p>${esc(w.msg)}</p></div>`).join('');
    const nextKind = stages.slice(st.i + 1).find((x) => x.kind === 'check');
    return `<h2>Worked example ${s.n} <span class="of">of ${examples.length}</span></h2>
      <div class="wx">
        <div class="wx-q"><span class="lbl">Problem</span><div class="q">${pr.prompt}</div>${pr.visual || ''}</div>
        <div class="wx-think"><span class="lbl">Think first</span><p>${pr.hints[0].text}</p>${pr.hints[0].visual || ''}</div>
        <div class="wx-work"><span class="lbl">Work it out</span><ol class="wx-lines">${lines}</ol>
          ${more ? `<button class="btn primary" data-act="reveal">Next step <span class="muted-in">(${s.shown} of ${pr.solution.length})</span></button>` : ''}
        </div>
        ${!more && nots ? `<div class="wx-not"><span class="lbl">Why not this?</span>${nots}</div>` : ''}
        ${!more && L.check ? `<div class="wx-check"><span class="lbl">Check it</span><p>${esc(L.check)}</p></div>` : ''}
      </div>
      ${!more && nextKind ? '<p class="wx-done">Read it through once more. Next, you try one like it.</p>' : ''}`;
  }

  function checkHtml(s) {
    if (!s.cp) s.cp = newCheckpoint(skill, s.tpl);
    const cp = s.cp;
    const pr = cp.pr;
    const step = pr.steps[cp.stepIdx];
    const done = cp.doneSteps.map((d) => `<div class="done-step">✓ ${d.label ? d.label + ': ' : ''}<b>${d.shown}</b></div>`).join('');
    let input = '';
    if (!cp.solved && !cp.showSol) {
      input = step.kind === 'choice'
        ? `<div class="choices">${step.choices.map((c) => `<button type="button" class="btn choice${cp.picked && cp.picked.includes(String(c)) ? ' picked-wrong' : ''}" data-choice="${esc(c)}">${step.math ? ex(c) : esc(c)}</button>`).join('')}</div>`
        : `<form class="answer-row lz-form" autocomplete="off">
            <input class="lz-ans" ${touch ? 'inputmode="none"' : ''} autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(cp.input)}" placeholder="Your answer" aria-label="Your answer">
            ${step.unit ? `<span class="unit">${esc(step.unit)}</span>` : ''}
            <button class="btn big primary" type="submit">Check</button>
          </form>
          ${step.kind === 'expr' || step.kind === 'equation' ? `<div class="preview">You wrote: <span class="lz-pv">${cp.input ? ex(cp.input.replace(/²/g, '^2')) : '…'}</span></div>` : ''}
          ${keypad(step)}`;
    }
    const hints = pr.hints.slice(0, cp.hints).map((hh, i) => `<div class="hint${i === cp.hints - 1 && cp.newHint ? ' fresh' : ''}"><span class="hn">Hint ${i + 1} <i>of 3</i></span><div>${hh.text}${hh.visual || ''}</div></div>`).join('');
    cp.newHint = false;
    const sol = cp.showSol ? `<div class="worked reveal"><span class="hn">Here is how</span><ol>${pr.solution.map((l, i) => `<li style="--i:${i}">${l}</li>`).join('')}</ol><p class="muted">Read each line. You can try one more like it, or go on.</p><button class="btn primary" data-act="again">Try one more like it</button></div>` : '';
    const tools = cp.solved || cp.showSol ? '' : `<div class="tools">
        ${cp.hints < 3 ? '<button class="btn ghost" data-act="hint">Show a hint</button>' : ''}
        ${cp.hints >= 3 && cp.misses > 0 ? '<button class="btn ghost" data-act="show">Show me how</button>' : ''}
      </div>`;
    return `<h2>Checkpoint ${s.n}: your turn</h2>
      <p class="muted lz-sub">Same idea, new numbers. Checkpoints are for learning, so hints are free here.</p>
      <div class="cp">
        <div class="q">${pr.prompt}</div>
        ${pr.visual || ''}
        ${done}
        ${!cp.solved && !cp.showSol && step.label ? `<div class="step-label">${step.label}</div>` : ''}
        ${input}
        <div class="feedback lz-fb${cp.fb ? ' ' + cp.fb.kind : ''}">${cp.fb ? cp.fb.html : ''}</div>
        ${hints ? `<div class="hints">${hints}</div>` : ''}
        ${sol}
        ${tools}
      </div>`;
  }

  function trapHtml() {
    const cards = traps.map((t) => `<div class="trap">
        <div class="trap-name">${esc(mistakeName(t.code))}</div>
        <div class="trap-q">${t.prompt}${t.label ? ` <span class="muted">(${t.label})</span>` : ''}</div>
        <div class="trap-w"><span class="x">✗</span> ${wrongShown(t.step, t.v)}</div>
        <p>${esc(t.msg)}</p>
      </div>`).join('');
    return `<h2>Watch out</h2>
      <div class="big-trap"><span class="lbl">The trap</span><p>${esc(L.trap)}</p></div>
      ${cards ? `<h3 class="eyebrow">Mistakes we see a lot</h3><div class="traps">${cards}</div>` : ''}`;
  }

  function wordsHtml() {
    return `<div class="words"><span class="lbl">Key words</span><dl>${L.words.map(([w, d]) => `<div><dt>${esc(w)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl></div>`;
  }

  function stageHtml() {
    const s = stage();
    if (s.kind === 'idea') {
      return `<h2>The big idea</h2>
        <p class="lz-idea">${esc(L.idea)}</p>
        ${L.visual || skill.lesson.visual ? `<div class="stage-vis">${(L.visual || skill.lesson.visual)()}<button class="replay" data-act="replay" aria-label="Play the picture again">Play again</button></div>` : ''}
        <div class="short"><span class="lbl">In short</span><ul>${skill.lesson.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>`;
    }
    if (s.kind === 'why') {
      return `<h2>Why it works</h2>
        <p class="lz-idea">${esc(L.why || '')}</p>
        ${L.words ? wordsHtml() : ''}`;
    }
    if (s.kind === 'method') {
      return `<h2>How to do it</h2>
        <ol class="method">${L.steps.map((x, i) => `<li style="--i:${i}"><span class="num">${i + 1}</span><span>${esc(x)}</span></li>`).join('')}</ol>
        ${L.check ? `<div class="check-box"><span class="lbl">Then check it</span><p>${esc(L.check)}</p></div>` : ''}`;
    }
    if (s.kind === 'example') return exampleHtml(s);
    if (s.kind === 'check') return checkHtml(s);
    if (s.kind === 'trap') return trapHtml();
    return `<h2>Lesson summary</h2>
      <div class="sum">
        <div class="sum-box"><span class="lbl">Remember</span><ul>${skill.lesson.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>
        <div class="sum-box"><span class="lbl">Steps</span><ol>${L.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></div>
        <div class="sum-box warn"><span class="lbl">Watch out</span><p>${esc(L.trap)}</p></div>
        ${L.check ? `<div class="sum-box"><span class="lbl">Check</span><p>${esc(L.check)}</p></div>` : ''}
        ${L.words ? `<div class="sum-box wide">${wordsHtml()}</div>` : ''}
      </div>
      <p class="lz-ready">${review ? 'You can open this lesson again from the map at any time.' : 'Now the real practice. Get <b>4 in a row</b>, right the first time with no hints, and this skill is mastered.'}</p>`;
  }

  function render() {
    const s = stage();
    // Reopened from the map, the bar is a set of buttons: tap any part to jump to it.
    const bar = stages.map((x, i) => {
      const cls = `seg${i < st.i ? ' done' : ''}${i === st.i ? ' cur' : ''}`;
      return review ? `<button class="${cls}" data-act="jump" data-i="${i}" aria-label="Go to ${STAGE_NAMES[x.kind]}"></button>` : `<span class="${cls}" title="${STAGE_NAMES[x.kind]}"></span>`;
    }).join('');
    const last = st.i === stages.length - 1;
    const goLabel = last ? (review ? 'Close' : 'Start practising') : s.kind === 'check' && !canGoOn() ? 'Solve it to go on' : 'Continue';
    root.innerHTML = `<div class="lz">
      <div class="lz-top">
        <div class="lz-head"><span class="tag">${review ? 'Lesson' : 'New skill'}</span><h1>${esc(skill.title)}</h1></div>
        ${review ? '<button class="btn ghost lz-close" data-act="close">Close</button>' : ''}
      </div>
      <div class="lz-bar${review ? ' jump' : ''}" style="grid-template-columns: repeat(${stages.length}, 1fr)" aria-label="Step ${st.i + 1} of ${stages.length}">${bar}</div>
      <div class="lz-stage-name">${STAGE_NAMES[s.kind]} <span class="muted">· step ${st.i + 1} of ${stages.length}</span></div>
      <div class="card lz-card${st.freshCard ? ' enter' : ''}">${stageHtml()}</div>
      <div class="lz-nav">
        ${st.i > 0 ? '<button class="btn" data-act="back">Back</button>' : '<span></span>'}
        <button class="btn huge ${last ? 'accent' : 'primary'}" data-act="next" ${canGoOn() ? '' : 'disabled'}>${goLabel}</button>
      </div>
    </div>`;
    if (st.freshCard) build(root.querySelector('.lz-card'));
    st.freshCard = false;
    wire();
  }

  function go(delta) {
    const from = stage();
    if (delta > 0 && canGoOn()) from.passed = true;
    st.i = Math.max(0, Math.min(stages.length - 1, st.i + delta));
    if (delta > 0) remember();
    st.freshCard = true;
    render();
    const top = root.querySelector('.lz');
    if (top && top.scrollIntoView) top.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  function setFb(cp, kind, html) { cp.fb = { kind, html }; }

  function submit(raw) {
    const s = stage();
    const cp = s.cp;
    const step = cp.pr.steps[cp.stepIdx];
    const res = checkInProblem(cp.pr, cp.stepIdx, raw);
    if (res.status === 'empty' || res.status === 'invalid' || res.status === 'ahead') { setFb(cp, 'info', esc(res.msg)); return render(); }
    cp.tries++;
    if (res.status === 'correct') {
      cp.doneSteps.push({ label: step.label, shown: shownAnswer(step, raw, ex) });
      cp.input = ''; cp.picked = [];
      if (cp.stepIdx < cp.pr.steps.length - 1) {
        cp.stepIdx++; cp.tries = 0;
        setFb(cp, 'good', esc(step.successMsg || 'Right. Now the next part.'));
      } else {
        cp.solved = true;
        setFb(cp, 'good', `<b>That’s it.</b> ${step.successMsg ? esc(step.successMsg) : ''}`);
      }
      return render();
    }
    cp.misses++;
    if (step.kind === 'choice') cp.picked = [...(cp.picked || []), String(raw)];
    if (cp.tries >= 2 && cp.hints < 3) { cp.hints++; cp.newHint = true; }
    setFb(cp, 'wrong', `${esc(res.msg || 'Not quite. Try again.')}${cp.newHint ? ' <b>A hint is below.</b>' : ''}`);
    render();
    const target = root.querySelector('.lz-ans') || root.querySelector('.choices');
    if (target) { target.classList.remove('shake'); void target.offsetWidth; target.classList.add('shake'); }
  }

  function wire() {
    root.querySelectorAll('[data-act]').forEach((b) => {
      b.onclick = (e) => {
        e.preventDefault();
        const act = b.dataset.act;
        const s = stage();
        if (act === 'next') {
          if (!canGoOn()) return;
          if (st.i === stages.length - 1) { current = null; return review ? onClose && onClose() : onDone && onDone(); }
          return go(1);
        }
        if (act === 'back') return go(-1);
        if (act === 'jump') return go(Number(b.dataset.i) - st.i);
        if (act === 'close') { current = null; return onClose && onClose(); }
        if (act === 'replay') return build(b.closest('.stage-vis'));
        if (act === 'reveal') { s.shown = Math.min(s.pr.solution.length, s.shown + 1); render(); const li = root.querySelectorAll('.wx-lines li.on'); li[li.length - 1]?.classList.add('just'); return; }
        if (act === 'hint') { s.cp.hints = Math.min(3, s.cp.hints + 1); s.cp.newHint = true; return render(); }
        // Checkpoints are practice and never count toward mastery, so once he has read the
        // worked solution he may go on (or try one more). The real practice still needs 4 in a row.
        if (act === 'show') { s.cp.showSol = true; s.cp.fb = null; s.passed = true; return render(); }
        if (act === 'again') { s.cp = newCheckpoint(skill, s.tpl); return render(); }
      };
    });
    root.querySelectorAll('[data-choice]').forEach((b) => { b.onclick = () => submit(b.dataset.choice); });
    const form = root.querySelector('.lz-form');
    if (form) {
      const inp = form.querySelector('.lz-ans');
      const pv = root.querySelector('.lz-pv');
      const cp = stage().cp;
      const sync = () => { cp.input = inp.value; if (pv) pv.innerHTML = inp.value ? ex(inp.value.replace(/²/g, '^2')) : '…'; };
      inp.addEventListener('input', sync);
      form.onsubmit = (e) => { e.preventDefault(); submit(inp.value); };
      root.querySelectorAll('.key').forEach((k) => {
        k.onclick = () => { const v = k.dataset.key; inp.value = v === '⌫' ? inp.value.slice(0, -1) : inp.value + v; sync(); };
      });
      if (!touch) inp.focus({ preventScroll: true });
    }
  }

  render();
}
