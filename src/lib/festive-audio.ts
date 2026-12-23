"use client";

/**
 * A small Web Audio "temple band" made from synthesis, so there are no
 * copyrighted tracks to license: a nadaswaram-like reed melody in raga
 * Mayamalavagowla over a thavil-style drum pattern, plus countdown ticks,
 * temple bells and a conch for the moment the celebration begins.
 */

// Mayamalavagowla: S R1 G3 M1 P D1 N3 S'
const SCALE = [0, 1, 4, 5, 7, 8, 11, 12, 13, 16];
const BASE_HZ = 293.66; // D4 as Sa
const BPM = 96;
const BEAT = 60 / BPM;

// [scale degree, beats]; degree -1 is a rest
const MELODY: [number, number][] = [
  [0, 1], [1, 0.5], [2, 0.5], [3, 1], [4, 1],
  [5, 0.5], [4, 0.5], [3, 0.5], [2, 0.5], [3, 1], [4, 1],
  [7, 1], [6, 0.5], [5, 0.5], [4, 1], [3, 0.5], [2, 0.5],
  [1, 0.5], [2, 0.5], [1, 0.5], [0, 0.5], [0, 2],
  [4, 0.5], [5, 0.5], [6, 0.5], [7, 0.5], [8, 1], [7, 1],
  [6, 0.5], [5, 0.5], [4, 0.5], [5, 0.5], [4, 1], [3, 1],
  [2, 0.5], [3, 0.5], [4, 0.5], [3, 0.5], [2, 0.5], [1, 0.5], [0, 1],
  [-1, 1], [0, 2],
];

// Thavil pattern over 8 eighth-notes: "ta . ki ta dhi . mi ta" (L = low, S = slap)
const DRUMS: ("L" | "S" | "LS" | null)[] = ["LS", null, "S", "S", "L", null, "S", "LS"];

function freq(degree: number) {
  const octave = Math.floor(degree / 7);
  const step = SCALE[((degree % 7) + 7) % 7] + octave * 12;
  return BASE_HZ * Math.pow(2, step / 12);
}

export class FestiveAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextNoteTime = 0;
  private melodyIdx = 0;
  private nextDrumTime = 0;
  private drumIdx = 0;
  private noise: AudioBuffer | null = null;
  playingMusic = false;

  /** Must be called from a user gesture (browser autoplay rules). */
  async unlock() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp).connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.55;
      this.musicBus.connect(this.master);
      const len = this.ctx.sampleRate * 0.5;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") await this.ctx.resume();
  }

  get ready() {
    return !!this.ctx && this.ctx.state === "running";
  }

  startMusic() {
    if (!this.ctx || this.playingMusic) return;
    this.playingMusic = true;
    this.musicBus!.gain.cancelScheduledValues(this.ctx.currentTime);
    this.musicBus!.gain.setValueAtTime(0.55, this.ctx.currentTime);
    this.nextNoteTime = this.ctx.currentTime + 0.1;
    this.nextDrumTime = this.ctx.currentTime + 0.1;
    this.timer = setInterval(() => this.schedule(), 25);
  }

  stopMusic() {
    this.playingMusic = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    if (this.ctx && this.musicBus) {
      const t = this.ctx.currentTime;
      this.musicBus.gain.setTargetAtTime(0, t, 0.15);
    }
  }

  private schedule() {
    const ctx = this.ctx!;
    const horizon = ctx.currentTime + 0.15;
    while (this.nextNoteTime < horizon) {
      const [deg, beats] = MELODY[this.melodyIdx];
      const dur = beats * BEAT;
      if (deg >= 0) {
        const prev = MELODY[(this.melodyIdx - 1 + MELODY.length) % MELODY.length][0];
        this.reed(freq(deg), this.nextNoteTime, dur, prev >= 0 ? freq(prev) : null);
      }
      this.nextNoteTime += dur;
      this.melodyIdx = (this.melodyIdx + 1) % MELODY.length;
    }
    while (this.nextDrumTime < horizon) {
      const hit = DRUMS[this.drumIdx];
      if (hit?.includes("L")) this.thavilLow(this.nextDrumTime);
      if (hit?.includes("S")) this.thavilSlap(this.nextDrumTime);
      this.nextDrumTime += BEAT / 2;
      this.drumIdx = (this.drumIdx + 1) % DRUMS.length;
    }
  }

  /** Nadaswaram-ish reed: bright saw + square, band-passed, with vibrato and a gamaka glide. */
  private reed(f: number, t: number, dur: number, from: number | null) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1400;
    bp.Q.value = 0.9;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 3200;

    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = "sawtooth";
    o2.type = "square";
    const startF = from && Math.abs(from - f) > 1 ? from : f;
    for (const o of [o1, o2]) {
      o.frequency.setValueAtTime(startF, t);
      o.frequency.exponentialRampToValueAtTime(f, t + Math.min(0.08, dur * 0.3));
    }
    o2.detune.value = 6;

    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vib.frequency.value = 5.6;
    vibGain.gain.value = f * 0.012;
    vib.connect(vibGain);
    vibGain.connect(o1.frequency);
    vibGain.connect(o2.frequency);

    const peak = 0.07;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.03);
    g.gain.setValueAtTime(peak, t + dur * 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.98);

    o1.connect(bp);
    o2.connect(bp);
    bp.connect(lp).connect(g).connect(this.musicBus!);
    for (const o of [o1, o2, vib]) {
      o.start(t);
      o.stop(t + dur);
    }
  }

  private thavilLow(t: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.setValueAtTime(140, t);
    o.frequency.exponentialRampToValueAtTime(48, t + 0.18);
    g.gain.setValueAtTime(0.6, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g).connect(this.musicBus!);
    o.start(t);
    o.stop(t + 0.32);
  }

  private thavilSlap(t: number, gain = 0.35) {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const hp = ctx.createBiquadFilter();
    hp.type = "bandpass";
    hp.frequency.value = 2200;
    hp.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    src.connect(hp).connect(g).connect(this.musicBus!);
    src.start(t);
    src.stop(t + 0.1);
  }

  /** Woodblock tick for the countdown; `urgent` for the final ten seconds. */
  tick(urgent = false) {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(urgent ? 1320 : 880, t);
    o.frequency.exponentialRampToValueAtTime(urgent ? 990 : 660, t + 0.06);
    g.gain.setValueAtTime(urgent ? 0.35 : 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + 0.14);
  }

  /** Temple bell: inharmonic partials with long decay. */
  bell(t = this.ctx?.currentTime ?? 0, base = 660, gain = 0.25) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const partials = [1, 2.01, 2.76, 4.07, 5.4];
    partials.forEach((p, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = base * p;
      const peak = gain / (i + 1);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(peak, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3.5 / (1 + i * 0.4));
      o.connect(g).connect(this.master!);
      o.start(t);
      o.stop(t + 4);
    });
  }

  /** Sangu (conch): a breathy low swell. */
  conch(t = this.ctx?.currentTime ?? 0, dur = 2.6) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();
    o.type = "sawtooth";
    o2.type = "triangle";
    o.frequency.setValueAtTime(196, t);
    o.frequency.linearRampToValueAtTime(220, t + 0.4);
    o.frequency.setValueAtTime(220, t + dur - 0.4);
    o.frequency.linearRampToValueAtTime(185, t + dur);
    o2.frequency.value = 440;
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(500, t);
    lp.frequency.linearRampToValueAtTime(1500, t + 0.6);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.5);
    g.gain.setValueAtTime(0.22, t + dur - 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(lp);
    o2.connect(lp);
    lp.connect(g).connect(this.master!);
    for (const x of [o, o2]) {
      x.start(t);
      x.stop(t + dur + 0.05);
    }
  }

  /** The big moment: conch, bells and a drum roll, then the band plays on. */
  celebrate(resumeMusic = true) {
    if (!this.ready) return;
    const t = this.ctx!.currentTime;
    this.stopMusic();
    this.conch(t, 2.4);
    for (let i = 0; i < 16; i++) this.thavilSlap(t + 0.4 + i * 0.07, 0.25 + i * 0.02);
    this.bell(t + 1.6, 660);
    this.bell(t + 1.9, 880);
    this.bell(t + 2.2, 990);
    this.bell(t + 2.6, 1320, 0.2);
    if (resumeMusic) setTimeout(() => this.startMusic(), 3200);
  }

  /* ---------- Winners ceremony ---------- */

  /** A brass-like note: two detuned saws through a filter that opens on the attack. */
  private brass(f: number, t: number, dur: number, gain = 0.09) {
    const ctx = this.ctx!;
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 1.5;
    lp.frequency.setValueAtTime(500, t);
    lp.frequency.exponentialRampToValueAtTime(3600, t + 0.06);
    lp.frequency.exponentialRampToValueAtTime(1800, t + Math.max(0.1, dur));
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.03);
    g.gain.setValueAtTime(gain * 0.85, t + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
    const oscs = [0, 7, -7].map((detune) => {
      const o = ctx.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      o.detune.value = detune;
      o.connect(lp);
      return o;
    });
    lp.connect(g).connect(this.master!);
    for (const o of oscs) {
      o.start(t);
      o.stop(t + dur + 0.3);
    }
  }

  /** Cymbal crash: bright noise with a long tail. */
  crash(t = this.ctx?.currentTime ?? 0, gain = 0.28) {
    if (!this.ctx || !this.noise) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 5000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
    src.connect(hp).connect(g).connect(this.master!);
    src.start(t);
    src.stop(t + 2.3);
  }

  /** Snare roll that builds up, ending with a crash. Pauses the band while it plays. */
  drumroll(seconds = 2.5) {
    if (!this.ready) return;
    this.stopMusic();
    const ctx = this.ctx!;
    const t0 = ctx.currentTime;
    const hits = Math.floor(seconds / 0.045);
    for (let i = 0; i < hits; i++) {
      const p = i / hits;
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1800 + (i % 2) * 300;
      bp.Q.value = 0.8;
      const g = ctx.createGain();
      const t = t0 + i * 0.045;
      g.gain.setValueAtTime(0.05 + p * p * 0.3, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      src.connect(bp).connect(g).connect(this.master!);
      src.start(t);
      src.stop(t + 0.07);
    }
    // low timpani swell under the roll
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = 65;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.25, t0 + seconds);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds + 0.4);
    o.connect(g).connect(this.master!);
    o.start(t0);
    o.stop(t0 + seconds + 0.5);
    this.crash(t0 + seconds);
    this.thavilLow(t0 + seconds);
  }

  /** Victory music: a short call for 3rd, a bigger one for 2nd, the full fanfare for 1st. */
  fanfare(place: 1 | 2 | 3) {
    if (!this.ready) return;
    const t = this.ctx!.currentTime + 0.02;
    const N = (semi: number) => 261.63 * Math.pow(2, semi / 12); // from C4
    const phrases: Record<1 | 2 | 3, [number, number, number][]> = {
      // [semitones from C4, start (s), length (s)]
      3: [[7, 0, 0.16], [12, 0.18, 0.16], [16, 0.36, 0.7]],
      2: [[12, 0, 0.14], [16, 0.16, 0.14], [19, 0.32, 0.3], [16, 0.66, 0.14], [19, 0.82, 0.9]],
      1: [
        [7, 0, 0.13], [7, 0.15, 0.13], [7, 0.3, 0.13], [12, 0.45, 0.55],
        [16, 1.05, 0.13], [14, 1.2, 0.13], [16, 1.35, 0.13], [19, 1.5, 0.5],
        [17, 2.05, 0.13], [16, 2.2, 0.13], [14, 2.35, 0.13], [24, 2.5, 1.6],
      ],
    };
    for (const [semi, at, len] of phrases[place]) this.brass(N(semi), t + at, len, place === 1 ? 0.1 : 0.085);
    // closing chord
    const end = place === 1 ? 2.5 : place === 2 ? 0.82 : 0.36;
    const chord = place === 1 ? [0, 4, 7, 12] : [4, 7];
    for (const c of chord) this.brass(N(c), t + end, place === 1 ? 1.6 : 0.7, 0.045);
    this.crash(t + end, place === 1 ? 0.3 : 0.18);
    if (place === 1) {
      this.conch(t + end + 0.2, 2.4);
      [660, 880, 990, 1320].forEach((b, i) => this.bell(t + end + 0.3 + i * 0.25, b, 0.18));
    } else {
      this.bell(t + end + 0.1, place === 2 ? 990 : 880, 0.15);
    }
  }

  /** Crowd applause: lots of short filtered claps, swelling and fading. */
  applause(seconds = 4) {
    if (!this.ready) return;
    const ctx = this.ctx!;
    const t0 = ctx.currentTime;
    const claps = Math.floor(seconds * 70);
    for (let i = 0; i < claps; i++) {
      const at = Math.random() * seconds;
      const env = Math.sin(Math.PI * Math.min(1, at / seconds)) * 0.9 + 0.1;
      const src = ctx.createBufferSource();
      src.buffer = this.noise;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 900 + Math.random() * 1800;
      bp.Q.value = 1.4;
      const g = ctx.createGain();
      const t = t0 + at;
      g.gain.setValueAtTime(0.07 * env, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      src.connect(bp).connect(g).connect(this.master!);
      src.start(t);
      src.stop(t + 0.06);
    }
  }

  /** Short happy chime for correct answers. */
  chime() {
    if (!this.ready) return;
    const t = this.ctx!.currentTime;
    this.bell(t, 880, 0.15);
    this.bell(t + 0.12, 1320, 0.12);
  }

  /** Soft low thud for a missed answer. */
  thud() {
    if (!this.ready) return;
    this.thavilLow(this.ctx!.currentTime);
  }

  dispose() {
    this.stopMusic();
    this.ctx?.close();
    this.ctx = null;
  }
}
