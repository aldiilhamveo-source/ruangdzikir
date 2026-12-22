/**
 * Ruang Hati — Custom Offline Web Audio Sound Identity
 * Synthesizes soft, warm, atmospheric sound textures locally via Web Audio API.
 *
 * Audio Engineering Architecture:
 * - Single shared AudioContext singleton (prevents duplicate contexts across re-opens).
 * - Shared SFX master bus -> safety limiter -> destination (prevents clipping when SFX overlap).
 * - All one-shot envelopes terminate cleanly at exact 0.0 and auto-disconnect on `onended`.
 * - Seamless circular-crossfaded pink noise buffer (zero loop seam ticks).
 * - Graceful fade-out & silence tracking on exit/backgrounding (zero shutdown clicks or "TETTT").
 */

const SOUND_PREF_KEY = 'ruangDzikir_ruangHatiSound_v1';

let rhAudioCtx: AudioContext | null = null;
let sfxBusCtx: AudioContext | null = null;
let sfxMasterGain: GainNode | null = null;
let sfxSafetyLimiter: DynamicsCompressorNode | null = null;
let noiseBufferCache: AudioBuffer | null = null;
let softPinkPcmCache: { sampleRate: number; durationSec: number; samples: Float32Array } | null = null;

const activeSfxSources = new Set<AudioScheduledSourceNode>();
let sfxFadeTimer: number | null = null;
let lastGuideTapAt = 0;

export function getRuangHatiSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SOUND_PREF_KEY);
    if (raw === null) return true;
    return raw !== 'false' && raw !== '"false"';
  } catch {
    return true;
  }
}

export function setRuangHatiSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_PREF_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore storage quota errors
  }
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!rhAudioCtx || rhAudioCtx.state === 'closed') {
    try {
      rhAudioCtx = new AudioCtx({ latencyHint: 'playback' });
    } catch {
      rhAudioCtx = new AudioCtx();
    }
    sfxBusCtx = null;
    sfxMasterGain = null;
    sfxSafetyLimiter = null;
    noiseBufferCache = null;
  }
  return rhAudioCtx;
}

export function getSharedRuangHatiAudioContext(): AudioContext | null {
  return getContext();
}

/**
 * Hard teardown for iOS PWA lifecycle protection:
 * Stops active SFX sources, disconnects bus nodes, calls ctx.close() (NOT suspend()),
 * and resets the singleton reference to null so the next foreground entry builds a
 * completely fresh AudioContext with zero residual oscillator buffer glitch ("tetttt").
 */
export function closeAndResetSharedRuangHatiAudioContext(): void {
  if (sfxFadeTimer !== null) {
    window.clearTimeout(sfxFadeTimer);
    sfxFadeTimer = null;
  }

  for (const src of activeSfxSources) {
    try {
      src.onended = null;
      src.stop();
    } catch {
      // Ignore already stopped source
    }
    try {
      src.disconnect();
    } catch {
      // Ignore already disconnected source
    }
  }
  activeSfxSources.clear();

  if (sfxMasterGain) {
    try {
      sfxMasterGain.disconnect();
    } catch {
      // Ignore
    }
  }
  if (sfxSafetyLimiter) {
    try {
      sfxSafetyLimiter.disconnect();
    } catch {
      // Ignore
    }
  }

  const ctx = rhAudioCtx;
  rhAudioCtx = null;
  sfxBusCtx = null;
  sfxMasterGain = null;
  sfxSafetyLimiter = null;
  noiseBufferCache = null;

  if (ctx && ctx.state !== 'closed') {
    try {
      void ctx.close().catch(() => {});
    } catch {
      // Ignore close errors
    }
  }
}

/**
 * Click-free AudioParam hold helper.
 * Preserves the exact live interpolated parameter value when cancelling active automation.
 */
export function cancelAndHoldParam(
  param: AudioParam,
  now: number,
  fallbackClampMin = 0,
  fallbackClampMax = 1
): void {
  const withHold = param as AudioParam & {
    cancelAndHoldAtTime?: (cancelTime: number) => AudioParam;
  };
  if (typeof withHold.cancelAndHoldAtTime === 'function') {
    try {
      withHold.cancelAndHoldAtTime(now);
      return;
    } catch {
      // Fall through to safe clamp-and-pin
    }
  }
  const current = Number.isFinite(param.value)
    ? Math.max(fallbackClampMin, Math.min(fallbackClampMax, param.value))
    : fallbackClampMin;
  try {
    param.cancelScheduledValues(now);
    param.setValueAtTime(current, now);
  } catch {
    // Ignore transient scheduling errors
  }
}

function isDocumentHidden(): boolean {
  return typeof document !== 'undefined' && document.visibilityState === 'hidden';
}

function isContextPlayable(ctx: AudioContext): boolean {
  return ctx.state === 'running';
}

function getSfxMasterInput(ctx: AudioContext): GainNode {
  if (sfxMasterGain && sfxBusCtx === ctx) {
    // Ensure SFX bus is smoothly back at nominal unity headroom when new SFX fires
    const now = ctx.currentTime;
    if (sfxFadeTimer !== null) {
      window.clearTimeout(sfxFadeTimer);
      sfxFadeTimer = null;
    }
    try {
      cancelAndHoldParam(sfxMasterGain.gain, now, 0, 1);
      sfxMasterGain.gain.linearRampToValueAtTime(0.85, now + 0.018);
    } catch {
      // Ignore
    }
    return sfxMasterGain;
  }

  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.setValueAtTime(-6, ctx.currentTime);
  limiter.knee.setValueAtTime(14, ctx.currentTime);
  limiter.ratio.setValueAtTime(8, ctx.currentTime);
  limiter.attack.setValueAtTime(0.004, ctx.currentTime);
  limiter.release.setValueAtTime(0.18, ctx.currentTime);
  limiter.connect(ctx.destination);

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.85, ctx.currentTime);
  master.connect(limiter);

  sfxBusCtx = ctx;
  sfxSafetyLimiter = limiter;
  sfxMasterGain = master;
  return master;
}

function trackSfxSource(
  source: AudioScheduledSourceNode,
  cleanupNodes: AudioNode[]
): void {
  activeSfxSources.add(source);
  source.onended = () => {
    activeSfxSources.delete(source);
    try {
      source.disconnect();
    } catch {
      // Already disconnected
    }
    cleanupNodes.forEach((n) => {
      try {
        n.disconnect();
      } catch {
        // Already disconnected
      }
    });
  };
}

/**
 * Smoothly fades out all active one-shot SFX to exact 0.0, stops scheduled sources
 * sample-accurately in silence, and leaves the shared bus clean for future playback.
 */
export function fadeOutRuangHatiSfx(fadeSec = 0.25): void {
  if (!rhAudioCtx || !sfxMasterGain || activeSfxSources.size === 0) return;
  const ctx = rhAudioCtx;
  if (ctx.state === 'closed') return;

  if (sfxFadeTimer !== null) {
    window.clearTimeout(sfxFadeTimer);
    sfxFadeTimer = null;
  }

  const now = ctx.currentTime;
  const duration = Math.max(0.025, Math.min(0.6, fadeSec));
  const stopAt = now + duration + 0.02;

  try {
    cancelAndHoldParam(sfxMasterGain.gain, now, 0, 1);
    sfxMasterGain.gain.linearRampToValueAtTime(0, now + duration);
    sfxMasterGain.gain.setValueAtTime(0, stopAt);
  } catch {
    // Ignore transient scheduling errors
  }

  const snapshot = Array.from(activeSfxSources);
  snapshot.forEach((src) => {
    try {
      src.stop(stopAt);
    } catch {
      // Already stopped or past scheduled stop time
    }
  });

  sfxFadeTimer = window.setTimeout(() => {
    sfxFadeTimer = null;
    if (sfxMasterGain && sfxBusCtx === ctx && ctx.state !== 'closed' && activeSfxSources.size === 0) {
      try {
        const t = ctx.currentTime;
        cancelAndHoldParam(sfxMasterGain.gain, t, 0, 1);
        sfxMasterGain.gain.setValueAtTime(0.85, t);
      } catch {
        // Ignore
      }
    }
  }, Math.ceil((duration + 0.08) * 1000));
}

/**
 * Safely suspends the shared Ruang Hati AudioContext after fade-to-silence completes
 * so mobile OS audio daemons never stall a live buffer into a buzzing "TETTT" glitch.
 */
export function suspendRuangHatiAudioContext(): void {
  if (!rhAudioCtx) return;
  try {
    if (rhAudioCtx.state === 'running') {
      rhAudioCtx.suspend().catch(() => {});
    }
  } catch {
    // Ignore suspension errors during teardown
  }
}

/**
 * Seamless pink-tinted noise buffer with DC removal and zero-crossing fade edges
 * so neither one-shots nor looped beds ever click or tick.
 */
export function getSoftPinkNoiseBuffer(ctx: AudioContext, durationSec = 3.0): AudioBuffer {
  if (
    noiseBufferCache &&
    noiseBufferCache.sampleRate === ctx.sampleRate &&
    Math.abs(noiseBufferCache.duration - durationSec) < 0.15
  ) {
    return noiseBufferCache;
  }

  // Reuse pre-generated PCM array across AudioContext resets (zero main-thread stall)
  if (
    softPinkPcmCache &&
    softPinkPcmCache.sampleRate === ctx.sampleRate &&
    Math.abs(softPinkPcmCache.durationSec - durationSec) < 0.15
  ) {
    const buffer = ctx.createBuffer(1, softPinkPcmCache.samples.length, ctx.sampleRate);
    buffer.getChannelData(0).set(softPinkPcmCache.samples);
    noiseBufferCache = buffer;
    return buffer;
  }

  const length = Math.max(4096, Math.floor(ctx.sampleRate * durationSec));
  const crossfadeSamples = Math.min(Math.floor(ctx.sampleRate * 0.25), Math.floor(length * 0.15));
  const totalGen = length + crossfadeSamples;

  const raw = new Float32Array(totalGen);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;

  // Warm up filter state before recording so start has identical spectral energy as end
  for (let i = 0; i < 512; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + w * 0.025;
    b1 = 0.985 * b1 + w * 0.028;
    b2 = 0.950 * b2 + w * 0.04;
    b3 = 0.860 * b3 + w * 0.045;
  }

  for (let i = 0; i < totalGen; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + w * 0.025;
    b1 = 0.985 * b1 + w * 0.028;
    b2 = 0.950 * b2 + w * 0.04;
    b3 = 0.860 * b3 + w * 0.045;
    raw[i] = (b0 + b1 + b2 + b3 * 0.5) * 0.42;
  }

  const pcm = new Float32Array(length);
  let mean = 0;
  for (let i = 0; i < length; i++) {
    let sample = raw[i];
    if (i < crossfadeSamples) {
      const t = i / crossfadeSamples;
      const fadeIn = Math.sin(t * Math.PI * 0.5);
      const fadeOut = Math.cos(t * Math.PI * 0.5);
      sample = raw[i] * fadeIn + raw[length + i] * fadeOut;
    }
    pcm[i] = sample;
    mean += sample;
  }

  mean /= length;
  for (let i = 0; i < length; i++) {
    pcm[i] = Math.max(-0.85, Math.min(0.85, pcm[i] - mean));
  }

  softPinkPcmCache = { sampleRate: ctx.sampleRate, durationSec, samples: pcm };

  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  buffer.getChannelData(0).set(pcm);
  noiseBufferCache = buffer;
  return buffer;
}

function withUnlockedAudio(fn: (ctx: AudioContext, dest: GainNode) => void): void {
  if (!getRuangHatiSoundEnabled() || isDocumentHidden()) return;
  try {
    const ctx = getContext();
    if (!ctx) return;

    const state = ctx.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      ctx
        .resume()
        .then(() => {
          if (isDocumentHidden() || !getRuangHatiSoundEnabled() || !isContextPlayable(ctx)) return;
          try {
            fn(ctx, getSfxMasterInput(ctx));
          } catch {
            // Silent fallback
          }
        })
        .catch(() => {});
      return;
    }

    if (!isContextPlayable(ctx)) return;
    fn(ctx, getSfxMasterInput(ctx));
  } catch {
    // Never interrupt UI flow on audio error
  }
}

export function unlockRuangHatiAudio(): void {
  if (isDocumentHidden()) return;
  try {
    const ctx = getContext();
    if (!ctx) return;
    const state = ctx.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      ctx.resume().catch(() => {});
    }
  } catch {
    // Silent fallback
  }
}

/**
 * Helper: schedules a smooth attack -> exponential decay -> exact-zero tail
 * so one-shot oscillators stop at bit-exact 0.0 with zero end-of-note clicks.
 */
function scheduleCleanOneShotEnvelope(
  gainParam: AudioParam,
  startAt: number,
  peak: number,
  attackSec: number,
  endAt: number
): number {
  const safePeak = Math.max(0.001, peak);
  const attackEnd = Math.min(endAt - 0.025, startAt + Math.max(0.008, attackSec));
  const tailStart = Math.max(attackEnd + 0.01, endAt - 0.022);
  const stopAt = endAt + 0.015;

  gainParam.setValueAtTime(0, startAt);
  gainParam.linearRampToValueAtTime(safePeak, attackEnd);
  gainParam.exponentialRampToValueAtTime(0.0005, tailStart);
  gainParam.linearRampToValueAtTime(0, endAt);
  gainParam.setValueAtTime(0, stopAt);

  return stopAt;
}

/**
 * A. Interface Open (~780ms)
 * Soft cinematic ambient swell, gentle low-frequency bass pulse, delicate airy shimmer.
 */
export function playInterfaceOpen(): void {
  withUnlockedAudio((ctx, dest) => {
    const now = ctx.currentTime + 0.012;
    const master = ctx.createGain();
    const masterStop = scheduleCleanOneShotEnvelope(master.gain, now, 0.78, 0.24, now + 0.82);
    master.connect(dest);

    // 1. Subtle low-frequency bass pulse (68Hz -> 58Hz)
    const bass = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(68, now);
    bass.frequency.exponentialRampToValueAtTime(58, now + 0.72);
    const bassStop = scheduleCleanOneShotEnvelope(bassGain.gain, now, 0.088, 0.16, now + 0.76);
    bass.connect(bassGain);
    bassGain.connect(master);
    trackSfxSource(bass, [bassGain]);
    bass.start(now);
    bass.stop(Math.min(masterStop, bassStop));

    // 2. Warm open fifth ambient swell (220Hz + 329.63Hz)
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1120, now + 0.45);
    filter.connect(master);

    [220, 329.63].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const stopAt = scheduleCleanOneShotEnvelope(
        g.gain,
        now,
        idx === 0 ? 0.052 : 0.036,
        0.22,
        now + 0.78
      );
      osc.connect(g);
      g.connect(filter);
      trackSfxSource(osc, idx === 1 ? [g, filter, master] : [g]);
      osc.start(now);
      osc.stop(stopAt);
    });

    // 3. Delicate airy shimmer (1318.5Hz)
    const shimmer = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(1318.5, now + 0.08);
    const shimmerStop = scheduleCleanOneShotEnvelope(
      shimmerGain.gain,
      now + 0.08,
      0.015,
      0.2,
      now + 0.78
    );
    shimmer.connect(shimmerGain);
    shimmerGain.connect(master);
    trackSfxSource(shimmer, [shimmerGain]);
    shimmer.start(now + 0.08);
    shimmer.stop(shimmerStop);
  });
}

/**
 * B. Choice Selection (~140ms)
 * Very soft tactile click, subtle rounded tonal response, tiny low-frequency thump.
 */
export function playChoiceSelect(): void {
  withUnlockedAudio((ctx, dest) => {
    const now = ctx.currentTime + 0.006;

    // 1. Subtle rounded low-frequency tactile warmth
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(98, now);
    thump.frequency.exponentialRampToValueAtTime(64, now + 0.075);
    const thumpStop = scheduleCleanOneShotEnvelope(thumpGain.gain, now, 0.044, 0.012, now + 0.095);
    thump.connect(thumpGain);
    thumpGain.connect(dest);
    trackSfxSource(thump, [thumpGain]);
    thump.start(now);
    thump.stop(thumpStop);

    // 2. Soft rounded tonal glass tap
    const tone = ctx.createOscillator();
    const toneGain = ctx.createGain();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(493.88, now);
    tone.frequency.exponentialRampToValueAtTime(440, now + 0.065);
    const toneStop = scheduleCleanOneShotEnvelope(toneGain.gain, now, 0.034, 0.01, now + 0.145);
    tone.connect(toneGain);
    toneGain.connect(dest);
    trackSfxSource(tone, [toneGain]);
    tone.start(now);
    tone.stop(toneStop);
  });
}

/**
 * C. Question Transition Forward (~340ms)
 * Soft airy whoosh, gentle rising tonal transition, subtle bass movement.
 */
export function playStepForward(): void {
  withUnlockedAudio((ctx, dest) => {
    const now = ctx.currentTime + 0.008;

    // 1. Barely-there warm tonal glide (C4 -> G4, no loud whoosh)
    const tone = ctx.createOscillator();
    const toneGain = ctx.createGain();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(261.63, now);
    tone.frequency.exponentialRampToValueAtTime(392.0, now + 0.24);
    const toneStop = scheduleCleanOneShotEnvelope(toneGain.gain, now, 0.025, 0.08, now + 0.34);
    tone.connect(toneGain);
    toneGain.connect(dest);
    trackSfxSource(tone, [toneGain]);
    tone.start(now);
    tone.stop(toneStop);

    // 2. Whisper-soft airy shimmer breath
    const noise = ctx.createBufferSource();
    noise.buffer = getSoftPinkNoiseBuffer(ctx);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.setValueAtTime(1.0, now);
    band.frequency.setValueAtTime(460, now);
    band.frequency.exponentialRampToValueAtTime(980, now + 0.28);

    const noiseGain = ctx.createGain();
    const noiseStop = scheduleCleanOneShotEnvelope(noiseGain.gain, now, 0.011, 0.11, now + 0.32);

    noise.connect(band);
    band.connect(noiseGain);
    noiseGain.connect(dest);
    trackSfxSource(noise, [band, noiseGain]);
    noise.start(now);
    noise.stop(noiseStop);
  });
}

/**
 * D. Previous Question (~250ms)
 * Softened gentle descending tonal glide with whisper-soft air.
 */
export function playStepBack(): void {
  withUnlockedAudio((ctx, dest) => {
    const now = ctx.currentTime + 0.008;

    const tone = ctx.createOscillator();
    const toneGain = ctx.createGain();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(329.63, now);
    tone.frequency.exponentialRampToValueAtTime(261.63, now + 0.21);
    const toneStop = scheduleCleanOneShotEnvelope(toneGain.gain, now, 0.02, 0.06, now + 0.26);
    tone.connect(toneGain);
    toneGain.connect(dest);
    trackSfxSource(tone, [toneGain]);
    tone.start(now);
    tone.stop(toneStop);
  });
}

/**
 * E. Generating Experience (~2.1s)
 * Deep soft ambient bass swell + slowly intensifying warm pad & delicate shimmering air.
 */
export function playGeneratingSwell(): void {
  withUnlockedAudio((ctx, dest) => {
    const now = ctx.currentTime + 0.02;
    const duration = 2.05;

    const master = ctx.createGain();
    scheduleCleanOneShotEnvelope(master.gain, now, 0.82, 1.45, now + duration);
    master.connect(dest);

    [55, 110].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 1.04, now + 1.75);
      const stopAt = scheduleCleanOneShotEnvelope(
        g.gain,
        now,
        idx === 0 ? 0.095 : 0.042,
        1.35,
        now + duration
      );
      osc.connect(g);
      g.connect(master);
      trackSfxSource(osc, [g]);
      osc.start(now);
      osc.stop(stopAt);
    });

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(240, now);
    padFilter.frequency.exponentialRampToValueAtTime(1420, now + 1.65);
    padFilter.connect(master);

    [220, 293.66, 329.63].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const stopAt = scheduleCleanOneShotEnvelope(
        g.gain,
        now,
        idx === 0 ? 0.038 : 0.028,
        1.4,
        now + duration
      );
      osc.connect(g);
      g.connect(padFilter);
      trackSfxSource(osc, idx === 2 ? [g, padFilter, master] : [g]);
      osc.start(now);
      osc.stop(stopAt);
    });

    [880, 1318.51].forEach((freq, idx) => {
      const startAt = now + 0.45 + idx * 0.22;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);
      const stopAt = scheduleCleanOneShotEnvelope(
        g.gain,
        startAt,
        0.013,
        1.15 - idx * 0.22,
        now + duration
      );
      osc.connect(g);
      g.connect(master);
      trackSfxSource(osc, [g]);
      osc.start(startAt);
      osc.stop(stopAt);
    });

    const noise = ctx.createBufferSource();
    noise.buffer = getSoftPinkNoiseBuffer(ctx);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.setValueAtTime(0.9, now);
    band.frequency.setValueAtTime(320, now);
    band.frequency.exponentialRampToValueAtTime(1500, now + 1.7);
    const noiseGain = ctx.createGain();
    const noiseStop = scheduleCleanOneShotEnvelope(noiseGain.gain, now, 0.018, 1.45, now + duration);
    noise.connect(band);
    band.connect(noiseGain);
    noiseGain.connect(master);
    trackSfxSource(noise, [band, noiseGain]);
    noise.start(now);
    noise.stop(noiseStop);
  });
}

/**
 * F. Guide Revealed (~920ms)
 * Warm soft tonal bloom, gentle low-frequency resonance, delicate high shimmer, smooth release.
 */
export function playGuideReveal(): void {
  withUnlockedAudio((ctx, dest) => {
    const now = ctx.currentTime + 0.012;

    const low = ctx.createOscillator();
    const lowGain = ctx.createGain();
    low.type = 'sine';
    low.frequency.setValueAtTime(65.41, now);
    const lowStop = scheduleCleanOneShotEnvelope(lowGain.gain, now, 0.078, 0.14, now + 0.92);
    low.connect(lowGain);
    lowGain.connect(dest);
    trackSfxSource(low, [lowGain]);
    low.start(now);
    low.stop(lowStop);

    const chord = [
      { freq: 261.63, delay: 0, peak: 0.048 },
      { freq: 329.63, delay: 0.04, peak: 0.039 },
      { freq: 392.0, delay: 0.08, peak: 0.033 },
      { freq: 587.33, delay: 0.13, peak: 0.022 },
    ];

    chord.forEach(({ freq, delay, peak }) => {
      const startAt = now + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);
      const stopAt = scheduleCleanOneShotEnvelope(g.gain, startAt, peak, 0.14, now + 0.95);
      osc.connect(g);
      g.connect(dest);
      trackSfxSource(osc, [g]);
      osc.start(startAt);
      osc.stop(stopAt);
    });

    const shimmer = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(1567.98, now + 0.12);
    const shimmerStop = scheduleCleanOneShotEnvelope(
      shimmerGain.gain,
      now + 0.12,
      0.011,
      0.16,
      now + 0.92
    );
    shimmer.connect(shimmerGain);
    shimmerGain.connect(dest);
    trackSfxSource(shimmer, [shimmerGain]);
    shimmer.start(now + 0.12);
    shimmer.stop(shimmerStop);
  });
}

/**
 * Subtle tactile pulse for advancing guided worship activities or tapping counter
 */
export function playGuideTap(): void {
  const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (nowMs - lastGuideTapAt < 75) return;
  lastGuideTapAt = nowMs;

  withUnlockedAudio((ctx, dest) => {
    const now = ctx.currentTime + 0.005;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(392, now);
    osc.frequency.exponentialRampToValueAtTime(310, now + 0.055);
    const stopAt = scheduleCleanOneShotEnvelope(g.gain, now, 0.044, 0.008, now + 0.11);
    osc.connect(g);
    g.connect(dest);
    trackSfxSource(osc, [g]);
    osc.start(now);
    osc.stop(stopAt);
  });
}

export type CompletionSoundProfile =
  | 'luminous'
  | 'comforting'
  | 'soothing'
  | 'restful'
  | 'steady';

/**
 * G. Dynamic Completion Closing (~2.0s–2.3s)
 * Soft ambient release, gentle low-frequency resonance, delicate shimmer, smooth fade-out.
 * No celebratory game sounds or loud chimes — quietly attuned to the user's emotional tone.
 */
export function playCompletionClosing(profile: CompletionSoundProfile = 'soothing'): void {
  withUnlockedAudio((ctx, dest) => {
    const now = ctx.currentTime + 0.02;

    const presets: Record<
      CompletionSoundProfile,
      {
        duration: number;
        lowFreq: number;
        lowPeak: number;
        padFreqs: number[];
        padPeak: number;
        filterStart: number;
        filterEnd: number;
        shimmerFreq: number;
        shimmerPeak: number;
      }
    > = {
      luminous: {
        duration: 2.15,
        lowFreq: 73.42,
        lowPeak: 0.068,
        padFreqs: [293.66, 369.99, 440.0, 587.33],
        padPeak: 0.034,
        filterStart: 1220,
        filterEnd: 340,
        shimmerFreq: 1479.98,
        shimmerPeak: 0.01,
      },
      comforting: {
        duration: 2.25,
        lowFreq: 65.41,
        lowPeak: 0.072,
        padFreqs: [196.0, 261.63, 293.66, 392.0],
        padPeak: 0.031,
        filterStart: 860,
        filterEnd: 240,
        shimmerFreq: 1174.66,
        shimmerPeak: 0.008,
      },
      soothing: {
        duration: 2.3,
        lowFreq: 61.74,
        lowPeak: 0.07,
        padFreqs: [185.0, 246.94, 369.99],
        padPeak: 0.03,
        filterStart: 780,
        filterEnd: 220,
        shimmerFreq: 1108.73,
        shimmerPeak: 0.007,
      },
      restful: {
        duration: 2.25,
        lowFreq: 58.27,
        lowPeak: 0.064,
        padFreqs: [174.61, 233.08, 349.23],
        padPeak: 0.025,
        filterStart: 620,
        filterEnd: 180,
        shimmerFreq: 1046.5,
        shimmerPeak: 0.006,
      },
      steady: {
        duration: 2.05,
        lowFreq: 65.41,
        lowPeak: 0.068,
        padFreqs: [261.63, 329.63, 392.0, 493.88],
        padPeak: 0.032,
        filterStart: 1080,
        filterEnd: 300,
        shimmerFreq: 1318.51,
        shimmerPeak: 0.009,
      },
    };

    const p = presets[profile] || presets.soothing;

    const master = ctx.createGain();
    scheduleCleanOneShotEnvelope(master.gain, now, 0.88, 0.28, now + p.duration);
    master.connect(dest);

    const low = ctx.createOscillator();
    const lowGain = ctx.createGain();
    low.type = 'sine';
    low.frequency.setValueAtTime(p.lowFreq, now);
    low.frequency.exponentialRampToValueAtTime(p.lowFreq * 0.985, now + p.duration * 0.9);
    const lowStop = scheduleCleanOneShotEnvelope(
      lowGain.gain,
      now,
      p.lowPeak,
      0.32,
      now + p.duration
    );
    low.connect(lowGain);
    lowGain.connect(master);
    trackSfxSource(low, [lowGain]);
    low.start(now);
    low.stop(lowStop);

    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.Q.setValueAtTime(0.6, now);
    padFilter.frequency.setValueAtTime(p.filterStart, now);
    padFilter.frequency.exponentialRampToValueAtTime(p.filterEnd, now + p.duration * 0.95);
    padFilter.connect(master);

    p.padFreqs.forEach((freq, idx) => {
      const startAt = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);
      const voicePeak = p.padPeak * (1 - idx * 0.12);
      const stopAt = scheduleCleanOneShotEnvelope(
        g.gain,
        startAt,
        voicePeak,
        0.28,
        now + p.duration
      );
      osc.connect(g);
      g.connect(padFilter);
      trackSfxSource(osc, idx === p.padFreqs.length - 1 ? [g, padFilter, master] : [g]);
      osc.start(startAt);
      osc.stop(stopAt);
    });

    const shimmer = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    const shimmerStart = now + 0.18;
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(p.shimmerFreq, shimmerStart);
    const shimmerStop = scheduleCleanOneShotEnvelope(
      shimmerGain.gain,
      shimmerStart,
      p.shimmerPeak,
      0.36,
      now + p.duration * 0.92
    );
    shimmer.connect(shimmerGain);
    shimmerGain.connect(master);
    trackSfxSource(shimmer, [shimmerGain]);
    shimmer.start(shimmerStart);
    shimmer.stop(shimmerStop);

    const noise = ctx.createBufferSource();
    noise.buffer = getSoftPinkNoiseBuffer(ctx);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.setValueAtTime(1.0, now);
    band.frequency.setValueAtTime(920, now);
    band.frequency.exponentialRampToValueAtTime(320, now + p.duration * 0.9);
    const noiseGain = ctx.createGain();
    const noiseStop = scheduleCleanOneShotEnvelope(
      noiseGain.gain,
      now,
      0.011,
      0.26,
      now + p.duration * 0.9
    );
    noise.connect(band);
    band.connect(noiseGain);
    noiseGain.connect(master);
    trackSfxSource(noise, [band, noiseGain]);
    noise.start(now);
    noise.stop(noiseStop);
  });
}
