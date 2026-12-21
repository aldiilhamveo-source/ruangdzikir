/**
 * VelvetAudioEngine — Centralized Lush, Warm, Cinematic Web Audio DSP Engine for Ruang Dzikir
 *
 * Signal Chain:
 *   5x Velvet Synth Pad Voices (sine + 0.32 triangle @ 1.0018x detune, ±5ct LFO + stereo pan LFO)
 *     -> padFilter1 (LP 12dB) -> padFilter2 (LP 12dB) [cascaded 24dB/oct] -> dryBus (0.68) + reverb
 *   Warm Sub-Bass (sine) -> subFilter (LP 140Hz) -> dryBus + subtle reverb
 *   Soft Shimmer Chimes (high pentatonic sine, 0.18s attack / 3.6s decay) -> reverb ONLY
 *   Natural Breath Synthesis (stereo Paul Kellet 7-pole pink noise)
 *     -> dual parallel formant bandpass filters (F1 + F2) -> lowpass (1800Hz) -> dryBus + reverb
 *   Dry (0.78) + Dark Velvety Stereo Convolver Reverb (4.5s IR, decay 2.7, 1-pole LP 0.88/0.12) (0.72)
 *     -> DC Blocker (HP 24Hz)
 *     -> DynamicsCompressor (-14dB, knee 28, ratio 3.5, attack 0.04, release 0.25)
 *     -> Warmth Low-Shelf (130Hz, +4.5dB)
 *     -> Master High-Cut Low-Pass (2700Hz, Q 0.5)
 *     -> MasterGain (1.2s fade-in, 0.65s fade-out) -> destination
 */

import { EmotionId } from '../data/ruangHatiContextEngine';
import {
  cancelAndHoldParam,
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
  /** Average interval (ms) between spontaneous soft ambient chimes (0 = phase cues only) */
  chimeIntervalMinMs: number;
  chimeIntervalMaxMs: number;
  breathPeakGain: number;
}

export const VELVET_THEME_PRESETS: Readonly<Record<VelvetMoodThemeId, VelvetThemePreset>> = {
  // Default Ruang Hati — warm neutral Cmaj9
  default: {
    id: 'default',
    chord: [130.81, 164.81, 196.0, 246.94, 293.66],
    subFreq: 65.41,
    subGain: 0.24,
    padBaseHz: 520,
    padMinHz: 440,
    padMaxHz: 1050,
    chimeNotes: [523.25, 587.33, 659.25, 783.99, 987.77],
    chimeGain: 0.042,
    chimeIntervalMinMs: 12000,
    chimeIntervalMaxMs: 18500,
    breathPeakGain: 0.14,
  },
  // Sedih — comforting deep melancholy Am9 / Fmaj7 feel
  sedih: {
    id: 'sedih',
    chord: [110.0, 130.81, 164.81, 196.0, 246.94],
    subFreq: 55.0,
    subGain: 0.26,
    padBaseHz: 430,
    padMinHz: 380,
    padMaxHz: 820,
    chimeNotes: [440.0, 523.25, 659.25, 783.99],
    chimeGain: 0.028,
    chimeIntervalMinMs: 22000,
    chimeIntervalMaxMs: 32000,
    breathPeakGain: 0.13,
  },
  // Sedang Cemas — grounding warm Dm9 / Suspended feel with fuller sub foundation
  cemas: {
    id: 'cemas',
    chord: [146.83, 174.61, 220.0, 261.63, 329.63],
    subFreq: 73.42,
    subGain: 0.31,
    padBaseHz: 460,
    padMinHz: 390,
    padMaxHz: 940,
    chimeNotes: [440.0, 523.25, 587.33, 659.25, 880.0],
    chimeGain: 0.034,
    chimeIntervalMinMs: 15500,
    chimeIntervalMaxMs: 23000,
    breathPeakGain: 0.135,
  },
  // Biasa Saja / Tenang — serene balanced Cmaj9
  tenang: {
    id: 'tenang',
    chord: [130.81, 164.81, 196.0, 246.94, 293.66],
    subFreq: 65.41,
    subGain: 0.24,
    padBaseHz: 520,
    padMinHz: 440,
    padMaxHz: 1050,
    chimeNotes: [523.25, 587.33, 659.25, 783.99, 987.77],
    chimeGain: 0.04,
    chimeIntervalMinMs: 12500,
    chimeIntervalMaxMs: 19000,
    breathPeakGain: 0.14,
  },
  // Bersyukur / Bahagia — radiant spacious Fmaj9 with slightly brighter shimmer
  bahagia: {
    id: 'bahagia',
    chord: [174.61, 220.0, 261.63, 329.63, 392.0],
    subFreq: 87.31,
    subGain: 0.22,
    padBaseHz: 680,
    padMinHz: 520,
    padMaxHz: 1250,
    chimeNotes: [698.46, 783.99, 880.0, 1046.5, 1174.66, 1318.51],
    chimeGain: 0.048,
    chimeIntervalMinMs: 8500,
    chimeIntervalMaxMs: 13500,
    breathPeakGain: 0.125,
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
  breathGain: GainNode;
  voices: PadVoiceNodes[];
  allOscs: OscillatorNode[];
  allSources: AudioScheduledSourceNode[];
  allNodes: AudioNode[];
  stopping: boolean;
  disposed: boolean;
  cleanupTimer: number | null;
}

export class VelvetAudioEngine {
  private graph: VelvetGraph | null = null;
  private retiringGraphs = new Set<VelvetGraph>();
  private activeChimes = new Set<OscillatorNode>();
  private graphSeq = 0;

  private reverbIrCache: { sampleRate: number; buffer: AudioBuffer } | null = null;
  private pinkNoiseCache: { sampleRate: number; buffer: AudioBuffer } | null = null;

  private desiredTheme: VelvetMoodThemeId = 'default';
  private desiredMode: VelvetMode = 'ambient';
  private desiredBreathPhase: VelvetBreathPhase = 'countdown';
  private desiredGenerationIntensity = 0;
  private isPlaying = false;
  private pendingStartToken = 0;
  private pendingStart = false;
  private chimeTimer: number | null = null;
  private lastChimeNoteIdx = -1;
  private lifecycleBound = false;

  private isHidden(): boolean {
    return typeof document !== 'undefined' && document.visibilityState === 'hidden';
  }

  private bindLifecycleGuards(): void {
    if (this.lifecycleBound || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }
    this.lifecycleBound = true;

    const emergencyStop = () => {
      this.pendingStart = false;
      this.pendingStartToken++;
      this.clearChimeTimer();
      this.isPlaying = false;
      if (this.graph) this.shutdownGraph(this.graph, 0.08);
      Array.from(this.retiringGraphs).forEach((g) => this.shutdownGraph(g, 0.08));
    };

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        emergencyStop();
      }
    });
    window.addEventListener('pagehide', emergencyStop);
    document.addEventListener('freeze', emergencyStop);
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
        // Soft 18ms onset so impulse never sounds like a sharp transient smack
        const onset = i < sampleRate * 0.018 ? i / (sampleRate * 0.018) : 1;
        const env = onset * Math.pow(1 - progress, decayExp);
        const white = Math.random() * 2 - 1;
        lpState = lpState * 0.88 + white * 0.12;
        const sample = lpState * env;
        data[i] = sample;
        const abs = Math.abs(sample);
        if (abs > peak) peak = abs;
      }

      // Normalize safely with comfortable headroom
      const norm = peak > 0.0001 ? 0.52 / peak : 1;
      for (let i = 0; i < length; i++) {
        data[i] *= norm;
      }
    }

    this.reverbIrCache = { sampleRate, buffer };
    return buffer;
  }

  /**
   * Generates a seamless stereo Pink Noise loop using Paul Kellet's 7-pole algorithm
   * with equal-power circular crossfade edges and DC removal (zero seam clicks).
   */
  private getStereoPaulKelletPinkNoise(ctx: AudioContext, durationSec = 5.0): AudioBuffer {
    if (this.pinkNoiseCache && this.pinkNoiseCache.sampleRate === ctx.sampleRate) {
      return this.pinkNoiseCache.buffer;
    }

    const sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const crossfade = Math.min(Math.floor(sampleRate * 0.4), Math.floor(length * 0.15));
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
    // 1. MASTER BUS EMPUK (Anti-Cempreng & Anti-Kliping)
    //    DC Blocker -> Compressor -> LowShelf (130Hz +4.5dB) -> LowPass (2700Hz Q:0.5) -> MasterGain -> destination
    // =========================================================================
    const masterGain = trackNode(ctx.createGain());
    masterGain.gain.setValueAtTime(0, now);
    masterGain.gain.linearRampToValueAtTime(0.86, now + 1.2); // Silky 1.2s fade-in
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
    compressor.threshold.setValueAtTime(-14, now);
    compressor.knee.setValueAtTime(28, now);
    compressor.ratio.setValueAtTime(3.5, now);
    compressor.attack.setValueAtTime(0.04, now);
    compressor.release.setValueAtTime(0.25, now);
    compressor.connect(warmthShelf);

    const dcBlocker = trackNode(ctx.createBiquadFilter());
    dcBlocker.type = 'highpass';
    dcBlocker.frequency.setValueAtTime(24, now);
    dcBlocker.Q.setValueAtTime(0.5, now);
    dcBlocker.connect(compressor);

    // Dry (0.78) + Dark Velvety Stereo Reverb Wet (0.72)
    const dryBus = trackNode(ctx.createGain());
    dryBus.gain.setValueAtTime(0.78, now);
    dryBus.connect(dcBlocker);

    const reverbNode = trackNode(ctx.createConvolver());
    reverbNode.buffer = this.getVelvetReverbIR(ctx);

    const reverbWet = trackNode(ctx.createGain());
    reverbWet.gain.setValueAtTime(0.72, now);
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
    padSumGain.gain.setValueAtTime(0.66, now);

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
    const voiceLevels = [0.19, 0.16, 0.15, 0.13, 0.12];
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
    // 4. NATURAL BREATH SYNTHESIS (Stereo Paul Kellet Pink Noise -> Dual Formant -> LP 1800Hz)
    //    Strictly muted (gain = 0) outside Breathe mode.
    // =========================================================================
    const breathSource = trackSrc(ctx.createBufferSource());
    breathSource.buffer = this.getStereoPaulKelletPinkNoise(ctx, 5.0);
    breathSource.loop = true;

    const breathFormant1 = trackNode(ctx.createBiquadFilter());
    breathFormant1.type = 'bandpass';
    breathFormant1.frequency.setValueAtTime(460, now);
    breathFormant1.Q.setValueAtTime(2.2, now);

    const breathFormant2 = trackNode(ctx.createBiquadFilter());
    breathFormant2.type = 'bandpass';
    breathFormant2.frequency.setValueAtTime(1150, now);
    breathFormant2.Q.setValueAtTime(2.8, now);

    const f1Trim = trackNode(ctx.createGain());
    f1Trim.gain.setValueAtTime(0.72, now);
    const f2Trim = trackNode(ctx.createGain());
    f2Trim.gain.setValueAtTime(0.46, now);

    const breathLowpass = trackNode(ctx.createBiquadFilter());
    breathLowpass.type = 'lowpass';
    breathLowpass.frequency.setValueAtTime(1800, now);
    breathLowpass.Q.setValueAtTime(0.65, now);

    const breathGain = trackNode(ctx.createGain());
    breathGain.gain.setValueAtTime(0, now);

    const breathDrySend = trackNode(ctx.createGain());
    breathDrySend.gain.setValueAtTime(0.54, now);
    const breathWetSend = trackNode(ctx.createGain());
    breathWetSend.gain.setValueAtTime(0.68, now);

    breathSource.connect(breathFormant1);
    breathSource.connect(breathFormant2);
    breathFormant1.connect(f1Trim);
    breathFormant2.connect(f2Trim);
    f1Trim.connect(breathLowpass);
    f2Trim.connect(breathLowpass);
    breathLowpass.connect(breathGain);
    breathGain.connect(breathDrySend);
    breathGain.connect(breathWetSend);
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
      breathGain,
      voices,
      allOscs,
      allSources,
      allNodes,
      stopping: false,
      disposed: false,
      cleanupTimer: null,
    };
  }

  private finalizeGraph(graph: VelvetGraph): void {
    if (graph.disposed) return;
    graph.disposed = true;

    if (graph.cleanupTimer !== null) {
      window.clearTimeout(graph.cleanupTimer);
      graph.cleanupTimer = null;
    }

    graph.allSources.forEach((src) => {
      try {
        src.stop();
      } catch {
        // Already stopped
      }
      try {
        src.disconnect();
      } catch {
        // Already disconnected
      }
    });

    graph.allNodes.forEach((node) => {
      try {
        node.disconnect();
      } catch {
        // Already disconnected
      }
    });

    this.retiringGraphs.delete(graph);
    if (this.graph && this.graph.id === graph.id) {
      this.graph = null;
    }
  }

  private shutdownGraph(graph: VelvetGraph, fadeOutSec = 0.65): void {
    if (graph.disposed) return;
    if (this.graph && this.graph.id === graph.id) {
      this.graph = null;
    }
    this.retiringGraphs.add(graph);
    graph.stopping = true;

    if (graph.cleanupTimer !== null) {
      window.clearTimeout(graph.cleanupTimer);
      graph.cleanupTimer = null;
    }

    const { ctx } = graph;
    if (ctx.state === 'closed') {
      this.finalizeGraph(graph);
      return;
    }

    const now = ctx.currentTime;
    const duration = Math.max(0.05, Math.min(1.8, fadeOutSec));
    const fadeEnd = now + duration;
    const stopAt = fadeEnd + 0.06;

    try {
      cancelAndHoldParam(graph.breathGain.gain, now, 0, 1);
      graph.breathGain.gain.linearRampToValueAtTime(0, Math.min(fadeEnd, now + duration * 0.65));

      cancelAndHoldParam(graph.masterGain.gain, now, 0, 1);
      const cur = Number.isFinite(graph.masterGain.gain.value)
        ? Math.max(0, Math.min(1, graph.masterGain.gain.value))
        : 0.86;
      if (cur > 0.002) {
        graph.masterGain.gain.linearRampToValueAtTime(cur * 0.16, now + duration * 0.72);
      }
      graph.masterGain.gain.linearRampToValueAtTime(0, fadeEnd);
      graph.masterGain.gain.setValueAtTime(0, stopAt);

      graph.allSources.forEach((src) => {
        try {
          src.stop(stopAt);
        } catch {
          // Already scheduled
        }
      });
    } catch {
      try {
        graph.masterGain.gain.setValueAtTime(0, now);
      } catch {
        // Ignore
      }
    }

    graph.cleanupTimer = window.setTimeout(() => {
      this.finalizeGraph(graph);
    }, Math.ceil((duration + 0.18) * 1000));
  }

  private clearChimeTimer(): void {
    if (this.chimeTimer !== null) {
      window.clearTimeout(this.chimeTimer);
      this.chimeTimer = null;
    }
  }

  private scheduleNextAmbientChime(): void {
    this.clearChimeTimer();
    if (!this.isPlaying || !getRuangHatiSoundEnabled() || this.isHidden()) return;
    if (this.desiredMode === 'breathe') return; // Breathe mode uses phase-synced chimes

    const preset = VELVET_THEME_PRESETS[this.desiredTheme];
    const span = preset.chimeIntervalMaxMs - preset.chimeIntervalMinMs;
    const delay = preset.chimeIntervalMinMs + Math.random() * span;

    this.chimeTimer = window.setTimeout(() => {
      this.chimeTimer = null;
      if (!this.isPlaying || !getRuangHatiSoundEnabled() || this.isHidden()) return;
      if (this.desiredMode !== 'breathe') {
        this.playSoftShimmerChime();
      }
      this.scheduleNextAmbientChime();
    }, delay);
  }

  /**
   * Soft Shimmer Chime: high pentatonic sine note, slow 0.18s attack, long 3.6s decay,
   * routed strictly into the dark velvety reverbNode for floating celestial air.
   */
  public playSoftShimmerChime(overrideFreq?: number, gainScale = 1.0): void {
    const graph = this.graph;
    if (!graph || graph.stopping || graph.disposed || graph.ctx.state !== 'running') return;
    if (!getRuangHatiSoundEnabled() || this.isHidden()) return;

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

      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(peak, now + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, endAt - 0.06);
      g.gain.linearRampToValueAtTime(0, endAt);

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

  private applyThemeToGraph(graph: VelvetGraph, timeConstant = 1.2): void {
    if (graph.stopping || graph.disposed) return;
    const preset = VELVET_THEME_PRESETS[this.desiredTheme];
    const now = graph.ctx.currentTime;

    try {
      graph.voices.forEach((voice, idx) => {
        const target = preset.chord[idx];
        voice.sineOsc.frequency.setTargetAtTime(target, now, timeConstant);
        voice.triOsc.frequency.setTargetAtTime(target * 1.0018, now, timeConstant);
      });

      graph.subOsc.frequency.setTargetAtTime(preset.subFreq, now, timeConstant);
      graph.subGain.gain.setTargetAtTime(preset.subGain, now, 0.8);

      if (this.desiredMode === 'ambient' || this.desiredMode === 'prayer' || this.desiredMode === 'complete') {
        const padTarget =
          this.desiredMode === 'prayer'
            ? preset.padMinHz + (preset.padBaseHz - preset.padMinHz) * 0.65
            : this.desiredMode === 'complete'
            ? preset.padBaseHz * 1.12
            : preset.padBaseHz;
        graph.padFilter1.frequency.setTargetAtTime(padTarget, now, 1.0);
        graph.padFilter2.frequency.setTargetAtTime(padTarget * 1.08, now, 1.0);
      }
    } catch {
      // Ignore transient scheduling errors
    }
  }

  private fadeBreathOff(graph: VelvetGraph, rampSec = 0.48): void {
    if (graph.stopping || graph.disposed) return;
    const now = graph.ctx.currentTime;
    try {
      const param = graph.breathGain.gain;
      const cur = Number.isFinite(param.value) ? Math.max(0, Math.min(1, param.value)) : 0;
      param.cancelScheduledValues(now);
      param.setValueAtTime(cur, now);
      if (cur > 0.0002) {
        param.exponentialRampToValueAtTime(0.0001, now + Math.max(0.08, rampSec));
      }
      param.linearRampToValueAtTime(0, now + Math.max(0.12, rampSec + 0.06));
    } catch {
      // Ignore
    }
  }

  private applyBreathPhaseToGraph(graph: VelvetGraph, phase: VelvetBreathPhase): void {
    if (graph.stopping || graph.disposed || this.desiredMode !== 'breathe') return;
    const preset = VELVET_THEME_PRESETS[this.desiredTheme];
    const now = graph.ctx.currentTime;
    const f1Param = graph.breathFormant1.frequency;
    const f2Param = graph.breathFormant2.frequency;
    const bg = graph.breathGain.gain;
    const pf1 = graph.padFilter1.frequency;
    const pf2 = graph.padFilter2.frequency;

    // Safely hold live values with cancelScheduledValues before scheduling any new phase ramp
    const hold = (p: AudioParam, min: number, max: number) => {
      const v = Number.isFinite(p.value) ? Math.max(min, Math.min(max, p.value)) : min;
      p.cancelScheduledValues(now);
      p.setValueAtTime(v, now);
    };

    try {
      if (phase === 'countdown' || phase === 'ready') {
        this.fadeBreathOff(graph, phase === 'ready' ? 0.65 : 0.35);
        hold(pf1, 180, 2400);
        hold(pf2, 180, 2400);
        pf1.setTargetAtTime(preset.padBaseHz, now, 0.8);
        pf2.setTargetAtTime(preset.padBaseHz * 1.08, now, 0.8);
        if (phase === 'ready') {
          this.playSoftShimmerChime(preset.chimeNotes[0], 0.9);
          if (preset.chimeNotes[2]) {
            window.setTimeout(() => {
              if (this.isPlaying && getRuangHatiSoundEnabled()) {
                this.playSoftShimmerChime(preset.chimeNotes[2], 0.72);
              }
            }, 220);
          }
        }
        return;
      }

      if (phase === 'inhale') {
        // Warmly open cascaded 24dB pad filters
        hold(pf1, 180, 2400);
        hold(pf2, 180, 2400);
        pf1.exponentialRampToValueAtTime(preset.padMaxHz, now + 3.8);
        pf2.exponentialRampToValueAtTime(Math.min(2200, preset.padMaxHz * 1.08), now + 3.9);

        // Sweep vocal-tract formants gently UP: 460 -> 640Hz & 1150 -> 1480Hz
        f1Param.cancelScheduledValues(now);
        f1Param.setValueAtTime(460, now);
        f1Param.exponentialRampToValueAtTime(640, now + 3.7);

        f2Param.cancelScheduledValues(now);
        f2Param.setValueAtTime(1150, now);
        f2Param.exponentialRampToValueAtTime(1480, now + 3.7);

        // Velvety inhale breath volume contour
        bg.cancelScheduledValues(now);
        bg.setValueAtTime(0.0001, now);
        bg.linearRampToValueAtTime(preset.breathPeakGain, now + 1.65);
        bg.linearRampToValueAtTime(preset.breathPeakGain * 0.42, now + 3.65);
        bg.linearRampToValueAtTime(0.0001, now + 3.98);

        this.playSoftShimmerChime(preset.chimeNotes[1] ?? preset.chimeNotes[0], 0.85);
      } else if (phase === 'pause') {
        // Gently close breath to 0.0001 over 0.35s while pad floats luminously open
        const curBg = Number.isFinite(bg.value) ? Math.max(0.0001, Math.min(1, bg.value)) : 0.0001;
        bg.cancelScheduledValues(now);
        bg.setValueAtTime(curBg, now);
        bg.exponentialRampToValueAtTime(0.0001, now + 0.35);

        hold(pf1, 180, 2400);
        hold(pf2, 180, 2400);
        pf1.setTargetAtTime(preset.padMaxHz * 0.92, now, 0.7);
        pf2.setTargetAtTime(Math.min(2200, preset.padMaxHz * 1.0), now, 0.7);

        this.playSoftShimmerChime(preset.chimeNotes[Math.min(2, preset.chimeNotes.length - 1)], 0.62);
      } else if (phase === 'exhale') {
        // Softly darken pad filters back down to warm foundation
        hold(pf1, 180, 2400);
        hold(pf2, 180, 2400);
        pf1.exponentialRampToValueAtTime(preset.padMinHz, now + 5.6);
        pf2.exponentialRampToValueAtTime(preset.padMinHz * 1.06, now + 5.6);

        // Sweep vocal-tract formants DOWN like a relieved exhale ("haaaah..."): 520->310Hz & 1120->760Hz
        f1Param.cancelScheduledValues(now);
        f1Param.setValueAtTime(520, now);
        f1Param.exponentialRampToValueAtTime(310, now + 5.4);

        f2Param.cancelScheduledValues(now);
        f2Param.setValueAtTime(1120, now);
        f2Param.exponentialRampToValueAtTime(760, now + 5.4);

        // Soft sighing exhale contour
        bg.cancelScheduledValues(now);
        bg.setValueAtTime(0.0001, now);
        bg.linearRampToValueAtTime(preset.breathPeakGain * 0.88, now + 1.15);
        bg.linearRampToValueAtTime(preset.breathPeakGain * 0.36, now + 4.0);
        bg.exponentialRampToValueAtTime(0.0001, now + 5.85);

        this.playSoftShimmerChime(preset.chimeNotes[0], 0.75);
      }
    } catch {
      // Ignore transient scheduling errors
    }
  }

  private ensureRunning(ctx: AudioContext): void {
    if (this.graph && !this.graph.stopping && !this.graph.disposed) {
      this.applyThemeToGraph(this.graph, 1.2);
      if (this.desiredMode === 'breathe') {
        this.applyBreathPhaseToGraph(this.graph, this.desiredBreathPhase);
      } else {
        this.fadeBreathOff(this.graph, 0.45);
      }
      return;
    }

    if (this.graph) {
      this.shutdownGraph(this.graph, 0.35);
    }

    this.graph = this.buildGraph(ctx);
    this.isPlaying = true;
    this.applyThemeToGraph(this.graph, 0.15);
    if (this.desiredMode === 'breathe') {
      this.applyBreathPhaseToGraph(this.graph, this.desiredBreathPhase);
    }
    this.scheduleNextAmbientChime();
  }

  /**
   * Starts (or smoothly resumes/continues without restarting!) the centralized VelvetAudioEngine.
   * Safe under browser autoplay policies — only builds/starts once AudioContext can resume.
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

    if (!getRuangHatiSoundEnabled() || this.isHidden()) return;

    const ctx = getSharedRuangHatiAudioContext();
    if (!ctx) return;

    if (this.graph && !this.graph.stopping && !this.graph.disposed && ctx.state === 'running') {
      this.isPlaying = true;
      this.ensureRunning(ctx);
      this.scheduleNextAmbientChime();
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
   * Smoothly transitions chord frequencies, sub-bass, and pad filter warmth to the given mood theme.
   * Uses setTargetAtTime(..., 1.2) so mood slides & transitions flow seamlessly with zero restart.
   */
  public setMood(moodOrTheme: EmotionId | VelvetMoodThemeId | null): void {
    const nextTheme: VelvetMoodThemeId =
      moodOrTheme && moodOrTheme in VELVET_THEME_PRESETS
        ? (moodOrTheme as VelvetMoodThemeId)
        : mapEmotionToAudioTheme(moodOrTheme as EmotionId | null);

    if (nextTheme === this.desiredTheme && this.graph && !this.graph.stopping) return;
    this.desiredTheme = nextTheme;

    if (this.graph && !this.graph.stopping && !this.graph.disposed) {
      this.applyThemeToGraph(this.graph, 1.2);
      if (this.desiredMode !== 'breathe') {
        this.scheduleNextAmbientChime();
      }
    }
  }

  public setMode(mode: VelvetMode): void {
    const prev = this.desiredMode;
    this.desiredMode = mode;

    if (mode !== 'breathe') {
      this.desiredBreathPhase = 'countdown';
    }

    if (!this.graph || this.graph.stopping || this.graph.disposed) return;

    if (mode === 'breathe') {
      this.clearChimeTimer();
      this.applyThemeToGraph(this.graph, 1.2);
    } else {
      // Smoothly silence breath noise outside Breathe mode while keeping the lush pad glowing
      this.fadeBreathOff(this.graph, prev === 'breathe' ? 0.6 : 0.3);
      this.applyThemeToGraph(this.graph, 1.2);
      this.scheduleNextAmbientChime();
    }
  }

  public setGenerationIntensity(rawProgress: number): void {
    const clamped = Math.max(0, Math.min(1, rawProgress));
    this.desiredGenerationIntensity = clamped;
    const graph = this.graph;
    if (!graph || graph.stopping || graph.disposed || this.desiredMode !== 'generating') return;

    const preset = VELVET_THEME_PRESETS[this.desiredTheme];
    const now = graph.ctx.currentTime;
    const cutoff = preset.padBaseHz + clamped * (preset.padMaxHz - preset.padBaseHz + 240);

    try {
      graph.padFilter1.frequency.setTargetAtTime(Math.min(2200, cutoff), now, 0.25);
      graph.padFilter2.frequency.setTargetAtTime(Math.min(2400, cutoff * 1.08), now, 0.25);
    } catch {
      // Ignore
    }
  }

  public setBreathPhase(phase: VelvetBreathPhase): void {
    this.desiredBreathPhase = phase;
    if (!getRuangHatiSoundEnabled() || this.isHidden()) return;

    if (!this.graph || this.graph.stopping || this.graph.disposed) {
      this.start({ mode: 'breathe', breathPhase: phase });
      return;
    }

    this.desiredMode = 'breathe';
    this.clearChimeTimer();
    this.applyBreathPhaseToGraph(this.graph, phase);
  }

  public stopBreathNoise(fadeSec = 0.55): void {
    if (this.graph && !this.graph.stopping && !this.graph.disposed) {
      this.fadeBreathOff(this.graph, fadeSec);
    }
  }

  /**
   * Smoothly fades out the entire engine (default 0.65s) and safely disconnects all nodes after silence.
   */
  public stop(fadeOutSec = 0.65): void {
    this.pendingStart = false;
    this.pendingStartToken++;
    this.isPlaying = false;
    this.clearChimeTimer();

    if (this.graph) {
      this.shutdownGraph(this.graph, fadeOutSec);
    }
    if (this.retiringGraphs.size > 0) {
      Array.from(this.retiringGraphs).forEach((g) => {
        this.shutdownGraph(g, Math.min(0.42, fadeOutSec));
      });
    }
  }
}

export const velvetAudioEngine = new VelvetAudioEngine();
