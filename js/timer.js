// Counts only active time: pauses when the tab is hidden or nobody has
// touched the screen for 60 seconds, so "2 hours a week" is honest.
export class ActiveTimer {
  constructor() {
    this.seconds = 0;
    this.running = false;
    this.last = Date.now();
    const bump = () => { this.last = Date.now(); };
    for (const e of ['pointerdown', 'keydown', 'touchstart', 'wheel']) window.addEventListener(e, bump, { passive: true });
    document.addEventListener('visibilitychange', bump);
    setInterval(() => {
      if (this.running && document.visibilityState === 'visible' && Date.now() - this.last < 60000) this.seconds++;
    }, 1000);
  }
  start(seconds = 0) { this.seconds = seconds; this.running = true; this.last = Date.now(); }
  stop() { this.running = false; }
}
