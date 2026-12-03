// Guided lesson for one skill: big idea → method → worked example → checkpoint →
// watch out → second worked example → second checkpoint → ready.
// Checkpoints use the real answer checker and mistake messages but are not scored.
// The first time through, nothing can be skipped. Reopened later (review), he can move freely.
import { generate } from './skills/index.js';
import { checkStep } from './engine/check.js';
import { randomSeed } from './engine/rng.js';
import { LESSONS } from './lessons.js';
import { mistakeName } from './mistakes.js';
import { ex, esc } from './fmt.js';
import { keypad, shownAnswer } from './ui.js';
import { build } from './anim.js';

export let current = null; // the lesson on screen (read by the automated test)

const STAGE_NAMES = { idea: 'Big idea', method: 'How to', example: 'Example', check: 'Checkpoint', trap: 'Watch out', ready: 'Ready' };

function newCheckpoint(skill, templateId) {
  return { pr: generate(skill.id, templateId, randomSeed()), stepIdx: 0, tries: 0, hints: 0, doneSteps: [], input: '', solved: false, showSol: false, fb: null, misses: 0 };
}

function wrongShown(step, v) {
  return step.kind === 'expr' || step.kind === 'equation' ? ex(String(v)) : esc(String(v));
}

export function runLesson({ root, skill, review = false, onDone, onClose }) {
  const L = LESSONS[skill.id] || { idea: '', steps: [], trap: '' };
  const tpls = skill.templates;
  const t1 = tpls[0], t2 = tpls[1] || tpls[0];
  // Pick worked examples that show the whole method: the seed (from a fixed list, so
  // the lesson is the same every time) with the most solution lines and real numbers in
  // it, so the example is never a bare case like x + x.
  const richest = (tid, avoid) => {
    let best = null, score = -1;
    for (let seed = 1; seed <= 40; seed++) {
      const pr = generate(skill.id, tid, seed);
      if (avoid && pr.prompt === avoid.prompt) continue;
      const text = pr.prompt.replace(/<sup>.*?<\/sup>/g, '').replace(/<[^>]+>/g, '');
      const nums = (text.match(/\d+/g) || []).filter((d) => d !== '1').length;
      const wrongs = pr.steps.reduce((a, x) => a + x.wrongs.length, 0);
      const sc = pr.solution.length * 10 + Math.min(nums, 4) * 4 + Math.min(wrongs, 4) * 2 + Math.min(5, text.length / 20);
      if (sc > score) { score = sc; best = pr; }
    }
    return best;
  };
  const ex1 = richest(t1.id);
  const ex2 = richest(t2.id, ex1);
  const stages = [
    { kind: 'idea' }, { kind: 'method' },
    { kind: 'example', pr: ex1, n: 1, shown: 1 }, { kind: 'check', tpl: t1.id, n: 1 },
    { kind: 'trap' },
    { kind: 'example', pr: ex2, n: 2, shown: 1 }, { kind: 'check', tpl: t2.id, n: 2 },
    { kind: 'ready' },
  ];
  const st = { i: 0, freshCard: true };
  const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

  // Common mistakes, taken from the real wrong answers the checker knows about.
  const traps = [];
  for (const pr of [ex1, ex2, generate(skill.id, t1.id, 41), generate(skill.id, t2.id, 47)]) {
    for (const step of pr.steps) {
      for (const w of step.wrongs) {
        if (traps.length < 3 && !traps.some((t) => t.code === w.code)) traps.push({ code: w.code, v: w.v, msg: w.msg, step, prompt: pr.prompt, label: step.label });
      }
    }
  }

  const stage = () => stages[st.i];
  const canGoOn = () => {
    const s = stage();
    if (review) return true;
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
    const lines = pr.solution.map((l, i) => `<li class="${i < s.shown ? 'on' : ''}${i === pr.solution.length - 1 ? ' last' : ''}"><span class="num">${i + 1}</span><span>${l}</span></li>`).join('');
    const more = s.shown < pr.solution.length;
    return `<h2>Worked example ${s.n}</h2>
      <div class="wx">
        <div class="wx-q"><span class="lbl">Problem</span><div class="q">${pr.prompt}</div>${pr.visual || ''}</div>
        <div class="wx-think"><span class="lbl">Think first</span><p>${pr.hints[0].text}</p>${pr.hints[0].visual || ''}</div>
        <div class="wx-work"><span class="lbl">Work it out</span><ol class="wx-lines">${lines}</ol>
          ${more ? '<button class="btn primary" data-act="reveal">Next step</button>' : '<p class="wx-done">That’s the answer. Read it through once more, then carry on.</p>'}
        </div>
      </div>`;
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
    const sol = cp.showSol ? `<div class="worked reveal"><span class="hn">Here is how</span><ol>${pr.solution.map((l, i) => `<li style="--i:${i}">${l}</li>`).join('')}</ol><button class="btn primary" data-act="again">Try one more like it</button></div>` : '';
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

  function stageHtml() {
    const s = stage();
    if (s.kind === 'idea') {
      return `<h2>The big idea</h2>
        <p class="lz-idea">${esc(L.idea)}</p>
        ${L.visual || skill.lesson.visual ? `<div class="stage-vis">${(L.visual || skill.lesson.visual)()}<button class="replay" data-act="replay" aria-label="Play the picture again">Play again</button></div>` : ''}
        <div class="short"><span class="lbl">In short</span><ul>${skill.lesson.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>`;
    }
    if (s.kind === 'method') {
      return `<h2>How to do it</h2>
        <ol class="method">${L.steps.map((x, i) => `<li style="--i:${i}"><span class="num">${i + 1}</span><span>${esc(x)}</span></li>`).join('')}</ol>`;
    }
    if (s.kind === 'example') return exampleHtml(s);
    if (s.kind === 'check') return checkHtml(s);
    if (s.kind === 'trap') return trapHtml();
    return `<h2>Ready to practise</h2>
      <div class="short"><span class="lbl">Remember</span><ul>${skill.lesson.lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>
      <p class="lz-ready">${review ? 'You can open this lesson again from the map at any time.' : 'Now the real practice. Get <b>4 in a row</b>, right the first time with no hints, and this skill is mastered.'}</p>`;
  }

  function render() {
    const s = stage();
    const bar = stages.map((x, i) => `<span class="seg${i < st.i ? ' done' : ''}${i === st.i ? ' cur' : ''}" title="${STAGE_NAMES[x.kind]}"></span>`).join('');
    const last = st.i === stages.length - 1;
    const goLabel = last ? (review ? 'Close' : 'Start practising') : s.kind === 'check' && !canGoOn() ? 'Solve it to go on' : 'Continue';
    root.innerHTML = `<div class="lz">
      <div class="lz-top">
        <div class="lz-head"><span class="tag">${review ? 'Lesson' : 'New skill'}</span><h1>${esc(skill.title)}</h1></div>
        ${review ? '<button class="btn ghost lz-close" data-act="close">Close</button>' : ''}
      </div>
      <div class="lz-bar" aria-label="Step ${st.i + 1} of ${stages.length}">${bar}</div>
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
    st.i = Math.max(0, Math.min(stages.length - 1, st.i + delta));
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
    const res = checkStep(step, raw);
    if (res.status === 'empty' || res.status === 'invalid') { setFb(cp, 'info', esc(res.msg)); return render(); }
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
        if (act === 'close') { current = null; return onClose && onClose(); }
        if (act === 'replay') return build(b.closest('.stage-vis'));
        if (act === 'reveal') { s.shown = Math.min(s.pr.solution.length, s.shown + 1); render(); const li = root.querySelectorAll('.wx-lines li.on'); li[li.length - 1]?.classList.add('just'); return; }
        if (act === 'hint') { s.cp.hints = Math.min(3, s.cp.hints + 1); s.cp.newHint = true; return render(); }
        if (act === 'show') { s.cp.showSol = true; s.cp.fb = null; return render(); }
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
