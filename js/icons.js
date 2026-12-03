// Small hand-made SVG marks (no emoji).
export function planet(color, size = 46) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="24" r="14" fill="${color}"/>
    <path d="M14 21 a14 14 0 0 1 9 -10" stroke="#ffffff66" stroke-width="3" fill="none" stroke-linecap="round"/>
    <ellipse cx="24" cy="25" rx="22" ry="6.5" fill="none" stroke="${color}" stroke-width="2.5" transform="rotate(-18 24 25)" opacity="0.55"/>
  </svg>`;
}
export function star(size = 18, fill = '#e07a1f') {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-label="mastered"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6L2.5 9.4l6.6-.8z" fill="${fill}"/></svg>`;
}
export function lock(size = 14) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-label="locked"><rect x="5" y="11" width="14" height="10" rx="2" fill="#b4b6bc"/><path d="M8 11V8a4 4 0 0 1 8 0v3" stroke="#b4b6bc" stroke-width="2.4" fill="none"/></svg>`;
}
export function mark(size = 40) {
  return `<svg class="mark" width="${size}" height="${size}" viewBox="0 0 48 48" aria-hidden="true">
    <rect width="48" height="48" rx="11" fill="#14213d"/>
    <path d="M12 34 L22 24 L28 30 L37 15" stroke="#e07a1f" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="37" cy="15" r="3.5" fill="#fff"/>
  </svg>`;
}
export const PLANET_COLORS = {
  N: '#3a66c4', M0: '#7a5bc7', M1: '#d0832b', M2: '#2f8a5f', M3: '#b8475a', M4: '#2a8c95',
  M5: '#5a6fb8', M6: '#c26a2e', M7: '#3f8f4a', M8: '#8a4fa8', M9: '#c0902a', M10: '#2f7aa8', M11: '#9a5a3c',
};
