/**
 * Ruang Hati — Refined Dual-Identity Futuristic AI Audio Engine
 *
 * Implements two distinct, ultra-smooth, warm, deep, and comfortable audio experiences
 * synthesized locally via Web Audio API (zero harshness, zero sawtooth grit, zero distortion,
 * zero loud impacts, single shared AudioContext, zero duplicate/overlapping loops):
 *
 * 1. MOOD SELECTION — CONTINUOUS AMBIENT AI LOOP
 *    - startMoodAmbient() / stopMoodAmbient(fadeSec?)
 *    - Warm floating synthesizer pad ("Woooooo... ooooo... woooom...") with pure sine sub-bass,
 *      soft triangle warmth, slow organic beating, gentle low-pass breathing, and airy texture.
 *    - Plays seamlessly across all mood/need/intention/duration questions without restarting.
 *
 * 2. PRAYER GENERATION — AI PROCESSING ATMOSPHERE
 *    - startPrayerGenerationSound() / updateGenerationSound(intensity) / stopPrayerGenerationSound(mode)
 *    - More technologically expressive yet refined warm electronic resonance, smooth sub-bass,
 *      evolving filter sweep, delicate pure-sine crystalline shimmer, and serene tonal resolution.
 */

import {
  getRuangHatiSoundEnabled,
  getSharedRuangHatiAudioContext,
} from './ruangHatiAudio';

interface ContinuousAudioGraph {
  id: number;
  ctx: AudioContext;
  masterGain: GainNode;
  oscillators: OscillatorNode[];
  bufferSources: AudioBufferSourceNode[];
  nodes: AudioNode[];
  cleanupTimer: number | null;
  stopping: boolean;
}

interface GenerationAudioGraph extends ContinuousAudioGraph {
  lowpass: BiquadFilterNode;
  shimmerBus: GainNode;
  subOsc: OscillatorNode;
  bodyOscA: OscillatorNode;
  bodyOscB: OscillatorNode;
  fifthOsc: OscillatorNode;
  octaveOsc: OscillatorNode;
  shimmerOscs: OscillatorNode[];
}

let activeMoodGraph: ContinuousAudioGraph | null = null;
let moodPendingStart = false;
let moodSequenceId = 0;

let activeGenerationGraph: GenerationAudioGraph | null = null;
let generationPendingStart = false;
let generationSequenceId = 0;

let pinkNoiseBufferCache: AudioBuffer | null = null;

function getSoftAirNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (pinkNoiseBufferCache && pinkNoiseBufferCache.sampleRate === ctx.sampleRate) {
    return pinkNoiseBufferCache;
  }
  const length = Math.floor(ctx.sampleRate * 3.0);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Warm pink-tinted noise for ultra-soft airy atmosphere
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.025;
    b1 = 0.985 * b1 + white * 0.028;
    b2 = 0.950 * b2 + white * 0.040;
    data[i] = (b0 + b1 + b2) * 0.55;
  }
  pinkNoiseBufferCache = buffer;
  return buffer;
}

function teardownGraph(
  graph: ContinuousAudioGraph,
  kind: 'mood' | 'generation'
): void {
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

  if (kind === 'mood' && activeMoodGraph && activeMoodGraph.id === graph.id) {
    activeMoodGraph = null;
  }
  if (
    kind === 'generation' &&
    activeGenerationGraph &&
    activeGenerationGraph.id === graph.id
  ) {
    activeGenerationGraph = null;
  }
}

function createGentleLimiter(
  ctx: AudioContext,
  now: number,
  trackNode: <T extends AudioNode>(n: T) => T
): DynamicsCompressorNode {
  const comp = trackNode(ctx.createDynamicsCompressor());
  comp.threshold.setValueAtTime(-10, now);
  comp.knee.setValueAtTime(24, now);
  comp.ratio.setValueAtTime(2.2, now);
  comp.attack.setValueAtTime(0.025, now);
  comp.release.setValueAtTime(0.32, now);
  comp.connect(ctx.destination);
  return comp;
}

/* ============================================================================
   1. MOOD SELECTION — CONTINUOUS AMBIENT AI LOOP
   Soft, floating, warm futuristic ambient pad ("Woooooo... ooooo... woooom...")
   ============================================================================ */

function buildAndStartMoodAmbient(ctx: AudioContext): void {
  // Never restart or overlap if already playing cleanly
  if (activeMoodGraph && !activeMoodGraph.stopping) {
    return;
  }

  const now = ctx.currentTime + 0.02;
  const id = ++moodSequenceId;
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

  const limiter = createGentleLimiter(ctx, now, trackNode);

  // Comfortable, soft, warm master volume with long gentle fade-in (1.25s)
  const masterGain = trackNode(ctx.createGain());
  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.linearRampToValueAtTime(0.24, now + 1.25);
  masterGain.connect(limiter);

  // Subtle slow stereo width drift (if supported)
  let spatialDest: AudioNode = masterGain;
  if (typeof ctx.createStereoPanner === 'function') {
    const panner = trackNode(ctx.createStereoPanner());
    panner.pan.setValueAtTime(0, now);
    panner.connect(masterGain);

    const panLfo = trackOsc(ctx.createOscillator());
    const panDepth = trackNode(ctx.createGain());
    panLfo.type = 'sine';
    panLfo.frequency.setValueAtTime(0.08, now);
    panDepth.gain.setValueAtTime(0.16, now);
    panLfo.connect(panDepth);
    panDepth.connect(panner.pan);
    panLfo.start(now);

    spatialDest = panner;
  }

  // 1. Soft, rounded pure sine sub-bass (65.41Hz C2)
  const subOsc = trackOsc(ctx.createOscillator());
  const subGain = trackNode(ctx.createGain());
  subOsc.type = 'sine';
  subOsc.frequency.setValueAtTime(65.41, now);
  subGain.gain.setValueAtTime(0.36, now);
  subOsc.connect(subGain);
  subGain.connect(masterGain);
  subOsc.start(now);

  // Gentle low-pass filter (low Q = 0.62 -> zero resonant harshness)
  const warmFilter = trackNode(ctx.createBiquadFilter());
  warmFilter.type = 'lowpass';
  warmFilter.frequency.setValueAtTime(320, now);
  warmFilter.Q.setValueAtTime(0.62, now);
  warmFilter.connect(spatialDest);

  // 2. Warm rounded bass body (triangle 130.81Hz + gently detuned sine 131.14Hz for slow floating waves)
  const bodyTri = trackOsc(ctx.createOscillator());
  const bodyTriGain = trackNode(ctx.createGain());
  bodyTri.type = 'triangle';
  bodyTri.frequency.setValueAtTime(130.81, now);
  bodyTriGain.gain.setValueAtTime(0.20, now);
  bodyTri.connect(bodyTriGain);
  bodyTriGain.connect(warmFilter);
  bodyTri.start(now);

  const bodySine = trackOsc(ctx.createOscillator());
  const bodySineGain = trackNode(ctx.createGain());
  bodySine.type = 'sine';
  bodySine.frequency.setValueAtTime(131.14, now);
  bodySineGain.gain.setValueAtTime(0.16, now);
  bodySine.connect(bodySineGain);
  bodySineGain.connect(warmFilter);
  bodySine.start(now);

  // Open warm fifth (196.00Hz G3) pure sine
  const fifthOsc = trackOsc(ctx.createOscillator());
  const fifthGain = trackNode(ctx.createGain());
  fifthOsc.type = 'sine';
  fifthOsc.frequency.setValueAtTime(196.0, now);
  fifthGain.gain.setValueAtTime(0.11, now);
  fifthOsc.connect(fifthGain);
  fifthGain.connect(warmFilter);
  fifthOsc.start(now);

  // 3. Floating futuristic harmonic veil (D4 293.66Hz + G4 392.00Hz slowly breathing)
  const airFilter = trackNode(ctx.createBiquadFilter());
  airFilter.type = 'lowpass';
  airFilter.frequency.setValueAtTime(860, now);
  airFilter.Q.setValueAtTime(0.55, now);

  const airBreathGain = trackNode(ctx.createGain());
  airBreathGain.gain.setValueAtTime(0.048, now);
  airFilter.connect(airBreathGain);
  airBreathGain.connect(spatialDest);

  [293.66, 392.0].forEach((freq, idx) => {
    const osc = trackOsc(ctx.createOscillator());
    const g = trackNode(ctx.createGain());
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(idx === 0 ? 0.62 : 0.38, now);
    osc.connect(g);
    g.connect(airFilter);
    osc.start(now);
  });

  // 4. Slow asynchronous LFOs so the ambient loop organically evolves without obvious repetition
  const pitchLfo = trackOsc(ctx.createOscillator());
  const pitchLfoSub = trackNode(ctx.createGain());
  const pitchLfoBody = trackNode(ctx.createGain());
  pitchLfo.type = 'sine';
  pitchLfo.frequency.setValueAtTime(0.11, now); // ~9s gentle float
  pitchLfoSub.gain.setValueAtTime(0.45, now);
  pitchLfoBody.gain.setValueAtTime(0.9, now);
  pitchLfo.connect(pitchLfoSub);
  pitchLfo.connect(pitchLfoBody);
  pitchLfoSub.connect(subOsc.frequency);
  pitchLfoBody.connect(bodyTri.frequency);
  pitchLfo.start(now);

  const filterLfo = trackOsc(ctx.createOscillator());
  const filterLfoGain = trackNode(ctx.createGain());
  filterLfo.type = 'sine';
  filterLfo.frequency.setValueAtTime(0.15, now); // ~6.7s soft warmth swell
  filterLfoGain.gain.setValueAtTime(85, now);
  filterLfo.connect(filterLfoGain);
  filterLfoGain.connect(warmFilter.frequency);
  filterLfo.start(now);

  const airLfo = trackOsc(ctx.createOscillator());
  const airLfoGain = trackNode(ctx.createGain());
  airLfo.type = 'sine';
  airLfo.frequency.setValueAtTime(0.09, now); // ~11s airy float
  airLfoGain.gain.setValueAtTime(0.024, now);
  airLfo.connect(airLfoGain);
  airLfoGain.connect(airBreathGain.gain);
  airLfo.start(now);

  // 5. Barely-audible airy mist texture for modern AI assistant space
  const noise = trackBuf(ctx.createBufferSource());
  noise.buffer = getSoftAirNoiseBuffer(ctx);
  noise.loop = true;
  const noiseBand = trackNode(ctx.createBiquadFilter());
  noiseBand.type = 'bandpass';
  noiseBand.frequency.setValueAtTime(560, now);
  noiseBand.Q.setValueAtTime(0.65, now);
  const noiseGain = trackNode(ctx.createGain());
  noiseGain.gain.setValueAtTime(0.014, now);
  noise.connect(noiseBand);
  noiseBand.connect(noiseGain);
  noiseGain.connect(spatialDest);
  noise.start(now);

  activeMoodGraph = {
    id,
    ctx,
    masterGain,
    oscillators,
    bufferSources,
    nodes,
    cleanupTimer: null,
    stopping: false,
  };
}

/**
 * Starts the continuous, soft, floating ambient AI loop for Mood/Question selection.
 * Safe to call repeatedly — will never duplicate or restart if already running.
 */
export function startMoodAmbient(): void {
  if (!getRuangHatiSoundEnabled()) return;
  if (activeMoodGraph && !activeMoodGraph.stopping) return;

  try {
    const ctx = getSharedRuangHatiAudioContext();
    if (!ctx) return;

    moodPendingStart = true;

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (moodPendingStart && getRuangHatiSoundEnabled()) {
            moodPendingStart = false;
            buildAndStartMoodAmbient(ctx);
          }
        })
        .catch(() => {
          // Will start automatically once a user gesture unlocks AudioContext
        });
      return;
    }

    moodPendingStart = false;
    buildAndStartMoodAmbient(ctx);
  } catch {
    // Graceful silent fallback
  }
}

/**
 * Smoothly fades out and tears down the mood-selection ambient loop.
 */
export function stopMoodAmbient(fadeOutSec = 0.85): void {
  moodPendingStart = false;
  const graph = activeMoodGraph;
  if (!graph || graph.stopping) return;

  graph.stopping = true;
  const { ctx } = graph;
  const now = ctx.currentTime;
  const duration = Math.max(0.12, fadeOutSec);

  try {
    graph.masterGain.gain.cancelScheduledValues(now);
    const currentGain = Math.max(0.0008, graph.masterGain.gain.value);
    graph.masterGain.gain.setValueAtTime(currentGain, now);
    graph.masterGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    graph.cleanupTimer = window.setTimeout(() => {
      teardownGraph(graph, 'mood');
    }, Math.ceil((duration + 0.08) * 1000));
  } catch {
    teardownGraph(graph, 'mood');
  }
}

/* ============================================================================
   2. PRAYER GENERATION SOUND — AI PROCESSING ATMOSPHERE
   Distinct, refined, warm electronic resonance + delicate pure-sine shimmer
   ============================================================================ */

function buildAndStartGenerationGraph(ctx: AudioContext): void {
  // Prevent overlapping generation audio instances
  if (activeGenerationGraph) {
    stopPrayerGenerationSound('abort');
  }

  const now = ctx.currentTime + 0.02;
  const id = ++generationSequenceId;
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

  const limiter = createGentleLimiter(ctx, now, trackNode);

  // Smooth warm fade-in (0.80s) for seamless crossfade from mood ambient
  const masterGain = trackNode(ctx.createGain());
  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.linearRampToValueAtTime(0.27, now + 0.80);
  masterGain.connect(limiter);

  // Gentle stereo spatial motion
  let spatialDest: AudioNode = masterGain;
  if (typeof ctx.createStereoPanner === 'function') {
    const panner = trackNode(ctx.createStereoPanner());
    panner.pan.setValueAtTime(0, now);
    panner.connect(masterGain);

    const panLfo = trackOsc(ctx.createOscillator());
    const panDepth = trackNode(ctx.createGain());
    panLfo.type = 'sine';
    panLfo.frequency.setValueAtTime(0.19, now);
    panDepth.gain.setValueAtTime(0.18, now);
    panLfo.connect(panDepth);
    panDepth.connect(panner.pan);
    panLfo.start(now);

    spatialDest = panner;
  }

  // Smooth, non-resonant lowpass filter (Q = 0.72 -> velvety warm electronic tone, zero harshness)
  const lowpass = trackNode(ctx.createBiquadFilter());
  lowpass.type = 'lowpass';
  lowpass.frequency.setValueAtTime(240, now);
  lowpass.frequency.exponentialRampToValueAtTime(450, now + 0.85);
  lowpass.Q.setValueAtTime(0.72, now);
  lowpass.connect(spatialDest);

  // 1. Deep, smooth, rounded sine sub-bass (65.41Hz C2 — zero boom, pure warmth)
  const subOsc = trackOsc(ctx.createOscillator());
  const subGain = trackNode(ctx.createGain());
  subOsc.type = 'sine';
  subOsc.frequency.setValueAtTime(65.41, now);
  subGain.gain.setValueAtTime(0.34, now);
  subOsc.connect(subGain);
  subGain.connect(masterGain);
  subOsc.start(now);

  // 2. Warm layered synthesizer body (soft triangle + pure sine harmonics, ZERO sawtooth/distortion)
  const bodyOscA = trackOsc(ctx.createOscillator());
  const bodyGainA = trackNode(ctx.createGain());
  bodyOscA.type = 'triangle';
  bodyOscA.frequency.setValueAtTime(130.81, now); // C3
  bodyGainA.gain.setValueAtTime(0.20, now);
  bodyOscA.connect(bodyGainA);
  bodyGainA.connect(lowpass);
  bodyOscA.start(now);

  const bodyOscB = trackOsc(ctx.createOscillator());
  const bodyGainB = trackNode(ctx.createGain());
  bodyOscB.type = 'sine';
  bodyOscB.frequency.setValueAtTime(131.24, now); // Gentle organic slow chorus movement
  bodyGainB.gain.setValueAtTime(0.14, now);
  bodyOscB.connect(bodyGainB);
  bodyGainB.connect(lowpass);
  bodyOscB.start(now);

  const fifthOsc = trackOsc(ctx.createOscillator());
  const fifthGain = trackNode(ctx.createGain());
  fifthOsc.type = 'triangle';
  fifthOsc.frequency.setValueAtTime(196.0, now); // G3
  fifthGain.gain.setValueAtTime(0.11, now);
  fifthOsc.connect(fifthGain);
  fifthGain.connect(lowpass);
  fifthOsc.start(now);

  const octaveOsc = trackOsc(ctx.createOscillator());
  const octaveGain = trackNode(ctx.createGain());
  octaveOsc.type = 'sine';
  octaveOsc.frequency.setValueAtTime(261.63, now); // C4
  octaveGain.gain.setValueAtTime(0.068, now);
  octaveOsc.connect(octaveGain);
  octaveGain.connect(lowpass);
  octaveOsc.start(now);

  // 3. Smooth evolving LFOs (gentle pitch breath + warm filter wave, zero loud pulses)
  const pitchLfo = trackOsc(ctx.createOscillator());
  const pitchSubDepth = trackNode(ctx.createGain());
  const pitchBodyDepth = trackNode(ctx.createGain());
  pitchLfo.type = 'sine';
  pitchLfo.frequency.setValueAtTime(0.23, now);
  pitchSubDepth.gain.setValueAtTime(0.62, now);
  pitchBodyDepth.gain.setValueAtTime(1.25, now);
  pitchLfo.connect(pitchSubDepth);
  pitchLfo.connect(pitchBodyDepth);
  pitchSubDepth.connect(subOsc.frequency);
  pitchBodyDepth.connect(bodyOscA.frequency);
  pitchLfo.start(now);

  const filterLfo = trackOsc(ctx.createOscillator());
  const filterLfoGain = trackNode(ctx.createGain());
  filterLfo.type = 'sine';
  filterLfo.frequency.setValueAtTime(0.31, now);
  filterLfoGain.gain.setValueAtTime(92, now);
  filterLfo.connect(filterLfoGain);
  filterLfoGain.connect(lowpass.frequency);
  filterLfo.start(now);

  // 4. Delicate futuristic digital shimmer (pure sine overtones through velvety lowpass — zero metallic clang)
  const shimmerFilter = trackNode(ctx.createBiquadFilter());
  shimmerFilter.type = 'lowpass';
  shimmerFilter.frequency.setValueAtTime(1750, now);
  shimmerFilter.Q.setValueAtTime(0.55, now);

  const shimmerBus = trackNode(ctx.createGain());
  shimmerBus.gain.setValueAtTime(0.0001, now);
  shimmerBus.gain.linearRampToValueAtTime(0.032, now + 0.9);
  shimmerFilter.connect(shimmerBus);
  shimmerBus.connect(spatialDest);

  const shimmerFreqs = [587.33, 783.99, 1046.5]; // D5, G5, C6 luminous open suspension
  const shimmerWeights = [0.46, 0.34, 0.20];
  const shimmerOscs: OscillatorNode[] = [];

  shimmerFreqs.forEach((freq, idx) => {
    const osc = trackOsc(ctx.createOscillator());
    const g = trackNode(ctx.createGain());
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(shimmerWeights[idx], now);
    osc.connect(g);
    g.connect(shimmerFilter);
    osc.start(now);
    shimmerOscs.push(osc);
  });

  // Gentle shimmer breath LFO
  const shimmerLfo = trackOsc(ctx.createOscillator());
  const shimmerLfoGain = trackNode(ctx.createGain());
  shimmerLfo.type = 'sine';
  shimmerLfo.frequency.setValueAtTime(0.42, now);
  shimmerLfoGain.gain.setValueAtTime(0.012, now);
  shimmerLfo.connect(shimmerLfoGain);
  shimmerLfoGain.connect(shimmerBus.gain);
  shimmerLfo.start(now);

  // Subtle spacious airy breath bed
  const noise = trackBuf(ctx.createBufferSource());
  noise.buffer = getSoftAirNoiseBuffer(ctx);
  noise.loop = true;
  const noiseBand = trackNode(ctx.createBiquadFilter());
  noiseBand.type = 'bandpass';
  noiseBand.frequency.setValueAtTime(760, now);
  noiseBand.Q.setValueAtTime(0.75, now);
  const noiseGain = trackNode(ctx.createGain());
  noiseGain.gain.setValueAtTime(0.014, now);
  noise.connect(noiseBand);
  noiseBand.connect(noiseGain);
  noiseGain.connect(spatialDest);
  noise.start(now);

  activeGenerationGraph = {
    id,
    ctx,
    masterGain,
    lowpass,
    shimmerBus,
    subOsc,
    bodyOscA,
    bodyOscB,
    fifthOsc,
    octaveOsc,
    shimmerOscs,
    oscillators,
    bufferSources,
    nodes,
    cleanupTimer: null,
    stopping: false,
  };
}

/**
 * Starts the expressive yet soft and warm AI prayer generation atmosphere.
 */
export function startPrayerGenerationSound(): void {
  if (!getRuangHatiSoundEnabled()) return;

  try {
    const ctx = getSharedRuangHatiAudioContext();
    if (!ctx) return;

    generationPendingStart = true;

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (generationPendingStart && getRuangHatiSoundEnabled()) {
            generationPendingStart = false;
            buildAndStartGenerationGraph(ctx);
          }
        })
        .catch(() => {});
      return;
    }

    generationPendingStart = false;
    buildAndStartGenerationGraph(ctx);
  } catch {
    // Graceful silent fallback
  }
}

/**
 * Smoothly evolves pitch warmth, filter sweep, and delicate digital shimmer
 * across the generation sequence (intensity: 0.0 -> 1.0).
 */
export function updateGenerationSound(rawIntensity: number): void {
  const graph = activeGenerationGraph;
  if (!graph || graph.stopping) return;

  try {
    const clamped = Math.max(0, Math.min(1, rawIntensity));
    const now = graph.ctx.currentTime;
    const smoothTime = 0.22;

    // Gentle, graceful pitch elevation (+4.5% smooth lift — warm, never sharp)
    const pitchFactor = 1 + clamped * 0.045;
    graph.subOsc.frequency.setTargetAtTime(65.41 * pitchFactor, now, smoothTime);
    graph.bodyOscA.frequency.setTargetAtTime(130.81 * pitchFactor, now, smoothTime);
    graph.bodyOscB.frequency.setTargetAtTime(131.24 * pitchFactor, now, smoothTime);
    graph.fifthOsc.frequency.setTargetAtTime(196.0 * pitchFactor, now, smoothTime);
    graph.octaveOsc.frequency.setTargetAtTime(261.63 * pitchFactor, now, smoothTime);

    const baseShimmerFreqs = [587.33, 783.99, 1046.5];
    graph.shimmerOscs.forEach((osc, idx) => {
      osc.frequency.setTargetAtTime(
        baseShimmerFreqs[idx] * pitchFactor,
        now,
        smoothTime
      );
    });

    // Smooth low-pass warmth opening (440Hz -> 920Hz) & delicate shimmer glow
    graph.lowpass.frequency.setTargetAtTime(440 + clamped * 480, now, smoothTime);
    graph.shimmerBus.gain.setTargetAtTime(0.032 + clamped * 0.036, now, smoothTime);
    graph.masterGain.gain.setTargetAtTime(0.27 + clamped * 0.06, now, smoothTime);
  } catch {
    // Ignore transient scheduling issues
  }
}

/**
 * Stops the prayer generation sound cleanly:
 * - 'resolve': gentle serene tonal resolution + delicate shimmering tail + gradual bass fade-out
 * - 'abort': quick click-free fade-out on navigation away / mute / cancellation
 */
export function stopPrayerGenerationSound(
  mode: 'resolve' | 'abort' = 'resolve'
): void {
  generationPendingStart = false;
  const graph = activeGenerationGraph;
  if (!graph || graph.stopping) return;

  graph.stopping = true;
  const { ctx } = graph;
  const now = ctx.currentTime;

  try {
    if (mode === 'resolve') {
      const resolveDuration = 1.35;

      // Gently settle bass pitch home and soften lowpass warmth
      graph.subOsc.frequency.cancelScheduledValues(now);
      graph.subOsc.frequency.setTargetAtTime(65.41, now, 0.18);
      graph.bodyOscA.frequency.cancelScheduledValues(now);
      graph.bodyOscA.frequency.setTargetAtTime(130.81, now, 0.18);
      graph.bodyOscB.frequency.cancelScheduledValues(now);
      graph.bodyOscB.frequency.setTargetAtTime(130.81, now, 0.20);
      graph.fifthOsc.frequency.cancelScheduledValues(now);
      graph.fifthOsc.frequency.setTargetAtTime(196.0, now, 0.18);
      graph.octaveOsc.frequency.cancelScheduledValues(now);
      graph.octaveOsc.frequency.setTargetAtTime(261.63, now, 0.18);

      graph.lowpass.frequency.cancelScheduledValues(now);
      graph.lowpass.frequency.setTargetAtTime(210, now + 0.06, 0.34);

      // Gentle serene Cmaj9 tonal resolution + delicate high shimmer
      const resolveMaster = ctx.createGain();
      resolveMaster.gain.setValueAtTime(0.0001, now);
      resolveMaster.gain.linearRampToValueAtTime(0.14, now + 0.22);
      resolveMaster.gain.exponentialRampToValueAtTime(
        0.0001,
        now + resolveDuration
      );
      resolveMaster.connect(ctx.destination);
      graph.nodes.push(resolveMaster);

      const chordNotes = [
        { freq: 261.63, delay: 0.0, weight: 0.34 }, // C4
        { freq: 329.63, delay: 0.04, weight: 0.28 }, // E4
        { freq: 392.0, delay: 0.08, weight: 0.24 }, // G4
        { freq: 587.33, delay: 0.12, weight: 0.18 }, // D5
        { freq: 1174.66, delay: 0.16, weight: 0.09 }, // D6 delicate shimmer
      ];

      chordNotes.forEach(({ freq, delay, weight }) => {
        const startAt = now + delay;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, startAt);
        g.gain.setValueAtTime(0.0001, startAt);
        g.gain.linearRampToValueAtTime(weight, startAt + 0.20);
        g.gain.exponentialRampToValueAtTime(0.0001, now + resolveDuration);
        osc.connect(g);
        g.connect(resolveMaster);
        osc.start(startAt);
        osc.stop(now + resolveDuration + 0.05);
        graph.oscillators.push(osc);
        graph.nodes.push(g);
      });

      // Gradually lower bass & drone intensity smoothly into silence
      graph.masterGain.gain.cancelScheduledValues(now);
      const currentMaster = Math.max(0.001, graph.masterGain.gain.value);
      graph.masterGain.gain.setValueAtTime(currentMaster, now);
      graph.masterGain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + resolveDuration
      );

      graph.cleanupTimer = window.setTimeout(() => {
        teardownGraph(graph, 'generation');
      }, Math.ceil((resolveDuration + 0.12) * 1000));
    } else {
      const abortDuration = 0.18;
      graph.masterGain.gain.cancelScheduledValues(now);
      const currentMaster = Math.max(0.001, graph.masterGain.gain.value);
      graph.masterGain.gain.setValueAtTime(currentMaster, now);
      graph.masterGain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + abortDuration
      );

      graph.cleanupTimer = window.setTimeout(() => {
        teardownGraph(graph, 'generation');
      }, 230);
    }
  } catch {
    teardownGraph(graph, 'generation');
  }
}

/**
 * Immediately stops and releases both Mood Ambient and Prayer Generation audio graphs.
 * Safe to call on unmount or abrupt exit.
 */
export function disposeProcessingAudio(): void {
  moodPendingStart = false;
  generationPendingStart = false;

  if (activeMoodGraph) {
    const g = activeMoodGraph;
    activeMoodGraph = null;
    teardownGraph(g, 'mood');
  }
  if (activeGenerationGraph) {
    const g = activeGenerationGraph;
    activeGenerationGraph = null;
    teardownGraph(g, 'generation');
  }
}

// Clean aliases matching previous exports if referenced elsewhere
export const startProcessingSound = startPrayerGenerationSound;
export const updateProcessingIntensity = updateGenerationSound;
export const stopProcessingSound = stopPrayerGenerationSound;
