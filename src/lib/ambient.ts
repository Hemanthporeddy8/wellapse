// Generative calm meditation music built purely with WebAudio (no audio files needed):
// warm evolving pads, a low drone, soft pentatonic bells, gentle ocean noise and singing bowls.

const CHORDS: number[][] = [
  [146.83, 220.0, 329.63], // Dsus2-ish (D3 A3 E4)
  [123.47, 185.0, 293.66], // Bm (B2 F#3 D4)
  [196.0, 246.94, 293.66], // G (G3 B3 D4)
  [110.0, 164.81, 220.0], // Am7-ish (A2 E3 A3)
];
const BELLS = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0];

export class AmbientMusic {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private reverbIn: GainNode | null = null;
  private timers: number[] = [];
  private sources: AudioScheduledSourceNode[] = [];
  private volume = 0.5;
  private chordIdx = 0;
  running = false;

  private makeImpulse(ctx: AudioContext, seconds = 4) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6);
    }
    return buf;
  }

  async start(volume = 0.5) {
    if (this.running) return;
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    if (ctx.state === "suspended") await ctx.resume();
    this.ctx = ctx;
    this.volume = volume;
    this.running = true;

    const master = ctx.createGain();
    master.gain.value = 0;
    master.gain.linearRampToValueAtTime(volume, ctx.currentTime + 4);
    master.connect(ctx.destination);
    this.master = master;

    const conv = ctx.createConvolver();
    conv.buffer = this.makeImpulse(ctx);
    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    conv.connect(wet).connect(master);
    const reverbIn = ctx.createGain();
    reverbIn.connect(conv);
    this.reverbIn = reverbIn;

    // drone
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.12;
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = "lowpass";
    droneFilter.frequency.value = 380;
    droneFilter.connect(droneGain);
    droneGain.connect(master);
    droneGain.connect(reverbIn);
    [73.42, 73.9, 110.0, 146.83].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i % 2 ? "triangle" : "sine";
      o.frequency.value = f;
      o.connect(droneFilter);
      o.start();
      this.sources.push(o);
    });
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.05;
    lfo.connect(lfoGain).connect(droneGain.gain);
    lfo.start();
    this.sources.push(lfo);

    // ocean-like noise
    const nbuf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const nd = nbuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < nd.length; i++) {
      const w = Math.random() * 2 - 1;
      last = (last + 0.02 * w) / 1.02; // brown noise
      nd[i] = last * 3.5;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = nbuf;
    noise.loop = true;
    const nf = ctx.createBiquadFilter();
    nf.type = "lowpass";
    nf.frequency.value = 500;
    const ng = ctx.createGain();
    ng.gain.value = 0.05;
    const nl = ctx.createOscillator();
    nl.frequency.value = 0.09;
    const nlg = ctx.createGain();
    nlg.gain.value = 0.035;
    nl.connect(nlg).connect(ng.gain);
    noise.connect(nf).connect(ng).connect(master);
    noise.start();
    nl.start();
    this.sources.push(noise, nl);

    this.playChord();
    this.timers.push(window.setInterval(() => this.playChord(), 14000));
    this.scheduleBell();
  }

  private playChord() {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.reverbIn) return;
    const chord = CHORDS[this.chordIdx++ % CHORDS.length];
    const now = ctx.currentTime;
    chord.forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.value = f * (i === 2 ? 2 : 1);
      o.detune.value = (Math.random() - 0.5) * 10;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.05, now + 5);
      g.gain.linearRampToValueAtTime(0.0001, now + 16);
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 900;
      o.connect(lp).connect(g);
      g.connect(this.master!);
      g.connect(this.reverbIn!);
      o.start(now);
      o.stop(now + 17);
    });
  }

  private scheduleBell() {
    if (!this.running) return;
    this.bell(BELLS[Math.floor(Math.random() * BELLS.length)], 0.05 + Math.random() * 0.04);
    this.timers.push(window.setTimeout(() => this.scheduleBell(), 3000 + Math.random() * 5000));
  }

  private bell(freq: number, level: number) {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.reverbIn) return;
    const now = ctx.currentTime;
    [1, 2.76, 5.4].forEach((m, i) => {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = freq * m;
      const g = ctx.createGain();
      const peak = level / (i + 1) / (i === 0 ? 1 : 2);
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 5 - i);
      o.connect(g);
      g.connect(this.master!);
      g.connect(this.reverbIn!);
      o.start(now);
      o.stop(now + 5.5);
    });
  }

  /** Deep singing-bowl strike, used on pose changes. */
  bowl() {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.reverbIn || !this.running) return;
    const now = ctx.currentTime;
    [196, 197.6, 392.8].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(i === 2 ? 0.05 : 0.14, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 7);
      o.connect(g);
      g.connect(this.master!);
      g.connect(this.reverbIn!);
      o.start(now);
      o.stop(now + 7.5);
    });
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.ctx && this.master) {
      this.master.gain.cancelScheduledValues(this.ctx.currentTime);
      this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1);
    }
  }

  stop() {
    if (!this.running || !this.ctx || !this.master) return;
    this.running = false;
    const ctx = this.ctx;
    this.timers.forEach((t) => {
      clearInterval(t);
      clearTimeout(t);
    });
    this.timers = [];
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.4);
    window.setTimeout(() => {
      this.sources.forEach((s) => {
        try {
          s.stop();
        } catch {}
      });
      this.sources = [];
      ctx.close().catch(() => {});
    }, 1800);
    this.ctx = null;
    this.master = null;
    this.reverbIn = null;
  }
}
