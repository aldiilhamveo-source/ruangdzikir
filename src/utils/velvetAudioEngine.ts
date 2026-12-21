/**
 * VelvetAudioEngine — Centralized Lush, Warm, Cinematic Web Audio DSP Engine for Ruang Dzikir
 *
 * Signal Chain:
 *   5x Velvet Synth Pad Voices (sine + 0.32 triangle @ 1.0018x detune, ±5ct LFO + stereo pan LFO)
 *     -> padSumGain -> padFilter1 (LP 12dB) -> padFilter2 (LP 12dB) [cascaded 24dB/oct] -> dryBus + reverb
 *   Warm Sub-Bass (sine) -> subFilter (LP 140Hz) -> dryBus + subtle reverb
 *   Soft Shimmer Chimes (high pentatonic sine, 0.18s attack / 3.6s decay) -> reverb ONLY
 *   Natural Breath Synthesis (stereo Paul Kellet 7-pole pink noise, 6s seamless loop)
 *     -> breathFormant1 (BP 460Hz Q:1.6) + breathFormant2 (BP 1150Hz Q:2.0, gain 0.42)
 *     -> breathLowpass (LP 1800Hz) -> breathEnvGain -> breathMasterGain -> dryBus + reverb
 *   Dry (0.78) + Dark Velvety Stereo Convolver Reverb (4.5s IR, decay 2.7, 1-pole LP 0.88/0.12) (0.72)
 *     -> DC Blocker (HP 24Hz)
 *     -> DynamicsCompressor (-14dB, knee 28, ratio 3.5, attack 0.04, release 0.25)
 *     -> Warmth Low-Shelf (130Hz, +4.5dB)
 *     -> Master High-Cut Low-Pass (2700Hz, Q 0.5)
 *     -> MasterGain (1.2s fade-in, 0.7s mute/exit fade-out, 1.15s prayer fade-out -> ctx.suspend) -> destination
 */

import { EmotionId } from '../data/ruangHatiContextEngine';
import {
  getRuangHatiSoundEnabled,
  getSharedRuangHatiAudioContext,
} from './ruangHatiAudio';

export type VelvetMoodThemeId = 'default' | 'sedih' | 'cemas' | 'tenang' | 'bahagia';
export type VelvetMode = 'ambient' | 'generating' | 'breathe' | 'prayer' | 'complete';
export type VelvetBreathPhase = 'countdown' | 'inhale' | 'pause' | 'exhale' | 'ready';

export interface VelvetThemePreset {
  id: VelvetMoodThemeId;
  chord: readonly [number, number, number, number, number];
  subFreq: number;
  subGain: number;
  padBaseHz: number;
  padMinHz: number;
  padMaxHz: number;
  chimeNotes: readonly number[];
  chimeGain: number;
  /** Average interval (ms) between spontaneous soft ambient chimes */
  chimeIntervalMinMs: number;
  chimeIntervalMaxMs: number;
  /** Breath master scalar tuned softly per mood */
  breathMasterTarget: number;
}

const MASTER_TARGET_GAIN = 0.95;
const PAD_BASE_GAIN = 0.62;
const MAKEUP_GAIN_LEVEL = 2.0;
const MIN_EXP_GAIN = 0.0001;
const MIN_FREQ_HZ = 20;

export const VELVET_THEME_PRESETS: Readonly<Record<VelvetMoodThemeId, VelvetThemePreset>> = {
  // Default Ruang Hati — warm neutral Cmaj9
  default: {
    id: 'default',
    chord: [130.81, 164.81, 196.0, 246.94, 293.66],
    subFreq: 65.41,
    subGain: 0.38,
    padBaseHz: 520,
    padMinHz: 440,
    padMaxHz: 1050,
    chimeNotes: [523.25, 587.33, 659.25, 783.99, 987.77],
    chimeGain: 0.055,
    chimeIntervalMinMs: 12000,
    chimeIntervalMaxMs: 18500,
    breathMasterTarget: 1.65,
  },
  // Sedih — comforting deep melancholy Am9
  sedih: {
    id: 'sedih',
    chord: [110.0, 130.81, 164.81, 196.0, 246.94],
    subFreq: 55.0,
    subGain: 0.4,
    padBaseHz: 430,
    padMinHz: 380,
    padMaxHz: 820,
    chimeNotes: [440.0, 523.25, 659.25, 783.99],
    chimeGain: 0.036,
    chimeIntervalMinMs: 22000,
    chimeIntervalMaxMs: 32000,
    breathMasterTarget: 1.6,
  },
  // Sedang Cemas — grounding warm Dm9 with fuller sub foundation
  cemas: {
    id: 'cemas',
    chord: [146.83, 174.61, 220.0, 261.63, 329.63],
    subFreq: 73.42,
    subGain: 0.42,
    padBaseHz: 460,
    padMinHz: 390,
    padMaxHz: 940,
    chimeNotes: [440.0, 523.25, 587.33, 659.25, 880.0],
    chimeGain: 0.044,
    chimeIntervalMinMs: 15500,
    chimeIntervalMaxMs: 23000,
    breathMasterTarget: 1.75,
  },
  // Biasa Saja / Tenang — serene balanced Cmaj9
  tenang: {
    id: 'tenang',
    chord: [130.81, 164.81, 196.0, 246.94, 293.66],
    subFreq: 65.41,
    subGain: 0.38,
    padBaseHz: 520,
    padMinHz: 440,
    padMaxHz: 1050,
    chimeNotes: [523.25, 587.33, 659.25, 783.99, 987.77],
    chimeGain: 0.052,
    chimeIntervalMinMs: 12500,
    chimeIntervalMaxMs: 19000,
    breathMasterTarget: 1.65,
  },
  // Bersyukur / Bahagia — radiant spacious Fmaj9 with brighter shimmer chimes
  bahagia: {
    id: 'bahagia',
    chord: [174.61, 220.0, 261.63, 329.63, 392.0],
    subFreq: 87.31,
    subGain: 0.35,
    padBaseHz: 680,
    padMinHz: 520,
    padMaxHz: 1250,
    chimeNotes: [698.46, 783.99, 880.0, 1046.5, 1174.66, 1318.51],
    chimeGain: 0.062,
    chimeIntervalMinMs: 8500,
    chimeIntervalMaxMs: 13500,
    breathMasterTarget: 1.55,
  },
};

export function mapEmotionToAudioTheme(mood: EmotionId | null | undefined): VelvetMoodThemeId {
  switch (mood) {
    case 'sedih':
    case 'kosong':
    case 'kesepian':
      return 'sedih';
    case 'cemas':
    case 'gelisah':
    case 'lelah':
      return 'cemas';
    case 'bahagia':
    case 'bersyukur':
      return 'bahagia';
    case 'ingin-tenang':
    case 'butuh-semangat':
      return 'tenang';
    default:
      return 'default';
  }
}

interface PadVoiceNodes {
  sineOsc: OscillatorNode;
  triOsc: OscillatorNode;
  triGain: GainNode;
  voiceGain: GainNode;
  detuneLfo: OscillatorNode;
  detuneLfoGain: GainNode;
  panNode: AudioNode;
  panLfo: OscillatorNode | null;
  panLfoGain: GainNode | null;
}

interface VelvetGraph {
  id: number;
  ctx: AudioContext;
  masterGain: GainNode;
  dryBus: GainNode;
  reverbWet: GainNode;
  reverbNode: ConvolverNode;
  padFilter1: BiquadFilterNode;
  padFilter2: BiquadFilterNode;
  padSumGain: GainNode;
  padDrySend: GainNode;
  padWetSend: GainNode;
  subOsc: OscillatorNode;
  subFilter: BiquadFilterNode;
  subGain: GainNode;
  breathSource: AudioBufferSourceNode;
  breathFormant1: BiquadFilterNode;
  breathFormant2: BiquadFilterNode;
  breathLowpass: BiquadFilterNode;
  breathEnvGain: GainNode;
  breathMasterGain: GainNode;
  voices: PadVoiceNodes[];
  allOscs: OscillatorNode[];
  allSources: AudioScheduledSourceNode[];
  allNodes: AudioNode[];
  disposed: boolean;
}

/**
 * Mandatory safe AudioParam anchoring helper before any scheduled ramp.
 * Never sets value to 0 when used with exponentialRampToValueAtTime.
 */
function anchorParam(param: AudioParam, now: number, minVal = MIN_EXP_GAIN, maxVal?: number): number {
  const raw = Number.isFinite(param.value) ? param.value : minVal;
  let safe = Math.max(minVal, raw);
  if (maxVal !== undefined) safe = Math.min(maxVal, safe);
  param.cancelScheduledValues(now);
  param.setValueAtTime(safe, now);
  return safe;
}

export class VelvetAudioEngine {
  private graph: VelvetGraph | null = null;
  private activeChimes = new Set<OscillatorNode>();
  private graphSeq = 0;

  private reverbIrCache: { sampleRate: number; buffer: AudioBuffer } | null = null;
  private pinkNoiseCache: { sampleRate: number; buffer: AudioBuffer } | null = null;

  private desiredTheme: VelvetMoodThemeId = 'default';
  private desiredMode: VelvetMode = 'ambient';
  private desiredBreathPhase: VelvetBreathPhase = 'countdown';
  private isPlaying = false;
  private prayerFadeActive = false;
  private pendingStartToken = 0;
  private pendingStart = false;
  private suspendTimer: number | null = null;
  private chimeTimer: number | null = null;
  private readyChimeTimer: number | null = null;
  private themeSwapTimer: number | null = null;
  private lastChimeNoteIdx = -1;
  private lifecycleBound = false;

  private isHidden(): boolean {
    return typeof document !== 'undefined' && document.visibilityState === 'hidden';
  }

  private clearSuspendTimer(): void {
    if (this.suspendTimer !== null) {
      window.clearTimeout(this.suspendTimer);
      this.suspendTimer = null;
    }
  }

  private clearChimeTimer(): void {
    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }
  }

  private clearReadyChimeTimer(): void {
    if (this.readyChimeTimer !== null) {
      window.clearTimeout(this.readyChimeTimer);
      this.readyChimeTimer = null;
    }
  }

  private clearThemeSwapTimer(): void {
    if (this.themeSwapTimer !== null) {
      window.clearTimeout(this.themeSwapTimer);
      this.themeSwapTimer = null;
    }
  }

  private bindLifecycleGuards(): void {
    if (this.lifecycleBound || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.lifecycleBound = true;

    const emergencyFadeAndSuspend = () => {
      this.fadeOutAndSuspend(0.25, 320);
    };

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        emergencyFadeAndSuspend();
      }
    });
    window.addEventListener('pagehide', emergencyFadeAndSuspend);
    document.addEventListener('freeze', emergencyFadeAndSuspend);
  }

  /**
   * Generates a dark, velvety 4.5s stereo Impulse Response (decay exponent 2.7)
   * filtered through a one-pole low-pass (0.88 / 0.12) for smooth ethereal tails.
   */
  private getVelvetReverbIR(ctx: AudioContext): AudioBuffer {
    if (this.reverbIrCache && this.reverbIrCache.sampleRate === ctx.sampleRate) {
      return this.reverbIrCache.buffer;
    }

    const durationSec = 4.5;
    const decayExp = 2.7;
    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let lpState = 0;
      let peak = 0;

      for (let i = 0; i < length; i++) {
        const progress = i / length;
        const onset = i < sampleRate * 0.018 ? i / (sampleRate * 0.018) : 1;
        const env = onset * Math.pow(1 - progress, decayExp);
        const white = Math.random() * 2 - 1;
        lpState = lpState * 0.88 + white * 0.12;
        const sample = lpState * env;
        data[i] = sample;
        const abs = Math.abs(sample);
        if (abs > peak) peak = abs;
      }

      const norm = peak > 0.0001 ? 0.52 / peak : 1;
      for (let i = 0; i < length; i++) {
        data[i] *= norm;
      }
    }

    this.reverbIrCache = { sampleRate, buffer };
    return buffer;
  }

  /**
   * Generates a seamless 6.0s stereo Pink Noise loop using Paul Kellet's 7-pole algorithm
   * with equal-power circular crossfade edges and DC removal (zero loop seam clicks).
   */
  private getStereoPaulKelletPinkNoise(ctx: AudioContext, durationSec = 6.0): AudioBuffer {
    if (this.pinkNoiseCache && this.pinkNoiseCache.sampleRate === ctx.sampleRate) {
      return this.pinkNoiseCache.buffer;
    }

    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const crossfade = Math.min(Math.floor(sampleRate * 0.45), Math.floor(length * 0.15));
    const totalGen = length + crossfade;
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

      // Warm up filter state so loop start matches steady-state spectrum
      for (let i = 0; i < 2048; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        b6 = white * 0.115926;
      }

      for (let i = 0; i < totalGen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.969 * b2 + white * 0.153852;
        b3 = 0.8665 * b3 + white * 0.3104856;
        b4 = 0.55 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.016898;
        const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
        b6 = white * 0.115926;
        raw[i] = pink * 0.11;
      }

      const out = buffer.getChannelData(ch);
      let mean = 0;
      for (let i = 0; i < length; i++) {
        let s = raw[i];
        if (i < crossfade) {
          const t = i / crossfade;
          s = raw[i] * Math.sin(t * Math.PI * 0.5) + raw[length + i] * Math.cos(t * Math.PI * 0.5);
        }
        out[i] = s;
        mean += s;
      }

      mean /= length;
      for (let i = 0; i < length; i++) {
        out[i] = Math.max(-0.85, Math.min(0.85, out[i] - mean));
      }
    }

    this.pinkNoiseCache = { sampleRate, buffer };
    return buffer;
  }

  private buildGraph(ctx: AudioContext): VelvetGraph {
    const now = ctx.currentTime + 0.018;
    const id = ++this.graphSeq;
    const allOscs: OscillatorNode[] = [];
    const allSources: AudioScheduledSourceNode[] = [];
    const allNodes: AudioNode[] = [];

    const trackNode = <T extends AudioNode>(node: T): T => {
      allNodes.push(node);
      return node;
    };
    const trackOsc = (osc: OscillatorNode): OscillatorNode => {
      allOscs.push(osc);
      allSources.push(osc);
      return osc;
    };
    const trackSrc = <T extends AudioScheduledSourceNode>(src: T): T => {
      allSources.push(src);
      return src;
    };

    const preset = VELVET_THEME_PRESETS[this.desiredTheme];

    // =========================================================================
    // 1. MASTER BUS EMPUK (Proper Gain Staging + Makeup Gain + Soft Limiter)
    //    DC Blocker -> Makeup Gain (2.0) -> Soft Limiter (-8dB, knee 12, ratio 6)
    //    -> LowShelf (130Hz +4.5dB) -> LowPass (2700Hz Q:0.5) -> MasterGain (0.95) -> destination
    // =========================================================================
    const masterGain = trackNode(ctx.createGain());
    masterGain.gain.setValueAtTime(MIN_EXP_GAIN, now);
    masterGain.connect(ctx.destination);

    const masterLowpass = trackNode(ctx.createBiquadFilter());
    masterLowpass.type = 'lowpass';
    masterLowpass.frequency.setValueAtTime(2700, now);
    masterLowpass.Q.setValueAtTime(0.5, now);
    masterLowpass.connect(masterGain);

    const warmthShelf = trackNode(ctx.createBiquadFilter());
    warmthShelf.type = 'lowshelf';
    warmthShelf.frequency.setValueAtTime(130, now);
    warmthShelf.gain.setValueAtTime(4.5, now);
    warmthShelf.connect(masterLowpass);

    const compressor = trackNode(ctx.createDynamicsCompressor());
    compressor.threshold.setValueAtTime(-8, now);
    compressor.knee.setValueAtTime(12, now);
    compressor.ratio.setValueAtTime(6, now);
    compressor.attack.setValueAtTime(0.04, now);
    compressor.release.setValueAtTime(0.25, now);
    compressor.connect(warmthShelf);

    const makeupGain = trackNode(ctx.createGain());
    makeupGain.gain.setValueAtTime(MAKEUP_GAIN_LEVEL, now);
    makeupGain.connect(compressor);

    const dcBlocker = trackNode(ctx.createBiquadFilter());
    dcBlocker.type = 'highpass';
    dcBlocker.frequency.setValueAtTime(24, now);
    dcBlocker.Q.setValueAtTime(0.5, now);
    dcBlocker.connect(makeupGain);

    // Dry (0.95) + Dark Velvety Stereo Reverb Wet (0.85)
    const dryBus = trackNode(ctx.createGain());
    dryBus.gain.setValueAtTime(0.95, now);
    dryBus.connect(dcBlocker);

    const reverbNode = trackNode(ctx.createConvolver());
    reverbNode.buffer = this.getVelvetReverbIR(ctx);

    const reverbWet = trackNode(ctx.createGain());
    reverbWet.gain.setValueAtTime(0.85, now);
    reverbNode.connect(reverbWet);
    reverbWet.connect(dcBlocker);

    // =========================================================================
    // 2. VELVET SYNTH PAD (5 voices, sine + 0.32 triangle @ 1.0018x, ±5ct & pan LFO, cascaded 24dB LP)
    // =========================================================================
    const padFilter1 = trackNode(ctx.createBiquadFilter());
    padFilter1.type = 'lowpass';
    padFilter1.frequency.setValueAtTime(preset.padBaseHz, now);
    padFilter1.Q.setValueAtTime(0.65, now);

    const padFilter2 = trackNode(ctx.createBiquadFilter());
    padFilter2.type = 'lowpass';
    padFilter2.frequency.setValueAtTime(preset.padBaseHz * 1.08, now);
    padFilter2.Q.setValueAtTime(0.55, now);

    const padSumGain = trackNode(ctx.createGain());
    padSumGain.gain.setValueAtTime(PAD_BASE_GAIN, now);

    const padDrySend = trackNode(ctx.createGain());
    padDrySend.gain.setValueAtTime(0.62, now);

    const padWetSend = trackNode(ctx.createGain());
    padWetSend.gain.setValueAtTime(0.95, now);

    padSumGain.connect(padFilter1);
    padFilter1.connect(padFilter2);
    padFilter2.connect(padDrySend);
    padFilter2.connect(padWetSend);
    padDrySend.connect(dryBus);
    padWetSend.connect(reverbNode);

    const lfoRates = [0.068, 0.085, 0.105, 0.122, 0.138];
    const basePans = [-0.46, -0.2, 0.0, 0.22, 0.46];
    const voiceLevels = [0.3, 0.28, 0.27, 0.26, 0.25];
    const hasStereoPanner = typeof ctx.createStereoPanner === 'function';

    const voices: PadVoiceNodes[] = preset.chord.map((freq, idx) => {
      const voiceGain = trackNode(ctx.createGain());
      voiceGain.gain.setValueAtTime(voiceLevels[idx], now);

      const sineOsc = trackOsc(ctx.createOscillator());
      sineOsc.type = 'sine';
      sineOsc.frequency.setValueAtTime(freq, now);

      const triOsc = trackOsc(ctx.createOscillator());
      triOsc.type = 'triangle';
      triOsc.frequency.setValueAtTime(freq * 1.0018, now);

      const triGain = trackNode(ctx.createGain());
      triGain.gain.setValueAtTime(0.32, now);

      // Slow organic ±5 cents detune LFO (0.06 - 0.14 Hz)
      const detuneLfo = trackOsc(ctx.createOscillator());
      detuneLfo.type = 'sine';
      detuneLfo.frequency.setValueAtTime(lfoRates[idx], now);

      const detuneLfoGain = trackNode(ctx.createGain());
      detuneLfoGain.gain.setValueAtTime(5.0, now);
      detuneLfo.connect(detuneLfoGain);
      detuneLfoGain.connect(sineOsc.detune);
      detuneLfoGain.connect(triOsc.detune);

      // Per-voice stereo panning with clean GainNode fallback
      let panNode: AudioNode;
      let panLfo: OscillatorNode | null = null;
      let panLfoGain: GainNode | null = null;

      if (hasStereoPanner) {
        const sp = trackNode(ctx.createStereoPanner());
        sp.pan.setValueAtTime(basePans[idx], now);
        panNode = sp;

        panLfo = trackOsc(ctx.createOscillator());
        panLfo.type = 'sine';
        panLfo.frequency.setValueAtTime(0.06 + idx * 0.017, now);

        panLfoGain = trackNode(ctx.createGain());
        panLfoGain.gain.setValueAtTime(0.22, now);
        panLfo.connect(panLfoGain);
        panLfoGain.connect(sp.pan);
        panLfo.start(now + idx * 0.03);
      } else {
        const fallback = trackNode(ctx.createGain());
        fallback.gain.setValueAtTime(1, now);
        panNode = fallback;
      }

      sineOsc.connect(voiceGain);
      triOsc.connect(triGain);
      triGain.connect(voiceGain);
      voiceGain.connect(panNode);
      panNode.connect(padSumGain);

      const startOffset = idx * 0.012;
      sineOsc.start(now + startOffset);
      triOsc.start(now + startOffset + 0.004);
      detuneLfo.start(now + startOffset);

      return {
        sineOsc,
        triOsc,
        triGain,
        voiceGain,
        detuneLfo,
        detuneLfoGain,
        panNode,
        panLfo,
        panLfoGain,
      };
    });

    // =========================================================================
    // 3. WARM SUB-BASS (sine -> lowpass 140Hz)
    // =========================================================================
    const subOsc = trackOsc(ctx.createOscillator());
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(preset.subFreq, now);

    const subFilter = trackNode(ctx.createBiquadFilter());
    subFilter.type = 'lowpass';
    subFilter.frequency.setValueAtTime(140, now);
    subFilter.Q.setValueAtTime(0.55, now);

    const subGain = trackNode(ctx.createGain());
    subGain.gain.setValueAtTime(preset.subGain, now);

    const subWetSend = trackNode(ctx.createGain());
    subWetSend.gain.setValueAtTime(0.16, now);

    subOsc.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(dryBus);
    subGain.connect(subWetSend);
    subWetSend.connect(reverbNode);
    subOsc.start(now);

    // =========================================================================
    // 4. NATURAL BREATH SYNTHESIS (Stereo Paul Kellet Pink Noise 6s loop)
    //    -> Dual-Formant Vocal Tract (F1 460Hz Q:1.6, F2 1150Hz Q:2.0 gain 0.42)
    //    -> LP 1800Hz -> breathEnvGain -> breathMasterGain -> dryBus + reverb
    //    Strictly muted (0.0001) outside Breathe mode.
    // =========================================================================
    const breathSource = trackSrc(ctx.createBufferSource());
    breathSource.buffer = this.getStereoPaulKelletPinkNoise(ctx, 6.0);
    breathSource.loop = true;

    const breathFormant1 = trackNode(ctx.createBiquadFilter());
    breathFormant1.type = 'bandpass';
    breathFormant1.frequency.setValueAtTime(460, now);
    breathFormant1.Q.setValueAtTime(1.6, now);

    const breathFormant2 = trackNode(ctx.createBiquadFilter());
    breathFormant2.type = 'bandpass';
    breathFormant2.frequency.setValueAtTime(1150, now);
    breathFormant2.Q.setValueAtTime(2.0, now);

    const f1Trim = trackNode(ctx.createGain());
    f1Trim.gain.setValueAtTime(1.0, now);
    const f2Trim = trackNode(ctx.createGain());
    f2Trim.gain.setValueAtTime(0.42, now);

    const breathLowpass = trackNode(ctx.createBiquadFilter());
    breathLowpass.type = 'lowpass';
    breathLowpass.frequency.setValueAtTime(1800, now);
    breathLowpass.Q.setValueAtTime(0.65, now);

    const breathEnvGain = trackNode(ctx.createGain());
    breathEnvGain.gain.setValueAtTime(MIN_EXP_GAIN, now);

    const breathMasterGain = trackNode(ctx.createGain());
    breathMasterGain.gain.setValueAtTime(MIN_EXP_GAIN, now);

    const breathDrySend = trackNode(ctx.createGain());
    breathDrySend.gain.setValueAtTime(0.78, now);
    const breathWetSend = trackNode(ctx.createGain());
    breathWetSend.gain.setValueAtTime(0.88, now);

    breathSource.connect(breathFormant1);
    breathSource.connect(breathFormant2);
    breathFormant1.connect(f1Trim);
    breathFormant2.connect(f2Trim);
    f1Trim.connect(breathLowpass);
    f2Trim.connect(breathLowpass);
    breathLowpass.connect(breathEnvGain);
    breathEnvGain.connect(breathMasterGain);
    breathMasterGain.connect(breathDrySend);
    breathMasterGain.connect(breathWetSend);
    breathDrySend.connect(dryBus);
    breathWetSend.connect(reverbNode);
    breathSource.start(now);

    return {
      id,
      ctx,
      masterGain,
      dryBus,
      reverbWet,
      reverbNode,
      padFilter1,
      padFilter2,
      padSumGain,
      padDrySend,
      padWetSend,
      subOsc,
      subFilter,
      subGain,
      breathSource,
      breathFormant1,
      breathFormant2,
      breathLowpass,
      breathEnvGain,
      breathMasterGain,
      voices,
      allOscs,
      allSources,
      allNodes,
      disposed: false,
    };
  }

  private fadeMasterIn(graph: VelvetGraph, durationSec = 1.2): void {
    if (graph.disposed || graph.ctx.state === 'closed') return;
    const now = graph.ctx.currentTime;
    try {
      const mg = graph.masterGain.gain;
      anchorParam(mg, now, MIN_EXP_GAIN, 1);
      mg.exponentialRampToValueAtTime(MASTER_TARGET_GAIN, now + Math.max(0.2, durationSec));
    } catch {
      // Ignore
    }
  }

  private fadeBreathChannelsOut(graph: VelvetGraph, durationSec = 0.6): void {
    if (graph.disposed || graph.ctx.state === 'closed') return;
    const now = graph.ctx.currentTime;
    const dur = Math.max(0.08, durationSec);
    try {
      const env = graph.breathEnvGain.gain;
      anchorParam(env, now, MIN_EXP_GAIN, 2.5);
      env.exponentialRampToValueAtTime(MIN_EXP_GAIN, now + dur);

      const bMaster = graph.breathMasterGain.gain;
      anchorParam(bMaster, now, MIN_EXP_GAIN, 2.5);
      bMaster.exponentialRampToValueAtTime(MIN_EXP_GAIN, now + dur);
    } catch {
      // Ignore
    }
  }

  private fadeBreathMasterIn(graph: VelvetGraph, durationSec = 0.8): void {
    if (graph.disposed || graph.ctx.state === 'closed') return;
    const preset = VELVET_THEME_PRESETS[this.desiredTheme];
    const now = graph.ctx.currentTime;
    try {
      const bMaster = graph.breathMasterGain.gain;
      anchorParam(bMaster, now, MIN_EXP_GAIN, 2.5);
      bMaster.exponentialRampToValueAtTime(preset.breathMasterTarget, now + Math.max(0.15, durationSec));
    } catch {
      // Ignore
    }
  }

  private fadeOutAndSuspend(
    fadeOutSec = 0.7,
    suspendDelayMs?: number,
    options?: { velvetCurve?: boolean; isPrayer?: boolean }
  ): void {
    const isPrayer = !!options?.isPrayer;
    const useVelvetCurve = !!options?.velvetCurve;

    this.pendingStart = false;
    this.pendingStartToken++;
    this.isPlaying = false;
    this.prayerFadeActive = isPrayer;
    this.clearChimeTimer();
    this.clearReadyChimeTimer();
    this.clearThemeSwapTimer();
    this.clearSuspendTimer();

    const graph = this.graph;
    if (!graph || graph.disposed) {
      this.prayerFadeActive = false;
      return;
    }

    const { ctx } = graph;
    if (ctx.state === 'closed' || ctx.state === 'suspended') {
      this.prayerFadeActive = false;
      return;
    }

    const now = ctx.currentTime;
    const dur = Math.max(0.12, fadeOutSec);

    try {
      const mg = graph.masterGain.gain;
      if (useVelvetCurve) {
        // Gentle cosine fade-out: stays softly audible ~1s inside the prayer screen, then melts to silence
        const startVal = Math.max(MIN_EXP_GAIN, Math.min(1, Number.isFinite(mg.value) ? mg.value : MASTER_TARGET_GAIN));
        const samples = 48;
        const curve = new Float32Array(samples);
        for (let i = 0; i < samples; i++) {
          const t = i / (samples - 1);
          const shaped = Math.pow(Math.cos((t * Math.PI) / 2), 1.35);
          curve[i] = Math.max(MIN_EXP_GAIN, startVal * shaped);
        }
        mg.cancelScheduledValues(now);
        try {
          mg.setValueCurveAtTime(curve, now, dur);
        } catch {
          mg.setValueAtTime(startVal, now);
          mg.linearRampToValueAtTime(MIN_EXP_GAIN, now + dur);
        }
        // Let any gentle breath tail dissolve slowly along with the master fade
        this.fadeBreathChannelsOut(graph, Math.min(dur * 0.85, 1.25));
      } else {
        this.fadeBreathChannelsOut(graph, Math.min(0.6, dur * 0.75));
        anchorParam(mg, now, MIN_EXP_GAIN, 1);
        mg.exponentialRampToValueAtTime(MIN_EXP_GAIN, now + dur);
      }
    } catch {
      // Ignore
    }

    const delayMs = suspendDelayMs ?? Math.ceil((dur + 0.14) * 1000);
    this.suspendTimer = window.setTimeout(() => {
      this.suspendTimer = null;
      this.prayerFadeActive = false;
      if (!this.isPlaying && this.graph && this.graph.ctx.state === 'running') {
        void this.graph.ctx.suspend().catch(() => {});
      }
    }, delayMs);
  }

  private scheduleNextAmbientChime(): void {
    this.clearChimeTimer();
    if (!this.isPlaying || !getRuangHatiSoundEnabled() || this.isHidden()) return;
    if (this.desiredMode === 'breathe' || this.desiredMode === 'prayer' || this.desiredMode === 'complete') {
      return;
    }

    const preset = VELVET_THEME_PRESETS[this.desiredTheme];
    const span = preset.chimeIntervalMaxMs - preset.chimeIntervalMinMs;
    const delay = preset.chimeIntervalMinMs + Math.random() * span;

    this.chimeTimer = window.setTimeout(() => {
      this.chimeTimer = null;
      if (!this.isPlaying || !getRuangHatiSoundEnabled() || this.isHidden()) return;
      if (this.desiredMode === 'ambient' || this.desiredMode === 'generating') {
        this.playSoftShimmerChime();
        this.scheduleNextAmbientChime();
      }
    }, delay);
  }

  /**
   * Soft Shimmer Chime: high pentatonic sine note, slow 0.18s attack, long 3.6s decay,
   * routed strictly into the dark velvety reverbNode for floating celestial air.
   */
  public playSoftShimmerChime(overrideFreq?: number, gainScale = 1.0): void {
    const graph = this.graph;
    if (!graph || graph.disposed || graph.ctx.state !== 'running') return;
    if (!this.isPlaying || !getRuangHatiSoundEnabled() || this.isHidden()) return;
    if (this.desiredMode === 'prayer' || this.desiredMode === 'complete') return;

    const { ctx } = graph;
    const preset = VELVET_THEME_PRESETS[this.desiredTheme];
    let freq = overrideFreq;
    if (!freq) {
      const pool = preset.chimeNotes;
      let idx = Math.floor(Math.random() * pool.length);
      if (pool.length > 1 && idx === this.lastChimeNoteIdx) {
        idx = (idx + 1) % pool.length;
      }
      this.lastChimeNoteIdx = idx;
      freq = pool[idx];
    }

    const now = ctx.currentTime + 0.015;
    const attack = 0.18;
    const decay = 3.6;
    const endAt = now + attack + decay;
    const peak = Math.min(0.085, preset.chimeGain * gainScale);

    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);

      g.gain.setValueAtTime(MIN_EXP_GAIN, now);
      g.gain.exponentialRampToValueAtTime(Math.max(MIN_EXP_GAIN, peak), now + attack);
      g.gain.exponentialRampToValueAtTime(MIN_EXP_GAIN, endAt);

      // STRICTLY routed ONLY to reverbNode for dreamy diffused shimmer
      osc.connect(g);
      g.connect(graph.reverbNode);

      this.activeChimes.add(osc);
      osc.onended = () => {
        this.activeChimes.delete(osc);
        try {
          osc.disconnect();
          g.disconnect();
        } catch {
          // Already disconnected
        }
      };

      osc.start(now);
      osc.stop(endAt + 0.04);
    } catch {
      // Ignore transient scheduling errors
    }
  }

  /**
   * Immediately swaps chord, sub-bass, and pad filter frequencies cleanly at `now`.
   * Intended strictly for use when volume is already at 0.0001 silence (zero pitch bend!).
   */
  private applyPresetImmediate(graph: VelvetGraph, theme: VelvetMoodThemeId): void {
    if (graph.disposed || graph.ctx.state === 'closed') return;
    const preset = VELVET_THEME_PRESETS[theme];
    const now = graph.ctx.currentTime;
    try {
      graph.voices.forEach((voice, idx) => {
        const target = preset.chord[idx];
        voice.sineOsc.frequency.cancelScheduledValues(now);
        voice.sineOsc.frequency.setValueAtTime(target, now);
        voice.triOsc.frequency.cancelScheduledValues(now);
        voice.triOsc.frequency.setValueAtTime(target * 1.0018, now);
      });

      graph.subOsc.frequency.cancelScheduledValues(now);
      graph.subOsc.frequency.setValueAtTime(preset.subFreq, now);

      graph.padFilter1.frequency.cancelScheduledValues(now);
      graph.padFilter1.frequency.setValueAtTime(preset.padBaseHz, now);
      graph.padFilter2.frequency.cancelScheduledValues(now);
      graph.padFilter2.frequency.setValueAtTime(preset.padBaseHz * 1.08, now);
    } catch {
      // Ignore
    }
  }

  /**
   * Clean 3-step Fade-Out -> Swap Theme -> Fade-In transition (zero pitch bend, zero glitch):
   *   1. Anchor live gain & fade pad + sub (+ breath) to 0.0001 over 0.7s.
   *   2. At silence (720ms), swap chord/sub/filter preset cleanly.
   *   3. Fade the new mood ambience smoothly back up over 1.1s.
   */
  public transitionToThemeClean(
    moodOrTheme: EmotionId | VelvetMoodThemeId | null,
    options?: { mode?: VelvetMode; breathPhase?: VelvetBreathPhase }
  ): void {
    const nextTheme: VelvetMoodThemeId =
      moodOrTheme && moodOrTheme in VELVET_THEME_PRESETS
        ? (moodOrTheme as VelvetMoodThemeId)
        : mapEmotionToAudioTheme(moodOrTheme as EmotionId | null);

    if (options?.mode) this.desiredMode = options.mode;
    if (options?.breathPhase) this.desiredBreathPhase = options.breathPhase;

    if (!getRuangHatiSoundEnabled() || this.isHidden()) {
      this.desiredTheme = nextTheme;
      return;
    }

    const graph = this.graph;
    if (!graph || graph.disposed || !this.isPlaying || graph.ctx.state !== 'running') {
      this.desiredTheme = nextTheme;
      this.start({
        theme: nextTheme,
        mode: this.desiredMode,
        breathPhase: this.desiredBreathPhase,
      });
      return;
    }

    if (this.desiredTheme === nextTheme && this.themeSwapTimer === null) {
      if (this.desiredMode === 'breathe' && this.desiredBreathPhase !== 'ready') {
        this.clearChimeTimer();
        this.fadeBreathMasterIn(graph, 1.0);
      }
      return;
    }

    this.clearChimeTimer();
    this.clearReadyChimeTimer();
    this.clearThemeSwapTimer();

    const now = graph.ctx.currentTime;
    const fadeOutSec = 0.7;
    const fadeInSec = 1.1;

    try {
      const pg = graph.padSumGain.gain;
      anchorParam(pg, now, MIN_EXP_GAIN, 1.5);
      pg.exponentialRampToValueAtTime(MIN_EXP_GAIN, now + fadeOutSec);

      const sg = graph.subGain.gain;
      anchorParam(sg, now, MIN_EXP_GAIN, 1.5);
      sg.exponentialRampToValueAtTime(MIN_EXP_GAIN, now + fadeOutSec);

      this.fadeBreathChannelsOut(graph, Math.min(0.6, fadeOutSec * 0.85));
    } catch {
      // Ignore
    }

    this.themeSwapTimer = window.setTimeout(() => {
      this.themeSwapTimer = null;
      const liveGraph = this.graph;
      if (!liveGraph || liveGraph.disposed || !this.isPlaying || liveGraph.ctx.state !== 'running') {
        this.desiredTheme = nextTheme;
        return;
      }

      this.desiredTheme = nextTheme;
      const nextPreset = VELVET_THEME_PRESETS[nextTheme];
      const swapNow = liveGraph.ctx.currentTime;

      // Step 2: swap preset cleanly while silent (0.0001)
      this.applyPresetImmediate(liveGraph, nextTheme);

      // Step 3: smoothly fade in the new mood ambience over 1.1s
      try {
        const pg = liveGraph.padSumGain.gain;
        anchorParam(pg, swapNow, MIN_EXP_GAIN, 1.5);
        pg.exponentialRampToValueAtTime(PAD_BASE_GAIN, swapNow + fadeInSec);

        const sg = liveGraph.subGain.gain;
        anchorParam(sg, swapNow, MIN_EXP_GAIN, 1.5);
        sg.exponentialRampToValueAtTime(nextPreset.subGain, swapNow + fadeInSec);

        if (this.desiredMode === 'breathe') {
          this.fadeBreathMasterIn(liveGraph, fadeInSec);
          if (this.desiredBreathPhase !== 'countdown') {
            this.applyBreathPhaseToGraph(liveGraph, this.desiredBreathPhase);
          }
        } else {
          this.scheduleNextAmbientChime();
        }
      } catch {
        // Ignore
      }
    }, Math.ceil(fadeOutSec * 1000) + 25);
  }

  /**
   * Smoothly updates preset frequencies (used on initial cold start or non-pitch-bend updates).
   */
  private applyThemeToGraph(graph: VelvetGraph): void {
    if (graph.disposed || graph.ctx.state === 'closed') return;
    this.applyPresetImmediate(graph, this.desiredTheme);
    const preset = VELVET_THEME_PRESETS[this.desiredTheme];
    const now = graph.ctx.currentTime;
    try {
      anchorParam(graph.padSumGain.gain, now, MIN_EXP_GAIN, 1.5);
      graph.padSumGain.gain.setValueAtTime(PAD_BASE_GAIN, now);
      anchorParam(graph.subGain.gain, now, MIN_EXP_GAIN, 1.5);
      graph.subGain.gain.setValueAtTime(preset.subGain, now);
    } catch {
      // Ignore
    }
  }

  private applyBreathPhaseToGraph(graph: VelvetGraph, phase: VelvetBreathPhase): void {
    if (graph.disposed || this.desiredMode !== 'breathe') return;
    const preset = VELVET_THEME_PRESETS[this.desiredTheme];
    const now = graph.ctx.currentTime;
    const f1Param = graph.breathFormant1.frequency;
    const f2Param = graph.breathFormant2.frequency;
    const env = graph.breathEnvGain.gain;
    const pf1 = graph.padFilter1.frequency;
    const pf2 = graph.padFilter2.frequency;

    this.clearReadyChimeTimer();

    try {
      if (phase === 'ready') {
        // Breathing finished ("Sudah siap?"): cancel ramps & smoothly fade out breath channels in 0.6s
        this.fadeBreathChannelsOut(graph, 0.6);
        anchorParam(pf1, now, 180, 2400);
        anchorParam(pf2, now, 180, 2400);
        pf1.setTargetAtTime(preset.padBaseHz, now, 0.8);
        pf2.setTargetAtTime(preset.padBaseHz * 1.08, now, 0.8);

        this.playSoftShimmerChime(preset.chimeNotes[0], 0.9);
        if (preset.chimeNotes[2]) {
          this.readyChimeTimer = window.setTimeout(() => {
            this.readyChimeTimer = null;
            if (this.isPlaying && getRuangHatiSoundEnabled() && this.desiredMode === 'breathe') {
              this.playSoftShimmerChime(preset.chimeNotes[2], 0.72);
            }
          }, 220);
        }
        return;
      }

      if (phase === 'countdown') {
        // Prepare breathMasterGain with gentle 0.8s fade-in right before first inhale!
        this.fadeBreathMasterIn(graph, 0.8);
        anchorParam(env, now, MIN_EXP_GAIN, 1.5);
        env.exponentialRampToValueAtTime(MIN_EXP_GAIN, now + 0.35);

        anchorParam(pf1, now, 180, 2400);
        anchorParam(pf2, now, 180, 2400);
        pf1.setTargetAtTime(preset.padBaseHz, now, 0.8);
        pf2.setTargetAtTime(preset.padBaseHz * 1.08, now, 0.8);
        return;
      }

      // Ensure breathMasterGain is comfortably open during active inhale/pause/exhale
      this.fadeBreathMasterIn(graph, 0.5);

      if (phase === 'inhale') {
        const inhaleDur = 4.0;
        // Warmly open cascaded 24dB pad filters
        anchorParam(pf1, now, 180, 2400);
        anchorParam(pf2, now, 180, 2400);
        pf1.exponentialRampToValueAtTime(preset.padMaxHz, now + inhaleDur * 0.95);
        pf2.exponentialRampToValueAtTime(Math.min(2200, preset.padMaxHz * 1.08), now + inhaleDur * 0.97);

        // Sweep vocal-tract formants gently UP: 460 -> 640Hz & 1150 -> 1480Hz
        anchorParam(f1Param, now, 180, 2400);
        f1Param.setValueAtTime(460, now + 0.01);
        f1Param.exponentialRampToValueAtTime(640, now + inhaleDur * 0.92);

        anchorParam(f2Param, now, 400, 3200);
        f2Param.setValueAtTime(1150, now + 0.01);
        f2Param.exponentialRampToValueAtTime(1480, now + inhaleDur * 0.92);

        // Audible plush inhale envelope: 0.0001 -> 0.72 at 60% of duration, then smooth fade-out
        anchorParam(env, now, MIN_EXP_GAIN, 1.5);
        env.exponentialRampToValueAtTime(0.72, now + inhaleDur * 0.6);
        env.exponentialRampToValueAtTime(MIN_EXP_GAIN, now + inhaleDur - 0.04);

        this.playSoftShimmerChime(preset.chimeNotes[1] ?? preset.chimeNotes[0], 0.85);
      } else if (phase === 'pause') {
        // Hold: smooth fade-out to 0.0001 over 0.35s while pad floats luminously open
        anchorParam(env, now, MIN_EXP_GAIN, 1.5);
        env.exponentialRampToValueAtTime(MIN_EXP_GAIN, now + 0.35);

        anchorParam(pf1, now, 180, 2400);
        anchorParam(pf2, now, 180, 2400);
        pf1.setTargetAtTime(preset.padMaxHz * 0.92, now, 0.7);
        pf2.setTargetAtTime(Math.min(2200, preset.padMaxHz * 1.0), now, 0.7);

        this.playSoftShimmerChime(preset.chimeNotes[Math.min(2, preset.chimeNotes.length - 1)], 0.62);
      } else if (phase === 'exhale') {
        const exhaleDur = 6.0;
        // Softly darken pad filters back down to warm foundation
        anchorParam(pf1, now, 180, 2400);
        anchorParam(pf2, now, 180, 2400);
        pf1.exponentialRampToValueAtTime(preset.padMinHz, now + exhaleDur * 0.93);
        pf2.exponentialRampToValueAtTime(preset.padMinHz * 1.06, now + exhaleDur * 0.93);

        // Sweep vocal-tract formants DOWN like a relieved exhale ("haaaah..."): 520->310Hz & 1120->760Hz
        anchorParam(f1Param, now, 180, 2400);
        f1Param.setValueAtTime(520, now + 0.01);
        f1Param.exponentialRampToValueAtTime(310, now + exhaleDur * 0.9);

        anchorParam(f2Param, now, 400, 3200);
        f2Param.setValueAtTime(1120, now + 0.01);
        f2Param.exponentialRampToValueAtTime(760, now + exhaleDur * 0.9);

        // Soft sighing exhale envelope: 0.0001 -> 0.75 at 35% of duration, then long smooth fade-out
        anchorParam(env, now, MIN_EXP_GAIN, 1.5);
        env.exponentialRampToValueAtTime(0.75, now + exhaleDur * 0.35);
        env.exponentialRampToValueAtTime(MIN_EXP_GAIN, now + exhaleDur - 0.08);

        this.playSoftShimmerChime(preset.chimeNotes[0], 0.75);
      }
    } catch {
      // Ignore transient scheduling errors
    }
  }

  private ensureRunning(ctx: AudioContext): void {
    this.clearSuspendTimer();

    if (!this.graph || this.graph.disposed || this.graph.ctx !== ctx) {
      this.graph = this.buildGraph(ctx);
    }

    const wasStopped = !this.isPlaying;
    this.isPlaying = true;

    if (wasStopped) {
      this.clearThemeSwapTimer();
      this.applyThemeToGraph(this.graph);
      this.fadeMasterIn(this.graph, 1.2);
    }

    if (this.desiredMode === 'breathe') {
      this.clearChimeTimer();
      if (this.themeSwapTimer === null) {
        this.applyBreathPhaseToGraph(this.graph, this.desiredBreathPhase);
      }
    } else {
      this.fadeBreathChannelsOut(this.graph, 0.4);
      this.scheduleNextAmbientChime();
    }
  }

  /**
   * Starts or smoothly resumes the singleton VelvetAudioEngine with a 1.2s fade-in.
   * Never plays music during Prayer / Dzikir ('prayer' / 'complete' modes are silent).
   */
  public start(options?: {
    theme?: VelvetMoodThemeId;
    mode?: VelvetMode;
    breathPhase?: VelvetBreathPhase;
  }): void {
    this.bindLifecycleGuards();

    if (options?.theme) this.desiredTheme = options.theme;
    if (options?.mode) this.desiredMode = options.mode;
    if (options?.breathPhase) this.desiredBreathPhase = options.breathPhase;

    // Prayer / Dzikir section MUST remain completely silent
    if (this.desiredMode === 'prayer' || this.desiredMode === 'complete') {
      this.fadeOutForPrayer();
      return;
    }

    if (!getRuangHatiSoundEnabled() || this.isHidden()) return;

    this.prayerFadeActive = false;
    this.clearSuspendTimer();

    const ctx = getSharedRuangHatiAudioContext();
    if (!ctx) return;

    if (this.graph && !this.graph.disposed && ctx.state === 'running') {
      this.ensureRunning(ctx);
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
          this.ensureRunning(ctx);
        })
        .catch(() => {});
      return;
    }

    if (ctx.state !== 'running') return;
    this.pendingStart = false;
    this.ensureRunning(ctx);
  }

  /**
   * Switches mood theme ONLY when currently in Breathe mode (via clean Fade-Out -> Swap -> Fade-In).
   * While in Ruang Hati (ambient/generating), default relaxing ambience stays locked and stable.
   */
  public setMood(moodOrTheme: EmotionId | VelvetMoodThemeId | null): void {
    const nextTheme: VelvetMoodThemeId =
      moodOrTheme && moodOrTheme in VELVET_THEME_PRESETS
        ? (moodOrTheme as VelvetMoodThemeId)
        : mapEmotionToAudioTheme(moodOrTheme as EmotionId | null);

    if (this.desiredMode !== 'breathe') {
      // Strictly keep default ambience untouched during Ruang Hati mood selection
      return;
    }

    this.transitionToThemeClean(nextTheme, { mode: 'breathe' });
  }

  public setMode(mode: VelvetMode): void {
    const prev = this.desiredMode;
    this.desiredMode = mode;

    // Prayer / Dzikir section MUST auto fade-out to total silence
    if (mode === 'prayer' || mode === 'complete') {
      this.fadeOutForPrayer();
      return;
    }

    if (mode !== 'breathe') {
      this.desiredBreathPhase = 'countdown';
    }

    if (!this.graph || this.graph.disposed || !this.isPlaying) return;

    if (mode === 'breathe') {
      this.clearChimeTimer();
      if (this.themeSwapTimer === null) {
        this.fadeBreathMasterIn(this.graph, 0.8);
      }
    } else {
      // Smoothly return to default relaxing ambience when leaving Breathe back to Ruang Hati
      this.fadeBreathChannelsOut(this.graph, prev === 'breathe' ? 0.6 : 0.35);
      if (this.desiredTheme !== 'default') {
        this.transitionToThemeClean('default', { mode });
      } else {
        this.scheduleNextAmbientChime();
      }
    }
  }

  public setGenerationIntensity(rawProgress: number): void {
    const clamped = Math.max(0, Math.min(1, rawProgress));
    const graph = this.graph;
    if (!graph || graph.disposed || !this.isPlaying || this.desiredMode !== 'generating') return;

    const preset = VELVET_THEME_PRESETS[this.desiredTheme];
    const now = graph.ctx.currentTime;
    const cutoff = preset.padBaseHz + clamped * (preset.padMaxHz - preset.padBaseHz + 240);

    try {
      anchorParam(graph.padFilter1.frequency, now, 180, 2400);
      anchorParam(graph.padFilter2.frequency, now, 180, 2400);
      graph.padFilter1.frequency.setTargetAtTime(Math.min(2200, cutoff), now, 0.25);
      graph.padFilter2.frequency.setTargetAtTime(Math.min(2400, cutoff * 1.08), now, 0.25);
    } catch {
      // Ignore
    }
  }

  public setBreathPhase(phase: VelvetBreathPhase): void {
    this.desiredBreathPhase = phase;
    if (!getRuangHatiSoundEnabled() || this.isHidden()) return;

    if (!this.graph || this.graph.disposed || !this.isPlaying) {
      this.start({ mode: 'breathe', breathPhase: phase });
      return;
    }

    this.desiredMode = 'breathe';
    this.clearChimeTimer();
    this.applyBreathPhaseToGraph(this.graph, phase);
  }

  public stopBreathNoise(fadeSec = 0.6): void {
    this.clearReadyChimeTimer();
    // Preserve ongoing silky prayer master fade-out instead of cutting breath tail abruptly on unmount
    if (this.prayerFadeActive) return;
    if (this.graph && !this.graph.disposed) {
      this.fadeBreathChannelsOut(this.graph, fadeSec);
    }
  }

  /**
   * Prayer Entry smooth cosine fade-out (1.55s velvet curve -> ctx.suspend after 1720ms)
   * so ambience lingers softly ~1s inside the prayer screen before gently reaching silence.
   * Guarded so repeated React effect calls never cut off or restart an ongoing fade-out.
   */
  public fadeOutForPrayer(): void {
    this.desiredMode = 'prayer';
    this.desiredBreathPhase = 'countdown';
    if (this.prayerFadeActive) return;
    if (!this.graph || this.graph.disposed || this.graph.ctx.state !== 'running') {
      this.isPlaying = false;
      this.clearChimeTimer();
      this.clearReadyChimeTimer();
      this.clearThemeSwapTimer();
      this.clearSuspendTimer();
      return;
    }
    this.fadeOutAndSuspend(1.55, 1720, { velvetCurve: true, isPrayer: true });
  }

  /**
   * Smooth fade-out for mute/exit/close (default 0.7s -> ctx.suspend after fade completes).
   */
  public stop(fadeOutSec = 0.7): void {
    this.fadeOutAndSuspend(fadeOutSec);
  }
}

export const velvetAudioEngine = new VelvetAudioEngine();
