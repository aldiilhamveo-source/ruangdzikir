/**
 * Ruang Dzikir — Centralized Velvet Meditation Ambient Audio Engine (100% Web Audio API)
 *
 * Flowing Healing Piano-Ambient & Anti-Glitch iOS PWA Architecture:
 * 1. Master Chain:
 *    Pad / Piano Melody / Chime / Breath -> Reverb Send + Dry
 *    -> Master Low-Shelf EQ (+4.5 dB @ 130 Hz)
 *    -> Master Low-Pass Filter (2800 Hz)
 *    -> DynamicsCompressorNode (threshold -14 dB, ratio 3, attack 0.02, release 0.25)
 *    -> Master Gain (target 0.72 — clearly audible at 50% device volume)
 *    -> ctx.destination
 * 2. Dark Velvety Reverb (ConvolverNode):
 *    4.5s procedural stereo IR with exponential decay + low-pass (~900 Hz) inside IR
 *    AND BiquadFilterNode lowpass (1000 Hz) right after ConvolverNode.
 * 3. Flowing 4-Step Chord Progression (per theme):
 *    Advances smoothly every 6.5s across 4 musically voiced chords (sub + 5 pad voices)
 *    using silky frequency glides (no clicks, no static drone).
 * 4. Soft Felt Piano / Warm Harp Melody:
 *    Sine (dominant) + gentle Triangle -> Low-Pass 1200 Hz ->
 *    Envelope (attack 0.08s, decay 1.5s, release 2.5s) -> Dry + Dark Reverb.
 *    Plays calm, spacious arpeggio/motif patterns (~60 BPM with breathing rests)
 *    locked strictly to the active chord tones.
 * 5. Warm Synth Pad Cushion:
 *    5 chord voices (sine + subtle triangle, random detune -6..+6 cents, stereo spread)
 *    -> Dual Cascaded Low-Pass Filters (450–650 Hz, Q = 0.7) + slow breathing LFO (0.08 Hz).
 *    Balanced slightly softer than the melody so the piano sings gracefully on top.
 * 6. 4 Rotating Session Themes (localStorage 'ruang_dzikir_last_theme'):
 *    Fajar Tenang (Cmaj9 -> Am9 -> Fmaj9 -> G6)
 *    Malam Teduh  (Am9 -> Fmaj9 -> Cmaj9 -> Em7)
 *    Angin Senja  (Fmaj9 -> G6 -> Em7 -> Am9)
 *    Embun Pagi   (Dadd9 -> Bm7 -> Gmaj9 -> A6sus4)
 *    Locked from Ruang Hati entry through Breathe until Prayer / Exit.
 * 7. Audio Intro (~2.0s):
 *    3 gentle ascending pentatonic chimes (180ms apart) + soft pink noise shimmer swell
 *    into Dark Reverb, paired seamlessly with a 1.8s ambience fade-in.
 * 8. Breath Synthesis (Breathe menu ONLY):
 *    Looping stereo Pink Noise -> Dual-Formant Bandpass (F1 450–650Hz, F2 1100–1500Hz, Q ~1.2)
 *    -> Low-Pass 1800 Hz. Inhale 0.14 (sweep up), Hold 0.0001, Exhale 0.18 (sweep down).
 *    Leaving/skipping Breathe fades out in 0.5s and stops/disconnects all breath nodes.
 * 9. Audio Ducking inside Breathe Menu:
 *    - `musicBusGain` (Pad, Sub-bass, Melody, Shimmer Chimes) and `breathBusGain`
 *      (dual-formant Pink Noise breath layer with dedicated IR convolver) are split
 *      cleanly before the master chain.
 *    - Entering Breathe fades `musicBusGain` smoothly over 1.2s down to 0.40 (40%),
 *      while `breathBusGain` stays at full clear volume (1.0).
 *    - Finishing/exiting Breathe (while still in Ruang Hati) fades breath out in 0.5s
 *      and restores `musicBusGain` smoothly over 1.2s back to 1.0.
 * 10. Bulletproof iOS PWA Lifecycle — HARD TEARDOWN & REBUILD (Zero "TETTTT"):
 *    - `visibilitychange` (hidden), `pagehide`, & `blur`:
 *      Immediately cancels masterGain automation and sets gain to 0.0001, stops ALL
 *      schedulers, stops & disconnects EVERY oscillator/buffer source, clears node arrays,
 *      and calls `ctx.close()` (NOT `ctx.suspend()`), resetting `ctx = null`.
 *    - `visibilitychange` (visible) / `focus`:
 *      If still inside Ruang Hati / Breathe (not Doa, not muted), waits 150ms, creates a
 *      brand new AudioContext with the locked active theme, and fades in over 1.2s (with
 *      one-time `touchstart`/`click` resume fallback if iOS blocks autoplay).
 */

import { EmotionId } from '../data/ruangHatiContextEngine';
import {
  getRuangHatiSoundEnabled,
  getSharedRuangHatiAudioContext,
  closeAndResetSharedRuangHatiAudioContext,
} from './ruangHatiAudio';

export type VelvetMoodThemeId = 'default' | 'sedih' | 'cemas' | 'tenang' | 'bahagia';
export type VelvetRotatingThemeId = 'fajar' | 'malam' | 'senja' | 'embun';
export type VelvetMode = 'ambient' | 'generating' | 'breathe' | 'prayer' | 'complete';
export type VelvetBreathPhase = 'countdown' | 'inhale' | 'pause' | 'exhale' | 'ready';

export interface VelvetChordStep {
  label: string;
  subFreq: number;
  padFreqs: readonly number[];
  /** Warm mid-high singing notes for the Soft Felt Piano / Warm Harp melody */
  melodyNotes: readonly number[];
}

export interface VelvetRotatingPreset {
  index: number;
  id: VelvetRotatingThemeId;
  name: string;
  chordLabel: string;
  subFreq: number;
  padFreqs: readonly number[];
  pentatonicHigh: readonly number[];
  padCutoffBase: number;
  /** 4-step smooth healing chord progression (6.5s per chord) */
  progression: readonly [VelvetChordStep, VelvetChordStep, VelvetChordStep, VelvetChordStep];
}

export const VELVET_LAST_THEME_KEY = 'ruang_dzikir_last_theme';

export const VELVET_ROTATING_PRESETS: readonly VelvetRotatingPreset[] = [
  {
    index: 0,
    id: 'fajar',
    name: 'Fajar Tenang',
    chordLabel: 'Cmaj9',
    subFreq: 65.41, // C2
    padFreqs: [130.81, 196.00, 246.94, 293.66, 329.63], // C3, G3, B3, D4, E4
    pentatonicHigh: [523.25, 587.33, 659.25, 783.99, 987.77], // C5 pentatonic
    padCutoffBase: 540,
    progression: [
      {
        label: 'Cmaj9',
        subFreq: 65.41, // C2
        padFreqs: [130.81, 196.00, 246.94, 293.66, 329.63], // C3, G3, B3, D4, E4
        melodyNotes: [392.00, 493.88, 523.25, 587.33, 659.25, 783.99], // G4, B4, C5, D5, E5, G5
      },
      {
        label: 'Am9',
        subFreq: 55.00, // A1
        padFreqs: [110.00, 164.81, 196.00, 246.94, 261.63], // A2, E3, G3, B3, C4
        melodyNotes: [329.63, 440.00, 493.88, 523.25, 659.25, 783.99], // E4, A4, B4, C5, E5, G5
      },
      {
        label: 'Fmaj9',
        subFreq: 87.31, // F2
        padFreqs: [174.61, 220.00, 261.63, 329.63, 392.00], // F3, A3, C4, E4, G4
        melodyNotes: [349.23, 440.00, 523.25, 659.25, 783.99, 880.00], // F4, A4, C5, E5, G5, A5
      },
      {
        label: 'G6',
        subFreq: 98.00, // G2
        padFreqs: [146.83, 196.00, 246.94, 329.63, 392.00], // D3, G3, B3, E4, G4
        melodyNotes: [392.00, 493.88, 587.33, 659.25, 783.99, 987.77], // G4, B4, D5, E5, G5, B5
      },
    ],
  },
  {
    index: 1,
    id: 'malam',
    name: 'Malam Teduh',
    chordLabel: 'Am9',
    subFreq: 55.00, // A1
    padFreqs: [110.00, 164.81, 196.00, 246.94, 261.63], // A2, E3, G3, B3, C4
    pentatonicHigh: [440.00, 493.88, 523.25, 659.25, 783.99], // A4/C5 calm pentatonic
    padCutoffBase: 470,
    progression: [
      {
        label: 'Am9',
        subFreq: 55.00, // A1
        padFreqs: [110.00, 164.81, 196.00, 246.94, 261.63], // A2, E3, G3, B3, C4
        melodyNotes: [329.63, 392.00, 440.00, 493.88, 523.25, 659.25], // E4, G4, A4, B4, C5, E5
      },
      {
        label: 'Fmaj9',
        subFreq: 87.31, // F2
        padFreqs: [130.81, 174.61, 220.00, 261.63, 329.63], // C3, F3, A3, C4, E4
        melodyNotes: [349.23, 440.00, 523.25, 659.25, 783.99, 880.00], // F4, A4, C5, E5, G5, A5
      },
      {
        label: 'Cmaj9',
        subFreq: 65.41, // C2
        padFreqs: [130.81, 196.00, 246.94, 293.66, 329.63], // C3, G3, B3, D4, E4
        melodyNotes: [392.00, 493.88, 523.25, 587.33, 659.25, 783.99], // G4, B4, C5, D5, E5, G5
      },
      {
        label: 'Em7',
        subFreq: 82.41, // E2
        padFreqs: [123.47, 164.81, 246.94, 293.66, 392.00], // B2, E3, B3, D4, G4
        melodyNotes: [329.63, 392.00, 493.88, 587.33, 659.25, 783.99], // E4, G4, B4, D5, E5, G5
      },
    ],
  },
  {
    index: 2,
    id: 'senja',
    name: 'Angin Senja',
    chordLabel: 'Fmaj9',
    subFreq: 87.31, // F2
    padFreqs: [174.61, 261.63, 329.63, 392.00, 440.00], // F3, C4, E4, G4, A4
    pentatonicHigh: [523.25, 659.25, 783.99, 880.00, 1046.50], // Fmaj/C bright pentatonic
    padCutoffBase: 590,
    progression: [
      {
        label: 'Fmaj9',
        subFreq: 87.31, // F2
        padFreqs: [174.61, 261.63, 329.63, 392.00, 440.00], // F3, C4, E4, G4, A4
        melodyNotes: [349.23, 440.00, 523.25, 659.25, 783.99, 880.00], // F4, A4, C5, E5, G5, A5
      },
      {
        label: 'G6',
        subFreq: 98.00, // G2
        padFreqs: [146.83, 196.00, 246.94, 329.63, 392.00], // D3, G3, B3, E4, G4
        melodyNotes: [392.00, 493.88, 587.33, 659.25, 783.99, 987.77], // G4, B4, D5, E5, G5, B5
      },
      {
        label: 'Em7',
        subFreq: 82.41, // E2
        padFreqs: [123.47, 164.81, 246.94, 293.66, 392.00], // B2, E3, B3, D4, G4
        melodyNotes: [329.63, 392.00, 493.88, 587.33, 659.25, 783.99], // E4, G4, B4, D5, E5, G5
      },
      {
        label: 'Am9',
        subFreq: 55.00, // A1
        padFreqs: [110.00, 164.81, 196.00, 246.94, 261.63], // A2, E3, G3, B3, C4
        melodyNotes: [329.63, 440.00, 493.88, 523.25, 659.25, 783.99], // E4, A4, B4, C5, E5, G5
      },
    ],
  },
  {
    index: 3,
    id: 'embun',
    name: 'Embun Pagi',
    chordLabel: 'Dadd9',
    subFreq: 73.42, // D2
    padFreqs: [146.83, 220.00, 293.66, 329.63, 369.99], // D3, A3, D4, E4, F#4
    pentatonicHigh: [587.33, 659.25, 739.99, 880.00, 1174.66], // D5 pentatonic
    padCutoffBase: 560,
    progression: [
      {
        label: 'Dadd9',
        subFreq: 73.42, // D2
        padFreqs: [146.83, 220.00, 293.66, 329.63, 369.99], // D3, A3, D4, E4, F#4
        melodyNotes: [369.99, 440.00, 587.33, 659.25, 739.99, 880.00], // F#4, A4, D5, E5, F#5, A5
      },
      {
        label: 'Bm7',
        subFreq: 61.74, // B1
        padFreqs: [123.47, 185.00, 220.00, 293.66, 369.99], // B2, F#3, A3, D4, F#4
        melodyNotes: [369.99, 440.00, 493.88, 587.33, 659.25, 739.99], // F#4, A4, B4, D5, E5, F#5
      },
      {
        label: 'Gmaj9',
        subFreq: 98.00, // G2
        padFreqs: [146.83, 196.00, 246.94, 369.99, 440.00], // D3, G3, B3, F#4, A4
        melodyNotes: [392.00, 493.88, 587.33, 739.99, 880.00, 987.77], // G4, B4, D5, F#5, A5, B5
      },
      {
        label: 'A6sus4',
        subFreq: 55.00, // A1
        padFreqs: [110.00, 164.81, 220.00, 293.66, 369.99], // A2, E3, A3, D4, F#4
        melodyNotes: [329.63, 440.00, 587.33, 659.25, 739.99, 880.00], // E4, A4, D5, E5, F#5, A5
      },
    ],
  },
] as const;

// Calm, spacious ~60 BPM (1000ms beat) healing piano motifs (indices into chord.melodyNotes, null = gentle rest)
const MELODY_PATTERNS: readonly (readonly (number | null)[])[] = [
  [0, 2, null, 4, 3, null, 2, 1],
  [2, null, 4, 5, null, 3, 2, null],
  [0, 1, 3, null, 4, 3, null, 2],
  [4, null, 2, 3, 5, null, 4, 2],
] as const;

// Legacy export compatibility (unused for switching; themes now rotate per session)
export function mapEmotionToAudioTheme(_mood: EmotionId | null | undefined): VelvetMoodThemeId {
  return 'default';
}

const MIN_EXP_GAIN = 0.0001;
const MASTER_TARGET_GAIN = 0.72; // Clear & warm at 50% device volume (0.65 - 0.75 range)
const MUSIC_BUS_NORMAL_GAIN = 1.0; // Normal music bus level
const MUSIC_BUS_DUCK_GAIN = 0.40; // Ducked smoothly inside Breathe (35% - 45% range)
const BREATH_BUS_NORMAL_GAIN = 1.0; // Clear full breath bus level
const BUS_DUCK_FADE_SEC = 1.2; // Smooth 1.2s duck / restore ramp
const PAD_SUM_GAIN = 0.44; // Warm cushion sitting gently beneath the piano melody
const SUB_TARGET_GAIN = 0.14; // Enveloping low warmth without muddying the melody
const DRY_BUS_GAIN = 0.88;
const REVERB_WET_GAIN = 0.78;
const PIANO_BASE_PEAK = 0.19; // Singing, expressive Soft Felt Piano / Warm Harp level
const SHIMMER_CHIME_GAIN = 0.032; // Delicate high sparkle in the distance
const BREATH_INHALE_GAIN = 0.14;
const BREATH_EXHALE_GAIN = 0.18;
const CHORD_DURATION_MS = 6500; // Smooth 4-step chord progression every 6.5s
const CHORD_GLIDE_SEC = 1.65; // Silky frequency glide time constant/ramp
const MELODY_STEP_MS = 1000; // Relaxed ~60 BPM beat grid with generous breathing space
const REBUILD_DELAY_MS = 150; // Brief settle delay before fresh AudioContext rebuild on iOS return

interface ActiveOneShot {
  sources: AudioScheduledSourceNode[];
  nodes: AudioNode[];
}

interface PadVoiceRef {
  sineOsc: OscillatorNode;
  triOsc: OscillatorNode;
}

interface BreathLayerNodes {
  source: AudioBufferSourceNode;
  f1: BiquadFilterNode;
  f2: BiquadFilterNode;
  f1Gain: GainNode;
  f2Gain: GainNode;
  lowpass: BiquadFilterNode;
  envGain: GainNode;
  reverbSend: GainNode;
  drySend: GainNode;
  allNodes: AudioNode[];
}

interface VelvetGraph {
  id: number;
  ctx: AudioContext;
  theme: VelvetRotatingPreset;
  disposed: boolean;

  // Core bus nodes (split strictly into musicBusGain & breathBusGain before master chain)
  masterGain: GainNode;
  compressor: DynamicsCompressorNode;
  masterLowPass: BiquadFilterNode;
  masterLowShelf: BiquadFilterNode;
  musicBusGain: GainNode;
  breathBusGain: GainNode;
  dryBus: GainNode;
  reverbSend: GainNode;
  convolver: ConvolverNode;
  reverbLowPass: BiquadFilterNode;
  reverbWet: GainNode;

  // Pad + Sub nodes (kept live so chord transitions glide seamlessly)
  padFilter1: BiquadFilterNode;
  padFilter2: BiquadFilterNode;
  padSumGain: GainNode;
  subOsc: OscillatorNode;
  subGain: GainNode;
  padVoices: PadVoiceRef[];
  lfoOsc: OscillatorNode;
  lfoGain: GainNode;

  // Active tracked nodes for deterministic stop + disconnect
  oscillators: OscillatorNode[];
  nodes: AudioNode[];

  // Optional dynamic Breath layer (exists strictly inside Breathe menu)
  breath: BreathLayerNodes | null;
}

/**
 * Mandatory Anti-Click / Anti-Race-Condition AudioParam anchor helper.
 * Cancels scheduled automation and locks current value safely >= 0.0001 before any ramp.
 */
function anchorParam(param: AudioParam, now: number, min = MIN_EXP_GAIN, max = 4): number {
  const raw = Number.isFinite(param.value) ? param.value : min;
  const safe = Math.max(min, Math.min(max, raw));
  param.cancelScheduledValues(now);
  param.setValueAtTime(safe, now);
  return safe;
}

function readNextThemeIndex(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(VELVET_LAST_THEME_KEY);
    if (raw === null) {
      window.localStorage.setItem(VELVET_LAST_THEME_KEY, '0');
      return 0;
    }
    const parsed = parseInt(raw, 10);
    const next = Number.isFinite(parsed)
      ? (parsed + 1) % VELVET_ROTATING_PRESETS.length
      : 0;
    window.localStorage.setItem(VELVET_LAST_THEME_KEY, String(next));
    return next;
  } catch {
    return 0;
  }
}

function readCurrentThemeIndex(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(VELVET_LAST_THEME_KEY);
    const parsed = raw !== null ? parseInt(raw, 10) : 0;
    if (Number.isFinite(parsed) && parsed >= 0 && parsed < VELVET_ROTATING_PRESETS.length) {
      return parsed;
    }
    return 0;
  } catch {
    return 0;
  }
}

/**
 * Generates a procedural 4.5s stereo Dark Velvety Impulse Response buffer.
 * Exponential decay + one-pole low-pass (~900 Hz) during IR synthesis ensures
 * a lush, warm, dark velvet tail with zero harsh metallic hiss.
 */
function createVelvetReverbIR(ctx: AudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const durationSec = 4.5;
  const length = Math.floor(sampleRate * durationSec);
  const buffer = ctx.createBuffer(2, length, sampleRate);

  // One-pole low-pass coefficient approximating ~900 Hz cutoff
  const cutoffHz = 900;
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const dt = 1 / sampleRate;
  const alpha = dt / (rc + dt);

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lpState = 0;
    const preDelaySamples = Math.floor(sampleRate * (ch === 0 ? 0.012 : 0.018));

    for (let i = 0; i < length; i++) {
      if (i < preDelaySamples) {
        data[i] = 0;
        continue;
      }
      const norm = (i - preDelaySamples) / (length - preDelaySamples);
      const onset = Math.min(1, (i - preDelaySamples) / (sampleRate * 0.035));
      const env = onset * Math.pow(1 - norm, 2.75);
      const white = Math.random() * 2 - 1;
      lpState += alpha * (white - lpState);
      data[i] = lpState * env * 0.92;
    }
  }

  return buffer;
}

/**
 * Generates a seamlessly looping 6-second stereo Pink Noise buffer using Paul Kellet's
 * 7-pole filter with an equal-power wrap crossfade so loops never click or pop.
 */
function createPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const durationSec = 6.0;
  const length = Math.floor(sampleRate * durationSec);
  const fadeSamples = Math.floor(sampleRate * 0.25);
  const totalGen = length + fadeSamples;
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const raw = new Float32Array(totalGen);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;

    for (let i = 0; i < totalGen; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      const pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.058;
      b6 = white * 0.115926;
      raw[i] = Math.max(-0.95, Math.min(0.95, pink));
    }

    const out = buffer.getChannelData(ch);
    for (let i = 0; i < fadeSamples; i++) {
      const t = i / fadeSamples;
      const fadeIn = Math.sin(t * Math.PI * 0.5);
      const fadeOut = Math.cos(t * Math.PI * 0.5);
      out[i] = raw[i] * fadeIn + raw[length + i] * fadeOut;
    }
    for (let i = fadeSamples; i < length; i++) {
      out[i] = raw[i];
    }
  }

  return buffer;
}

function createStereoPanner(ctx: AudioContext, pan: number): AudioNode {
  if (typeof ctx.createStereoPanner === 'function') {
    try {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      return panner;
    } catch {
      // Fallback below
    }
  }
  const unity = ctx.createGain();
  unity.gain.value = 1;
  return unity;
}

export class VelvetAudioEngine {
  private graph: VelvetGraph | null = null;
  private graphSeq = 0;
  private activeOneShots = new Set<ActiveOneShot>();

  private reverbIrCache: { sampleRate: number; buffer: AudioBuffer } | null = null;
  private pinkNoiseCache: { sampleRate: number; buffer: AudioBuffer } | null = null;

  private activeThemeIndex: number = readCurrentThemeIndex();
  private sessionActive = false;
  private introPlayedForSession = false;
  private isPlaying = false;
  private isMuted = false;
  private pausedByVisibility = false;

  private desiredMode: VelvetMode = 'ambient';
  private desiredBreathPhase: VelvetBreathPhase = 'countdown';

  // Chord progression & Felt Piano melody sequencer state
  private currentChordIndex = 0;
  private melodyStepIndex = 0;
  private melodyPatternIndex = 0;
  private lastChimeNoteIdx = -1;

  private pendingStartToken = 0;
  private pendingStart = false;

  private stopTimer: number | null = null;
  private rebuildTimer: number | null = null;
  private breathStopTimer: number | null = null;
  private chordTimer: number | null = null;
  private melodyTimer: number | null = null;
  private chimeTimer: number | null = null;
  private introTimers: number[] = [];
  private lifecycleBound = false;
  private unlockListenersCleanup: (() => void) | null = null;

  private isHidden(): boolean {
    return typeof document !== 'undefined' && (document.hidden || document.visibilityState === 'hidden');
  }

  private clearStopTimer(): void {
    if (this.stopTimer !== null) {
      window.clearTimeout(this.stopTimer);
      this.stopTimer = null;
    }
  }

  private clearRebuildTimer(): void {
    if (this.rebuildTimer !== null) {
      window.clearTimeout(this.rebuildTimer);
      this.rebuildTimer = null;
    }
  }

  private removeUnlockListeners(): void {
    if (this.unlockListenersCleanup) {
      this.unlockListenersCleanup();
      this.unlockListenersCleanup = null;
    }
  }

  private clearBreathStopTimer(): void {
    if (this.breathStopTimer !== null) {
      window.clearTimeout(this.breathStopTimer);
      this.breathStopTimer = null;
    }
  }

  private clearChordTimer(): void {
    if (this.chordTimer !== null) {
      window.clearTimeout(this.chordTimer);
      this.chordTimer = null;
    }
  }

  private clearMelodyTimer(): void {
    if (this.melodyTimer !== null) {
      window.clearTimeout(this.melodyTimer);
      this.melodyTimer = null;
    }
  }

  private clearChimeTimer(): void {
    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }
  }

  private clearIntroTimers(): void {
    if (this.introTimers.length > 0) {
      for (const id of this.introTimers) {
        window.clearTimeout(id);
      }
      this.introTimers = [];
    }
  }

  private clearSchedulerTimers(): void {
    this.clearChordTimer();
    this.clearMelodyTimer();
    this.clearChimeTimer();
    this.clearIntroTimers();
  }

  private clearAllTimers(): void {
    this.clearStopTimer();
    this.clearRebuildTimer();
    this.clearBreathStopTimer();
    this.clearSchedulerTimers();
  }

  /**
   * HARD TEARDOWN for iOS PWA (`visibilitychange` hidden, `pagehide`, `blur`):
   * 1. Immediately sets masterGain (and bus gains) to 0.0001.
   * 2. Cancels ALL timers/schedulers (melody, chords, chimes, breath, rebuild).
   * 3. Stops & disconnects EVERY oscillator & buffer source, clears all node arrays.
   * 4. Calls ctx.close() (NOT suspend()) and nulls out context & buffer caches so
   *    iOS hardware audio buffers are completely wiped clean.
   */
  private handleBackgroundInterrupt(): void {
    this.removeUnlockListeners();
    this.clearAllTimers();
    this.pendingStart = false;
    this.pendingStartToken++;

    // Remember active session so returning to the app rebuilds seamlessly
    if (
      this.sessionActive &&
      !this.isMuted &&
      this.desiredMode !== 'prayer' &&
      this.desiredMode !== 'complete'
    ) {
      this.pausedByVisibility = true;
    }

    const graph = this.graph;
    if (graph && !graph.disposed) {
      const now = graph.ctx.currentTime;
      try {
        graph.masterGain.gain.cancelScheduledValues(now);
        graph.masterGain.gain.setValueAtTime(MIN_EXP_GAIN, now);
        graph.musicBusGain.gain.cancelScheduledValues(now);
        graph.musicBusGain.gain.setValueAtTime(MIN_EXP_GAIN, now);
        graph.breathBusGain.gain.cancelScheduledValues(now);
        graph.breathBusGain.gain.setValueAtTime(MIN_EXP_GAIN, now);
        if (graph.breath) {
          graph.breath.envGain.gain.cancelScheduledValues(now);
          graph.breath.envGain.gain.setValueAtTime(MIN_EXP_GAIN, now);
        }
      } catch {
        // Ignore
      }
    }

    this.hardCloseAndResetContext();
  }

  /**
   * Attaches a one-time touchstart/click listener on window so if iOS blocks autoplay
   * after rebuilding the fresh AudioContext, the very first tap resumes cleanly
   * with a smooth 1.2s fade-in and zero glitch.
   */
  private installOneTimeUnlockResume(ctx: AudioContext, fadeInSec: number): void {
    this.removeUnlockListeners();

    const triggerUnlock = () => {
      this.removeUnlockListeners();
      if (
        this.isHidden() ||
        !this.sessionActive ||
        this.isMuted ||
        !getRuangHatiSoundEnabled() ||
        this.desiredMode === 'prayer' ||
        this.desiredMode === 'complete' ||
        ctx.state === 'closed'
      ) {
        return;
      }

      if (ctx.state === 'running') {
        this.ensureRunning(ctx, false, fadeInSec);
        return;
      }

      ctx
        .resume()
        .then(() => {
          if (
            ctx.state === 'running' &&
            !this.isHidden() &&
            this.sessionActive &&
            !this.isMuted &&
            getRuangHatiSoundEnabled() &&
            this.desiredMode !== 'prayer' &&
            this.desiredMode !== 'complete'
          ) {
            this.ensureRunning(ctx, false, fadeInSec);
          }
        })
        .catch(() => {});
    };

    window.addEventListener('touchstart', triggerUnlock, { once: true, passive: true });
    window.addEventListener('click', triggerUnlock, { once: true, passive: true });

    this.unlockListenersCleanup = () => {
      window.removeEventListener('touchstart', triggerUnlock);
      window.removeEventListener('click', triggerUnlock);
    };
  }

  /**
   * Rebuilds a brand new AudioContext after returning to foreground (150ms delay)
   * ONLY if user is still inside Ruang Hati / Breathe (not Doa, not muted).
   */
  private handleForegroundResume(): void {
    if (!this.pausedByVisibility || this.isHidden()) return;
    if (
      !this.sessionActive ||
      this.isMuted ||
      !getRuangHatiSoundEnabled() ||
      this.desiredMode === 'prayer' ||
      this.desiredMode === 'complete'
    ) {
      this.pausedByVisibility = false;
      this.removeUnlockListeners();
      return;
    }

    this.clearRebuildTimer();
    this.clearStopTimer();

    this.rebuildTimer = window.setTimeout(() => {
      this.rebuildTimer = null;
      if (
        !this.pausedByVisibility ||
        this.isHidden() ||
        !this.sessionActive ||
        this.isMuted ||
        !getRuangHatiSoundEnabled() ||
        this.desiredMode === 'prayer' ||
        this.desiredMode === 'complete'
      ) {
        return;
      }

      this.pausedByVisibility = false;
      const freshCtx = getSharedRuangHatiAudioContext();
      if (!freshCtx) return;

      if (freshCtx.state === 'running') {
        this.ensureRunning(freshCtx, false, 1.2);
        return;
      }

      // Attempt immediate resume; if iOS blocks autoplay until gesture, bind one-time touch/click
      freshCtx
        .resume()
        .then(() => {
          if (
            freshCtx.state === 'running' &&
            !this.isHidden() &&
            this.sessionActive &&
            !this.isMuted &&
            getRuangHatiSoundEnabled() &&
            this.desiredMode !== 'prayer' &&
            this.desiredMode !== 'complete'
          ) {
            this.removeUnlockListeners();
            this.ensureRunning(freshCtx, false, 1.2);
          } else {
            this.installOneTimeUnlockResume(freshCtx, 1.2);
          }
        })
        .catch(() => {
          this.installOneTimeUnlockResume(freshCtx, 1.2);
        });
    }, REBUILD_DELAY_MS);
  }

  private bindLifecycleGuards(): void {
    if (this.lifecycleBound || typeof window === 'undefined') return;
    this.lifecycleBound = true;

    const handleVisibility = () => {
      if (document.hidden || document.visibilityState === 'hidden') {
        this.handleBackgroundInterrupt();
      } else {
        this.handleForegroundResume();
      }
    };

    const handlePageHide = () => {
      this.handleBackgroundInterrupt();
    };

    const handleBlur = () => {
      this.handleBackgroundInterrupt();
    };

    const handleFocus = () => {
      this.handleForegroundResume();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
  }

  private getReverbIR(ctx: AudioContext): AudioBuffer {
    if (!this.reverbIrCache || this.reverbIrCache.sampleRate !== ctx.sampleRate) {
      this.reverbIrCache = {
        sampleRate: ctx.sampleRate,
        buffer: createVelvetReverbIR(ctx),
      };
    }
    return this.reverbIrCache.buffer;
  }

  private getPinkNoise(ctx: AudioContext): AudioBuffer {
    if (!this.pinkNoiseCache || this.pinkNoiseCache.sampleRate !== ctx.sampleRate) {
      this.pinkNoiseCache = {
        sampleRate: ctx.sampleRate,
        buffer: createPinkNoiseBuffer(ctx),
      };
    }
    return this.pinkNoiseCache.buffer;
  }

  private trackOneShot(sources: AudioScheduledSourceNode | AudioScheduledSourceNode[], nodes: AudioNode[]): void {
    const sourceList = Array.isArray(sources) ? sources : [sources];
    const entry: ActiveOneShot = { sources: sourceList, nodes };
    this.activeOneShots.add(entry);
    const primary = sourceList[0];
    if (!primary) return;
    primary.onended = () => {
      this.activeOneShots.delete(entry);
      for (const s of entry.sources) {
        if (s !== primary) {
          try {
            s.stop();
          } catch {
            // Ignore already stopped source
          }
        }
      }
      for (const node of entry.nodes) {
        try {
          node.disconnect();
        } catch {
          // Ignore already disconnected node
        }
      }
    };
  }

  private stopAndClearAllOneShots(): void {
    for (const entry of this.activeOneShots) {
      for (const s of entry.sources) {
        try {
          s.onended = null;
          s.stop();
        } catch {
          // Ignore already stopped source
        }
      }
      for (const node of entry.nodes) {
        try {
          node.disconnect();
        } catch {
          // Ignore
        }
      }
    }
    this.activeOneShots.clear();
  }

  private disposeBreathLayerImmediate(graph: VelvetGraph): void {
    this.clearBreathStopTimer();
    const breath = graph.breath;
    if (!breath) return;
    graph.breath = null;

    try {
      breath.source.onended = null;
      breath.source.stop();
    } catch {
      // Ignore
    }
    for (const node of breath.allNodes) {
      try {
        node.disconnect();
      } catch {
        // Ignore
      }
    }
    breath.allNodes.length = 0;
  }

  /**
   * Stops and disconnects EVERY oscillator, LFO, chime, piano note, noise buffer, filter,
   * and gain node, and clears all node reference arrays.
   */
  private hardTeardownImmediate(closeCtx = true): void {
    this.clearAllTimers();
    this.pendingStart = false;
    this.pendingStartToken++;
    this.isPlaying = false;
    this.stopAndClearAllOneShots();

    const graph = this.graph;
    this.graph = null;

    if (graph && !graph.disposed) {
      graph.disposed = true;
      this.disposeBreathLayerImmediate(graph);

      for (const osc of graph.oscillators) {
        try {
          osc.stop();
        } catch {
          // Ignore
        }
        try {
          osc.disconnect();
        } catch {
          // Ignore
        }
      }
      graph.oscillators.length = 0;
      graph.padVoices.length = 0;

      for (const node of graph.nodes) {
        try {
          node.disconnect();
        } catch {
          // Ignore
        }
      }
      graph.nodes.length = 0;
    }

    if (closeCtx) {
      this.reverbIrCache = null;
      this.pinkNoiseCache = null;
      closeAndResetSharedRuangHatiAudioContext();
    }
  }

  /**
   * Complete hardware reset (ctx.close() + null singleton + clear buffer caches)
   * used on iOS PWA backgrounding / pagehide / blur.
   */
  private hardCloseAndResetContext(): void {
    this.hardTeardownImmediate(true);
  }

  /**
   * Builds the full Velvet Healing Piano-Ambient DSP graph for the locked session theme.
   */
  private buildGraph(ctx: AudioContext, theme: VelvetRotatingPreset): VelvetGraph {
    const oscillators: OscillatorNode[] = [];
    const nodes: AudioNode[] = [];
    const padVoices: PadVoiceRef[] = [];
    const reg = <T extends AudioNode>(n: T): T => {
      nodes.push(n);
      return n;
    };

    const firstChord = theme.progression[0];

    // === MASTER CHAIN ===
    // -> Low-Shelf EQ (+4.5 dB @ 130 Hz) -> Low-Pass (2800 Hz)
    // -> DynamicsCompressor (-14 dB, ratio 3, attack 0.02, release 0.25)
    // -> Master Gain (0.72) -> destination
    const masterGain = reg(ctx.createGain());
    masterGain.gain.setValueAtTime(MIN_EXP_GAIN, ctx.currentTime);

    const compressor = reg(ctx.createDynamicsCompressor());
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.02;
    compressor.release.value = 0.25;

    const masterLowPass = reg(ctx.createBiquadFilter());
    masterLowPass.type = 'lowpass';
    masterLowPass.frequency.value = 2800;
    masterLowPass.Q.value = 0.6;

    const masterLowShelf = reg(ctx.createBiquadFilter());
    masterLowShelf.type = 'lowshelf';
    masterLowShelf.frequency.value = 130;
    masterLowShelf.gain.value = 4.5;

    masterLowShelf.connect(masterLowPass);
    masterLowPass.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    // === SPLIT BUSES BEFORE MASTER CHAIN ===
    // 1. musicBusGain  (Pad, Sub-bass, Melody, Shimmer Chimes) -> masterLowShelf
    // 2. breathBusGain (Breathe dual-formant Pink Noise + dedicated dark reverb) -> masterLowShelf
    const initialDuck =
      this.desiredMode === 'breathe' && this.desiredBreathPhase !== 'ready'
        ? MUSIC_BUS_DUCK_GAIN
        : MUSIC_BUS_NORMAL_GAIN;
    const musicBusGain = reg(ctx.createGain());
    musicBusGain.gain.setValueAtTime(initialDuck, ctx.currentTime);
    musicBusGain.connect(masterLowShelf);

    const breathBusGain = reg(ctx.createGain());
    breathBusGain.gain.setValueAtTime(BREATH_BUS_NORMAL_GAIN, ctx.currentTime);
    breathBusGain.connect(masterLowShelf);

    // === MUSIC DRY + DARK VELVETY REVERB BUS ===
    const dryBus = reg(ctx.createGain());
    dryBus.gain.value = DRY_BUS_GAIN;
    dryBus.connect(musicBusGain);

    const reverbSend = reg(ctx.createGain());
    reverbSend.gain.value = 1.0;

    const convolver = reg(ctx.createConvolver());
    convolver.buffer = this.getReverbIR(ctx);

    // Post-Convolver low-pass (1000 Hz) guarantees zero metallic/tinny tail
    const reverbLowPass = reg(ctx.createBiquadFilter());
    reverbLowPass.type = 'lowpass';
    reverbLowPass.frequency.value = 1000;
    reverbLowPass.Q.value = 0.5;

    const reverbWet = reg(ctx.createGain());
    reverbWet.gain.value = REVERB_WET_GAIN;

    reverbSend.connect(convolver);
    convolver.connect(reverbLowPass);
    reverbLowPass.connect(reverbWet);
    reverbWet.connect(musicBusGain);

    // === WARM SYNTH PAD CUSHION (Dual Cascaded Low-Pass 450–650 Hz, Q 0.7) ===
    const padFilter1 = reg(ctx.createBiquadFilter());
    padFilter1.type = 'lowpass';
    padFilter1.frequency.value = theme.padCutoffBase;
    padFilter1.Q.value = 0.7;

    const padFilter2 = reg(ctx.createBiquadFilter());
    padFilter2.type = 'lowpass';
    padFilter2.frequency.value = theme.padCutoffBase + 55;
    padFilter2.Q.value = 0.7;

    const padSumGain = reg(ctx.createGain());
    padSumGain.gain.value = PAD_SUM_GAIN;

    const padReverbSend = reg(ctx.createGain());
    padReverbSend.gain.value = 0.75;

    padSumGain.connect(padFilter1);
    padFilter1.connect(padFilter2);
    padFilter2.connect(dryBus);
    padFilter2.connect(padReverbSend);
    padReverbSend.connect(reverbSend);

    // Slow breathing LFO (0.08 Hz) modulating pad filter cutoff ±120 Hz
    const lfoOsc = ctx.createOscillator();
    oscillators.push(lfoOsc);
    lfoOsc.type = 'sine';
    lfoOsc.frequency.value = 0.08;

    const lfoGain = reg(ctx.createGain());
    lfoGain.gain.value = 120;

    lfoOsc.connect(lfoGain);
    lfoGain.connect(padFilter1.frequency);
    lfoGain.connect(padFilter2.frequency);
    lfoOsc.start();

    // 5 lush chord voices: dominant sine + soft triangle, subtle random detune (-6..+6 cents)
    const panPositions = [-0.58, -0.28, 0.0, 0.28, 0.58];
    const voiceLevels = [0.22, 0.19, 0.20, 0.17, 0.16];

    for (let i = 0; i < firstChord.padFreqs.length; i++) {
      const freq = firstChord.padFreqs[i];
      const randomDetune = (Math.random() * 12) - 6; // -6 .. +6 cents
      const voiceGain = reg(ctx.createGain());
      voiceGain.gain.value = voiceLevels[i] ?? 0.18;

      const panner = reg(createStereoPanner(ctx, panPositions[i] ?? 0));
      voiceGain.connect(panner);
      panner.connect(padSumGain);

      // Dominant warm sine oscillator
      const sineOsc = ctx.createOscillator();
      oscillators.push(sineOsc);
      sineOsc.type = 'sine';
      sineOsc.frequency.value = freq;
      sineOsc.detune.value = randomDetune;
      const sineLevel = reg(ctx.createGain());
      sineLevel.gain.value = 0.86;
      sineOsc.connect(sineLevel);
      sineLevel.connect(voiceGain);
      sineOsc.start();

      // Soft warm triangle oscillator for gentle lushness
      const triOsc = ctx.createOscillator();
      oscillators.push(triOsc);
      triOsc.type = 'triangle';
      triOsc.frequency.value = freq;
      triOsc.detune.value = -randomDetune * 0.8 + 1.8;
      const triLevel = reg(ctx.createGain());
      triLevel.gain.value = 0.22;
      triOsc.connect(triLevel);
      triLevel.connect(voiceGain);
      triOsc.start();

      padVoices.push({ sineOsc, triOsc });
    }

    // === WARM SUB-BASS (Pure sine following chord root) ===
    const subOsc = ctx.createOscillator();
    oscillators.push(subOsc);
    subOsc.type = 'sine';
    subOsc.frequency.value = firstChord.subFreq;

    const subFilter = reg(ctx.createBiquadFilter());
    subFilter.type = 'lowpass';
    subFilter.frequency.value = 140;
    subFilter.Q.value = 0.6;

    const subGain = reg(ctx.createGain());
    subGain.gain.value = SUB_TARGET_GAIN;

    subOsc.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(dryBus);
    subOsc.start();

    return {
      id: ++this.graphSeq,
      ctx,
      theme,
      disposed: false,
      masterGain,
      compressor,
      masterLowPass,
      masterLowShelf,
      musicBusGain,
      breathBusGain,
      dryBus,
      reverbSend,
      convolver,
      reverbLowPass,
      reverbWet,
      padFilter1,
      padFilter2,
      padSumGain,
      subOsc,
      subGain,
      padVoices,
      lfoOsc,
      lfoGain,
      oscillators,
      nodes,
      breath: null,
    };
  }

  /**
   * Smoothly glides the sub-bass and all 5 pad voices to the selected chord step.
   */
  private applyChordToGraph(graph: VelvetGraph, chordIdx: number, glideSec = CHORD_GLIDE_SEC): void {
    if (graph.disposed || graph.ctx.state !== 'running') return;
    const chord = graph.theme.progression[chordIdx % graph.theme.progression.length];
    if (!chord) return;

    const now = graph.ctx.currentTime;
    const tau = Math.max(0.15, glideSec * 0.35);

    try {
      graph.subOsc.frequency.cancelScheduledValues(now);
      graph.subOsc.frequency.setTargetAtTime(chord.subFreq, now, tau);

      for (let i = 0; i < graph.padVoices.length; i++) {
        const targetFreq = chord.padFreqs[i] ?? chord.padFreqs[0];
        const voice = graph.padVoices[i];
        voice.sineOsc.frequency.cancelScheduledValues(now);
        voice.sineOsc.frequency.setTargetAtTime(targetFreq, now, tau);
        voice.triOsc.frequency.cancelScheduledValues(now);
        voice.triOsc.frequency.setTargetAtTime(targetFreq, now, tau);
      }
    } catch {
      // Ignore
    }
  }

  private scheduleNextChord(graph: VelvetGraph): void {
    this.clearChordTimer();
    if (!this.isPlaying || this.isMuted || !getRuangHatiSoundEnabled() || this.isHidden()) return;
    if (this.desiredMode === 'prayer' || this.desiredMode === 'complete') return;

    this.chordTimer = window.setTimeout(() => {
      this.chordTimer = null;
      if (!this.isPlaying || this.graph !== graph || graph.disposed || graph.ctx.state !== 'running') return;
      if (this.isMuted || !getRuangHatiSoundEnabled() || this.isHidden()) return;
      if (this.desiredMode === 'prayer' || this.desiredMode === 'complete') return;

      this.currentChordIndex = (this.currentChordIndex + 1) % graph.theme.progression.length;
      this.applyChordToGraph(graph, this.currentChordIndex, CHORD_GLIDE_SEC);
      // Shift melody pattern gracefully every full 4-chord cycle
      if (this.currentChordIndex === 0) {
        this.melodyPatternIndex = (this.melodyPatternIndex + 1) % MELODY_PATTERNS.length;
      }
      this.scheduleNextChord(graph);
    }, CHORD_DURATION_MS);
  }

  /**
   * Soft Felt Piano / Warm Harp synthesizer note:
   * sine (dominant) + gentle triangle -> Low-Pass 1200 Hz ->
   * envelope: attack 0.08s, decay 1.5s, release 2.5s -> Dry + Dark Reverb.
   */
  private playFeltPianoNote(graph: VelvetGraph, freq: number, velocity = 1.0): void {
    if (graph.disposed || graph.ctx.state !== 'running') return;
    const { ctx } = graph;
    const now = ctx.currentTime;

    const attackSec = 0.08;
    const decaySec = 1.5;
    const releaseSec = 2.5;
    const peak = Math.max(0.05, Math.min(0.24, PIANO_BASE_PEAK * velocity));
    const sustainLevel = Math.max(0.015, peak * 0.24);
    const totalDur = attackSec + decaySec + releaseSec;

    try {
      const sineOsc = ctx.createOscillator();
      sineOsc.type = 'sine';
      sineOsc.frequency.value = freq;

      const triOsc = ctx.createOscillator();
      triOsc.type = 'triangle';
      triOsc.frequency.value = freq;
      triOsc.detune.value = 1.5;

      const sineGain = ctx.createGain();
      sineGain.gain.value = 0.85;

      const triGain = ctx.createGain();
      triGain.gain.value = 0.22;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1200;
      filter.Q.value = 0.65;

      const envGain = ctx.createGain();
      envGain.gain.setValueAtTime(MIN_EXP_GAIN, now);
      envGain.gain.exponentialRampToValueAtTime(peak, now + attackSec);
      envGain.gain.exponentialRampToValueAtTime(sustainLevel, now + attackSec + decaySec);
      envGain.gain.exponentialRampToValueAtTime(MIN_EXP_GAIN, now + totalDur);

      const drySend = ctx.createGain();
      drySend.gain.value = 0.56;

      const revSend = ctx.createGain();
      revSend.gain.value = 0.92;

      // Subtle stereo placement tied gently to pitch height
      const panVal = Math.max(-0.45, Math.min(0.45, (freq - 540) / 700));
      const panner = createStereoPanner(ctx, panVal);

      sineOsc.connect(sineGain);
      triOsc.connect(triGain);
      sineGain.connect(filter);
      triGain.connect(filter);
      filter.connect(envGain);
      envGain.connect(panner);
      panner.connect(drySend);
      panner.connect(revSend);
      drySend.connect(graph.dryBus);
      revSend.connect(graph.reverbSend);

      const noteNodes: AudioNode[] = [
        sineOsc,
        triOsc,
        sineGain,
        triGain,
        filter,
        envGain,
        panner,
        drySend,
        revSend,
      ];
      this.trackOneShot([sineOsc, triOsc], noteNodes);
      // Stop both oscillators safely at envelope end
      sineOsc.start(now);
      triOsc.start(now);
      sineOsc.stop(now + totalDur + 0.08);
      triOsc.stop(now + totalDur + 0.08);
    } catch {
      // Ignore
    }
  }

  /**
   * Plays a calm, spacious ~60 BPM Soft Felt Piano / Warm Harp motif following the active chord.
   */
  private scheduleNextMelodyNote(graph: VelvetGraph, initialDelayMs?: number): void {
    this.clearMelodyTimer();
    if (!this.isPlaying || this.isMuted || !getRuangHatiSoundEnabled() || this.isHidden()) return;
    if (this.desiredMode === 'prayer' || this.desiredMode === 'complete') return;

    const jitterMs = initialDelayMs !== undefined ? 0 : Math.floor((Math.random() - 0.5) * 90);
    const delayMs = initialDelayMs ?? Math.max(760, MELODY_STEP_MS + jitterMs);

    this.melodyTimer = window.setTimeout(() => {
      this.melodyTimer = null;
      if (!this.isPlaying || this.graph !== graph || graph.disposed || graph.ctx.state !== 'running') return;
      if (this.isMuted || !getRuangHatiSoundEnabled() || this.isHidden()) return;
      if (this.desiredMode === 'prayer' || this.desiredMode === 'complete') return;

      const pattern = MELODY_PATTERNS[this.melodyPatternIndex % MELODY_PATTERNS.length];
      const stepVal = pattern[this.melodyStepIndex % pattern.length];
      this.melodyStepIndex = (this.melodyStepIndex + 1) % pattern.length;

      if (stepVal !== null && stepVal !== undefined) {
        const chord = graph.theme.progression[this.currentChordIndex % graph.theme.progression.length];
        const noteFreq = chord.melodyNotes[stepVal % chord.melodyNotes.length];
        // Soft natural human touch velocity (downbeats slightly warmer)
        const isStrongBeat = (this.melodyStepIndex - 1) % 4 === 0;
        const velocity = isStrongBeat
          ? 0.92 + Math.random() * 0.14
          : 0.72 + Math.random() * 0.18;
        this.playFeltPianoNote(graph, noteFreq, velocity);
      }

      this.scheduleNextMelodyNote(graph);
    }, delayMs);
  }

  /**
   * Smoothly ramps `musicBusGain` to duck during Breathe (0.40) or restore to 1.0
   * when exiting/finishing Breathe — keeping `breathBusGain` completely untouched at 1.0.
   */
  private rampMusicBusGain(graph: VelvetGraph, targetGain: number, durationSec = BUS_DUCK_FADE_SEC): void {
    if (graph.disposed || graph.ctx.state !== 'running') return;
    const now = graph.ctx.currentTime;
    const dur = Math.max(0.15, durationSec);
    try {
      const mg = graph.musicBusGain.gain;
      anchorParam(mg, now, MIN_EXP_GAIN, 1.5);
      mg.linearRampToValueAtTime(targetGain, now + dur);
    } catch {
      // Ignore
    }
  }

  /**
   * Lazily constructs the dedicated Breath synthesis layer strictly inside the Breathe menu.
   * Routes strictly through `breathBusGain` (with its own Convolver reusing the cached IR)
   * so ducking `musicBusGain` NEVER muffles or attenuates the breath sound or its reverb tail.
   */
  private ensureBreathLayer(graph: VelvetGraph): BreathLayerNodes {
    if (graph.breath) return graph.breath;
    const { ctx } = graph;
    const allNodes: AudioNode[] = [];
    const track = <T extends AudioNode>(n: T): T => {
      allNodes.push(n);
      return n;
    };

    const source = track(ctx.createBufferSource());
    source.buffer = this.getPinkNoise(ctx);
    source.loop = true;

    const f1 = track(ctx.createBiquadFilter());
    f1.type = 'bandpass';
    f1.frequency.value = 460;
    f1.Q.value = 1.2;

    const f2 = track(ctx.createBiquadFilter());
    f2.type = 'bandpass';
    f2.frequency.value = 1150;
    f2.Q.value = 1.2;

    const f1Gain = track(ctx.createGain());
    f1Gain.gain.value = 0.72;

    const f2Gain = track(ctx.createGain());
    f2Gain.gain.value = 0.56;

    const lowpass = track(ctx.createBiquadFilter());
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 1800;
    lowpass.Q.value = 0.65;

    const envGain = track(ctx.createGain());
    envGain.gain.setValueAtTime(MIN_EXP_GAIN, ctx.currentTime);

    const drySend = track(ctx.createGain());
    drySend.gain.value = 0.68;

    const reverbSend = track(ctx.createGain());
    reverbSend.gain.value = 0.62;

    const breathConvolver = track(ctx.createConvolver());
    breathConvolver.buffer = this.getReverbIR(ctx);

    const breathRevLP = track(ctx.createBiquadFilter());
    breathRevLP.type = 'lowpass';
    breathRevLP.frequency.value = 1000;
    breathRevLP.Q.value = 0.5;

    source.connect(f1);
    source.connect(f2);
    f1.connect(f1Gain);
    f2.connect(f2Gain);
    f1Gain.connect(lowpass);
    f2Gain.connect(lowpass);
    lowpass.connect(envGain);
    envGain.connect(drySend);
    envGain.connect(reverbSend);
    drySend.connect(graph.breathBusGain);
    reverbSend.connect(breathConvolver);
    breathConvolver.connect(breathRevLP);
    breathRevLP.connect(graph.breathBusGain);

    source.start();

    const layer: BreathLayerNodes = {
      source,
      f1,
      f2,
      f1Gain,
      f2Gain,
      lowpass,
      envGain,
      reverbSend,
      drySend,
      allNodes,
    };
    graph.breath = layer;
    return layer;
  }

  private fadeOutAndDisposeBreathLayer(graph: VelvetGraph, fadeSec = 0.5): void {
    const breath = graph.breath;
    if (!breath) return;
    this.clearBreathStopTimer();

    const now = graph.ctx.currentTime;
    const dur = Math.max(0.15, fadeSec);

    try {
      anchorParam(breath.envGain.gain, now, MIN_EXP_GAIN, 1.0);
      breath.envGain.gain.exponentialRampToValueAtTime(MIN_EXP_GAIN, now + dur);
    } catch {
      // Ignore
    }

    this.breathStopTimer = window.setTimeout(() => {
      this.breathStopTimer = null;
      if (this.graph === graph && graph.breath === breath) {
        this.disposeBreathLayerImmediate(graph);
      }
    }, Math.ceil(dur * 1000) + 45);
  }

  private applyBreathPhaseToGraph(graph: VelvetGraph, phase: VelvetBreathPhase): void {
    if (graph.disposed || this.desiredMode !== 'breathe') return;
    const { ctx } = graph;
    const now = ctx.currentTime;

    if (phase === 'ready') {
      // Breathe finished ("Sudah siap?"): fade out breath (0.5s) & restore musicBusGain to 1.0 (1.2s)
      this.fadeOutAndDisposeBreathLayer(graph, 0.5);
      this.rampMusicBusGain(graph, MUSIC_BUS_NORMAL_GAIN, BUS_DUCK_FADE_SEC);
      return;
    }

    // Active Breathe menu: smoothly duck musicBusGain to 0.40 (1.2s) while breathBusGain stays at 1.0
    this.rampMusicBusGain(graph, MUSIC_BUS_DUCK_GAIN, BUS_DUCK_FADE_SEC);

    this.clearBreathStopTimer();
    const breath = this.ensureBreathLayer(graph);
    const env = breath.envGain.gain;
    const f1Param = breath.f1.frequency;
    const f2Param = breath.f2.frequency;

    try {
      if (phase === 'countdown') {
        anchorParam(env, now, MIN_EXP_GAIN, 1.0);
        env.exponentialRampToValueAtTime(MIN_EXP_GAIN, now + 0.3);
        return;
      }

      if (phase === 'inhale') {
        anchorParam(f1Param, now, 200, 2000);
        f1Param.setValueAtTime(450, now + 0.01);
        f1Param.exponentialRampToValueAtTime(650, now + 3.6);

        anchorParam(f2Param, now, 500, 2800);
        f2Param.setValueAtTime(1100, now + 0.01);
        f2Param.exponentialRampToValueAtTime(1500, now + 3.6);

        anchorParam(env, now, MIN_EXP_GAIN, 1.0);
        env.exponentialRampToValueAtTime(BREATH_INHALE_GAIN, now + 2.3);
        env.exponentialRampToValueAtTime(0.05, now + 3.85);
        return;
      }

      if (phase === 'pause') {
        anchorParam(env, now, MIN_EXP_GAIN, 1.0);
        env.exponentialRampToValueAtTime(MIN_EXP_GAIN, now + 0.35);
        return;
      }

      if (phase === 'exhale') {
        anchorParam(f1Param, now, 200, 2000);
        f1Param.setValueAtTime(620, now + 0.01);
        f1Param.exponentialRampToValueAtTime(450, now + 5.6);

        anchorParam(f2Param, now, 500, 2800);
        f2Param.setValueAtTime(1420, now + 0.01);
        f2Param.exponentialRampToValueAtTime(1100, now + 5.6);

        anchorParam(env, now, MIN_EXP_GAIN, 1.0);
        env.exponentialRampToValueAtTime(BREATH_EXHALE_GAIN, now + 1.1);
        env.exponentialRampToValueAtTime(0.09, now + 3.7);
        env.exponentialRampToValueAtTime(MIN_EXP_GAIN, now + 5.85);
      }
    } catch {
      // Ignore
    }
  }

  /**
   * Plays a soft pentatonic high shimmer note routed strictly into Dark Reverb.
   */
  private playShimmerChime(
    graph: VelvetGraph,
    freq: number,
    peakGain = SHIMMER_CHIME_GAIN,
    attackSec = 0.4,
    releaseSec = 3.5
  ): void {
    if (graph.disposed || graph.ctx.state !== 'running') return;
    const { ctx } = graph;
    const now = ctx.currentTime;

    try {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(MIN_EXP_GAIN, now);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + attackSec);
      gain.gain.exponentialRampToValueAtTime(MIN_EXP_GAIN, now + attackSec + releaseSec);

      osc.connect(gain);
      gain.connect(graph.reverbSend);

      this.trackOneShot(osc, [osc, gain]);
      osc.start(now);
      osc.stop(now + attackSec + releaseSec + 0.12);
    } catch {
      // Ignore
    }
  }

  /**
   * Brief ~2.0s Audio Intro right when entering Ruang Hati:
   * 3 gentle ascending high pentatonic chimes (180ms apart) + soft pink noise shimmer swell
   * sent through the Dark Reverb, blending seamlessly with the 1.8s main ambience fade-in.
   */
  private playSessionIntro(graph: VelvetGraph): void {
    if (graph.disposed || graph.ctx.state !== 'running') return;
    this.clearIntroTimers();

    const { ctx, theme } = graph;
    const notes = [
      theme.pentatonicHigh[0],
      theme.pentatonicHigh[2],
      theme.pentatonicHigh[3] ?? theme.pentatonicHigh[1],
    ];

    notes.forEach((freq, idx) => {
      const timerId = window.setTimeout(() => {
        if (!this.isPlaying || this.graph !== graph || graph.disposed) return;
        this.playShimmerChime(graph, freq, 0.055, 0.06, 1.85);
      }, idx * 180);
      this.introTimers.push(timerId);
    });

    try {
      const now = ctx.currentTime;
      const noise = ctx.createBufferSource();
      noise.buffer = this.getPinkNoise(ctx);
      noise.loop = false;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(680, now);
      bp.frequency.exponentialRampToValueAtTime(1280, now + 1.4);
      bp.Q.value = 0.85;

      const ng = ctx.createGain();
      ng.gain.setValueAtTime(MIN_EXP_GAIN, now);
      ng.gain.exponentialRampToValueAtTime(0.036, now + 0.55);
      ng.gain.exponentialRampToValueAtTime(MIN_EXP_GAIN, now + 2.0);

      noise.connect(bp);
      bp.connect(ng);
      ng.connect(graph.reverbSend);

      this.trackOneShot(noise, [noise, bp, ng]);
      noise.start(now);
      noise.stop(now + 2.1);
    } catch {
      // Ignore
    }
  }

  private scheduleNextShimmerChime(): void {
    this.clearChimeTimer();
    if (!this.isPlaying || this.isMuted || !getRuangHatiSoundEnabled() || this.isHidden()) return;
    if (this.desiredMode === 'prayer' || this.desiredMode === 'complete') return;

    // Gentle distant sparkle every 8–13 seconds so it complements the piano melody
    const delayMs = 8000 + Math.random() * 5000;
    this.chimeTimer = window.setTimeout(() => {
      this.chimeTimer = null;
      if (!this.isPlaying || this.isMuted || !getRuangHatiSoundEnabled() || this.isHidden()) return;
      const graph = this.graph;
      if (!graph || graph.disposed || graph.ctx.state !== 'running') return;
      if (this.desiredMode === 'prayer' || this.desiredMode === 'complete') return;

      const scale = graph.theme.pentatonicHigh;
      let idx = Math.floor(Math.random() * scale.length);
      if (idx === this.lastChimeNoteIdx && scale.length > 1) {
        idx = (idx + 1) % scale.length;
      }
      this.lastChimeNoteIdx = idx;

      this.playShimmerChime(graph, scale[idx], SHIMMER_CHIME_GAIN, 0.4, 3.5);
      this.scheduleNextShimmerChime();
    }, delayMs);
  }

  private fadeMasterIn(graph: VelvetGraph, durationSec: number): void {
    const now = graph.ctx.currentTime;
    try {
      const mg = graph.masterGain.gain;
      anchorParam(mg, now, MIN_EXP_GAIN, 1.0);
      mg.exponentialRampToValueAtTime(MASTER_TARGET_GAIN, now + Math.max(0.15, durationSec));
    } catch {
      // Ignore
    }
  }

  private startSchedulers(graph: VelvetGraph, melodyStartDelayMs: number): void {
    this.scheduleNextChord(graph);
    this.scheduleNextMelodyNote(graph, melodyStartDelayMs);
    this.scheduleNextShimmerChime();
  }

  private ensureRunning(ctx: AudioContext, playIntroNow: boolean, fadeInSec: number): void {
    this.clearStopTimer();
    this.clearRebuildTimer();
    this.pausedByVisibility = false;

    if (this.graph && !this.graph.disposed && this.graph.ctx === ctx) {
      const graph = this.graph;
      this.isPlaying = true;
      this.isMuted = false;

      if (playIntroNow && !this.introPlayedForSession) {
        this.introPlayedForSession = true;
        this.playSessionIntro(graph);
      }

      this.fadeMasterIn(graph, fadeInSec);

      if (this.desiredMode === 'breathe') {
        this.applyBreathPhaseToGraph(graph, this.desiredBreathPhase);
      } else {
        this.fadeOutAndDisposeBreathLayer(graph, 0.5);
        this.rampMusicBusGain(graph, MUSIC_BUS_NORMAL_GAIN, BUS_DUCK_FADE_SEC);
      }
      this.startSchedulers(graph, playIntroNow ? 1150 : 500);
      return;
    }

    // Build brand new locked-theme DSP graph (preserving chord/melody state across rebuilds)
    if (!this.introPlayedForSession || playIntroNow) {
      this.currentChordIndex = 0;
      this.melodyStepIndex = 0;
      this.melodyPatternIndex = this.activeThemeIndex % MELODY_PATTERNS.length;
    }

    const theme = VELVET_ROTATING_PRESETS[this.activeThemeIndex] ?? VELVET_ROTATING_PRESETS[0];
    const graph = this.buildGraph(ctx, theme);
    this.graph = graph;
    this.isPlaying = true;
    this.isMuted = false;

    if (this.currentChordIndex !== 0) {
      this.applyChordToGraph(graph, this.currentChordIndex, 0.25);
    }

    if (playIntroNow && !this.introPlayedForSession) {
      this.introPlayedForSession = true;
      this.playSessionIntro(graph);
    }

    this.fadeMasterIn(graph, fadeInSec);

    if (this.desiredMode === 'breathe') {
      this.applyBreathPhaseToGraph(graph, this.desiredBreathPhase);
    }
    this.startSchedulers(graph, playIntroNow ? 1350 : 550);
  }

  /**
   * Starts smooth 1.1s fade-out to 0.0001, followed by complete oscillator/LFO/noise/node
   * stop & disconnect and ctx.close() after 1.2s (zero stuck tone / zero "tettt").
   */
  private performFadeOutAndTeardown(
    fadeOutSec = 1.1,
    teardownDelayMs = 1200,
    endSession = false
  ): void {
    this.removeUnlockListeners();
    this.pendingStart = false;
    this.pendingStartToken++;
    this.clearSchedulerTimers();
    this.clearBreathStopTimer();
    this.clearStopTimer();
    this.clearRebuildTimer();

    if (endSession) {
      this.sessionActive = false;
      this.introPlayedForSession = false;
      this.pausedByVisibility = false;
    }

    const graph = this.graph;
    if (!graph || graph.disposed) {
      this.isPlaying = false;
      return;
    }

    this.isPlaying = false;
    const { ctx } = graph;
    if (ctx.state === 'closed' || ctx.state === 'suspended') {
      this.hardCloseAndResetContext();
      return;
    }

    const now = ctx.currentTime;
    const dur = Math.max(0.15, fadeOutSec);

    try {
      const mg = graph.masterGain.gain;
      const startVal = anchorParam(mg, now, MIN_EXP_GAIN, 1.0);
      const samples = 40;
      const curve = new Float32Array(samples);
      for (let i = 0; i < samples; i++) {
        const t = i / (samples - 1);
        const shaped = Math.pow(Math.cos((t * Math.PI) / 2), 1.25);
        curve[i] = Math.max(MIN_EXP_GAIN, startVal * shaped);
      }
      mg.cancelScheduledValues(now);
      try {
        mg.setValueCurveAtTime(curve, now, dur);
      } catch {
        mg.setValueAtTime(startVal, now);
        mg.linearRampToValueAtTime(MIN_EXP_GAIN, now + dur);
      }

      if (graph.breath) {
        anchorParam(graph.breath.envGain.gain, now, MIN_EXP_GAIN, 1.0);
        graph.breath.envGain.gain.exponentialRampToValueAtTime(MIN_EXP_GAIN, now + Math.min(0.5, dur));
      }
    } catch {
      // Ignore
    }

    this.stopTimer = window.setTimeout(() => {
      this.stopTimer = null;
      if (!this.isPlaying && this.graph === graph) {
        this.hardCloseAndResetContext();
      }
    }, teardownDelayMs);
  }

  /* ==========================================================================
     PUBLIC API
     ========================================================================== */

  public getCurrentThemePreset(): VelvetRotatingPreset {
    return VELVET_ROTATING_PRESETS[this.activeThemeIndex] ?? VELVET_ROTATING_PRESETS[0];
  }

  /**
   * Call when starting a brand new Ruang Hati session from Beranda.
   * Advances localStorage theme index (0->1->2->3->0) and plays the 2.0s intro + 1.8s fade-in.
   */
  public enterRuangHatiSession(): void {
    this.bindLifecycleGuards();
    this.removeUnlockListeners();

    if (this.stopTimer !== null || this.graph) {
      this.clearStopTimer();
      this.hardTeardownImmediate(false);
    }

    this.activeThemeIndex = readNextThemeIndex();
    this.sessionActive = true;
    this.introPlayedForSession = false;
    this.pausedByVisibility = false;
    this.desiredMode = 'ambient';
    this.desiredBreathPhase = 'countdown';

    if (!getRuangHatiSoundEnabled() || this.isHidden()) return;
    this.start({ mode: 'ambient', playIntro: true, fadeInSec: 1.8 });
  }

  public start(options?: {
    theme?: VelvetMoodThemeId;
    mode?: VelvetMode;
    breathPhase?: VelvetBreathPhase;
    playIntro?: boolean;
    fadeInSec?: number;
  }): void {
    this.bindLifecycleGuards();

    if (options?.mode) this.desiredMode = options.mode;
    if (options?.breathPhase) this.desiredBreathPhase = options.breathPhase;

    if (this.desiredMode === 'prayer' || this.desiredMode === 'complete') {
      this.fadeOutForPrayer();
      return;
    }

    if (!getRuangHatiSoundEnabled() || this.isHidden()) return;

    if (!this.sessionActive) {
      this.sessionActive = true;
    }

    this.clearStopTimer();
    this.clearRebuildTimer();

    const shouldPlayIntro = Boolean(options?.playIntro) || !this.introPlayedForSession;
    const fadeInSec = options?.fadeInSec ?? (shouldPlayIntro ? 1.8 : 0.3);

    const ctx = getSharedRuangHatiAudioContext();
    if (!ctx) return;

    if (ctx.state === 'running') {
      this.ensureRunning(ctx, shouldPlayIntro, fadeInSec);
      return;
    }

    const token = ++this.pendingStartToken;
    this.pendingStart = true;

    const state = ctx.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      ctx
        .resume()
        .then(() => {
          if (
            !this.pendingStart ||
            token !== this.pendingStartToken ||
            !getRuangHatiSoundEnabled() ||
            this.isHidden() ||
            this.desiredMode === 'prayer' ||
            this.desiredMode === 'complete' ||
            ctx.state !== 'running'
          ) {
            return;
          }
          this.pendingStart = false;
          this.removeUnlockListeners();
          this.ensureRunning(ctx, shouldPlayIntro, fadeInSec);
        })
        .catch(() => {
          this.installOneTimeUnlockResume(ctx, fadeInSec);
        });
    }
  }

  /**
   * Unmute smoothly over 0.3s without resetting session theme or replaying intro.
   */
  public unmuteSmooth(): void {
    this.isMuted = false;
    this.pausedByVisibility = false;
    if (this.desiredMode === 'prayer' || this.desiredMode === 'complete') {
      this.fadeOutForPrayer();
      return;
    }
    this.start({ mode: this.desiredMode, playIntro: false, fadeInSec: 0.3 });
  }

  /**
   * Mute smoothly over 0.3s (no instant cut / no click).
   */
  public muteSmooth(): void {
    this.isMuted = true;
    this.pausedByVisibility = false;
    this.performFadeOutAndTeardown(0.3, 380, false);
  }

  /**
   * Intentionally NO-OP for theme/chord switching: music stays locked to the session's
   * rotating preset from Ruang Hati entry through Breathe until Doa / Exit.
   */
  public setMood(_moodOrTheme: EmotionId | VelvetMoodThemeId | null): void {
    // Kept as a no-op to preserve strict session-locked ambience specification.
  }

  /**
   * Intentionally does NOT swap presets: only updates active mode (Breathe adds breath
   * noise layer; leaving Breathe fades out & stops breath noise layer; Prayer fades out all).
   */
  public transitionToThemeClean(
    _moodOrTheme: EmotionId | VelvetMoodThemeId | null,
    options?: { mode?: VelvetMode; breathPhase?: VelvetBreathPhase }
  ): void {
    if (options?.mode) this.desiredMode = options.mode;
    if (options?.breathPhase) this.desiredBreathPhase = options.breathPhase;

    if (this.desiredMode === 'prayer' || this.desiredMode === 'complete') {
      this.fadeOutForPrayer();
      return;
    }

    if (!getRuangHatiSoundEnabled() || this.isHidden()) return;

    if (!this.graph || this.graph.disposed || !this.isPlaying || this.graph.ctx.state !== 'running') {
      this.start({ mode: this.desiredMode, breathPhase: this.desiredBreathPhase });
      return;
    }

    this.clearStopTimer();
    if (this.desiredMode === 'breathe') {
      this.applyBreathPhaseToGraph(this.graph, this.desiredBreathPhase);
    } else {
      this.fadeOutAndDisposeBreathLayer(this.graph, 0.5);
      this.rampMusicBusGain(this.graph, MUSIC_BUS_NORMAL_GAIN, BUS_DUCK_FADE_SEC);
    }
  }

  public setMode(mode: VelvetMode): void {
    this.desiredMode = mode;

    if (mode === 'prayer' || mode === 'complete') {
      this.fadeOutForPrayer();
      return;
    }

    if (mode !== 'breathe') {
      this.desiredBreathPhase = 'countdown';
    }

    if (!this.graph || this.graph.disposed || !this.isPlaying) return;

    if (mode === 'breathe') {
      this.applyBreathPhaseToGraph(this.graph, this.desiredBreathPhase);
    } else {
      this.fadeOutAndDisposeBreathLayer(this.graph, 0.5);
      this.rampMusicBusGain(this.graph, MUSIC_BUS_NORMAL_GAIN, BUS_DUCK_FADE_SEC);
    }
  }

  public setGenerationIntensity(_rawProgress: number): void {
    // Keep progression smooth and unhurried during generation; no abrupt pitch or filter jumps
  }

  public setBreathPhase(phase: VelvetBreathPhase): void {
    this.desiredBreathPhase = phase;
    if (!getRuangHatiSoundEnabled() || this.isHidden()) return;

    if (!this.graph || this.graph.disposed || !this.isPlaying) {
      if (phase === 'ready') return;
      this.start({ mode: 'breathe', breathPhase: phase });
      return;
    }

    this.desiredMode = 'breathe';
    this.applyBreathPhaseToGraph(this.graph, phase);
  }

  /**
   * Fades out ONLY the breath noise in 0.5s, stops & disconnects its nodes,
   * and restores musicBusGain smoothly back to 1.0 over 1.2s.
   */
  public stopBreathNoise(fadeSec = 0.5): void {
    if (!this.graph || this.graph.disposed) return;
    if (this.stopTimer !== null) return;
    this.fadeOutAndDisposeBreathLayer(this.graph, fadeSec);
    this.rampMusicBusGain(this.graph, MUSIC_BUS_NORMAL_GAIN, BUS_DUCK_FADE_SEC);
  }

  /**
   * Prayer / Dzikir Entry: smooth 1.1s fade-out to 0.0001 -> full node stop/disconnect & ctx.close() at 1.2s.
   */
  public fadeOutForPrayer(): void {
    this.desiredMode = 'prayer';
    this.desiredBreathPhase = 'countdown';
    this.pausedByVisibility = false;
    if (this.stopTimer !== null && !this.isPlaying) return;
    this.performFadeOutAndTeardown(1.1, 1200, true);
  }

  /**
   * Exit / Close Ruang Hati: smooth 1.1s fade-out -> full teardown & ctx.close() at 1.2s.
   * Custom shorter duration (e.g. 0.3s) is supported for mute toggles.
   */
  public stop(fadeOutSec = 1.1): void {
    const isShortMute = fadeOutSec <= 0.4;
    if (isShortMute) {
      this.muteSmooth();
      return;
    }
    this.pausedByVisibility = false;
    if (this.stopTimer !== null && !this.isPlaying) return;
    const delayMs = Math.ceil(fadeOutSec * 1000) + 100;
    this.performFadeOutAndTeardown(fadeOutSec, delayMs, true);
  }

  /**
   * Clean immediate stop, disconnect, and ctx.close() for React `useEffect` unmount cleanup.
   */
  public disposeImmediate(): void {
    this.removeUnlockListeners();
    this.sessionActive = false;
    this.introPlayedForSession = false;
    this.pausedByVisibility = false;
    this.hardCloseAndResetContext();
  }
}

export const velvetAudioEngine = new VelvetAudioEngine();
