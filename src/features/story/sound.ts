"use client";

/**
 * The film's sound: the jazz from the demo video, and a paper page-turn made
 * in the browser (filtered noise), so there is no sound file to license.
 * Nothing plays until the reader picks "Play with sound": browsers only allow
 * audio after a click, and that click is the one that unlocks it.
 */

const MUSIC = 0.32;
const DUCKED = 0.14;

export class FilmSound {
  private ctx: AudioContext | null = null;
  private music: HTMLAudioElement | null = null;
  /** The music's volume. A GainNode, because iOS ignores volume on an <audio> element. */
  private musicGain: GainNode | null = null;
  private on = false;
  private duckTimer = 0;

  /** Call from the click that starts the film. */
  start() {
    this.on = true;
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctx();
    }
    void this.ctx.resume();
    if (!this.music) {
      this.music = new Audio("/story/jazz.mp3");
      this.music.loop = true;
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0;
      this.ctx.createMediaElementSource(this.music).connect(this.musicGain).connect(this.ctx.destination);
    }
    void this.music.play().catch(() => {});
    this.fade(MUSIC, 1200);
  }

  setOn(on: boolean) {
    if (on) this.start();
    else {
      this.on = false;
      this.fade(0, 400, () => this.music?.pause());
    }
  }

  get enabled() {
    return this.on;
  }

  /** A page turning: a soft swish, then the paper settling. Ducks the music under it. */
  flip(backwards = false) {
    const ctx = this.ctx;
    if (!this.on || !ctx) return;
    this.duck();
    const now = ctx.currentTime;
    // The sheet lifting and sweeping across (about 0.7s), then landing as the turn ends at 0.95s.
    this.noise(now + 0.05, 0.7, backwards ? 900 : 2400, backwards ? 2400 : 800, 0.45, true);
    this.noise(now + 0.84, 0.09, 1800, 900, 0.3);
  }

  /** A short tick for the countdown on the last page. */
  tick() {
    const ctx = this.ctx;
    if (!this.on || !ctx) return;
    this.noise(ctx.currentTime, 0.04, 4000, 4000, 0.12);
  }

  stop() {
    this.fade(0, 600, () => this.music?.pause());
  }

  private noise(at: number, length: number, fromHz: number, toHz: number, level: number, crackle = false) {
    const ctx = this.ctx!;
    const frames = Math.floor(ctx.sampleRate * length);
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let snap = 0;
    for (let i = 0; i < frames; i++) {
      const t = i / frames;
      // Paper is noise that swells and fades, with small crackles where the sheet flexes.
      if (crackle && Math.random() < 0.0009) snap = 1;
      snap *= 0.992;
      const grain = 0.55 + 0.45 * snap;
      data[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * t) * grain;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.Q.value = 0.7;
    band.frequency.setValueAtTime(fromHz, at);
    band.frequency.exponentialRampToValueAtTime(toHz, at + length);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + Math.min(0.04, length / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    source.connect(band).connect(gain).connect(ctx.destination);
    source.start(at);
    source.stop(at + length + 0.05);
  }

  private duck() {
    if (!this.music) return;
    window.clearTimeout(this.duckTimer);
    this.fade(DUCKED, 120);
    this.duckTimer = window.setTimeout(() => this.on && this.fade(MUSIC, 700), 650);
  }

  /** Ramps the music's gain; the browser does the fade, so it's smooth and costs nothing. */
  private fade(to: number, ms: number, done?: () => void) {
    const ctx = this.ctx;
    const gain = this.musicGain;
    if (!ctx || !gain) return done?.();
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(to, now + ms / 1000);
    if (done) window.setTimeout(done, ms);
  }
}
