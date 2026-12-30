/** Every sound is synthesized here, so there are no audio files to download. */

/** The instrument: a dry output, a wooden room and a limiter. Built once live, and again for each saved file. */
interface Rig { ac: BaseAudioContext; out: GainNode; wet: GainNode; end: AudioNode }
let ctx: AudioContext | null = null;
let rig: Rig | null = null;
let noise: AudioBuffer;

let enabled = true;
try { enabled = localStorage.getItem("sound") !== "off"; } catch { /* storage blocked */ }

export const soundOn = () => enabled;

export function setSound(on: boolean) {
  enabled = on;
  try { localStorage.setItem("sound", on ? "on" : "off"); } catch { /* storage blocked */ }
  if (on) unlock();
  if (ctx) rig!.out.gain.setTargetAtTime(on ? 0.55 : 0, ctx.currentTime, 0.03);
}

/** Browsers only allow audio after a click or key press, so this is called from one. */
export function unlock() {
  if (!enabled) return;
  if (!ctx) build();
  if (ctx!.state === "suspended") void ctx!.resume();
}

function wire(ac: BaseAudioContext): Rig {
  const limiter = ac.createDynamicsCompressor();
  limiter.threshold.value = -14;
  limiter.ratio.value = 6;
  const out = ac.createGain();
  out.gain.value = 0.55;
  out.connect(limiter).connect(ac.destination);

  // A small wooden room: decaying noise used as a reverb impulse.
  const len = Math.floor(ac.sampleRate * 1.5);
  const impulse = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = impulse.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.5;
  }
  const room = ac.createConvolver();
  room.buffer = impulse;
  const wet = ac.createGain();
  wet.gain.value = 0.22;
  wet.connect(room).connect(out);
  return { ac, out, wet, end: limiter };
}

function build() {
  ctx = new AudioContext({ latencyHint: "interactive" });
  rig = wire(ctx);
  scope = ctx.createAnalyser();
  scope.fftSize = 2048;
  rig.end.connect(scope);

  noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.08), ctx.sampleRate);
  const n = noise.getChannelData(0);
  for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
}

const SCALE = [0, 2, 4, 5, 7, 9, 11];
const NAMES = ["F", "G", "A", "B\u266d", "C", "D", "E"];
/** Scale degree 0 to 14 (two octaves of F major) to a MIDI note, then Hz. */
const midi = (deg: number) => 65 + Math.floor(deg / 7) * 12 + SCALE[((deg % 7) + 7) % 7]!;
const freq = (deg: number) => 440 * 2 ** ((midi(deg) - 69) / 12);

/* What the "inside the box" panel reads. All of it is measured, none of it is for show. */
let scope: AnalyserNode | null = null;
let ringing = 0;
let latest: number | null = null;
export const readout = () => ({
  waves: ringing,
  note: latest === null ? "" : `${NAMES[((latest % 7) + 7) % 7]}${Math.floor(midi(latest) / 12) - 1}, ${Math.round(freq(latest))} Hz`,
});
/** Copies the sound leaving the speakers right now into `into`. False when there is none to read. */
export function waveform(into: Float32Array<ArrayBuffer>) {
  if (!scope || !ready()) return false;
  scope.getFloatTimeDomainData(into);
  return true;
}

function tone(r: Rig, f: number, peak: number, decay: number, t: number) {
  const o = r.ac.createOscillator();
  const g = r.ac.createGain();
  o.frequency.value = f;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  o.connect(g);
  g.connect(r.out);
  g.connect(r.wet);
  o.start(t);
  o.stop(t + decay + 0.02);
  if (r === rig) { ringing++; o.onended = () => ringing--; }
}

const ready = () => enabled && ctx?.state === "running";

/** One steel tine. 6.27 is the second mode of a bar fixed at one end, which gives the metallic tick. */
function strike(r: Rig, deg: number, vel: number, t: number) {
  const f = freq(deg);
  tone(r, f, 0.34 * vel, 1.7 - deg * 0.05, t);
  tone(r, f * 2, 0.07 * vel, 0.7, t);
  tone(r, f * 6.27, 0.035 * vel, 0.09, t);
}
export function pluck(deg: number, vel = 0.5, delay = 0) {
  if (!ready()) return;
  latest = deg;
  strike(rig!, deg, vel, ctx!.currentTime + delay);
}

/** The hole punch: a dull thud and a short snap of paper. */
export function punch(vel = 1) {
  if (!ready()) return;
  const t = ctx!.currentTime, out = rig!.out;
  const o = ctx!.createOscillator();
  const g = ctx!.createGain();
  o.frequency.setValueAtTime(170, t);
  o.frequency.exponentialRampToValueAtTime(55, t + 0.07);
  g.gain.setValueAtTime(0.5 * vel, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.1);

  const s = ctx!.createBufferSource();
  s.buffer = noise;
  const bp = ctx!.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 2100;
  bp.Q.value = 0.8;
  const ng = ctx!.createGain();
  ng.gain.setValueAtTime(0.4 * vel, t);
  ng.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
  s.connect(bp).connect(ng).connect(out);
  s.start(t);
}

export const arpeggio = (degs: number[], gap = 0.07, vel = 0.45) =>
  degs.forEach((d, i) => pluck(d, vel, i * gap));

export interface Note { deg: number; at: number; vel: number }

/** Play notes into memory instead of the speakers, as fast as the machine can, and pack them as a WAV file. */
export async function toWav(notes: Note[]) {
  const rate = 44100, secs = Math.max(...notes.map((n) => n.at)) + 2.8;
  const ac = new OfflineAudioContext(2, Math.ceil(secs * rate), rate);
  const r = wire(ac);
  r.out.gain.value = 0.9;
  for (const n of notes) strike(r, n.deg, n.vel, n.at);
  const sound = await ac.startRendering();

  const data = sound.length * 4, v = new DataView(new ArrayBuffer(44 + data));
  const word = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  word(0, "RIFF"); v.setUint32(4, 36 + data, true); word(8, "WAVEfmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true);
  word(36, "data"); v.setUint32(40, data, true);
  const sides = [sound.getChannelData(0), sound.getChannelData(1)];
  for (let i = 0; i < sound.length; i++)
    sides.forEach((s, c) => v.setInt16(44 + i * 4 + c * 2, Math.max(-1, Math.min(1, s[i]!)) * 32767, true));
  return new Blob([v], { type: "audio/wav" });
}
