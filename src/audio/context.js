// One shared audio output with separate levels for music and effects.
const KEY = 'whatif.muted';
let muted = false; try { muted = localStorage.getItem(KEY) === '1'; } catch { /* private mode */ }

export const audio = {
  ctx: null, music: null, sfx: null, master: null,
  // Browsers only allow sound after a key press or click.
  unlock() {
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext();
        const limit = this.ctx.createDynamicsCompressor(); limit.connect(this.ctx.destination);
        const level = (v, to) => { const g = this.ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
        this.master = level(muted ? 0 : 1, limit); this.music = level(0.8, this.master); this.sfx = level(1, this.master);
      }
      if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume();
    } catch { this.ctx = null; }
  },
  get muted() { return muted; },
  toggle() {
    muted = !muted; try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch { /* private mode */ }
    if (this.ctx) this.master.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.05);
    return muted;
  },
};
document.addEventListener('visibilitychange', () => { if (audio.ctx) document.hidden ? audio.ctx.suspend() : audio.ctx.resume(); });
