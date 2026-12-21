/**
 * Ruang Hati — Premium Continuous AI Processing Audio Controller
 *
 * Synthesizes a deep, futuristic, continuously evolving resonant electronic bass drone
 * ("WOOOOooooOOOooOOONG...") locally via Web Audio API:
 * - Deep sine sub-bass + phone-audible triangle/detuned harmonic layers
 * - Asynchronous LFO pitch & vocal-formant filter sweeps (organic evolving resonance)
 * - Subtle FM metallic/digital shimmer overtones & gentle stereo spatial drift
 * - Warm soft-clipping WaveShaper saturation + DynamicsCompressor gain staging
 * - Seamless continuous playback until resolved or aborted (zero leaks, zero overlap)
 */

import {
  getRuangHatiSoundEnabled,
  getSharedRuangHatiAudioContext,
} from './ruangHatiAudio';

interface ActiveProcessingGraph {
  id: number;
  ctx: AudioContext;
  masterGain: GainNode;
  droneBus: GainNode;
  shimmerBus: GainNode;
  lowpass: BiquadFilterNode;
  formantFilter: BiquadFilterNode;
  subOsc: OscillatorNode;
  bodyOscA: OscillatorNode;
  bodyOscB: OscillatorNode;
  midOsc: OscillatorNode;
  fmCarrier: OscillatorNode;
  fmMod: OscillatorNode;
  fmModGain: GainNode;
  oscillators: OscillatorNode[];
  nodes: AudioNode[];
  cleanupTimer: number | null;
  stopping: boolean;
}

let activeGraph: ActiveProcessingGraph | null = null;
let graphSequenceId = 0;
let softSaturationCurveCache: Float32Array<ArrayBuffer> | null = null;

/**
 * Generates a gentle tanh-based soft saturation transfer curve that enriches
 * low/mid harmonics for phone speaker clarity without harsh distortion.
 */
function getSoftSaturationCurve(): Float32Array<ArrayBuffer> {
  if (softSaturationCurveCache) return softSaturationCurveCache;
  const samples = 1024;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  const drive = 1.85;
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = Math.tanh(x * drive) / Math.tanh(drive);
  }
  softSaturationCurveCache = curve;
  return curve;
}

function teardownGraph(graph: ActiveProcessingGraph): void {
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
      // Ignore disconnect errors
    }
  });

  graph.nodes.forEach((node) => {
    try {
      node.disconnect();
    } catch {
      // Ignore disconnect errors
    }
  });

  if (activeGraph && activeGraph.id === graph.id) {
    activeGraph = null;
  }
}

function buildAndStartGraph(ctx: AudioContext): void {
  // Prevent overlapping processing loops
  if (activeGraph) {
    stopProcessingSound('abort');
  }

  const now = ctx.currentTime + 0.015;
  const id = ++graphSequenceId;
  const oscillators: OscillatorNode[] = [];
  const nodes: AudioNode[] = [];

  const trackNode = <T extends AudioNode>(node: T): T => {
    nodes.push(node);
    return node;
  };
  const trackOsc = (osc: OscillatorNode): OscillatorNode => {
    oscillators.push(osc);
    return osc;
  };

  // Master limiter + output gain staging for punchy, distortion-free presence
  const compressor = trackNode(ctx.createDynamicsCompressor());
  compressor.threshold.setValueAtTime(-14, now);
  compressor.knee.setValueAtTime(18, now);
  compressor.ratio.setValueAtTime(4.5, now);
  compressor.attack.setValueAtTime(0.012, now);
  compressor.release.setValueAtTime(0.22, now);

  const masterGain = trackNode(ctx.createGain());
  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.linearRampToValueAtTime(0.76, now + 0.42);

  masterGain.connect(compressor);
  compressor.connect(ctx.destination);

  // Subtle stereo movement (graceful fallback on browsers without StereoPannerNode)
  let spatialDest: AudioNode = masterGain;
  if (typeof ctx.createStereoPanner === 'function') {
    const panner = trackNode(ctx.createStereoPanner());
    panner.pan.setValueAtTime(0, now);
    panner.connect(masterGain);

    const panLfo = trackOsc(ctx.createOscillator());
    const panDepth = trackNode(ctx.createGain());
    panLfo.type = 'sine';
    panLfo.frequency.setValueAtTime(0.23, now);
    panDepth.gain.setValueAtTime(0.26, now);
    panLfo.connect(panDepth);
    panDepth.connect(panner.pan);
    panLfo.start(now);

    spatialDest = panner;
  }

  // Controlled warm harmonic saturation + resonant low-pass + vocal-like formant peak
  const shaper = trackNode(ctx.createWaveShaper());
  shaper.curve = getSoftSaturationCurve();
  shaper.oversample = '2x';

  const lowpass = trackNode(ctx.createBiquadFilter());
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(340, now);
  lowpass.frequency.exponentialRampToValueAtTime(560, now + 0.55);
  lowpass.Q.setValueAtTime(2.3, now);

  // Vocal-like resonant formant sweep ("WOOOOooooOOOooOOONG")
  const formantFilter = trackNode(ctx.createBiquadFilter());
  formantFilter.type = 'peaking';
  formantFilter.frequency.setValueAtTime(310, now);
  formantFilter.Q.setValueAtTime(3.6, now);
  formantFilter.gain.setValueAtTime(8.5, now);

  const droneBus = trackNode(ctx.createGain());
  droneBus.gain.setValueAtTime(0.0001, now);
  droneBus.gain.linearRampToValueAtTime(0.68, now + 0.48);

  droneBus.connect(shaper);
  shaper.connect(lowpass);
  lowpass.connect(formantFilter);
  formantFilter.connect(spatialDest);

  // =========================================================================
  // 0. CINEMATIC ACTIVATION SUB-SWELL (Initial "WOOOO..." wake-up weight)
  // =========================================================================
  const activateOsc = trackOsc(ctx.createOscillator());
  const activateGain = trackNode(ctx.createGain());
  activateOsc.type = 'sine';
  activateOsc.frequency.setValueAtTime(118, now);
  activateOsc.frequency.exponentialRampToValueAtTime(55, now + 0.55);
  activateGain.gain.setValueAtTime(0.0001, now);
  activateGain.gain.linearRampToValueAtTime(0.26, now + 0.08);
  activateGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
  activateOsc.connect(activateGain);
  activateGain.connect(masterGain);
  activateOsc.start(now);
  activateOsc.stop(now + 0.7);

  // =========================================================================
  // 1. DEEP RESONANT SUB-BASS (58.27Hz Bb1 — clean direct low foundation)
  // =========================================================================
  const subOsc = trackOsc(ctx.createOscillator());
  const subGain = trackNode(ctx.createGain());
  subOsc.type = 'sine';
  subOsc.frequency.setValueAtTime(58.27, now);
  subGain.gain.setValueAtTime(0.0001, now);
  subGain.gain.linearRampToValueAtTime(0.30, now + 0.36);
  subOsc.connect(subGain);
  subGain.connect(masterGain);
  subOsc.start(now);

  // =========================================================================
  // 2. LAYERED ELECTRONIC DRONE BODY (Phone-audible warm detuned harmonics)
  // =========================================================================
  // 2nd harmonic (~116.54Hz) triangle wave — core warmth
  const bodyOscA = trackOsc(ctx.createOscillator());
  const bodyGainA = trackNode(ctx.createGain());
  bodyOscA.type = 'triangle';
  bodyOscA.frequency.setValueAtTime(116.54, now);
  bodyGainA.gain.setValueAtTime(0.28, now);
  bodyOscA.connect(bodyGainA);
  bodyGainA.connect(droneBus);
  bodyOscA.start(now);

  // Slightly detuned twin sawtooth (~117.35Hz) — creates slow organic beating resonance
  const bodyOscB = trackOsc(ctx.createOscillator());
  const bodyGainB = trackNode(ctx.createGain());
  bodyOscB.type = 'sawtooth';
  bodyOscB.frequency.setValueAtTime(117.35, now);
  bodyGainB.gain.setValueAtTime(0.11, now);
  bodyOscB.connect(bodyGainB);
  bodyGainB.connect(droneBus);
  bodyOscB.start(now);

  // Open fifth harmonic (~174.61Hz F3) triangle — gives iconic sci-fi vocal depth
  const midOsc = trackOsc(ctx.createOscillator());
  const midGain = trackNode(ctx.createGain());
  midOsc.type = 'triangle';
  midOsc.frequency.setValueAtTime(174.61, now);
  midGain.gain.setValueAtTime(0.18, now);
  midOsc.connect(midGain);
  midGain.connect(droneBus);
  midOsc.start(now);

  // =========================================================================
  // 3. ASYNCHRONOUS LFO MODULATION ("WOOOOooooOOOooOOONG" evolving motion)
  // =========================================================================
  // Slow pitch breath LFO (~0.34Hz) gently bends the drone tones
  const pitchLfo = trackOsc(ctx.createOscillator());
  const pitchLfoSubGain = trackNode(ctx.createGain());
  const pitchLfoBodyGain = trackNode(ctx.createGain());
  pitchLfo.type = 'sine';
  pitchLfo.frequency.setValueAtTime(0.34, now);
  pitchLfoSubGain.gain.setValueAtTime(1.15, now);
  pitchLfoBodyGain.gain.setValueAtTime(2.6, now);
  pitchLfo.connect(pitchLfoSubGain);
  pitchLfo.connect(pitchLfoBodyGain);
  pitchLfoSubGain.connect(subOsc.frequency);
  pitchLfoBodyGain.connect(bodyOscA.frequency);
  pitchLfoBodyGain.connect(bodyOscB.frequency);
  pitchLfo.start(now);

  // Vocal formant sweep LFO (~0.48Hz) — produces the living "WOOO-ooo-OOO-ong" vowel glide
  const formantLfo = trackOsc(ctx.createOscillator());
  const formantLfoGain = trackNode(ctx.createGain());
  formantLfo.type = 'sine';
  formantLfo.frequency.setValueAtTime(0.48, now);
  formantLfoGain.gain.setValueAtTime(210, now);
  formantLfo.connect(formantLfoGain);
  formantLfoGain.connect(formantFilter.frequency);
  formantLfo.start(now);

  // Secondary slow filter sweep LFO (~0.27Hz) — keeps texture evolving without obvious loops
  const cutoffLfo = trackOsc(ctx.createOscillator());
  const cutoffLfoGain = trackNode(ctx.createGain());
  cutoffLfo.type = 'sine';
  cutoffLfo.frequency.setValueAtTime(0.27, now);
  cutoffLfoGain.gain.setValueAtTime(185, now);
  cutoffLfo.connect(cutoffLfoGain);
  cutoffLfoGain.connect(lowpass.frequency);
  cutoffLfo.start(now);

  // =========================================================================
  // 4. FUTURISTIC DIGITAL SHIMMER & GENTLE METALLIC FM OVERTONES
  // =========================================================================
  const shimmerFilter = trackNode(ctx.createBiquadFilter());
  shimmerFilter.type = 'bandpass';
  shimmerFilter.frequency.setValueAtTime(1180, now);
  shimmerFilter.Q.setValueAtTime(1.8, now);

  const shimmerBus = trackNode(ctx.createGain());
  shimmerBus.gain.setValueAtTime(0.0001, now);
  shimmerBus.gain.linearRampToValueAtTime(0.075, now + 0.75);

  const fmCarrier = trackOsc(ctx.createOscillator());
  fmCarrier.type = 'sine';
  fmCarrier.frequency.setValueAtTime(349.23, now); // F4

  const fmMod = trackOsc(ctx.createOscillator());
  const fmModGain = trackNode(ctx.createGain());
  fmMod.type = 'sine';
  fmMod.frequency.setValueAtTime(523.85, now); // 1.5x ratio for glassy metallic overtone
  fmModGain.gain.setValueAtTime(42, now);

  fmMod.connect(fmModGain);
  fmModGain.connect(fmCarrier.frequency);
  fmCarrier.connect(shimmerFilter);
  shimmerFilter.connect(shimmerBus);
  shimmerBus.connect(spatialDest);

  // Subtle high crystalline harmonic (Bb5 = 932.33Hz)
  const airShimmer = trackOsc(ctx.createOscillator());
  const airShimmerGain = trackNode(ctx.createGain());
  airShimmer.type = 'sine';
  airShimmer.frequency.setValueAtTime(932.33, now);
  airShimmerGain.gain.setValueAtTime(0.18, now);
  airShimmer.connect(airShimmerGain);
  airShimmerGain.connect(shimmerBus);

  fmCarrier.start(now);
  fmMod.start(now);
  airShimmer.start(now);

  activeGraph = {
    id,
    ctx,
    masterGain,
    droneBus,
    shimmerBus,
    lowpass,
    formantFilter,
    subOsc,
    bodyOscA,
    bodyOscB,
    midOsc,
    fmCarrier,
    fmMod,
    fmModGain,
    oscillators,
    nodes,
    cleanupTimer: null,
    stopping: false,
  };
}

/**
 * Starts the continuous futuristic AI processing bass drone.
 * Must be invoked following explicit user interaction.
 */
export function startProcessingSound(): void {
  if (!getRuangHatiSoundEnabled()) return;
  try {
    const ctx = getSharedRuangHatiAudioContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (getRuangHatiSoundEnabled()) {
            buildAndStartGraph(ctx);
          }
        })
        .catch(() => {});
      return;
    }

    buildAndStartGraph(ctx);
  } catch {
    // Graceful silent fallback if audio hardware is unavailable
  }
}

/**
 * Smoothly evolves harmonic intensity, filter bloom, pitch lift, and metallic shimmer
 * throughout the processing timeline (intensity: 0.0 -> 1.0).
 */
export function updateProcessingIntensity(rawIntensity: number): void {
  const graph = activeGraph;
  if (!graph || graph.stopping) return;

  try {
    const clamped = Math.max(0, Math.min(1, rawIntensity));
    const now = graph.ctx.currentTime;
    const smoothTime = 0.16;

    // Gradual pitch elevation toward harmonic climax (+6.5% smooth rise)
    const pitchFactor = 1 + clamped * 0.065;
    graph.subOsc.frequency.setTargetAtTime(58.27 * pitchFactor, now, smoothTime);
    graph.bodyOscA.frequency.setTargetAtTime(116.54 * pitchFactor, now, smoothTime);
    graph.bodyOscB.frequency.setTargetAtTime(117.35 * pitchFactor, now, smoothTime);
    graph.midOsc.frequency.setTargetAtTime(174.61 * pitchFactor, now, smoothTime);
    graph.fmCarrier.frequency.setTargetAtTime(349.23 * pitchFactor, now, smoothTime);
    graph.fmMod.frequency.setTargetAtTime(523.85 * pitchFactor, now, smoothTime);

    // Sweeping lowpass & vocal formant bloom
    graph.lowpass.frequency.setTargetAtTime(500 + clamped * 960, now, smoothTime);
    graph.formantFilter.frequency.setTargetAtTime(320 + clamped * 440, now, smoothTime);
    graph.formantFilter.gain.setTargetAtTime(8 + clamped * 4.5, now, smoothTime);

    // Richer digital metallic resonance & master intensity as bloom nears peak
    graph.fmModGain.gain.setTargetAtTime(42 + clamped * 76, now, smoothTime);
    graph.shimmerBus.gain.setTargetAtTime(0.065 + clamped * 0.125, now, smoothTime);
    graph.droneBus.gain.setTargetAtTime(0.65 + clamped * 0.25, now, smoothTime);
    graph.masterGain.gain.setTargetAtTime(0.74 + clamped * 0.18, now, smoothTime);
  } catch {
    // Ignore transient scheduling issues
  }
}

/**
 * Stops the processing sound cleanly:
 * - 'resolve': warm deep electronic tonal resolution + smooth fade-out as guide reveals
 * - 'abort': quick click-free fade-out on navigation away / mute / cancellation
 */
export function stopProcessingSound(mode: 'resolve' | 'abort' = 'resolve'): void {
  const graph = activeGraph;
  if (!graph || graph.stopping) return;

  graph.stopping = true;
  const { ctx } = graph;
  const now = ctx.currentTime;

  try {
    if (mode === 'resolve') {
      // Smooth warm harmonic resolution settling onto consonant tonic (F/Bb) + silky fade-out
      const resolveDuration = 1.05;

      graph.subOsc.frequency.cancelScheduledValues(now);
      graph.subOsc.frequency.setTargetAtTime(58.27, now, 0.14);

      graph.bodyOscA.frequency.cancelScheduledValues(now);
      graph.bodyOscA.frequency.setTargetAtTime(116.54, now, 0.14);

      graph.bodyOscB.frequency.cancelScheduledValues(now);
      graph.bodyOscB.frequency.setTargetAtTime(116.54, now, 0.16);

      graph.midOsc.frequency.cancelScheduledValues(now);
      graph.midOsc.frequency.setTargetAtTime(174.61, now, 0.14);

      // Gentle warm open resonance chord bloom on release
      const releaseMaster = ctx.createGain();
      releaseMaster.gain.setValueAtTime(0.0001, now);
      releaseMaster.gain.linearRampToValueAtTime(0.24, now + 0.12);
      releaseMaster.gain.exponentialRampToValueAtTime(0.0001, now + resolveDuration);
      releaseMaster.connect(ctx.destination);
      graph.nodes.push(releaseMaster);

      [233.08, 293.66, 349.23, 587.33].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.03);
        g.gain.setValueAtTime(0.0001, now + idx * 0.03);
        g.gain.linearRampToValueAtTime(0.32 - idx * 0.05, now + idx * 0.03 + 0.12);
        g.gain.exponentialRampToValueAtTime(0.0001, now + resolveDuration);
        osc.connect(g);
        g.connect(releaseMaster);
        osc.start(now + idx * 0.03);
        osc.stop(now + resolveDuration + 0.04);
        graph.oscillators.push(osc);
        graph.nodes.push(g);
      });

      // Gently close lowpass filter while fading drone cleanly to silence
      graph.lowpass.frequency.cancelScheduledValues(now);
      graph.lowpass.frequency.setTargetAtTime(240, now + 0.08, 0.28);

      graph.masterGain.gain.cancelScheduledValues(now);
      graph.masterGain.gain.setValueAtTime(Math.max(0.001, graph.masterGain.gain.value), now);
      graph.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + resolveDuration);

      graph.cleanupTimer = window.setTimeout(() => {
        teardownGraph(graph);
      }, Math.ceil((resolveDuration + 0.12) * 1000));
    } else {
      // Fast click-free abort fade-out (~170ms)
      const abortDuration = 0.17;
      graph.masterGain.gain.cancelScheduledValues(now);
      graph.masterGain.gain.setValueAtTime(Math.max(0.001, graph.masterGain.gain.value), now);
      graph.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + abortDuration);

      graph.cleanupTimer = window.setTimeout(() => {
        teardownGraph(graph);
      }, 220);
    }
  } catch {
    teardownGraph(graph);
  }
}

/**
 * Immediately stops and releases all processing audio nodes & timers.
 * Safe to invoke on component unmount or abrupt navigation.
 */
export function disposeProcessingAudio(): void {
  if (!activeGraph) return;
  const graph = activeGraph;
  activeGraph = null;
  teardownGraph(graph);
}
