"use client";

/**
 * The machine's sounds, synthesised on the spot with Web Audio: chimes, a
 * knocker, a buzzer. No audio files to download.
 */

const KEY = "rr_sound";
let context: AudioContext | null = null;
let enabled: boolean | null = null;
const listeners = new Set<(on: boolean) => void>();

export function soundEnabled(): boolean {
  if (enabled === null) {
    enabled = typeof window === "undefined" ? false : window.localStorage.getItem(KEY) !== "off";
  }
  return enabled;
}

export function setSoundEnabled(on: boolean): void {
  enabled = on;
  window.localStorage.setItem(KEY, on ? "on" : "off");
  listeners.forEach((fn) => fn(on));
  if (on) play("coin");
}

export function onSoundChange(fn: (on: boolean) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function audio(): AudioContext | null {
  if (!soundEnabled()) return null;
  try {
    context ??= new AudioContext();
    if (context.state === "suspended") void context.resume();
    return context;
  } catch {
    return null;
  }
}

/** A struck bell: a bright tone with a fast decay and a quieter overtone. */
function chime(ctx: AudioContext, freq: number, at: number, length = 0.5, gain = 0.16) {
  for (const [mult, level] of [
    [1, gain],
    [2.76, gain * 0.35],
  ] as const) {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq * mult;
    amp.gain.setValueAtTime(0.0001, at);
    amp.gain.exponentialRampToValueAtTime(level, at + 0.006);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(amp).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + length + 0.05);
  }
}

/** A burst of filtered noise: the thunk of a solenoid. */
function thunk(ctx: AudioContext, at: number, length = 0.09, cutoff = 900, gain = 0.3) {
  const samples = Math.floor(ctx.sampleRate * length);
  const buffer = ctx.createBuffer(1, samples, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < samples; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / samples) ** 2;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const amp = ctx.createGain();
  source.buffer = buffer;
  filter.type = "lowpass";
  filter.frequency.value = cutoff;
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(ctx.destination);
  source.start(at);
}

function buzz(ctx: AudioContext, at: number, freq = 92, length = 0.32) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(0.11, at);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

export type Sound =
  | "coin" // a button that matters
  | "tick" // a small confirmation
  | "target" // one test passes
  | "miss" // one test fails
  | "tilt" // the run crashed or timed out
  | "nudge" // a hint was bought
  | "lamp" // one step of a lamp chase
  | "bonus" // one line of the bonus count
  | "jackpot"; // the level is cleared

/** Pass `step` to walk up a scale, e.g. one note higher for each target. */
export function play(sound: Sound, step = 0): void {
  const ctx = audio();
  if (!ctx) return;
  const t = ctx.currentTime + 0.01;
  // C major pentatonic, the notes a chime unit is tuned to.
  const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];
  switch (sound) {
    case "coin":
      chime(ctx, 987.77, t, 0.18, 0.12);
      chime(ctx, 1318.51, t + 0.07, 0.4, 0.12);
      break;
    case "tick":
      chime(ctx, 1318.51, t, 0.12, 0.07);
      break;
    case "target":
      thunk(ctx, t, 0.06, 1400, 0.22);
      chime(ctx, scale[step % scale.length], t + 0.01, 0.45);
      break;
    case "miss":
      thunk(ctx, t, 0.12, 500, 0.3);
      buzz(ctx, t, 110, 0.22);
      break;
    case "tilt":
      buzz(ctx, t, 82, 0.5);
      buzz(ctx, t + 0.02, 61, 0.5);
      break;
    case "nudge":
      thunk(ctx, t, 0.16, 320, 0.5);
      chime(ctx, 392, t + 0.05, 0.5, 0.1);
      break;
    case "lamp":
      chime(ctx, scale[step % scale.length], t, 0.09, 0.06);
      break;
    case "bonus":
      chime(ctx, scale[(step + 2) % scale.length], t, 0.3, 0.12);
      break;
    case "jackpot":
      thunk(ctx, t, 0.1, 700, 0.5); // the knocker
      [0, 2, 4, 5, 7, 9].forEach((note, i) => chime(ctx, scale[note], t + 0.12 + i * 0.085, 0.7, 0.14));
      chime(ctx, 2093, t + 0.7, 1.2, 0.12);
      break;
  }
}
