/**
 * Ruang Hati — Unified Progressive AI Ambient Sound System (Audited DSP & Lifecycle Engine)
 *
 * ONE continuous, smoothly evolving futuristic AI ambient soundscape running on a single
 * shared AudioContext from Question 1 through Prayer Generation and Guide Reveal:
 *
 * - Stage 1 (q1): Warm sine sub-bass + floating triangle/sine body + subtle air
 * - Stage 2 (q2): Stronger rounded bass presence + warm open fifth/ninth harmonic layer
 * - Stage 3 (q3): Deeper bass resonance + smooth electronic octave/third synth layer
 * - Stage 4 (q4): Fuller low-frequency presence + lush layered harmonic veil + shimmer hint
 * - Stage 5 (generating): Natural seamless climax — deeper cinematic bass, warm resonance,
 *   smooth low-pass sweep, delicate pure-sine shimmer, spacious atmosphere
 * - Stage 6 (resolve): Warm serene Cmaj9 harmonic resolution + smooth fade to bit-exact silence
 *
 * Signal-Integrity & Zero-Glitch Engineering:
 * 1. Calibrated headroom gain staging + 28Hz DC/sub-sonic blocker + transparent safety limiter
 *    (zero internal bus clipping, zero oversampled WaveShaper zippering, zero phase-locked spikes).
 * 2. Post-limiter master `envelopeGain` (placed AFTER the DynamicsCompressorNode so fading to
 *    exact 0.0 guarantees bit-exact silence before stopping oscillators or disconnecting nodes).
 * 3. Sample-accurate Web Audio controlled shutdown: ramp master + LFOs + layers smoothly to exact
 *    0.0 (250–500ms default 380ms), schedule `osc.stop(fadeEnd + 0.04)` on the audio thread, and
 *    disconnect nodes ONLY after every source has stopped in complete silence.
 * 4. Seamless equal-power crossfaded pink-noise buffer (zero 3.2s loop-seam clicks).
 * 5. Retiring graph registry + strict singleton active graph (prevents duplicates on rapid
 *    open/close and prevents React unmount from ever cutting audible audio abruptly).
 */

import {
  cancelAndHoldParam,
  fadeOutRuangHatiSfx,
  getRuangHatiSoundEnabled,
  getSharedRuangHatiAudioContext,
  getSoftPinkNoiseBuffer,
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
  shimmerLfoDepth: number;
  airNoiseGain: number;
  pitchLfoDepth: number;
  filterLfoDepth: number;
  stereoWidth: number;
}

/**
 * Calibrated headroom progression preserving the exact warm, smooth, deep, futuristic
 * balance of every stage while keeping worst-case summed bus peaks strictly below 0 dBFS.
 */
const STAGE_PRESETS: Record<ProgressiveAudioStage, StageAudioPreset> = {
  // Stage 1 — First Question (~35% richness, warm & clearly audible from frame 1)
  q1: {
    masterGain: 0.42,
    subGain: 0.34,
    bodyGain: 0.28,
    lowFilterFreq: 330,
    layer2Gain: 0.09,
    layer3Gain: 0,
    midFilterFreq: 460,
    layer4Gain: 0,
    shimmerGain: 0.018,
    shimmerLfoDepth: 0.004,
    airNoiseGain: 0.014,
    pitchLfoDepth: 0.38,
    filterLfoDepth: 42,
    stereoWidth: 0.14,
  },
  // Stage 2 — Second Question (~42% richness)
  q2: {
    masterGain: 0.45,
    subGain: 0.38,
    bodyGain: 0.31,
    lowFilterFreq: 410,
    layer2Gain: 0.21,
    layer3Gain: 0.045,
    midFilterFreq: 520,
    layer4Gain: 0,
    shimmerGain: 0.032,
    shimmerLfoDepth: 0.007,
    airNoiseGain: 0.017,
    pitchLfoDepth: 0.52,
    filterLfoDepth: 56,
    stereoWidth: 0.18,
  },
  // Stage 3 — Third Question (~50% richness)
  q3: {
    masterGain: 0.48,
    subGain: 0.42,
    bodyGain: 0.34,
    lowFilterFreq: 500,
    layer2Gain: 0.26,
    layer3Gain: 0.19,
    midFilterFreq: 620,
    layer4Gain: 0.06,
    shimmerGain: 0.052,
    shimmerLfoDepth: 0.011,
    airNoiseGain: 0.02,
    pitchLfoDepth: 0.64,
    filterLfoDepth: 70,
    stereoWidth: 0.22,
  },
  // Stage 4 — Final Question (~60% richness)
  q4: {
    masterGain: 0.51,
    subGain: 0.46,
    bodyGain: 0.38,
    lowFilterFreq: 610,
    layer2Gain: 0.31,
    layer3Gain: 0.26,
    midFilterFreq: 760,
    layer4Gain: 0.16,
    shimmerGain: 0.082,
    shimmerLfoDepth: 0.014,
    airNoiseGain: 0.024,
    pitchLfoDepth: 0.76,
    filterLfoDepth: 86,
    stereoWidth: 0.26,
  },
  // Stage 5 — Prayer Generation Base (~72% richness, climbs cleanly via updateGenerationSound)
  generating: {
    masterGain: 0.55,
    subGain: 0.50,
    bodyGain: 0.41,
    lowFilterFreq: 740,
    layer2Gain: 0.34,
    layer3Gain: 0.30,
    midFilterFreq: 940,
    layer4Gain: 0.24,
    shimmerGain: 0.135,
    shimmerLfoDepth: 0.018,
    airNoiseGain: 0.028,
    pitchLfoDepth: 0.84,
    filterLfoDepth: 102,
    stereoWidth: 0.30,
  },
};

interface ProgressiveAudioGraph {
  id: number;
  ctx: AudioContext;
  /**
   * Post-limiter final output envelope (0.0 -> 1.0 -> 0.0).
   * Sits AFTER DynamicsCompressorNode so ramping to exact 0.0 guarantees bit-exact zero
   * output to hardware speakers before any oscillator stops or node disconnects.
   */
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
  shimmerLfoGain: GainNode;
  airNoiseGain: GainNode;
  pitchLfoSubGain: GainNode;
  pitchLfoBodyGain: GainNode;
  filterLfoGain: GainNode;
  panDepthGain: GainNode | null;
  subOsc: OscillatorNode;
  /** Optional Cmaj9 resolve bus (routed through post-limiter finalShutdownGain so exits always silence it) */
  resolveMasterGain: GainNode | null;
  /** Dedicated emergency/shutdown gate for the entire graph including resolve chord */
  finalOutputGain: GainNode;
  oscillators: OscillatorNode[];
  bufferSources: AudioBufferSourceNode[];
  nodes: AudioNode[];
  cleanupTimer: number | null;
  stopping: boolean;
  resolving: boolean;
  disposed: boolean;
}

let activeGraph: ProgressiveAudioGraph | null = null;
const retiringGraphs = new Set<ProgressiveAudioGraph>();

let pendingStart = false;
let pendingStartToken = 0;
let desiredStage: ProgressiveAudioStage = 'q1';
let graphSeqId = 0;
let resumeOnVisible = false;
let lifecycleListenersBound = false;
let suspendTimerId: number | null = null;

const DEFAULT_FADE_IN_SEC = 1.9;
const DEFAULT_SHUTDOWN_FADE_SEC = 0.38; // Clean, smooth 380ms controlled shutdown (within 250–500ms)

function isDocumentHidden(): boolean {
  return typeof document !== 'undefined' && document.visibilityState === 'hidden';
}

/**
 * Safely disconnects and releases an already-silent graph.
 * NEVER called while audio is still audible — always invoked AFTER hardware stopTime passes.
 */
function finalizeSilentGraph(graph: ProgressiveAudioGraph): void {
  if (graph.disposed) return;
  graph.disposed = true;

  if (graph.cleanupTimer !== null) {
    window.clearTimeout(graph.cleanupTimer);
    graph.cleanupTimer = null;
  }

  graph.oscillators.forEach((osc) => {
    try {
      osc.stop();
    } catch {
      // Already stopped at scheduled stopTime
    }
    try {
      osc.disconnect();
    } catch {
      // Already disconnected
    }
  });

  graph.bufferSources.forEach((src) => {
    try {
      src.stop();
    } catch {
      // Already stopped at scheduled stopTime
    }
    try {
      src.disconnect();
    } catch {
      // Already disconnected
    }
  });

  graph.nodes.forEach((node) => {
    try {
      node.disconnect();
    } catch {
      // Already disconnected
    }
  });

  retiringGraphs.delete(graph);
  if (activeGraph && activeGraph.id === graph.id) {
    activeGraph = null;
  }
}

/**
 * 6-Step Controlled Audio Shutdown:
 * 1. Cancel obsolete automation cleanly with cancelAndHoldParam.
 * 2. Smoothly ramp master output & all active layers/LFOs down to exact 0.0 (250–500ms).
 * 3. Hold digital zero for 35ms to flush hardware & compressor buffers completely.
 * 4. Schedule sample-accurate hardware `stop(stopTime)` on all oscillators & buffer sources.
 * 5. Disconnect and free nodes ONLY after `stopTime` has elapsed in complete silence.
 */
function performControlledGraphShutdown(
  graph: ProgressiveAudioGraph,
  fadeOutSec = DEFAULT_SHUTDOWN_FADE_SEC,
  onFinished?: () => void
): void {
  if (graph.disposed) {
    onFinished?.();
    return;
  }

  // Detach from active slot immediately so rapid reopen spawns a fresh clean graph without conflict
  if (activeGraph && activeGraph.id === graph.id) {
    activeGraph = null;
  }
  retiringGraphs.add(graph);
  graph.stopping = true;

  if (graph.cleanupTimer !== null) {
    window.clearTimeout(graph.cleanupTimer);
    graph.cleanupTimer = null;
  }

  const { ctx } = graph;
  if (ctx.state === 'closed') {
    finalizeSilentGraph(graph);
    onFinished?.();
    return;
  }

  const now = ctx.currentTime;
  const duration = Math.max(0.04, Math.min(1.6, fadeOutSec));
  const softKneeAt = now + duration * 0.72;
  const fadeEnd = now + duration;
  const stopAt = fadeEnd + 0.04; // 40ms pure digital silence cushion before oscillator stop

  try {
    // 1. Gently calm all modulation LFOs to 0 so filters/pitch never drift or swing sub-audio
    const lfoParams: AudioParam[] = [
      graph.filterLfoGain.gain,
      graph.pitchLfoSubGain.gain,
      graph.pitchLfoBodyGain.gain,
      graph.shimmerLfoGain.gain,
    ];
    if (graph.panDepthGain) {
      lfoParams.push(graph.panDepthGain.gain);
    }
    lfoParams.forEach((param) => {
      cancelAndHoldParam(param, now, 0, 200);
      param.linearRampToValueAtTime(0, now + duration * 0.65);
    });

    // 2. Gently warm-roll filters downward (kept safely above 180Hz so Biquad stays 100% stable)
    cancelAndHoldParam(graph.lowFilter.frequency, now, 180, 4000);
    graph.lowFilter.frequency.linearRampToValueAtTime(200, fadeEnd);
    cancelAndHoldParam(graph.midFilter.frequency, now, 220, 4000);
    graph.midFilter.frequency.linearRampToValueAtTime(240, fadeEnd);

    // 3. Gradually reduce all active sound layers smoothly alongside master fade
    [
      graph.subGain.gain,
      graph.bodyGain.gain,
      graph.layer2Gain.gain,
      graph.layer3Gain.gain,
      graph.layer4Gain.gain,
      graph.shimmerGain.gain,
      graph.airNoiseGain.gain,
    ].forEach((layerGain) => {
      cancelAndHoldParam(layerGain, now, 0, 1);
      layerGain.linearRampToValueAtTime(0, fadeEnd);
    });

    // 4. Two-segment smooth perceptual fade to EXACT 0.0 on post-limiter output gate
    cancelAndHoldParam(graph.finalOutputGain.gain, now, 0, 1);
    const currentOut = Number.isFinite(graph.finalOutputGain.gain.value)
      ? Math.max(0, Math.min(1, graph.finalOutputGain.gain.value))
      : 1;
    if (currentOut > 0.002) {
      graph.finalOutputGain.gain.linearRampToValueAtTime(currentOut * 0.14, softKneeAt);
      graph.finalOutputGain.gain.linearRampToValueAtTime(0, fadeEnd);
    } else {
      graph.finalOutputGain.gain.linearRampToValueAtTime(0, fadeEnd);
    }
    graph.finalOutputGain.gain.setValueAtTime(0, stopAt);

    // Also fade envelopeGain cleanly to 0
    cancelAndHoldParam(graph.envelopeGain.gain, now, 0, 1);
    graph.envelopeGain.gain.linearRampToValueAtTime(0, fadeEnd);
    graph.envelopeGain.gain.setValueAtTime(0, stopAt);

    // Fade any active resolve chord smoothly if exiting mid-resolve
    if (graph.resolveMasterGain) {
      cancelAndHoldParam(graph.resolveMasterGain.gain, now, 0, 1);
      graph.resolveMasterGain.gain.linearRampToValueAtTime(0, fadeEnd);
      graph.resolveMasterGain.gain.setValueAtTime(0, stopAt);
    }

    // 5. Sample-accurate hardware stop AFTER complete silence
    graph.oscillators.forEach((osc) => {
      try {
        osc.stop(stopAt);
      } catch {
        // Already stopped or has an earlier stop scheduled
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
    // Fallback safety clamp if AudioContext is transitioning state
    try {
      graph.finalOutputGain.gain.setValueAtTime(0, now);
    } catch {
      // Ignore
    }
  }

  // 6. Disconnect nodes ONLY after stopAt has cleanly elapsed on the audio clock
  const cleanupDelayMs = Math.ceil((duration + 0.14) * 1000);
  graph.cleanupTimer = window.setTimeout(() => {
    finalizeSilentGraph(graph);
    onFinished?.();
  }, cleanupDelayMs);
}

/**
 * Controlled rapid fade-out + AudioContext suspension when app is backgrounded or closed.
 * NEVER disconnects audible nodes synchronously — fades smoothly to exact 0.0 over 55ms first,
 * stops oscillators at 70ms, then suspends context at 90ms so OS audio daemons receive silence.
 */
function handleAppBackgroundOrExit(allowResumeOnReturn: boolean): void {
  pendingStart = false;
  pendingStartToken++;

  if (suspendTimerId !== null) {
    window.clearTimeout(suspendTimerId);
    suspendTimerId = null;
  }

  const hadActiveSession = Boolean(activeGraph && !activeGraph.stopping);
  resumeOnVisible = allowResumeOnReturn && hadActiveSession && getRuangHatiSoundEnabled();

  // Smoothly fade any playing one-shot SFX as well (e.g. completion closing chord)
  fadeOutRuangHatiSfx(0.06);

  const graphsToShutDown: ProgressiveAudioGraph[] = [];
  if (activeGraph) graphsToShutDown.push(activeGraph);
  retiringGraphs.forEach((g) => graphsToShutDown.push(g));

  if (graphsToShutDown.length > 0) {
    graphsToShutDown.forEach((g) => {
      performControlledGraphShutdown(g, 0.055);
    });
  }

  // Suspend shared AudioContext cleanly ONLY after the 55ms fade-to-zero reaches silence
  suspendTimerId = window.setTimeout(() => {
    suspendTimerId = null;
    if (!allowResumeOnReturn || isDocumentHidden()) {
      suspendRuangHatiAudioContext();
    }
  }, 95);
}

function ensureAppLifecycleGuards(): void {
  if (lifecycleListenersBound || typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }
  lifecycleListenersBound = true;

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      handleAppBackgroundOrExit(true);
    } else if (document.visibilityState === 'visible') {
      if (suspendTimerId !== null) {
        window.clearTimeout(suspendTimerId);
        suspendTimerId = null;
      }
      if (resumeOnVisible && getRuangHatiSoundEnabled()) {
        resumeOnVisible = false;
        startProgressiveAmbient(desiredStage, 1.8);
      }
    }
  });

  window.addEventListener('pagehide', () => {
    handleAppBackgroundOrExit(false);
  });

  document.addEventListener('freeze', () => {
    handleAppBackgroundOrExit(false);
  });
}

function applyPresetSmoothly(
  graph: ProgressiveAudioGraph,
  preset: StageAudioPreset,
  timeConstant = 0.48
): void {
  if (graph.stopping || graph.disposed) return;
  const now = graph.ctx.currentTime;

  // Keep filter LFO safely bounded to <= 32% of filter cutoff to prevent low-frequency instability
  const safeFilterLfo = Math.min(preset.filterLfoDepth, preset.lowFilterFreq * 0.32);
  // Keep shimmer LFO strictly <= 24% of shimmer gain so gain never approaches zero/negative
  const safeShimmerLfo = Math.min(preset.shimmerLfoDepth, preset.shimmerGain * 0.24);

  graph.masterGain.gain.setTargetAtTime(preset.masterGain, now, timeConstant);
  graph.subGain.gain.setTargetAtTime(preset.subGain, now, timeConstant);
  graph.bodyGain.gain.setTargetAtTime(preset.bodyGain, now, timeConstant);
  graph.lowFilter.frequency.setTargetAtTime(preset.lowFilterFreq, now, timeConstant * 1.15);
  graph.layer2Gain.gain.setTargetAtTime(preset.layer2Gain, now, timeConstant * 1.1);
  graph.layer3Gain.gain.setTargetAtTime(preset.layer3Gain, now, timeConstant * 1.15);
  graph.midFilter.frequency.setTargetAtTime(preset.midFilterFreq, now, timeConstant * 1.15);
  graph.layer4Gain.gain.setTargetAtTime(preset.layer4Gain, now, timeConstant * 1.2);
  graph.shimmerGain.gain.setTargetAtTime(preset.shimmerGain, now, timeConstant * 1.2);
  graph.shimmerLfoGain.gain.setTargetAtTime(safeShimmerLfo, now, timeConstant * 1.2);
  graph.airNoiseGain.gain.setTargetAtTime(preset.airNoiseGain, now, timeConstant);
  graph.pitchLfoSubGain.gain.setTargetAtTime(preset.pitchLfoDepth * 0.5, now, timeConstant);
  graph.pitchLfoBodyGain.gain.setTargetAtTime(preset.pitchLfoDepth, now, timeConstant);
  graph.filterLfoGain.gain.setTargetAtTime(safeFilterLfo, now, timeConstant);
  if (graph.panDepthGain) {
    graph.panDepthGain.gain.setTargetAtTime(preset.stereoWidth, now, timeConstant);
  }
}

function buildAndStartGraph(
  ctx: AudioContext,
  initialStage: ProgressiveAudioStage,
  fadeInSec = DEFAULT_FADE_IN_SEC
): void {
  // Strictly enforce a single active ambient graph: if already running cleanly, glide smoothly
  if (activeGraph && !activeGraph.stopping && !activeGraph.disposed) {
    applyPresetSmoothly(activeGraph, STAGE_PRESETS[initialStage], 0.48);
    return;
  }

  // If a previous graph somehow remains in active slot while stopping, retire it cleanly first
  if (activeGraph) {
    performControlledGraphShutdown(activeGraph, 0.25);
  }

  // Schedule slightly ahead (25ms) so audio render quantum never starts mid-block
  const now = ctx.currentTime + 0.025;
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

  // =========================================================================
  // MASTER OUTPUT CHAIN (Clean Headroom -> DC Block -> Safety Limiter -> Post-Limiter Gate)
  // =========================================================================

  // Post-limiter master shutdown gate: ramping this to exact 0.0 guarantees zero-sample output
  // even while the compressor's internal 6ms lookahead buffer drains cleanly.
  const finalOutputGain = trackNode(ctx.createGain());
  finalOutputGain.gain.setValueAtTime(1.0, now);
  finalOutputGain.connect(ctx.destination);

  // Smooth perceptual fade-in / fade-out envelope (also post-limiter for click-free silence!)
  const envelopeGain = trackNode(ctx.createGain());
  envelopeGain.gain.setValueAtTime(0, now);
  envelopeGain.gain.setTargetAtTime(1.0, now, Math.max(0.14, fadeInSec * 0.34));
  envelopeGain.connect(finalOutputGain);

  // Transparent safety ceiling limiter (prevents any inter-sample or harmonic-sum clipping)
  const safetyLimiter = trackNode(ctx.createDynamicsCompressor());
  safetyLimiter.threshold.setValueAtTime(-4, now);
  safetyLimiter.knee.setValueAtTime(12, now);
  safetyLimiter.ratio.setValueAtTime(10, now);
  safetyLimiter.attack.setValueAtTime(0.004, now);
  safetyLimiter.release.setValueAtTime(0.22, now);
  safetyLimiter.connect(envelopeGain);

  // Calibrated headroom trim (-2.1 dB) + sub-sonic 28Hz DC/rumble blocker
  const headroomTrim = trackNode(ctx.createGain());
  headroomTrim.gain.setValueAtTime(0.78, now);
  headroomTrim.connect(safetyLimiter);

  const dcBlocker = trackNode(ctx.createBiquadFilter());
  dcBlocker.type = 'highpass';
  dcBlocker.frequency.setValueAtTime(28, now);
  dcBlocker.Q.setValueAtTime(0.5, now);
  dcBlocker.connect(headroomTrim);

  // Stage-level master bus (glides smoothly across Q1 -> Q2 -> Q3 -> Q4 -> Generating)
  const masterGain = trackNode(ctx.createGain());
  masterGain.gain.setValueAtTime(preset.masterGain, now);
  masterGain.connect(dcBlocker);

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
    panLfo.frequency.setValueAtTime(0.095, now);
    panDepthGain.gain.setValueAtTime(preset.stereoWidth, now);
    panLfo.connect(panDepthGain);
    panDepthGain.connect(panner.pan);
    panLfo.start(now);

    spatialDest = panner;
  }

  // =========================================================================
  // LAYER 1: ROUNDED SINE SUB-BASS + SOFT TRIANGLE/SINE FLOATING WARM BODY
  // (Micro-staggered start offsets decorrelate initial phases -> zero harmonic crest spikes)
  // =========================================================================
  const subLowpass = trackNode(ctx.createBiquadFilter());
  subLowpass.type = 'lowpass';
  subLowpass.frequency.setValueAtTime(195, now);
  subLowpass.Q.setValueAtTime(0.55, now);

  const subGain = trackNode(ctx.createGain());
  subGain.gain.setValueAtTime(preset.subGain, now);

  const subOsc = trackOsc(ctx.createOscillator());
  subOsc.type = 'sine';
  subOsc.frequency.setValueAtTime(65.41, now); // C2 deep rounded sub
  subOsc.connect(subLowpass);
  subLowpass.connect(subGain);
  subGain.connect(masterGain); // Mono centered sub-bass
  subOsc.start(now);

  // Clean velvety low-pass (zero WaveShaper oversampling zipper/static, Q = 0.60 -> zero harsh peak)
  const lowFilter = trackNode(ctx.createBiquadFilter());
  lowFilter.type = 'lowpass';
  lowFilter.frequency.setValueAtTime(preset.lowFilterFreq, now);
  lowFilter.Q.setValueAtTime(0.60, now);

  const bodyGain = trackNode(ctx.createGain());
  bodyGain.gain.setValueAtTime(preset.bodyGain, now);
  bodyGain.connect(lowFilter);
  lowFilter.connect(spatialDest);

  const bodyTri = trackOsc(ctx.createOscillator());
  const bodyTriMix = trackNode(ctx.createGain());
  bodyTri.type = 'triangle';
  bodyTri.frequency.setValueAtTime(130.81, now); // C3
  bodyTriMix.gain.setValueAtTime(0.56, now);
  bodyTri.connect(bodyTriMix);
  bodyTriMix.connect(bodyGain);
  bodyTri.start(now + 0.004);

  const bodySine = trackOsc(ctx.createOscillator());
  const bodySineMix = trackNode(ctx.createGain());
  bodySine.type = 'sine';
  bodySine.frequency.setValueAtTime(131.08, now); // Gentle slow 3.7s floating twin
  bodySineMix.gain.setValueAtTime(0.44, now);
  bodySine.connect(bodySineMix);
  bodySineMix.connect(bodyGain);
  bodySine.start(now + 0.009);

  // =========================================================================
  // LAYER 2: WARM HARMONIC BED (Open Fifth G3 196Hz + Soft Ninth D4 293.66Hz)
  // =========================================================================
  const layer2Filter = trackNode(ctx.createBiquadFilter());
  layer2Filter.type = 'lowpass';
  layer2Filter.frequency.setValueAtTime(620, now);
  layer2Filter.Q.setValueAtTime(0.58, now);

  const layer2Gain = trackNode(ctx.createGain());
  layer2Gain.gain.setValueAtTime(preset.layer2Gain, now);
  layer2Filter.connect(layer2Gain);
  layer2Gain.connect(spatialDest);

  const fifthOsc = trackOsc(ctx.createOscillator());
  const fifthMix = trackNode(ctx.createGain());
  fifthOsc.type = 'sine';
  fifthOsc.frequency.setValueAtTime(196.0, now); // G3
  fifthMix.gain.setValueAtTime(0.60, now);
  fifthOsc.connect(fifthMix);
  fifthMix.connect(layer2Filter);
  fifthOsc.start(now + 0.007);

  const ninthOsc = trackOsc(ctx.createOscillator());
  const ninthMix = trackNode(ctx.createGain());
  ninthOsc.type = 'triangle';
  ninthOsc.frequency.setValueAtTime(293.66, now); // D4
  ninthMix.gain.setValueAtTime(0.30, now);
  ninthOsc.connect(ninthMix);
  ninthMix.connect(layer2Filter);
  ninthOsc.start(now + 0.013);

  // =========================================================================
  // LAYER 3: IMMERSIVE ELECTRONIC RESONANCE (C4 261.63Hz + Detuned Twin + E4 329.63Hz)
  // =========================================================================
  const midFilter = trackNode(ctx.createBiquadFilter());
  midFilter.type = 'lowpass';
  midFilter.frequency.setValueAtTime(preset.midFilterFreq, now);
  midFilter.Q.setValueAtTime(0.60, now);

  const layer3Gain = trackNode(ctx.createGain());
  layer3Gain.gain.setValueAtTime(preset.layer3Gain, now);
  midFilter.connect(layer3Gain);
  layer3Gain.connect(spatialDest);

  const octOscA = trackOsc(ctx.createOscillator());
  const octMixA = trackNode(ctx.createGain());
  octOscA.type = 'triangle';
  octOscA.frequency.setValueAtTime(261.63, now); // C4
  octMixA.gain.setValueAtTime(0.40, now);
  octOscA.connect(octMixA);
  octMixA.connect(midFilter);
  octOscA.start(now + 0.006);

  const octOscB = trackOsc(ctx.createOscillator());
  const octMixB = trackNode(ctx.createGain());
  octOscB.type = 'sine';
  octOscB.frequency.setValueAtTime(262.02, now); // Gentle floating twin
  octMixB.gain.setValueAtTime(0.30, now);
  octOscB.connect(octMixB);
  octMixB.connect(midFilter);
  octOscB.start(now + 0.014);

  const thirdOsc = trackOsc(ctx.createOscillator());
  const thirdMix = trackNode(ctx.createGain());
  thirdOsc.type = 'sine';
  thirdOsc.frequency.setValueAtTime(329.63, now); // E4 warm major third
  thirdMix.gain.setValueAtTime(0.26, now);
  thirdOsc.connect(thirdMix);
  thirdMix.connect(midFilter);
  thirdOsc.start(now + 0.011);

  // =========================================================================
  // LAYER 4: SPACIOUS ANTICIPATION & CINEMATIC HALO (G4 392Hz + B4 493.88Hz)
  // =========================================================================
  const haloFilter = trackNode(ctx.createBiquadFilter());
  haloFilter.type = 'lowpass';
  haloFilter.frequency.setValueAtTime(1040, now);
  haloFilter.Q.setValueAtTime(0.55, now);

  const layer4Gain = trackNode(ctx.createGain());
  layer4Gain.gain.setValueAtTime(preset.layer4Gain, now);
  haloFilter.connect(layer4Gain);
  layer4Gain.connect(spatialDest);

  [
    { freq: 392.0, weight: 0.54, offset: 0.005 }, // G4
    { freq: 493.88, weight: 0.32, offset: 0.016 }, // B4
  ].forEach(({ freq, weight, offset }) => {
    const osc = trackOsc(ctx.createOscillator());
    const g = trackNode(ctx.createGain());
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(weight, now);
    osc.connect(g);
    g.connect(haloFilter);
    osc.start(now + offset);
  });

  // =========================================================================
  // LAYER 5: DELICATE FUTURISTIC SHIMMER (Pure Sine D5 587.33Hz + G5 783.99Hz)
  // + Seamless circular-crossfaded pink airy atmosphere (zero loop-seam ticks)
  // =========================================================================
  const shimmerFilter = trackNode(ctx.createBiquadFilter());
  shimmerFilter.type = 'lowpass';
  shimmerFilter.frequency.setValueAtTime(1380, now);
  shimmerFilter.Q.setValueAtTime(0.52, now);

  const shimmerGain = trackNode(ctx.createGain());
  shimmerGain.gain.setValueAtTime(preset.shimmerGain, now);
  shimmerFilter.connect(shimmerGain);
  shimmerGain.connect(spatialDest);

  [
    { freq: 587.33, weight: 0.54, offset: 0.008 }, // D5
    { freq: 783.99, weight: 0.34, offset: 0.017 }, // G5
  ].forEach(({ freq, weight, offset }) => {
    const osc = trackOsc(ctx.createOscillator());
    const g = trackNode(ctx.createGain());
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(weight, now);
    osc.connect(g);
    g.connect(shimmerFilter);
    osc.start(now + offset);
  });

  // Seamless crossfaded pink noise mist (highpass + bandpass prevents low-end mud)
  const noise = trackBuf(ctx.createBufferSource());
  noise.buffer = getSoftPinkNoiseBuffer(ctx, 4.0);
  noise.loop = true;
  const noiseBand = trackNode(ctx.createBiquadFilter());
  noiseBand.type = 'bandpass';
  noiseBand.frequency.setValueAtTime(620, now);
  noiseBand.Q.setValueAtTime(0.7, now);
  const airNoiseGain = trackNode(ctx.createGain());
  airNoiseGain.gain.setValueAtTime(preset.airNoiseGain, now);
  noise.connect(noiseBand);
  noiseBand.connect(airNoiseGain);
  airNoiseGain.connect(spatialDest);
  noise.start(now);

  // =========================================================================
  // ASYNCHRONOUS ORGANIC MODULATION LFOs (Strictly bounded for zero instability)
  // =========================================================================
  const pitchLfo = trackOsc(ctx.createOscillator());
  const pitchLfoSubGain = trackNode(ctx.createGain());
  const pitchLfoBodyGain = trackNode(ctx.createGain());
  pitchLfo.type = 'sine';
  pitchLfo.frequency.setValueAtTime(0.12, now);
  pitchLfoSubGain.gain.setValueAtTime(preset.pitchLfoDepth * 0.5, now);
  pitchLfoBodyGain.gain.setValueAtTime(preset.pitchLfoDepth, now);
  pitchLfo.connect(pitchLfoSubGain);
  pitchLfo.connect(pitchLfoBodyGain);
  pitchLfoSubGain.connect(subOsc.frequency);
  pitchLfoBodyGain.connect(bodyTri.frequency);
  pitchLfo.start(now);

  const filterLfo = trackOsc(ctx.createOscillator());
  const filterLfoGain = trackNode(ctx.createGain());
  filterLfo.type = 'sine';
  filterLfo.frequency.setValueAtTime(0.16, now);
  filterLfoGain.gain.setValueAtTime(
    Math.min(preset.filterLfoDepth, preset.lowFilterFreq * 0.32),
    now
  );
  filterLfo.connect(filterLfoGain);
  filterLfoGain.connect(lowFilter.frequency);
  filterLfo.start(now);

  const shimmerLfo = trackOsc(ctx.createOscillator());
  const shimmerLfoGain = trackNode(ctx.createGain());
  shimmerLfo.type = 'sine';
  shimmerLfo.frequency.setValueAtTime(0.21, now);
  shimmerLfoGain.gain.setValueAtTime(
    Math.min(preset.shimmerLfoDepth, preset.shimmerGain * 0.24),
    now
  );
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
    shimmerLfoGain,
    airNoiseGain,
    pitchLfoSubGain,
    pitchLfoBodyGain,
    filterLfoGain,
    panDepthGain,
    subOsc,
    resolveMasterGain: null,
    finalOutputGain,
    oscillators,
    bufferSources,
    nodes,
    cleanupTimer: null,
    stopping: false,
    resolving: false,
    disposed: false,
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
  if (!getRuangHatiSoundEnabled() || isDocumentHidden()) return;

  if (suspendTimerId !== null) {
    window.clearTimeout(suspendTimerId);
    suspendTimerId = null;
  }

  if (activeGraph && !activeGraph.stopping && !activeGraph.disposed) {
    applyPresetSmoothly(activeGraph, STAGE_PRESETS[stage], 0.48);
    return;
  }

  try {
    const ctx = getSharedRuangHatiAudioContext();
    if (!ctx) return;

    const myToken = ++pendingStartToken;
    pendingStart = true;

    const state = ctx.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      ctx
        .resume()
        .then(() => {
          if (
            pendingStart &&
            myToken === pendingStartToken &&
            getRuangHatiSoundEnabled() &&
            !isDocumentHidden() &&
            ctx.state === 'running'
          ) {
            pendingStart = false;
            buildAndStartGraph(ctx, desiredStage, fadeInSec);
          }
        })
        .catch(() => {
          // Will unlock cleanly on first pointer interaction
        });
      return;
    }

    if (ctx.state !== 'running') return;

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
  if (!getRuangHatiSoundEnabled() || isDocumentHidden()) return;

  if (!activeGraph || activeGraph.stopping || activeGraph.disposed) {
    startProgressiveAmbient(stage);
    return;
  }

  try {
    const timeConstant = stage === 'generating' ? 0.65 : 0.46;
    applyPresetSmoothly(activeGraph, STAGE_PRESETS[stage], timeConstant);
  } catch {
    // Ignore transient scheduling errors
  }
}

/**
 * Smoothly develops Stage 5 (Prayer Generation) across progress 0.0 -> 1.0
 * while strictly maintaining headroom and safe LFO modulation bounds.
 */
export function updateGenerationSound(rawProgress: number): void {
  const graph = activeGraph;
  if (!graph || graph.stopping || graph.disposed) return;

  try {
    const p = Math.max(0, Math.min(1, rawProgress));
    const base = STAGE_PRESETS.generating;
    const now = graph.ctx.currentTime;
    const tc = 0.26;

    const nextShimmer = base.shimmerGain + p * 0.065;
    const nextLowFreq = base.lowFilterFreq + p * 165;

    graph.masterGain.gain.setTargetAtTime(base.masterGain + p * 0.04, now, tc);
    graph.subGain.gain.setTargetAtTime(base.subGain + p * 0.05, now, tc);
    graph.bodyGain.gain.setTargetAtTime(base.bodyGain + p * 0.04, now, tc);
    graph.lowFilter.frequency.setTargetAtTime(nextLowFreq, now, tc);
    graph.layer2Gain.gain.setTargetAtTime(base.layer2Gain + p * 0.04, now, tc);
    graph.layer3Gain.gain.setTargetAtTime(base.layer3Gain + p * 0.05, now, tc);
    graph.midFilter.frequency.setTargetAtTime(base.midFilterFreq + p * 200, now, tc);
    graph.layer4Gain.gain.setTargetAtTime(base.layer4Gain + p * 0.07, now, tc);
    graph.shimmerGain.gain.setTargetAtTime(nextShimmer, now, tc);
    graph.shimmerLfoGain.gain.setTargetAtTime(
      Math.min(base.shimmerLfoDepth + p * 0.004, nextShimmer * 0.24),
      now,
      tc
    );
    graph.airNoiseGain.gain.setTargetAtTime(base.airNoiseGain + p * 0.008, now, tc);
  } catch {
    // Ignore transient scheduling issues
  }
}

/**
 * Stage 6 — Personalized Guide Reveal:
 * Gently resolves the synthesizer harmonics into a warm serene Cmaj9 release,
 * lets the bass warmth descend smoothly, and fades out cleanly to exact 0.0 over ~1.55s.
 * If the user exits Ruang Hati mid-resolve, `stopProgressiveAmbient()` cleanly fades out
 * the resolve chord as well with zero abrupt cutoff.
 */
export function resolveProgressiveAmbient(): void {
  pendingStart = false;
  pendingStartToken++;
  resumeOnVisible = false;

  const graph = activeGraph;
  if (!graph || graph.stopping || graph.disposed) return;

  // Move to retiring set so a rapid re-entry never collides with this resolving tail
  activeGraph = null;
  retiringGraphs.add(graph);
  graph.stopping = true;
  graph.resolving = true;

  const { ctx } = graph;
  if (ctx.state === 'closed') {
    finalizeSilentGraph(graph);
    return;
  }

  const now = ctx.currentTime;
  const resolveDuration = 1.55;
  const fadeEnd = now + resolveDuration;
  const stopAt = fadeEnd + 0.045;

  try {
    // 1. Calm all modulation LFOs to 0 so filter & pitch glide cleanly without wobble or sub-audio dips
    [
      graph.filterLfoGain.gain,
      graph.pitchLfoSubGain.gain,
      graph.pitchLfoBodyGain.gain,
      graph.shimmerLfoGain.gain,
    ].forEach((param) => {
      cancelAndHoldParam(param, now, 0, 200);
      param.linearRampToValueAtTime(0, now + 0.45);
    });
    if (graph.panDepthGain) {
      cancelAndHoldParam(graph.panDepthGain.gain, now, 0, 1);
      graph.panDepthGain.gain.linearRampToValueAtTime(0, now + 0.5);
    }

    // 2. Smoothly lower filter warmth (kept safely >= 180Hz) & subtle sub-bass relax
    cancelAndHoldParam(graph.lowFilter.frequency, now, 180, 4000);
    graph.lowFilter.frequency.linearRampToValueAtTime(195, fadeEnd);

    cancelAndHoldParam(graph.midFilter.frequency, now, 220, 4000);
    graph.midFilter.frequency.linearRampToValueAtTime(240, fadeEnd);

    cancelAndHoldParam(graph.subOsc.frequency, now, 50, 100);
    graph.subOsc.frequency.exponentialRampToValueAtTime(58.27, fadeEnd);

    // 3. Warm serene Cmaj9 tonal release halo routed through `finalOutputGain`
    //    so exiting Ruang Hati mid-resolve smoothly silences it too!
    const releaseBus = ctx.createGain();
    releaseBus.gain.setValueAtTime(0, now);
    releaseBus.gain.linearRampToValueAtTime(0.16, now + 0.26);
    releaseBus.gain.exponentialRampToValueAtTime(0.0005, fadeEnd - 0.05);
    releaseBus.gain.linearRampToValueAtTime(0, fadeEnd);
    releaseBus.gain.setValueAtTime(0, stopAt);
    releaseBus.connect(graph.finalOutputGain);
    graph.resolveMasterGain = releaseBus;
    graph.nodes.push(releaseBus);

    const resolveChord = [
      { freq: 261.63, delay: 0.0, weight: 0.34 }, // C4
      { freq: 329.63, delay: 0.045, weight: 0.28 }, // E4
      { freq: 392.0, delay: 0.09, weight: 0.24 }, // G4
      { freq: 587.33, delay: 0.14, weight: 0.16 }, // D5
      { freq: 1046.5, delay: 0.18, weight: 0.072 }, // C6 delicate high shimmer
    ];

    resolveChord.forEach(({ freq, delay, weight }) => {
      const startAt = now + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);
      g.gain.setValueAtTime(0, startAt);
      g.gain.linearRampToValueAtTime(weight, startAt + 0.24);
      g.gain.exponentialRampToValueAtTime(0.0005, fadeEnd - 0.04);
      g.gain.linearRampToValueAtTime(0, fadeEnd);
      g.gain.setValueAtTime(0, stopAt);
      osc.connect(g);
      g.connect(releaseBus);
      osc.start(startAt);
      osc.stop(stopAt);
      graph.oscillators.push(osc);
      graph.nodes.push(g);
    });

    // 4. Fade the continuous ambient bed smoothly to EXACT 0.0 post-limiter
    cancelAndHoldParam(graph.envelopeGain.gain, now, 0, 1);
    const curEnv = Number.isFinite(graph.envelopeGain.gain.value)
      ? Math.max(0, Math.min(1, graph.envelopeGain.gain.value))
      : 1;
    graph.envelopeGain.gain.linearRampToValueAtTime(curEnv * 0.16, now + resolveDuration * 0.68);
    graph.envelopeGain.gain.linearRampToValueAtTime(0, fadeEnd);
    graph.envelopeGain.gain.setValueAtTime(0, stopAt);

    // 5. Sample-accurate hardware stop on all original bed oscillators/sources after exact zero
    graph.oscillators.forEach((osc) => {
      try {
        osc.stop(stopAt);
      } catch {
        // Resolve oscillators already have stopAt scheduled
      }
    });
    graph.bufferSources.forEach((src) => {
      try {
        src.stop(stopAt);
      } catch {
        // Already stopped
      }
    });

    graph.cleanupTimer = window.setTimeout(() => {
      finalizeSilentGraph(graph);
    }, Math.ceil((resolveDuration + 0.16) * 1000));
  } catch {
    performControlledGraphShutdown(graph, 0.25);
  }
}

/**
 * Controlled click-free shutdown of ALL active & retiring ambient audio (and optional SFX).
 * Uses smooth AudioParam ramp to exact 0.0 over 250–500ms (default 380ms), then stops
 * oscillators sample-accurately in silence, then disconnects nodes only after silence completes.
 */
export function stopProgressiveAmbient(
  fadeOutSec = DEFAULT_SHUTDOWN_FADE_SEC,
  options?: { includeSfx?: boolean; includeResolving?: boolean }
): void {
  pendingStart = false;
  pendingStartToken++;
  resumeOnVisible = false;

  const duration = Math.max(0.25, Math.min(1.4, fadeOutSec));

  if (options?.includeSfx) {
    fadeOutRuangHatiSfx(Math.min(0.32, duration));
  }

  if (activeGraph) {
    performControlledGraphShutdown(activeGraph, duration);
  }

  // Smoothly silence any resolving tail when user explicitly exits/mutes/unmounts Ruang Hati
  if (options?.includeResolving && retiringGraphs.size > 0) {
    Array.from(retiringGraphs).forEach((g) => {
      if (g.resolving) {
        g.resolving = false;
        performControlledGraphShutdown(g, Math.min(0.35, duration));
      }
    });
  }
}

/**
 * Controlled unmount cleanup — NEVER abruptly cuts audible audio; delegates to smooth 340ms fade.
 */
export function disposeProcessingAudio(): void {
  stopProgressiveAmbient(0.34, { includeSfx: true, includeResolving: true });
}

// Clean semantic aliases wired onto the unified progressive engine
export function startMoodAmbient(): void {
  startProgressiveAmbient(desiredStage === 'generating' ? 'q1' : desiredStage);
}

export function stopMoodAmbient(fadeOutSec = 0.38): void {
  stopProgressiveAmbient(fadeOutSec);
}

export function startPrayerGenerationSound(): void {
  setProgressiveAudioStage('generating');
}

export function stopPrayerGenerationSound(mode: 'resolve' | 'abort' = 'resolve'): void {
  if (mode === 'resolve') {
    resolveProgressiveAmbient();
  } else {
    stopProgressiveAmbient(0.3);
  }
}
