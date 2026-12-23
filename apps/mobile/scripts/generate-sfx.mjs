#!/usr/bin/env node
/**
 * Generates the sound effects as small WAV files (44.1 kHz, mono, 16-bit).
 * They are synthesized here from struck modes and filtered noise, so they are original work released
 * under CC0 (see assets/sfx/LICENSE.md). Re-run after changing a recipe:
 *   node apps/mobile/scripts/generate-sfx.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RATE = 44100;
const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'sfx');
mkdirSync(outDir, { recursive: true });

/** Deterministic noise (no Math.random so the files are reproducible). */
let noiseState = 12345;
const noise = () => {
  noiseState = (noiseState * 1103515245 + 12345) & 0x7fffffff;
  return noiseState / 0x3fffffff - 1;
};

// ---------------------------------------------------------------- voices
// Every voice adds itself to `out` from `start` (ms). Decays are the time (ms) to fall by 60 dB.

/** Struck object: a few sine modes, each with its own decay (wood, clay, glass, metal). */
function strike({ f, modes, start = 0, gain = 1, glide = 1 }) {
  return (out) => {
    const from = Math.floor((start / 1000) * RATE);
    for (const [ratio, level, decay] of modes) {
      const n = Math.floor((decay / 1000) * RATE);
      let phase = 0;
      for (let i = 0; i < n && from + i < out.length; i++) {
        const t = i / n;
        phase += (2 * Math.PI * f * ratio * (1 + (glide - 1) * t)) / RATE;
        const attack = Math.min(1, i / (RATE * 0.0012));
        out[from + i] += Math.sin(phase) * attack * Math.exp(-6.9 * t) * level * gain;
      }
    }
  };
}

/** Friction and air: noise through a band-pass that can sweep from `f0` to `f1`. */
function brush({ f0, f1 = f0, q = 1.2, ms, start = 0, gain = 1, attack = 2 }) {
  return (out) => {
    const from = Math.floor((start / 1000) * RATE);
    const n = Math.floor((ms / 1000) * RATE);
    let low = 0;
    let band = 0;
    for (let i = 0; i < n && from + i < out.length; i++) {
      const t = i / n;
      // Chamberlin state-variable filter.
      const cut = 2 * Math.sin((Math.PI * (f0 + (f1 - f0) * t)) / RATE);
      low += cut * band;
      band += cut * (noise() - low - band / q);
      const envelope = Math.min(1, i / ((attack / 1000) * RATE)) * Math.exp(-6.9 * t);
      out[from + i] += band * envelope * gain;
    }
  };
}

const MARIMBA = [
  [1, 1, 420],
  [3.93, 0.28, 130],
  [9.2, 0.1, 50],
];
const BELL = [
  [1, 1, 620],
  [2.01, 0.35, 420],
  [3.01, 0.2, 260],
  [5.43, 0.1, 120],
];
const CLAY = [
  [1, 1, 45],
  [1.47, 0.7, 34],
  [2.09, 0.5, 26],
  [0.31, 0.5, 40],
];
const METAL = [
  [1, 1, 340],
  [1.52, 0.7, 280],
  [2.33, 0.5, 200],
  [3.17, 0.3, 120],
];
const WOOD = [
  [1, 1, 90],
  [2.4, 0.5, 45],
  [4.1, 0.25, 25],
];
const notes = (freqs, step, voice) => freqs.map((f, i) => strike({ f, start: i * step, ...voice }));

/** Mixes the voices, adds a touch of room, fades the tail out and sets the peak level. */
function render({ ms, voices, room = 0.12, peak = 0.6 }) {
  const samples = new Float32Array(Math.ceil((ms / 1000) * RATE));
  for (const voice of voices) voice(samples);
  for (const [delayMs, level] of [
    [23, room],
    [37, room * 0.7],
    [53, room * 0.45],
  ]) {
    const d = Math.floor((delayMs / 1000) * RATE);
    for (let i = d; i < samples.length; i++) samples[i] += samples[i - d] * level;
  }
  const fade = Math.floor(RATE * 0.012);
  for (let i = 0; i < fade; i++) samples[samples.length - 1 - i] *= i / fade;
  const max = samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  return samples.map((v) => (v / max) * peak);
}

function wav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  samples.forEach((s, i) =>
    data.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), i * 2),
  );
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

const recipes = {
  // Fingertip on a card.
  select: {
    ms: 70,
    peak: 0.35,
    voices: [strike({ f: 1150, modes: WOOD, gain: 0.6 }), brush({ f0: 4200, ms: 25, gain: 0.5 })],
  },
  // A card sliding off the deck and landing.
  deal: {
    ms: 170,
    peak: 0.45,
    voices: [
      brush({ f0: 2200, f1: 5200, ms: 90, attack: 25, gain: 1.2 }),
      brush({ f0: 1500, ms: 45, start: 85, gain: 1.4 }),
      strike({ f: 190, modes: WOOD, start: 85, gain: 0.35 }),
    ],
  },
  // Several cards put down on felt.
  play: {
    ms: 300,
    peak: 0.55,
    voices: [
      ...[0, 45, 90].map((start) => brush({ f0: 2600, f1: 1700, ms: 60, start, attack: 8 })),
      strike({ f: 130, modes: WOOD, start: 120, gain: 0.9, glide: 0.8 }),
      brush({ f0: 900, ms: 70, start: 120, gain: 1.2 }),
    ],
  },
  // Clay chips clicking together.
  chips: {
    ms: 150,
    peak: 0.5,
    voices: [
      strike({ f: 3100, modes: CLAY }),
      strike({ f: 3550, modes: CLAY, start: 38, gain: 0.75 }),
      strike({ f: 2850, modes: CLAY, start: 66, gain: 0.5 }),
    ],
  },
  mult: { ms: 380, voices: [strike({ f: 659, modes: MARIMBA })] },
  joker: { ms: 560, voices: notes([784, 1175], 75, { modes: BELL }) },
  win: {
    ms: 1300,
    room: 0.2,
    peak: 0.65,
    voices: [
      ...notes([523, 659, 784, 1047], 95, { modes: MARIMBA }),
      ...[523, 784, 1047, 1319].map((f) => strike({ f, modes: BELL, start: 400, gain: 0.5 })),
    ],
  },
  lose: {
    ms: 1100,
    room: 0.2,
    peak: 0.55,
    voices: [
      ...notes([392, 330, 262], 200, { modes: MARIMBA }),
      strike({ f: 98, modes: MARIMBA, start: 400, gain: 0.8, glide: 0.94 }),
    ],
  },
  coin: {
    ms: 460,
    peak: 0.5,
    voices: [
      strike({ f: 2350, modes: METAL, gain: 0.7 }),
      strike({ f: 3140, modes: METAL, start: 70 }),
    ],
  },
  // Table mode: a community card turning over, "your turn" chime, and a double knock for check.
  flip: {
    ms: 150,
    peak: 0.45,
    voices: [
      brush({ f0: 1800, f1: 4800, ms: 60, attack: 15 }),
      brush({ f0: 2300, ms: 40, start: 60, gain: 1.6 }),
    ],
  },
  turn: { ms: 720, voices: notes([659, 880], 110, { modes: BELL }) },
  check: {
    ms: 280,
    peak: 0.6,
    voices: [
      strike({ f: 210, modes: WOOD, glide: 0.85 }),
      strike({ f: 200, modes: WOOD, start: 120, gain: 0.85, glide: 0.85 }),
    ],
  },
};

for (const [name, recipe] of Object.entries(recipes)) {
  writeFileSync(join(outDir, `${name}.wav`), wav(render(recipe)));
  console.log(`assets/sfx/${name}.wav`);
}
