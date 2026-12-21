/**
 * Ruang Hati — Unified Progressive AI Ambient Sound System
 *
 * ONE continuous, smoothly evolving futuristic AI ambient soundscape running on a single
 * persistent Web Audio API graph from Question 1 through Prayer Generation and Guide Reveal:
 *
 * - Stage 1 (q1 — ~35% richness): Clearly audible warm sine sub-bass + floating triangle/sine body + subtle air
 * - Stage 2 (q2 — ~42% richness): Stronger rounded bass presence + warm open fifth/ninth harmonic layer + gentle modulation
 * - Stage 3 (q3 — ~50% richness): Deeper bass resonance + smooth electronic octave/third synth layer + immersive depth
 * - Stage 4 (q4 — ~60% richness): Fuller low-frequency presence + lush layered harmonic veil + anticipatory shimmer hint
 * - Stage 5 (generating — ~72% richness): Natural seamless climax of the SAME soundscape — deeper cinematic bass,
 *   richer warm resonance, smooth low-pass sweep, delicate pure-sine shimmer, spacious atmosphere
 * - Stage 6 (resolve): Warm serene Cmaj9 harmonic resolution, gentle bass warmth descent, velvety 1.65s fade-out
 *
 * Strictly zero sawtooth waves, zero square waves, zero harsh distortion, zero resonant filter peaks,
 * zero sudden impacts, zero restarts between questions, and zero overlapping instances.
 */

import {
  getRuangHatiSoundEnabled,
  getSharedRuangHatiAudioContext,
  suspendRuangHatiAudioContext,
} from './ruangHatiAudio';

export type ProgressiveAudioStage = 'q1' | 'q2' | 'q3' | 'q4' | 'generating';

interface StageAudioPreset {
  masterGain: number;
  subGain: number;
  bodyGain: number;
  lowFilterFreq: number;
  layer2Gain: number;
  layer3Gain: number;
  midFilterFreq: number;
  layer4Gain: number;
  shimmerGain: number;
  airNoiseGain: number;
  pitchLfoDepth: number;
  filterLfoDepth: number;
  stereoWidth: number;
}

/**
 * Calibrated progression across all 5 active stages.
 * Richness grows primarily via layered consonant harmonics, filter warmth, bass depth,
 * and spatial shimmer — never by simply cranking master gain or adding harsh distortion.
 */
const STAGE_PRESETS: Record<ProgressiveAudioStage, StageAudioPreset> = {
  // Stage 1 — First Question (~35% relative richness, clearly audible & warm from frame 1)
  q1: {
    masterGain: 0.42,
    subGain: 0.44,
    bodyGain: 0.36,
    lowFilterFreq: 330,
    layer2Gain: 0.11,
    layer3Gain: 0.0001,
    midFilterFreq: 460,
    layer4Gain: 0.0001,
    shimmerGain: 0.022,
    airNoiseGain: 0.016,
    pitchLfoDepth: 0.42,
    filterLfoDepth: 55,
    stereoWidth: 0.14,
  },
  // Stage 2 — Second Question (~42% relative richness)
  q2: {
    masterGain: 0.46,
    subGain: 0.50,
    bodyGain: 0.41,
    lowFilterFreq: 410,
    layer2Gain: 0.27,
    layer3Gain: 0.055,
    midFilterFreq: 520,
    layer4Gain: 0.0001,
    shimmerGain: 0.04,
    airNoiseGain: 0.02,
    pitchLfoDepth: 0.58,
    filterLfoDepth: 72,
    stereoWidth: 0.18,
  },
  // Stage 3 — Third Question (~50% relative richness)
  q3: {
    masterGain: 0.50,
    subGain: 0.56,
    bodyGain: 0.46,
    lowFilterFreq: 500,
    layer2Gain: 0.35,
    layer3Gain: 0.26,
    midFilterFreq: 620,
    layer4Gain: 0.08,
    shimmerGain: 0.068,
    airNoiseGain: 0.025,
    pitchLfoDepth: 0.72,
    filterLfoDepth: 90,
    stereoWidth: 0.22,
  },
  // Stage 4 — Final Question (~60% relative richness)
  q4: {
    masterGain: 0.55,
    subGain: 0.64,
    bodyGain: 0.52,
    lowFilterFreq: 610,
    layer2Gain: 0.42,
    layer3Gain: 0.36,
    midFilterFreq: 760,
    layer4Gain: 0.22,
    shimmerGain: 0.11,
    airNoiseGain: 0.03,
    pitchLfoDepth: 0.86,
    filterLfoDepth: 110,
    stereoWidth: 0.26,
  },
  // Stage 5 — Prayer Generation Base (~72% relative richness, climbs further via updateGenerationProgress)
  generating: {
    masterGain: 0.62,
    subGain: 0.72,
    bodyGain: 0.58,
    lowFilterFreq: 740,
    layer2Gain: 0.47,
    layer3Gain: 0.44,
    midFilterFreq: 940,
    layer4Gain: 0.34,
    shimmerGain: 0.19,
    airNoiseGain: 0.036,
    pitchLfoDepth: 0.96,
    filterLfoDepth: 130,
    stereoWidth: 0.30,
  },
};

interface ProgressiveAudioGraph {
  id: number;
  ctx: AudioContext;
  /** Dedicated perceptual fade-in / fade-out master envelope (0.0001 -> 1.0), never overwritten by stage transitions */
  envelopeGain: GainNode;
  masterGain: GainNode;
  subGain: GainNode;
  bodyGain: GainNode;
  lowFilter: BiquadFilterNode;
  layer2Gain: GainNode;
  layer3Gain: GainNode;
  midFilter: BiquadFilterNode;
  layer4Gain: GainNode;
  shimmerGain: GainNode;
  airNoiseGain: GainNode;
  pitchLfoSubGain: GainNode;
  pitchLfoBodyGain: GainNode;
  filterLfoGain: GainNode;
  panDepthGain: GainNode | null;
  subOsc: OscillatorNode;
  oscillators: OscillatorNode[];
  bufferSources: AudioBufferSourceNode[];
  nodes: AudioNode[];
  cleanupTimer: number | null;
  stopping: boolean;
}

let activeGraph: ProgressiveAudioGraph | null = null;
let pendingStart = false;
let desiredStage: ProgressiveAudioStage = 'q1';
let graphSeqId = 0;
let resumeOnVisible = false;
let lifecycleListenersBound = false;
let suspendTimerId: number | null = null;

let gentleWarmthCurveCache: Float32Array<ArrayBuffer> | null = null;
let softPinkNoiseCache: AudioBuffer | null = null;

const DEFAULT_FADE_IN_SEC = 2.0;
const DEFAULT_FADE_OUT_SEC = 1.15;

/**
 * Click-free AudioParam hold helper.
 * Uses `cancelAndHoldAtTime` where supported (eliminates WebKit/iOS Safari gain snaps
 * when interrupting an in-progress fade) and safely pins the clamped value as fallback.
 */
function cancelAndPinParam(param: AudioParam, now: number, minVal = 0.0001): void {
  const paramWithHold = param as AudioParam & {
    cancelAndHoldAtTime?: (cancelTime: number) => AudioParam;
  };
  if (typeof paramWithHold.cancelAndHoldAtTime === 'function') {
    try {
      paramWithHold.cancelAndHoldAtTime(now);
      return;
    } catch {
      // Fall through to safe manual pin
    }
  }
  const current = Number.isFinite(param.value)
    ? Math.max(minVal, Math.min(1, param.value))
    : minVal;
  try {
    param.cancelScheduledValues(now);
    param.setValueAtTime(current, now);
  } catch {
    // Ignore transient scheduling errors
  }
}

function scheduleEnvelopeFadeIn(
  graph: ProgressiveAudioGraph,
  fadeInSec = DEFAULT_FADE_IN_SEC
): void {
  const now = graph.ctx.currentTime;
  const duration = Math.max(0.25, fadeInSec);
  const tc = Math.max(0.12, duration * 0.34);

  try {
    cancelAndPinParam(graph.envelopeGain.gain, now);
    graph.envelopeGain.gain.setTargetAtTime(1.0, now, tc);
  } catch {
    // Ignore transient scheduling errors
  }
}

function scheduleEnvelopeFadeOut(
  graph: ProgressiveAudioGraph,
  fadeOutSec = DEFAULT_FADE_OUT_SEC
): void {
  const now = graph.ctx.currentTime;
  const duration = Math.max(0.18, fadeOutSec);
  // Time constant ~duration/5.2 reaches -45dB (inaudible silence) smoothly with zero clicks
  const tc = Math.max(0.035, duration / 5.2);

  try {
    cancelAndPinParam(graph.envelopeGain.gain, now);
    graph.envelopeGain.gain.setTargetAtTime(0.0001, now, tc);
  } catch {
    // Ignore transient scheduling errors
  }
}

/**
 * Rapid, pop-free emergency mute + stop + AudioContext suspend used when the user
 * exits, switches apps, locks the phone, or closes the PWA while inside Ruang Hati.
 * Writes a 24ms fade-to-silence ramp before stopping oscillators and suspending the
 * hardware context so mobile OS audio daemons never freeze a loud tone ("tettt").
 */
function emergencySilenceAndSuspend(allowResumeOnReturn: boolean): void {
  pendingStart = false;
  if (suspendTimerId !== null) {
    window.clearTimeout(suspendTimerId);
    suspendTimerId = null;
  }

  const graph = activeGraph;
  if (graph) {
    resumeOnVisible = allowResumeOnReturn && !graph.stopping && getRuangHatiSoundEnabled();
    graph.stopping = true;
    activeGraph = null;

    if (graph.cleanupTimer !== null) {
      window.clearTimeout(graph.cleanupTimer);
      graph.cleanupTimer = null;
    }

    try {
      const now = graph.ctx.currentTime;
      cancelAndPinParam(graph.envelopeGain.gain, now, 0);
      graph.envelopeGain.gain.linearRampToValueAtTime(0.0001, now + 0.024);
      cancelAndPinParam(graph.masterGain.gain, now, 0);
      graph.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.024);

      const stopAt = now + 0.032;
      graph.oscillators.forEach((osc) => {
        try {
          osc.stop(stopAt);
        } catch {
          // Already stopped
        }
      });
      graph.bufferSources.forEach((src) => {
        try {
          src.stop(stopAt);
        } catch {
          // Already stopped
        }
      });
    } catch {
      // Fallback straight to teardown
    }

    if (!allowResumeOnReturn) {
      // pagehide / beforeunload: suspend immediately so hardware audio halts cleanly
      teardownGraph(graph);
      suspendRuangHatiAudioContext();
      return;
    }

    suspendTimerId = window.setTimeout(() => {
      suspendTimerId = null;
      teardownGraph(graph);
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        suspendRuangHatiAudioContext();
      }
    }, 42);
    return;
  }

  if (!allowResumeOnReturn) {
    resumeOnVisible = false;
    suspendRuangHatiAudioContext();
  } else {
    // Give any brief trailing one-shot SFX a tiny 45ms window, then suspend cleanly
    suspendTimerId = window.setTimeout(() => {
      suspendTimerId = null;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        suspendRuangHatiAudioContext();
      }
    }, 45);
  }
}

function ensureAppLifecycleGuards(): void {
  if (lifecycleListenersBound || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  lifecycleListenersBound = true;

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      emergencySilenceAndSuspend(true);
    } else if (document.visibilityState === 'visible') {
      if (suspendTimerId !== null) {
        window.clearTimeout(suspendTimerId);
        suspendTimerId = null;
      }
      if (resumeOnVisible && getRuangHatiSoundEnabled()) {
        resumeOnVisible = false;
        // Gentle slow fade back in when returning to Ruang Hati
        startProgressiveAmbient(desiredStage, 1.8);
      }
    }
  });

  window.addEventListener('pagehide', () => {
    emergencySilenceAndSuspend(false);
  });

  window.addEventListener('beforeunload', () => {
    emergencySilenceAndSuspend(false);
  });

  // Chromium Page Lifecycle API (mobile background freeze)
  document.addEventListener('freeze', () => {
    emergencySilenceAndSuspend(false);
  });
}

/**
 * Ultra-gentle analog warmth curve (drive = 1.18 -> virtually pure linear at low levels,
 * gently rounds peaks and adds barely-there 2nd/3rd warmth for phone speaker audibility
 * with ZERO audible distortion or fuzz).
 */
function getGentleWarmthCurve(): Float32Array<ArrayBuffer> {
  if (gentleWarmthCurveCache) return gentleWarmthCurveCache;
  const samples = 1024;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  const drive = 1.18;
  const norm = Math.tanh(drive);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = Math.tanh(x * drive) / norm;
  }
  gentleWarmthCurveCache = curve;
  return curve;
}

function getSoftPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (softPinkNoiseCache && softPinkNoiseCache.sampleRate === ctx.sampleRate) {
    return softPinkNoiseCache;
  }
  const length = Math.floor(ctx.sampleRate * 3.2);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.025;
    b1 = 0.985 * b1 + white * 0.028;
    b2 = 0.950 * b2 + white * 0.04;
    data[i] = (b0 + b1 + b2) * 0.55;
  }
  softPinkNoiseCache = buffer;
  return buffer;
}

function teardownGraph(graph: ProgressiveAudioGraph): void {
  if (graph.cleanupTimer !== null) {
    window.clearTimeout(graph.cleanupTimer);
    graph.cleanupTimer = null;
  }

  graph.oscillators.forEach((osc) => {
    try {
      osc.stop();
    } catch {
      // Already stopped
    }
    try {
      osc.disconnect();
    } catch {
      // Ignore
    }
  });

  graph.bufferSources.forEach((src) => {
    try {
      src.stop();
    } catch {
      // Already stopped
    }
    try {
      src.disconnect();
    } catch {
      // Ignore
    }
  });

  graph.nodes.forEach((node) => {
    try {
      node.disconnect();
    } catch {
      // Ignore
    }
  });

  if (activeGraph && activeGraph.id === graph.id) {
    activeGraph = null;
  }
}

function applyPresetSmoothly(
  graph: ProgressiveAudioGraph,
  preset: StageAudioPreset,
  timeConstant = 0.52
): void {
  if (graph.stopping) return;
  const now = graph.ctx.currentTime;

  graph.masterGain.gain.setTargetAtTime(preset.masterGain, now, timeConstant);
  graph.subGain.gain.setTargetAtTime(preset.subGain, now, timeConstant);
  graph.bodyGain.gain.setTargetAtTime(preset.bodyGain, now, timeConstant);
  graph.lowFilter.frequency.setTargetAtTime(preset.lowFilterFreq, now, timeConstant * 1.15);
  graph.layer2Gain.gain.setTargetAtTime(preset.layer2Gain, now, timeConstant * 1.1);
  graph.layer3Gain.gain.setTargetAtTime(preset.layer3Gain, now, timeConstant * 1.15);
  graph.midFilter.frequency.setTargetAtTime(preset.midFilterFreq, now, timeConstant * 1.15);
  graph.layer4Gain.gain.setTargetAtTime(preset.layer4Gain, now, timeConstant * 1.2);
  graph.shimmerGain.gain.setTargetAtTime(preset.shimmerGain, now, timeConstant * 1.2);
  graph.airNoiseGain.gain.setTargetAtTime(preset.airNoiseGain, now, timeConstant);
  graph.pitchLfoSubGain.gain.setTargetAtTime(preset.pitchLfoDepth * 0.55, now, timeConstant);
  graph.pitchLfoBodyGain.gain.setTargetAtTime(preset.pitchLfoDepth, now, timeConstant);
  graph.filterLfoGain.gain.setTargetAtTime(preset.filterLfoDepth, now, timeConstant);
  if (graph.panDepthGain) {
    graph.panDepthGain.gain.setTargetAtTime(preset.stereoWidth, now, timeConstant);
  }
}

function buildAndStartGraph(
  ctx: AudioContext,
  initialStage: ProgressiveAudioStage,
  fadeInSec = DEFAULT_FADE_IN_SEC
): void {
  // If already running cleanly, just transition stage smoothly without restarting
  if (activeGraph && !activeGraph.stopping) {
    applyPresetSmoothly(activeGraph, STAGE_PRESETS[initialStage], 0.5);
    return;
  }

  // If currently fading out and user re-entered/unmuted, gracefully reverse fade-out back to fade-in
  if (activeGraph && activeGraph.stopping) {
    if (activeGraph.cleanupTimer !== null) {
      window.clearTimeout(activeGraph.cleanupTimer);
      activeGraph.cleanupTimer = null;
    }
    activeGraph.stopping = false;
    applyPresetSmoothly(activeGraph, STAGE_PRESETS[initialStage], 0.55);
    scheduleEnvelopeFadeIn(activeGraph, Math.max(0.9, fadeInSec * 0.75));
    return;
  }

  const now = ctx.currentTime + 0.02;
  const id = ++graphSeqId;
  const preset = STAGE_PRESETS[initialStage];
  const oscillators: OscillatorNode[] = [];
  const bufferSources: AudioBufferSourceNode[] = [];
  const nodes: AudioNode[] = [];

  const trackNode = <T extends AudioNode>(node: T): T => {
    nodes.push(node);
    return node;
  };
  const trackOsc = (osc: OscillatorNode): OscillatorNode => {
    oscillators.push(osc);
    return osc;
  };
  const trackBuf = (src: AudioBufferSourceNode): AudioBufferSourceNode => {
    bufferSources.push(src);
    return src;
  };

  // Smooth transparent mastering limiter (prevents any clipping while keeping bass plush & clear)
  const compressor = trackNode(ctx.createDynamicsCompressor());
  compressor.threshold.setValueAtTime(-12, now);
  compressor.knee.setValueAtTime(24, now);
  compressor.ratio.setValueAtTime(2.4, now);
  compressor.attack.setValueAtTime(0.022, now);
  compressor.release.setValueAtTime(0.30, now);
  compressor.connect(ctx.destination);

  // Dedicated perceptual Fade-In / Fade-Out envelope (WebKit-safe exponential swell, zero curve-cancel snaps)
  const envelopeGain = trackNode(ctx.createGain());
  envelopeGain.gain.setValueAtTime(0.0001, now);
  envelopeGain.gain.setTargetAtTime(1.0, now, Math.max(0.14, fadeInSec * 0.34));
  envelopeGain.connect(compressor);

  // Stage-level master bus (glides smoothly across Q1 -> Q2 -> Q3 -> Q4 -> Generating)
  const masterGain = trackNode(ctx.createGain());
  masterGain.gain.setValueAtTime(preset.masterGain, now);
  masterGain.connect(envelopeGain);

  // Gentle stereo spaciousness (graceful mono fallback if unsupported)
  let spatialDest: AudioNode = masterGain;
  let panDepthGain: GainNode | null = null;
  if (typeof ctx.createStereoPanner === 'function') {
    const panner = trackNode(ctx.createStereoPanner());
    panner.pan.setValueAtTime(0, now);
    panner.connect(masterGain);

    const panLfo = trackOsc(ctx.createOscillator());
    panDepthGain = trackNode(ctx.createGain());
    panLfo.type = 'sine';
    panLfo.frequency.setValueAtTime(0.095, now); // ~10.5s gentle spacious drift
    panDepthGain.gain.setValueAtTime(preset.stereoWidth, now);
    panLfo.connect(panDepthGain);
    panDepthGain.connect(panner.pan);
    panLfo.start(now);

    spatialDest = panner;
  }

  // =========================================================================
  // LAYER 1: ROUNDED SINE SUB-BASS + SOFT TRIANGLE/SINE FLOATING WARM BODY
  // (Clean C2 = 65.41Hz & C3 = 130.81Hz — zero muddy overlapping lows)
  // =========================================================================
  const subLowpass = trackNode(ctx.createBiquadFilter());
  subLowpass.type = 'lowpass';
  subLowpass.frequency.setValueAtTime(210, now);
  subLowpass.Q.setValueAtTime(0.55, now);

  const subGain = trackNode(ctx.createGain());
  subGain.gain.setValueAtTime(preset.subGain, now);

  const subOsc = trackOsc(ctx.createOscillator());
  subOsc.type = 'sine';
  subOsc.frequency.setValueAtTime(65.41, now); // C2 deep rounded sub
  subOsc.connect(subLowpass);
  subLowpass.connect(subGain);
  subGain.connect(masterGain); // Mono centered sub-bass for maximum clarity
  subOsc.start(now);

  // Ultra-gentle analog warmth shaper + velvety low-pass (Q = 0.64 -> zero harsh peak)
  const warmShaper = trackNode(ctx.createWaveShaper());
  warmShaper.curve = getGentleWarmthCurve();
  warmShaper.oversample = '2x';

  const lowFilter = trackNode(ctx.createBiquadFilter());
  lowFilter.type = 'lowpass';
  lowFilter.frequency.setValueAtTime(preset.lowFilterFreq, now);
  lowFilter.Q.setValueAtTime(0.64, now);

  const bodyGain = trackNode(ctx.createGain());
  bodyGain.gain.setValueAtTime(preset.bodyGain, now);

  bodyGain.connect(warmShaper);
  warmShaper.connect(lowFilter);
  lowFilter.connect(spatialDest);

  // Soft triangle core (130.81Hz C3) + gently detuned sine twin (131.08Hz -> slow 3.7s floating wave)
  const bodyTri = trackOsc(ctx.createOscillator());
  const bodyTriMix = trackNode(ctx.createGain());
  bodyTri.type = 'triangle';
  bodyTri.frequency.setValueAtTime(130.81, now);
  bodyTriMix.gain.setValueAtTime(0.56, now);
  bodyTri.connect(bodyTriMix);
  bodyTriMix.connect(bodyGain);
  bodyTri.start(now);

  const bodySine = trackOsc(ctx.createOscillator());
  const bodySineMix = trackNode(ctx.createGain());
  bodySine.type = 'sine';
  bodySine.frequency.setValueAtTime(131.08, now);
  bodySineMix.gain.setValueAtTime(0.44, now);
  bodySine.connect(bodySineMix);
  bodySineMix.connect(bodyGain);
  bodySine.start(now);

  // =========================================================================
  // LAYER 2: WARM HARMONIC BED (Open Fifth G3 196Hz + Soft Ninth D4 293.66Hz)
  // Blooms smoothly from Stage 2 onward
  // =========================================================================
  const layer2Filter = trackNode(ctx.createBiquadFilter());
  layer2Filter.type = 'lowpass';
  layer2Filter.frequency.setValueAtTime(640, now);
  layer2Filter.Q.setValueAtTime(0.58, now);

  const layer2Gain = trackNode(ctx.createGain());
  layer2Gain.gain.setValueAtTime(preset.layer2Gain, now);
  layer2Filter.connect(layer2Gain);
  layer2Gain.connect(spatialDest);

  const fifthOsc = trackOsc(ctx.createOscillator());
  const fifthMix = trackNode(ctx.createGain());
  fifthOsc.type = 'sine';
  fifthOsc.frequency.setValueAtTime(196.0, now); // G3
  fifthMix.gain.setValueAtTime(0.62, now);
  fifthOsc.connect(fifthMix);
  fifthMix.connect(layer2Filter);
  fifthOsc.start(now);

  const ninthOsc = trackOsc(ctx.createOscillator());
  const ninthMix = trackNode(ctx.createGain());
  ninthOsc.type = 'triangle';
  ninthOsc.frequency.setValueAtTime(293.66, now); // D4
  ninthMix.gain.setValueAtTime(0.32, now);
  ninthOsc.connect(ninthMix);
  ninthMix.connect(layer2Filter);
  ninthOsc.start(now);

  // =========================================================================
  // LAYER 3: IMMERSIVE ELECTRONIC RESONANCE (C4 261.63Hz + Detuned Twin + E4 329.63Hz)
  // Blooms smoothly from Stage 3 onward
  // =========================================================================
  const midFilter = trackNode(ctx.createBiquadFilter());
  midFilter.type = 'lowpass';
  midFilter.frequency.setValueAtTime(preset.midFilterFreq, now);
  midFilter.Q.setValueAtTime(0.62, now);

  const layer3Gain = trackNode(ctx.createGain());
  layer3Gain.gain.setValueAtTime(preset.layer3Gain, now);
  midFilter.connect(layer3Gain);
  layer3Gain.connect(spatialDest);

  const octOscA = trackOsc(ctx.createOscillator());
  const octMixA = trackNode(ctx.createGain());
  octOscA.type = 'triangle';
  octOscA.frequency.setValueAtTime(261.63, now); // C4
  octMixA.gain.setValueAtTime(0.42, now);
  octOscA.connect(octMixA);
  octMixA.connect(midFilter);
  octOscA.start(now);

  const octOscB = trackOsc(ctx.createOscillator());
  const octMixB = trackNode(ctx.createGain());
  octOscB.type = 'sine';
  octOscB.frequency.setValueAtTime(262.02, now); // Gentle floating twin
  octMixB.gain.setValueAtTime(0.32, now);
  octOscB.connect(octMixB);
  octMixB.connect(midFilter);
  octOscB.start(now);

  const thirdOsc = trackOsc(ctx.createOscillator());
  const thirdMix = trackNode(ctx.createGain());
  thirdOsc.type = 'sine';
  thirdOsc.frequency.setValueAtTime(329.63, now); // E4 warm major third
  thirdMix.gain.setValueAtTime(0.28, now);
  thirdOsc.connect(thirdMix);
  thirdMix.connect(midFilter);
  thirdOsc.start(now);

  // =========================================================================
  // LAYER 4: SPACIOUS ANTICIPATION & CINEMATIC HALO (G4 392Hz + B4 493.88Hz)
  // Blooms smoothly in Stage 4 & reaches richest depth in Stage 5
  // =========================================================================
  const haloFilter = trackNode(ctx.createBiquadFilter());
  haloFilter.type = 'lowpass';
  haloFilter.frequency.setValueAtTime(1080, now);
  haloFilter.Q.setValueAtTime(0.55, now);

  const layer4Gain = trackNode(ctx.createGain());
  layer4Gain.gain.setValueAtTime(preset.layer4Gain, now);
  haloFilter.connect(layer4Gain);
  layer4Gain.connect(spatialDest);

  [
    { freq: 392.0, weight: 0.56 }, // G4
    { freq: 493.88, weight: 0.34 }, // B4 luminous major-7th halo
  ].forEach(({ freq, weight }) => {
    const osc = trackOsc(ctx.createOscillator());
    const g = trackNode(ctx.createGain());
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(weight, now);
    osc.connect(g);
    g.connect(haloFilter);
    osc.start(now);
  });

  // =========================================================================
  // LAYER 5: DELICATE FUTURISTIC SHIMMER (Pure Sine D5 587.33Hz + G5 783.99Hz)
  // + Whisper-soft pink airy atmosphere (zero metallic harshness)
  // =========================================================================
  const shimmerFilter = trackNode(ctx.createBiquadFilter());
  shimmerFilter.type = 'lowpass';
  shimmerFilter.frequency.setValueAtTime(1420, now);
  shimmerFilter.Q.setValueAtTime(0.52, now);

  const shimmerGain = trackNode(ctx.createGain());
  shimmerGain.gain.setValueAtTime(preset.shimmerGain, now);
  shimmerFilter.connect(shimmerGain);
  shimmerGain.connect(spatialDest);

  [
    { freq: 587.33, weight: 0.55 }, // D5
    { freq: 783.99, weight: 0.35 }, // G5
  ].forEach(({ freq, weight }) => {
    const osc = trackOsc(ctx.createOscillator());
    const g = trackNode(ctx.createGain());
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(weight, now);
    osc.connect(g);
    g.connect(shimmerFilter);
    osc.start(now);
  });

  // Soft airy pink noise mist
  const noise = trackBuf(ctx.createBufferSource());
  noise.buffer = getSoftPinkNoiseBuffer(ctx);
  noise.loop = true;
  const noiseBand = trackNode(ctx.createBiquadFilter());
  noiseBand.type = 'bandpass';
  noiseBand.frequency.setValueAtTime(600, now);
  noiseBand.Q.setValueAtTime(0.65, now);
  const airNoiseGain = trackNode(ctx.createGain());
  airNoiseGain.gain.setValueAtTime(preset.airNoiseGain, now);
  noise.connect(noiseBand);
  noiseBand.connect(airNoiseGain);
  airNoiseGain.connect(spatialDest);
  noise.start(now);

  // =========================================================================
  // ASYNCHRONOUS ORGANIC MODULATION LFOs (Continuous living float, zero loops)
  // =========================================================================
  const pitchLfo = trackOsc(ctx.createOscillator());
  const pitchLfoSubGain = trackNode(ctx.createGain());
  const pitchLfoBodyGain = trackNode(ctx.createGain());
  pitchLfo.type = 'sine';
  pitchLfo.frequency.setValueAtTime(0.12, now); // ~8.3s silky float
  pitchLfoSubGain.gain.setValueAtTime(preset.pitchLfoDepth * 0.55, now);
  pitchLfoBodyGain.gain.setValueAtTime(preset.pitchLfoDepth, now);
  pitchLfo.connect(pitchLfoSubGain);
  pitchLfo.connect(pitchLfoBodyGain);
  pitchLfoSubGain.connect(subOsc.frequency);
  pitchLfoBodyGain.connect(bodyTri.frequency);
  pitchLfo.start(now);

  const filterLfo = trackOsc(ctx.createOscillator());
  const filterLfoGain = trackNode(ctx.createGain());
  filterLfo.type = 'sine';
  filterLfo.frequency.setValueAtTime(0.16, now); // ~6.25s warm lowpass wave
  filterLfoGain.gain.setValueAtTime(preset.filterLfoDepth, now);
  filterLfo.connect(filterLfoGain);
  filterLfoGain.connect(lowFilter.frequency);
  filterLfo.start(now);

  const shimmerLfo = trackOsc(ctx.createOscillator());
  const shimmerLfoGain = trackNode(ctx.createGain());
  shimmerLfo.type = 'sine';
  shimmerLfo.frequency.setValueAtTime(0.21, now); // ~4.8s gentle atmospheric shimmer swell
  shimmerLfoGain.gain.setValueAtTime(0.014, now);
  shimmerLfo.connect(shimmerLfoGain);
  shimmerLfoGain.connect(shimmerGain.gain);
  shimmerLfo.start(now);

  activeGraph = {
    id,
    ctx,
    envelopeGain,
    masterGain,
    subGain,
    bodyGain,
    lowFilter,
    layer2Gain,
    layer3Gain,
    midFilter,
    layer4Gain,
    shimmerGain,
    airNoiseGain,
    pitchLfoSubGain,
    pitchLfoBodyGain,
    filterLfoGain,
    panDepthGain,
    subOsc,
    oscillators,
    bufferSources,
    nodes,
    cleanupTimer: null,
    stopping: false,
  };
}

/**
 * Starts (or seamlessly continues) the single persistent Progressive AI Ambient Soundscape
 * with a silky perceptual fade-in. Safe to call repeatedly — never duplicates or restarts.
 */
export function startProgressiveAmbient(
  stage: ProgressiveAudioStage = 'q1',
  fadeInSec = DEFAULT_FADE_IN_SEC
): void {
  ensureAppLifecycleGuards();
  desiredStage = stage;
  if (!getRuangHatiSoundEnabled()) return;
  if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;

  if (activeGraph && !activeGraph.stopping) {
    applyPresetSmoothly(activeGraph, STAGE_PRESETS[stage], 0.52);
    return;
  }

  // Smoothly reverse an in-progress fade-out if user re-enters or unmutes
  if (activeGraph && activeGraph.stopping) {
    if (activeGraph.cleanupTimer !== null) {
      window.clearTimeout(activeGraph.cleanupTimer);
      activeGraph.cleanupTimer = null;
    }
    activeGraph.stopping = false;
    applyPresetSmoothly(activeGraph, STAGE_PRESETS[stage], 0.52);
    scheduleEnvelopeFadeIn(activeGraph, Math.max(0.85, fadeInSec * 0.75));
    return;
  }

  try {
    const ctx = getSharedRuangHatiAudioContext();
    if (!ctx) return;

    pendingStart = true;

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (
            pendingStart &&
            getRuangHatiSoundEnabled() &&
            (typeof document === 'undefined' || document.visibilityState !== 'hidden')
          ) {
            pendingStart = false;
            buildAndStartGraph(ctx, desiredStage, fadeInSec);
          }
        })
        .catch(() => {
          // Will unlock smoothly on first pointer interaction
        });
      return;
    }

    pendingStart = false;
    buildAndStartGraph(ctx, desiredStage, fadeInSec);
  } catch {
    // Graceful silent fallback
  }
}

/**
 * Smoothly transitions harmonic layers, bass depth, low-pass warmth, and spatial depth
 * to the target stage WITHOUT restarting or recreating the audio graph.
 */
export function setProgressiveAudioStage(stage: ProgressiveAudioStage): void {
  desiredStage = stage;
  if (!getRuangHatiSoundEnabled()) return;

  if (!activeGraph || activeGraph.stopping) {
    startProgressiveAmbient(stage);
    return;
  }

  try {
    // Slightly gentler glide when entering generation climax, crisp-smooth between questions
    const timeConstant = stage === 'generating' ? 0.68 : 0.48;
    applyPresetSmoothly(activeGraph, STAGE_PRESETS[stage], timeConstant);
  } catch {
    // Ignore transient scheduling errors
  }
}

/**
 * Smoothly develops Stage 5 (Prayer Generation) across progress 0.0 -> 1.0,
 * expanding bass depth, harmonic richness, filter warmth, and delicate shimmer
 * as a natural climax of the established ambient soundscape.
 */
export function updateGenerationSound(rawProgress: number): void {
  const graph = activeGraph;
  if (!graph || graph.stopping) return;

  try {
    const p = Math.max(0, Math.min(1, rawProgress));
    const base = STAGE_PRESETS.generating;
    const now = graph.ctx.currentTime;
    const tc = 0.24;

    // Smoothly evolve toward full cinematic peak (~72% target richness, zero harshness)
    graph.masterGain.gain.setTargetAtTime(base.masterGain + p * 0.07, now, tc);
    graph.subGain.gain.setTargetAtTime(base.subGain + p * 0.08, now, tc);
    graph.bodyGain.gain.setTargetAtTime(base.bodyGain + p * 0.06, now, tc);
    graph.lowFilter.frequency.setTargetAtTime(base.lowFilterFreq + p * 180, now, tc);
    graph.layer2Gain.gain.setTargetAtTime(base.layer2Gain + p * 0.05, now, tc);
    graph.layer3Gain.gain.setTargetAtTime(base.layer3Gain + p * 0.07, now, tc);
    graph.midFilter.frequency.setTargetAtTime(base.midFilterFreq + p * 220, now, tc);
    graph.layer4Gain.gain.setTargetAtTime(base.layer4Gain + p * 0.10, now, tc);
    graph.shimmerGain.gain.setTargetAtTime(base.shimmerGain + p * 0.13, now, tc);
    graph.airNoiseGain.gain.setTargetAtTime(base.airNoiseGain + p * 0.012, now, tc);
  } catch {
    // Ignore transient scheduling issues
  }
}

/**
 * Stage 6 — Personalized Guide Reveal:
 * Gently resolves the synthesizer harmonics into a warm serene Cmaj9 release,
 * lets the bass warmth descend smoothly, and fades out cleanly over ~1.65s.
 */
export function resolveProgressiveAmbient(): void {
  pendingStart = false;
  resumeOnVisible = false;
  const graph = activeGraph;
  if (!graph || graph.stopping) return;

  graph.stopping = true;
  const { ctx } = graph;
  const now = ctx.currentTime;
  const resolveDuration = 1.65;

  try {
    // 1. Gently lower bass presence and descend filter warmth smoothly
    graph.lowFilter.frequency.cancelScheduledValues(now);
    graph.lowFilter.frequency.setTargetAtTime(160, now, 0.42);

    graph.midFilter.frequency.cancelScheduledValues(now);
    graph.midFilter.frequency.setTargetAtTime(220, now, 0.38);

    // Subtle dignified sub-bass settle (tiny smooth downward relax as volume fades)
    graph.subOsc.frequency.cancelScheduledValues(now);
    graph.subOsc.frequency.setValueAtTime(65.41, now);
    graph.subOsc.frequency.exponentialRampToValueAtTime(58.27, now + resolveDuration);

    // 2. Warm serene Cmaj9 tonal release halo (pure sine voices, slow soft attack, long tail)
    const releaseBus = ctx.createGain();
    releaseBus.gain.setValueAtTime(0.0001, now);
    releaseBus.gain.linearRampToValueAtTime(0.18, now + 0.28);
    releaseBus.gain.exponentialRampToValueAtTime(0.0001, now + resolveDuration);
    releaseBus.connect(ctx.destination);
    graph.nodes.push(releaseBus);

    const resolveChord = [
      { freq: 261.63, delay: 0.0, weight: 0.34 }, // C4
      { freq: 329.63, delay: 0.045, weight: 0.28 }, // E4
      { freq: 392.0, delay: 0.09, weight: 0.24 }, // G4
      { freq: 587.33, delay: 0.14, weight: 0.16 }, // D5
      { freq: 1046.5, delay: 0.18, weight: 0.075 }, // C6 delicate high shimmer
    ];

    resolveChord.forEach(({ freq, delay, weight }) => {
      const startAt = now + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);
      g.gain.setValueAtTime(0.0001, startAt);
      g.gain.linearRampToValueAtTime(weight, startAt + 0.26);
      g.gain.exponentialRampToValueAtTime(0.0001, now + resolveDuration);
      osc.connect(g);
      g.connect(releaseBus);
      osc.start(startAt);
      osc.stop(now + resolveDuration + 0.06);
      graph.oscillators.push(osc);
      graph.nodes.push(g);
    });

    // 3. Smooth perceptual fade-out of the continuous ambient bed to silence (zero sudden drop)
    scheduleEnvelopeFadeOut(graph, resolveDuration);

    graph.cleanupTimer = window.setTimeout(() => {
      teardownGraph(graph);
    }, Math.ceil((resolveDuration + 0.16) * 1000));
  } catch {
    teardownGraph(graph);
  }
}

/**
 * Smoothly fades out and stops the progressive ambient soundscape (for mute / exit / skip).
 * Uses a perceptual fade-out curve + gentle low-pass warmth roll-off so it melts cleanly to silence.
 */
export function stopProgressiveAmbient(fadeOutSec = DEFAULT_FADE_OUT_SEC): void {
  pendingStart = false;
  resumeOnVisible = false;
  const graph = activeGraph;
  if (!graph || graph.stopping) return;

  graph.stopping = true;
  const { ctx } = graph;
  const now = ctx.currentTime;
  const duration = Math.max(0.25, fadeOutSec);

  try {
    // Gently soften filter brightness as volume melts away for a warm, organic fade-out
    graph.lowFilter.frequency.setTargetAtTime(175, now, duration * 0.42);
    graph.midFilter.frequency.setTargetAtTime(240, now, duration * 0.38);

    scheduleEnvelopeFadeOut(graph, duration);

    graph.cleanupTimer = window.setTimeout(() => {
      teardownGraph(graph);
    }, Math.ceil((duration + 0.14) * 1000));
  } catch {
    teardownGraph(graph);
  }
}

/**
 * Immediately fades & releases all audio nodes & timers on component unmount.
 */
export function disposeProcessingAudio(): void {
  pendingStart = false;
  resumeOnVisible = false;
  if (!activeGraph) return;
  emergencySilenceAndSuspend(false);
}

// Clean semantic aliases wired onto the unified progressive engine
export function startMoodAmbient(): void {
  startProgressiveAmbient(desiredStage === 'generating' ? 'q1' : desiredStage);
}

export function stopMoodAmbient(fadeOutSec = 0.55): void {
  stopProgressiveAmbient(fadeOutSec);
}

export function startPrayerGenerationSound(): void {
  setProgressiveAudioStage('generating');
}

export function stopPrayerGenerationSound(mode: 'resolve' | 'abort' = 'resolve'): void {
  if (mode === 'resolve') {
    resolveProgressiveAmbient();
  } else {
    stopProgressiveAmbient(0.2);
  }
}
