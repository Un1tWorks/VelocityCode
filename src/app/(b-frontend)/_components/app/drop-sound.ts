// Muzica jocului Drop, făcută pe loc în telefon. Fiecare răspuns acceptat aduce încă un instrument.

const BEAT = 60 / 122 / 4; // o șaisprezecime
const bass = [33, 0, 0, 33, 0, 0, 36, 0, 33, 0, 0, 33, 0, 31, 0, 28];
const arp = [57, 60, 64, 69, 64, 60, 57, 60, 55, 60, 64, 67, 64, 60, 55, 52];
const lead = [0, 0, 76, 0, 0, 74, 0, 0, 72, 0, 0, 74, 0, 0, 69, 0];
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12);

export type DropSound = { layers: (n: number) => void; sink: (grade: number) => void; refuse: () => void; tick: () => void; mute: (off: boolean) => void; stop: () => void };

export function startSound(muted: boolean): DropSound | null {
  const Ctx = globalThis.AudioContext;
  if (!Ctx) return null;
  const ctx = new Ctx(), out = ctx.createGain(), music = ctx.createGain();
  const squash = ctx.createDynamicsCompressor();
  void ctx.resume();
  out.gain.value = muted ? 0 : 0.5;
  music.connect(out); out.connect(squash); squash.connect(ctx.destination);
  const hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), grain = hiss.getChannelData(0);
  for (let i = 0; i < grain.length; i++) grain[i] = Math.random() * 2 - 1;

  const tone = (type: OscillatorType, from: number, to: number, at: number, long: number, loud: number, into: AudioNode = music) => {
    const osc = ctx.createOscillator(), env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + long);
    env.gain.setValueAtTime(loud, at);
    env.gain.exponentialRampToValueAtTime(0.001, at + long);
    osc.connect(env).connect(into);
    osc.start(at); osc.stop(at + long);
  };
  const air = (filter: BiquadFilterType, from: number, to: number, at: number, long: number, loud: number, into: AudioNode = music) => {
    const src = ctx.createBufferSource(), cut = ctx.createBiquadFilter(), env = ctx.createGain();
    src.buffer = hiss; src.loop = true; cut.type = filter;
    cut.frequency.setValueAtTime(from, at); cut.frequency.exponentialRampToValueAtTime(to, at + long);
    env.gain.setValueAtTime(loud, at); env.gain.exponentialRampToValueAtTime(0.001, at + long);
    src.connect(cut).connect(env).connect(into);
    src.start(at); src.stop(at + long);
  };

  let step = 0, next = ctx.currentTime + 0.1, level = 0;
  const play = (n: number, at: number) => {
    const i = n % 16;
    if (i === 0 || i === 10) tone("sine", hz(33), hz(33), at, 1.1, 0.2);
    if (level > 0 && i % 4 === 0) tone("sine", 140, 42, at, 0.22, 0.75);
    if (level > 1 && i % 4 === 2) air("highpass", 7000, 8000, at, 0.06, 0.22);
    if (level > 2 && bass[i]) tone("sawtooth", hz(bass[i]), hz(bass[i]) * 0.99, at, 0.19, 0.17);
    if (level > 3 && i % 8 === 4) air("bandpass", 1500, 1100, at, 0.16, 0.5);
    if (level > 4) tone("square", hz(arp[i]), hz(arp[i]), at, 0.1, 0.045);
    if (level > 5 && (i === 3 || i === 6 || i === 11)) for (const k of [57, 60, 64]) tone("sawtooth", hz(k), hz(k), at, 0.2, 0.05);
    if (level > 6 && lead[i]) tone("triangle", hz(lead[i]), hz(lead[i]), at, 0.4, 0.13);
  };
  const timer = setInterval(() => {
    if (document.hidden) { next = ctx.currentTime + 0.1; return; }
    if (next < ctx.currentTime - 0.2) next = ctx.currentTime + 0.05;
    while (next < ctx.currentTime + 0.12) { play(step++, next); next += BEAT; }
  }, 40);

  return {
    layers: (n) => { level = n; },
    // Basul cade odată cu globul: mai rar înseamnă mai lung.
    sink: (grade) => {
      const t = ctx.currentTime, long = 0.6 + grade * 0.28;
      music.gain.cancelScheduledValues(t); music.gain.setValueAtTime(0.15, t); music.gain.linearRampToValueAtTime(1, t + long);
      tone("sine", 60 + grade * 45, 28, t, long, 0.9, out);
      air("lowpass", 900 + grade * 900, 90, t, long, 0.35, out);
      if (grade > 4) [69, 72, 76, 81].forEach((n, i) => tone("triangle", hz(n), hz(n), t + 0.1 + i * 0.09, 0.7, 0.2, out));
    },
    refuse: () => { const t = ctx.currentTime; tone("square", 150, 110, t, 0.12, 0.16, out); tone("square", 120, 90, t + 0.13, 0.16, 0.16, out); },
    tick: () => tone("square", 880, 880, ctx.currentTime, 0.05, 0.07, out),
    mute: (off) => out.gain.setTargetAtTime(off ? 0 : 0.5, ctx.currentTime, 0.03),
    stop: () => { clearInterval(timer); void ctx.close(); },
  };
}
