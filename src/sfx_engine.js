/**
 * Procedural ASMR Tech Sound Engine (1-of-1 match to viral isometric system-design Shorts!)
 *  - Broken state: low ominous server rumble / mechanical buzz / glitch crackle
 *  - Node drop-in: crisp wooden/glassy pop + spring thump
 *  - Fixed state: satisfying ascending pentatonic marimba & water-droplet plucks
 *  - Finale zoom-out: bright harmonic chord shimmer
 */
export class TechASMRSound {
  constructor() {
    this.ctx = null;
    this.fired = new Set();
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  reset() {
    this.fired.clear();
  }

  triggerOnce(id, fn) {
    if (this.muted || this.fired.has(id)) return;
    this.fired.add(id);
    this.ensure();
    if (!this.ctx) return;
    fn(this.ctx);
  }

  // Ominous overloaded rumble + red alert stutter (during BROKEN phase)
  brokenRumble(ctx) {
    const now = ctx.currentTime;
    const dur = 1.15;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(68, now);
    osc.frequency.linearRampToValueAtTime(52, now + dur);

    lfo.type = 'square';
    lfo.frequency.setValueAtTime(14, now);
    lfoGain.gain.value = 26;
    lfo.connect(lfoGain).connect(osc.frequency);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(lp).connect(gain).connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + dur + 0.04);
    lfo.stop(now + dur + 0.04);
  }

  // Crisp 3D block pop-in + ascending marimba/water-drop plucks (during FIXED phase!)
  solvedPlucks(ctx, conceptIndex = 0) {
    const now = ctx.currentTime;
    // Tactile pop thump on hardware landing
    const pop = ctx.createOscillator();
    const popG = ctx.createGain();
    pop.type = 'sine';
    pop.frequency.setValueAtTime(180, now);
    pop.frequency.exponentialRampToValueAtTime(520, now + 0.09);
    popG.gain.setValueAtTime(0.24, now);
    popG.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    pop.connect(popG).connect(ctx.destination);
    pop.start(now);
    pop.stop(now + 0.12);

    // Satisfying ascending pentatonic kalimba / water-drop plucks synced to flowing packets
    const scales = [
      [523.25, 659.25, 783.99, 1046.5, 1174.66, 1318.5],
      [587.33, 698.46, 880.0, 1046.5, 1174.66, 1396.91],
      [493.88, 659.25, 783.99, 987.77, 1174.66, 1479.98],
    ];
    const notes = scales[conceptIndex % scales.length];
    notes.forEach((freq, idx) => {
      const t0 = now + 0.12 + idx * 0.15;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      // Signature subtle upward pitch bend = glassy water-drop ASMR feel!
      osc.frequency.setValueAtTime(freq * 0.94, t0);
      osc.frequency.exponentialRampToValueAtTime(freq, t0 + 0.045);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.14, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.28);
      osc.connect(g).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.30);
    });
  }

  // Sweeping zoom-out chime chord for the 30s full-map cheat sheet!
  finaleShimmer(ctx) {
    const now = ctx.currentTime;
    const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      const t0 = now + i * 0.065;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.095, t0 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 1.8);
      osc.connect(g).connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 1.85);
    });
  }
}
