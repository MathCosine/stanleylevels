// "Build" animation for visuals: each part of a picture appears in order, and
// lines draw themselves, so the picture tells its story step by step.
// Does nothing when the device asks for reduced motion.
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function stagger(els, cls, total = 1500, maxStep = 110, start = 0) {
  const step = Math.min(maxStep, total / Math.max(1, els.length));
  els.forEach((el, i) => {
    el.classList.remove(cls);
    el.style.animationDelay = `${Math.round(start + i * step)}ms`;
  });
  if (els[0]) void els[0].getBoundingClientRect(); // restart if replayed
  els.forEach((el) => el.classList.add(cls));
}

export function build(root) {
  if (!root || reduced()) return;
  root.querySelectorAll('svg.vis').forEach((svg) => {
    const parts = [...svg.children];
    parts.forEach((el) => {
      const isLine = el.tagName === 'path' && el.getAttribute('fill') === 'none' && !el.getAttribute('stroke-dasharray');
      if (isLine) el.setAttribute('pathLength', '1');
      el.dataset.anim = isLine ? 'draw' : 'fade';
    });
    stagger(parts.filter((e) => e.dataset.anim === 'fade'), 'a-fade');
    const lines = parts.filter((e) => e.dataset.anim === 'draw');
    stagger(lines, 'a-draw', 1200, 400, 400);
  });
  root.querySelectorAll('.vis table').forEach((t) => stagger([...t.querySelectorAll('tr')], 'a-row', 1400, 260));
  root.querySelectorAll('.vis.tiles').forEach((t) => stagger([...t.querySelectorAll('.tile')], 'a-pop', 1000, 120));
}
