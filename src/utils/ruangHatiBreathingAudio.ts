/**
 * Ruang Hati — Reference-Matched Guided Breathing Audio Engine (Offline Web Audio API)
 *
 * Acoustic Character (matched to the serene floating breathing reference):
 * - Whisper-soft airy breath breeze rising on Inhale (4s), resting softly on Hold (2s),
 *   and exhaling gently downward on Exhale (6s).
 * - Warm, luminous, mid-focused celestial pad (pure sine & soft triangle detuned pairs,
 *   centered in warm mids with a gentle upper halo — zero harsh buzz, zero sub-mud).
 * - Delicate pure-sine phase cue shimmer on Inhale / Hold / Exhale transitions.
 *
 * Signal-Integrity & Lifecycle Standards (matches v3.140 audit):
 * - Shares the single Ruang Hati AudioContext singleton (zero duplicate contexts).
 * - DC blocker (28Hz) -> headroom trim -> safety limiter -> post-limiter exact-0.0 shutdown gate.
 * - Seamless equal-power crossfaded pink noise buffer (zero loop ticks).
 * - Controlled 6-step fade-to-zero shutdown on exit, skip, mute, background, or unmount.
 */

import {
  cancelAndHoldParam,
  getRuangHatiSoundEnabled,
  getSharedRuangHatiAudioContext,
  getSoftPinkNoiseBuffer,
} from './ruangHatiAudio';

export type BreathingAudioPhase = 'countdown' | 'inhale' | 'pause' | 'exhale' | 'ready';

interface BreathingAudioGraph {
  id: number;
  ctx: AudioContext;
  finalOutputGain: GainNode;
  envelopeGain: GainNode;
  padFilter: BiquadFilterNode;
  padGain: GainNode;
  haloGain: GainNode;
  shimmerLfoGain: GainNode;
  breathFilter: BiquadFilterNode;
  breathGain: GainNode;
  cueBusGain: GainNode;
  oscillators: OscillatorNode[];
  bufferSources: AudioBufferSourceNode[];
  nodes: AudioNode[];
  cleanupTimer: number | null;
  stopping: boolean;
  disposed: boolean;
}

let activeBreathGraph: BreathingAudioGraph | null = null;
const retiringBreathGraphs = new Set<BreathingAudioGraph>();
let breathSeqId = 0;
let pendingBreathStart = false;
let pendingBreathToken = 0;
let desiredBreathPhase: BreathingAudioPhase = 'countdown';
let lifecycleBound = false;

function isHidden(): boolean {
  return typeof document !== 'undefined' && document.visibilityState === 'hidden';
}

function finalizeSilentBreathGraph(graph: BreathingAudioGraph): void {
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
      // Already stopped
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
      // Already stopped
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

  retiringBreathGraphs.delete(graph);
  if (activeBreathGraph && activeBreathGraph.id === graph.id) {
    activeBreathGraph = null;
  }
}

function shutdownBreathGraph(graph: BreathingAudioGraph, fadeOutSec = 0.42): void {
  if (graph.disposed) return;
  if (activeBreathGraph && activeBreathGraph.id === graph.id) {
    activeBreathGraph = null;
  }
  retiringBreathGraphs.add(graph);
  graph.stopping = true;

  if (graph.cleanupTimer !== null) {
    window.clearTimeout(graph.cleanupTimer);
    graph.cleanupTimer = null;
  }

  const { ctx } = graph;
  if (ctx.state === 'closed') {
    finalizeSilentBreathGraph(graph);
    return;
  }

  const now = ctx.currentTime;
  const duration = Math.max(0.045, Math.min(1.4, fadeOutSec));
  const softKneeAt = now + duration * 0.7;
  const fadeEnd = now + duration;
  const stopAt = fadeEnd + 0.045;

  try {
    cancelAndHoldParam(graph.shimmerLfoGain.gain, now, 0, 1);
    graph.shimmerLfoGain.gain.linearRampToValueAtTime(0, fadeEnd);

    [graph.padGain.gain, graph.haloGain.gain, graph.breathGain.gain, graph.cueBusGain.gain].forEach(
      (param) => {
        cancelAndHoldParam(param, now, 0, 1);
        param.linearRampToValueAtTime(0, fadeEnd);
      }
    );

    cancelAndHoldParam(graph.finalOutputGain.gain, now, 0, 1);
    const cur = Number.isFinite(graph.finalOutputGain.gain.value)
      ? Math.max(0, Math.min(1, graph.finalOutputGain.gain.value))
      : 1;
    if (cur > 0.002) {
      graph.finalOutputGain.gain.linearRampToValueAtTime(cur * 0.14, softKneeAt);
    }
    graph.finalOutputGain.gain.linearRampToValueAtTime(0, fadeEnd);
    graph.finalOutputGain.gain.setValueAtTime(0, stopAt);

    cancelAndHoldParam(graph.envelopeGain.gain, now, 0, 1);
    graph.envelopeGain.gain.linearRampToValueAtTime(0, fadeEnd);
    graph.envelopeGain.gain.setValueAtTime(0, stopAt);

    graph.oscillators.forEach((osc) => {
      try {
        osc.stop(stopAt);
      } catch {
        // Already scheduled earlier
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
    try {
      graph.finalOutputGain.gain.setValueAtTime(0, now);
    } catch {
      // Ignore
    }
  }

  graph.cleanupTimer = window.setTimeout(() => {
    finalizeSilentBreathGraph(graph);
  }, Math.ceil((duration + 0.14) * 1000));
}

function ensureBreathLifecycleGuards(): void {
  if (lifecycleBound || typeof window === 'undefined' || typeof document === 'undefined') return;
  lifecycleBound = true;

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      pendingBreathStart = false;
      pendingBreathToken++;
      if (activeBreathGraph) shutdownBreathGraph(activeBreathGraph, 0.055);
      Array.from(retiringBreathGraphs).forEach((g) => shutdownBreathGraph(g, 0.055));
    }
  });
  window.addEventListener('pagehide', () => {
    pendingBreathStart = false;
    pendingBreathToken++;
    if (activeBreathGraph) shutdownBreathGraph(activeBreathGraph, 0.05);
    Array.from(retiringBreathGraphs).forEach((g) => shutdownBreathGraph(g, 0.05));
  });
  document.addEventListener('freeze', () => {
    pendingBreathStart = false;
    pendingBreathToken++;
    if (activeBreathGraph) shutdownBreathGraph(activeBreathGraph, 0.05);
    Array.from(retiringBreathGraphs).forEach((g) => shutdownBreathGraph(g, 0.05));
  });
}

function schedulePhaseCue(
  graph: BreathingAudioGraph,
  phase: BreathingAudioPhase
): void {
  if (graph.stopping || graph.disposed || graph.ctx.state !== 'running') return;
  const { ctx } = graph;
  const now = ctx.currentTime + 0.015;

  // Delicate pure-sine harmonic cue tones matched to reference warmth (zero sharp attack)
  const cues: Partial<Record<BreathingAudioPhase, Array<{ freq: number; delay: number; peak: number; dur: number }>>> = {
    inhale: [
      { freq: 392.0, delay: 0, peak: 0.036, dur: 1.45 }, // G4
      { freq: 587.33, delay: 0.09, peak: 0.024, dur: 1.55 }, // D5 gentle rising fifth
    ],
    pause: [
      { freq: 523.25, delay: 0, peak: 0.022, dur: 1.25 }, // C5 serene steady hover
    ],
    exhale: [
      { freq: 493.88, delay: 0, peak: 0.028, dur: 1.6 }, // B4
      { freq: 329.63, delay: 0.11, peak: 0.026, dur: 1.75 }, // E4 warm settling descent
    ],
    ready: [
      { freq: 261.63, delay: 0, peak: 0.032, dur: 1.9 },
      { freq: 392.0, delay: 0.08, peak: 0.028, dur: 1.9 },
      { freq: 659.25, delay: 0.16, peak: 0.022, dur: 2.0 },
    ],
  };

  const notes = cues[phase];
  if (!notes) return;

  notes.forEach(({ freq, delay, peak, dur }) => {
    try {
      const startAt = now + delay;
      const endAt = startAt + dur;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);
      g.gain.setValueAtTime(0, startAt);
      g.gain.linearRampToValueAtTime(peak, startAt + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0004, endAt - 0.05);
      g.gain.linearRampToValueAtTime(0, endAt);
      osc.connect(g);
      g.connect(graph.cueBusGain);
      osc.onended = () => {
        try {
          osc.disconnect();
          g.disconnect();
        } catch {
          // Ignore
        }
      };
      osc.start(startAt);
      osc.stop(endAt + 0.02);
    } catch {
      // Ignore transient scheduling error
    }
  });
}

function applyBreathingPhaseEnvelope(
  graph: BreathingAudioGraph,
  phase: BreathingAudioPhase,
  playCue = true
): void {
  if (graph.stopping || graph.disposed) return;
  const now = graph.ctx.currentTime;

  try {
    if (phase === 'countdown') {
      graph.padFilter.frequency.setTargetAtTime(520, now, 0.45);
      graph.padGain.gain.setTargetAtTime(0.22, now, 0.55);
      graph.haloGain.gain.setTargetAtTime(0.05, now, 0.55);
      graph.breathFilter.frequency.setTargetAtTime(680, now, 0.4);
      graph.breathGain.gain.setTargetAtTime(0.045, now, 0.45);
      return;
    }

    if (phase === 'inhale') {
      // Smooth 4s airy rising breeze + blooming celestial warm-mid pad (matching 0.0s–3.5s of reference)
      cancelAndHoldParam(graph.breathFilter.frequency, now, 220, 2600);
      graph.breathFilter.frequency.exponentialRampToValueAtTime(1480, now + 3.4);
      cancelAndHoldParam(graph.breathGain.gain, now, 0, 0.4);
      graph.breathGain.gain.linearRampToValueAtTime(0.11, now + 1.55);
      graph.breathGain.gain.linearRampToValueAtTime(0.032, now + 3.9);

      cancelAndHoldParam(graph.padFilter.frequency, now, 280, 2400);
      graph.padFilter.frequency.exponentialRampToValueAtTime(1180, now + 3.6);
      graph.padGain.gain.setTargetAtTime(0.38, now, 0.9);
      graph.haloGain.gain.setTargetAtTime(0.14, now, 1.0);
    } else if (phase === 'pause') {
      // Serene floating warm glow during the 2s hold (steady luminous mids, minimal breeze)
      graph.breathGain.gain.setTargetAtTime(0.014, now, 0.35);
      graph.breathFilter.frequency.setTargetAtTime(760, now, 0.45);
      graph.padFilter.frequency.setTargetAtTime(1020, now, 0.55);
      graph.padGain.gain.setTargetAtTime(0.34, now, 0.5);
      graph.haloGain.gain.setTargetAtTime(0.16, now, 0.45);
    } else if (phase === 'exhale') {
      // Calm 6s descending exhale breeze + soft warm settling pad
      cancelAndHoldParam(graph.breathFilter.frequency, now, 220, 2400);
      graph.breathFilter.frequency.setValueAtTime(
        Math.max(460, Math.min(1800, graph.breathFilter.frequency.value || 980)),
        now
      );
      graph.breathFilter.frequency.exponentialRampToValueAtTime(340, now + 5.2);
      cancelAndHoldParam(graph.breathGain.gain, now, 0, 0.4);
      graph.breathGain.gain.linearRampToValueAtTime(0.088, now + 1.15);
      graph.breathGain.gain.linearRampToValueAtTime(0.016, now + 5.6);

      cancelAndHoldParam(graph.padFilter.frequency, now, 260, 2400);
      graph.padFilter.frequency.exponentialRampToValueAtTime(480, now + 5.4);
      graph.padGain.gain.setTargetAtTime(0.24, now, 1.3);
      graph.haloGain.gain.setTargetAtTime(0.065, now, 1.4);
    } else if (phase === 'ready') {
      // Peaceful quiet resting glow awaiting "Mulai berdoa"
      graph.breathGain.gain.setTargetAtTime(0.012, now, 0.6);
      graph.padFilter.frequency.setTargetAtTime(620, now, 0.85);
      graph.padGain.gain.setTargetAtTime(0.22, now, 0.9);
      graph.haloGain.gain.setTargetAtTime(0.09, now, 0.9);
    }

    if (playCue) {
      schedulePhaseCue(graph, phase);
    }
  } catch {
    // Ignore transient scheduling errors
  }
}

function buildAndStartBreathGraph(ctx: AudioContext, initialPhase: BreathingAudioPhase): void {
  if (activeBreathGraph && !activeBreathGraph.stopping && !activeBreathGraph.disposed) {
    applyBreathingPhaseEnvelope(activeBreathGraph, initialPhase, false);
    return;
  }

  if (activeBreathGraph) {
    shutdownBreathGraph(activeBreathGraph, 0.25);
  }

  const now = ctx.currentTime + 0.02;
  const id = ++breathSeqId;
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

  // Master audited output chain: DC Blocker -> Headroom -> Safety Limiter -> Post-Limiter Gate
  const finalOutputGain = trackNode(ctx.createGain());
  finalOutputGain.gain.setValueAtTime(1.0, now);
  finalOutputGain.connect(ctx.destination);

  const envelopeGain = trackNode(ctx.createGain());
  envelopeGain.gain.setValueAtTime(0, now);
  envelopeGain.gain.setTargetAtTime(1.0, now, 0.55); // Silky 1.6s perceptual swell-in
  envelopeGain.connect(finalOutputGain);

  const limiter = trackNode(ctx.createDynamicsCompressor());
  limiter.threshold.setValueAtTime(-5, now);
  limiter.knee.setValueAtTime(14, now);
  limiter.ratio.setValueAtTime(8, now);
  limiter.attack.setValueAtTime(0.005, now);
  limiter.release.setValueAtTime(0.2, now);
  limiter.connect(envelopeGain);

  const dcBlocker = trackNode(ctx.createBiquadFilter());
  dcBlocker.type = 'highpass';
  dcBlocker.frequency.setValueAtTime(32, now);
  dcBlocker.Q.setValueAtTime(0.5, now);
  dcBlocker.connect(limiter);

  const cueBusGain = trackNode(ctx.createGain());
  cueBusGain.gain.setValueAtTime(0.9, now);
  cueBusGain.connect(dcBlocker);

  // Subtle stereo spaciousness
  let spatialDest: AudioNode = dcBlocker;
  if (typeof ctx.createStereoPanner === 'function') {
    const panner = trackNode(ctx.createStereoPanner());
    panner.pan.setValueAtTime(0, now);
    panner.connect(dcBlocker);

    const panLfo = trackOsc(ctx.createOscillator());
    const panDepth = trackNode(ctx.createGain());
    panLfo.type = 'sine';
    panLfo.frequency.setValueAtTime(0.085, now);
    panDepth.gain.setValueAtTime(0.18, now);
    panLfo.connect(panDepth);
    panDepth.connect(panner.pan);
    panLfo.start(now);
    spatialDest = panner;
  }

  // 1. Warm Ethereal Celestial Pad (C3–G3–B3–D4–E4 floating open-voicing matching reference mids)
  const padFilter = trackNode(ctx.createBiquadFilter());
  padFilter.type = 'lowpass';
  padFilter.frequency.setValueAtTime(520, now);
  padFilter.Q.setValueAtTime(0.55, now);

  const padGain = trackNode(ctx.createGain());
  padGain.gain.setValueAtTime(0.22, now);
  padFilter.connect(padGain);
  padGain.connect(spatialDest);

  const padVoices: Array<{ freq: number; type: OscillatorType; mix: number; offset: number }> = [
    { freq: 130.81, type: 'sine', mix: 0.24, offset: 0.0 }, // C3 warm foundation
    { freq: 196.0, type: 'sine', mix: 0.22, offset: 0.005 }, // G3 open fifth
    { freq: 246.94, type: 'sine', mix: 0.14, offset: 0.011 }, // B3 dreamy major 7th
    { freq: 261.92, type: 'triangle', mix: 0.13, offset: 0.014 }, // C4 gently detuned warmth
    { freq: 329.63, type: 'sine', mix: 0.16, offset: 0.008 }, // E4 serene glow
    { freq: 392.42, type: 'sine', mix: 0.11, offset: 0.017 }, // G4 luminous floating twin
  ];

  padVoices.forEach(({ freq, type, mix, offset }) => {
    const osc = trackOsc(ctx.createOscillator());
    const g = trackNode(ctx.createGain());
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(mix, now);
    osc.connect(g);
    g.connect(padFilter);
    osc.start(now + offset);
  });

  // 2. Luminous Upper Sky Halo (G5–B5–D6 whisper-soft pure sine sparkle bed)
  const haloFilter = trackNode(ctx.createBiquadFilter());
  haloFilter.type = 'lowpass';
  haloFilter.frequency.setValueAtTime(1750, now);
  haloFilter.Q.setValueAtTime(0.5, now);

  const haloGain = trackNode(ctx.createGain());
  haloGain.gain.setValueAtTime(0.05, now);
  haloFilter.connect(haloGain);
  haloGain.connect(spatialDest);

  const shimmerLfo = trackOsc(ctx.createOscillator());
  const shimmerLfoGain = trackNode(ctx.createGain());
  shimmerLfo.type = 'sine';
  shimmerLfo.frequency.setValueAtTime(0.22, now);
  shimmerLfoGain.gain.setValueAtTime(0.015, now);
  shimmerLfo.connect(shimmerLfoGain);
  shimmerLfoGain.connect(haloGain.gain);
  shimmerLfo.start(now);

  [
    { freq: 587.33, mix: 0.42, offset: 0.004 }, // D5
    { freq: 783.99, mix: 0.34, offset: 0.012 }, // G5
    { freq: 987.77, mix: 0.24, offset: 0.019 }, // B5 delicate sky shimmer
  ].forEach(({ freq, mix, offset }) => {
    const osc = trackOsc(ctx.createOscillator());
    const g = trackNode(ctx.createGain());
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(mix, now);
    osc.connect(g);
    g.connect(haloFilter);
    osc.start(now + offset);
  });

  // 3. Breath-Synced Silky Air Layer (seamless circular-crossfaded pink noise)
  const noise = trackBuf(ctx.createBufferSource());
  noise.buffer = getSoftPinkNoiseBuffer(ctx, 4.0);
  noise.loop = true;

  const breathFilter = trackNode(ctx.createBiquadFilter());
  breathFilter.type = 'bandpass';
  breathFilter.Q.setValueAtTime(0.9, now);
  breathFilter.frequency.setValueAtTime(680, now);

  const breathGain = trackNode(ctx.createGain());
  breathGain.gain.setValueAtTime(0.04, now);

  noise.connect(breathFilter);
  breathFilter.connect(breathGain);
  breathGain.connect(spatialDest);
  noise.start(now);

  activeBreathGraph = {
    id,
    ctx,
    finalOutputGain,
    envelopeGain,
    padFilter,
    padGain,
    haloGain,
    shimmerLfoGain,
    breathFilter,
    breathGain,
    cueBusGain,
    oscillators,
    bufferSources,
    nodes,
    cleanupTimer: null,
    stopping: false,
    disposed: false,
  };

  applyBreathingPhaseEnvelope(activeBreathGraph, initialPhase, initialPhase !== 'countdown');
}

export function startBreathingGuideAudio(initialPhase: BreathingAudioPhase = 'countdown'): void {
  ensureBreathLifecycleGuards();
  desiredBreathPhase = initialPhase;
  if (!getRuangHatiSoundEnabled() || isHidden()) return;

  if (activeBreathGraph && !activeBreathGraph.stopping && !activeBreathGraph.disposed) {
    applyBreathingPhaseEnvelope(activeBreathGraph, initialPhase, false);
    return;
  }

  try {
    const ctx = getSharedRuangHatiAudioContext();
    if (!ctx) return;

    const myToken = ++pendingBreathToken;
    pendingBreathStart = true;

    const state = ctx.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      ctx
        .resume()
        .then(() => {
          if (
            pendingBreathStart &&
            myToken === pendingBreathToken &&
            getRuangHatiSoundEnabled() &&
            !isHidden() &&
            ctx.state === 'running'
          ) {
            pendingBreathStart = false;
            buildAndStartBreathGraph(ctx, desiredBreathPhase);
          }
        })
        .catch(() => {});
      return;
    }

    if (ctx.state !== 'running') return;
    pendingBreathStart = false;
    buildAndStartBreathGraph(ctx, desiredBreathPhase);
  } catch {
    // Silent graceful fallback
  }
}

export function setBreathingAudioPhase(phase: BreathingAudioPhase): void {
  desiredBreathPhase = phase;
  if (!getRuangHatiSoundEnabled() || isHidden()) return;

  if (!activeBreathGraph || activeBreathGraph.stopping || activeBreathGraph.disposed) {
    startBreathingGuideAudio(phase);
    return;
  }

  applyBreathingPhaseEnvelope(activeBreathGraph, phase, phase !== 'countdown');
}

export function stopBreathingGuideAudio(fadeOutSec = 0.42): void {
  pendingBreathStart = false;
  pendingBreathToken++;

  if (activeBreathGraph) {
    shutdownBreathGraph(activeBreathGraph, fadeOutSec);
  }
  if (retiringBreathGraphs.size > 0) {
    Array.from(retiringBreathGraphs).forEach((g) => {
      shutdownBreathGraph(g, Math.min(0.32, fadeOutSec));
    });
  }
}
