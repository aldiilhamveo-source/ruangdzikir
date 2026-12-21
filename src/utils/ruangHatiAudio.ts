/**
 * Ruang Hati — Custom Offline Web Audio Sound Identity
 * Synthesizes soft, warm, atmospheric sound textures locally via Web Audio API.
 * Zero external downloads, zero harsh waveforms, respects user gesture & sound preference.
 */

const SOUND_PREF_KEY = 'ruangDzikir_ruangHatiSound_v1';

let rhAudioCtx: AudioContext | null = null;
let noiseBufferCache: AudioBuffer | null = null;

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
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!rhAudioCtx) {
    rhAudioCtx = new AudioCtx();
  }
  return rhAudioCtx;
}

export function getSharedRuangHatiAudioContext(): AudioContext | null {
  return getContext();
}

function getSoftNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBufferCache && noiseBufferCache.sampleRate === ctx.sampleRate) {
    return noiseBufferCache;
  }
  const length = Math.floor(ctx.sampleRate * 2.2);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Gentle pink-tinted noise (warmer and airier than harsh white noise)
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.950 * b2 + white * 0.048;
    data[i] = (b0 + b1 + b2 + white * 0.06) * 0.65;
  }
  noiseBufferCache = buffer;
  return buffer;
}

function withUnlockedAudio(fn: (ctx: AudioContext) => void): void {
  if (!getRuangHatiSoundEnabled()) return;
  try {
    const ctx = getContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          try {
            fn(ctx);
          } catch {
            // Silent fallback
          }
        })
        .catch(() => {});
      return;
    }

    fn(ctx);
  } catch {
    // Never interrupt UI flow on audio error
  }
}

export function unlockRuangHatiAudio(): void {
  try {
    const ctx = getContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  } catch {
    // Silent fallback
  }
}

/**
 * A. Interface Open (~780ms)
 * Soft cinematic ambient swell, gentle low-frequency bass pulse, delicate airy shimmer.
 */
export function playInterfaceOpen(): void {
  withUnlockedAudio((ctx) => {
    const now = ctx.currentTime + 0.01;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.85, now + 0.24);
    master.gain.exponentialRampToValueAtTime(0.0001, now + 0.82);
    master.connect(ctx.destination);

    // 1. Subtle low-frequency bass pulse (68Hz -> 58Hz)
    const bass = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(68, now);
    bass.frequency.exponentialRampToValueAtTime(58, now + 0.72);
    bassGain.gain.setValueAtTime(0.0001, now);
    bassGain.gain.linearRampToValueAtTime(0.095, now + 0.16);
    bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.76);
    bass.connect(bassGain);
    bassGain.connect(master);
    bass.start(now);
    bass.stop(now + 0.8);

    // 2. Warm open fifth ambient swell (220Hz + 329.63Hz)
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(1150, now + 0.45);
    filter.connect(master);

    [220, 329.63].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.055 : 0.038, now + 0.22);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      osc.stop(now + 0.82);
    });

    // 3. Delicate airy shimmer (1318.5Hz)
    const shimmer = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(1318.5, now + 0.08);
    shimmerGain.gain.setValueAtTime(0.0001, now + 0.08);
    shimmerGain.gain.linearRampToValueAtTime(0.016, now + 0.28);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(master);
    shimmer.start(now + 0.08);
    shimmer.stop(now + 0.82);
  });
}

/**
 * B. Choice Selection (~140ms)
 * Very soft tactile click, subtle rounded tonal response, tiny low-frequency thump.
 */
export function playChoiceSelect(): void {
  withUnlockedAudio((ctx) => {
    const now = ctx.currentTime;

    // 1. Tiny low-frequency tactile thump
    const thump = ctx.createOscillator();
    const thumpGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(108, now);
    thump.frequency.exponentialRampToValueAtTime(64, now + 0.07);
    thumpGain.gain.setValueAtTime(0.0001, now);
    thumpGain.gain.linearRampToValueAtTime(0.075, now + 0.008);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    thump.connect(thumpGain);
    thumpGain.connect(ctx.destination);
    thump.start(now);
    thump.stop(now + 0.095);

    // 2. Soft rounded tonal glass tap
    const tone = ctx.createOscillator();
    const toneGain = ctx.createGain();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(523.25, now);
    tone.frequency.exponentialRampToValueAtTime(440, now + 0.06);
    toneGain.gain.setValueAtTime(0.0001, now);
    toneGain.gain.linearRampToValueAtTime(0.055, now + 0.006);
    toneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.145);
    tone.connect(toneGain);
    toneGain.connect(ctx.destination);
    tone.start(now);
    tone.stop(now + 0.16);
  });
}

/**
 * C. Question Transition Forward (~340ms)
 * Soft airy whoosh, gentle rising tonal transition, subtle bass movement.
 */
export function playStepForward(): void {
  withUnlockedAudio((ctx) => {
    const now = ctx.currentTime;

    // 1. Soft airy filtered whoosh
    const noise = ctx.createBufferSource();
    noise.buffer = getSoftNoiseBuffer(ctx);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.setValueAtTime(1.4, now);
    band.frequency.setValueAtTime(420, now);
    band.frequency.exponentialRampToValueAtTime(1250, now + 0.30);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.032, now + 0.11);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    noise.connect(band);
    band.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.36);

    // 2. Gentle tonal glide (D4 -> G4)
    const tone = ctx.createOscillator();
    const toneGain = ctx.createGain();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(293.66, now);
    tone.frequency.exponentialRampToValueAtTime(392.0, now + 0.24);
    toneGain.gain.setValueAtTime(0.0001, now);
    toneGain.gain.linearRampToValueAtTime(0.036, now + 0.08);
    toneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    tone.connect(toneGain);
    toneGain.connect(ctx.destination);
    tone.start(now);
    tone.stop(now + 0.37);

    // 3. Subtle bass movement
    const bass = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(76, now);
    bass.frequency.exponentialRampToValueAtTime(92, now + 0.28);
    bassGain.gain.setValueAtTime(0.0001, now);
    bassGain.gain.linearRampToValueAtTime(0.048, now + 0.1);
    bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    bass.connect(bassGain);
    bassGain.connect(ctx.destination);
    bass.start(now);
    bass.stop(now + 0.34);
  });
}

/**
 * D. Previous Question (~270ms)
 * Softened reversed whoosh with lower intensity than forward transition.
 */
export function playStepBack(): void {
  withUnlockedAudio((ctx) => {
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = getSoftNoiseBuffer(ctx);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.setValueAtTime(1.2, now);
    band.frequency.setValueAtTime(980, now);
    band.frequency.exponentialRampToValueAtTime(360, now + 0.25);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.022, now + 0.08);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);

    noise.connect(band);
    band.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.29);

    const tone = ctx.createOscillator();
    const toneGain = ctx.createGain();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(349.23, now);
    tone.frequency.exponentialRampToValueAtTime(261.63, now + 0.22);
    toneGain.gain.setValueAtTime(0.0001, now);
    toneGain.gain.linearRampToValueAtTime(0.025, now + 0.06);
    toneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);
    tone.connect(toneGain);
    toneGain.connect(ctx.destination);
    tone.start(now);
    tone.stop(now + 0.29);
  });
}

/**
 * E. Generating Experience (~2.1s)
 * Deep soft ambient bass swell + slowly intensifying warm pad & delicate shimmering air.
 */
export function playGeneratingSwell(): void {
  withUnlockedAudio((ctx) => {
    const now = ctx.currentTime + 0.02;
    const duration = 2.05;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.9, now + 1.45);
    master.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    master.connect(ctx.destination);

    // 1. Deep soft sub-bass swell (55Hz + 110Hz)
    [55, 110].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.linearRampToValueAtTime(freq * 1.04, now + 1.75);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.11 : 0.045, now + 1.35);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(g);
      g.connect(master);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    });

    // 2. Warm evolving atmospheric pad through sweeping lowpass
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(240, now);
    padFilter.frequency.exponentialRampToValueAtTime(1480, now + 1.65);
    padFilter.connect(master);

    [220, 293.66, 329.63].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.042 : 0.03, now + 1.4);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(g);
      g.connect(padFilter);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    });

    // 3. Delicate ascending shimmer harmonics entering smoothly mid-swell
    [880, 1318.51].forEach((freq, idx) => {
      const startAt = now + 0.45 + idx * 0.22;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);
      g.gain.setValueAtTime(0.0001, startAt);
      g.gain.linearRampToValueAtTime(0.014, now + 1.6);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(g);
      g.connect(master);
      osc.start(startAt);
      osc.stop(now + duration + 0.05);
    });

    // 4. Subtle rising airy breath texture
    const noise = ctx.createBufferSource();
    noise.buffer = getSoftNoiseBuffer(ctx);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.setValueAtTime(0.9, now);
    band.frequency.setValueAtTime(320, now);
    band.frequency.exponentialRampToValueAtTime(1600, now + 1.7);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.022, now + 1.45);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    noise.connect(band);
    band.connect(noiseGain);
    noiseGain.connect(master);
    noise.start(now);
    noise.stop(now + duration + 0.05);
  });
}

/**
 * F. Guide Revealed (~920ms)
 * Warm soft tonal bloom, gentle low-frequency resonance, delicate high shimmer, smooth release.
 */
export function playGuideReveal(): void {
  withUnlockedAudio((ctx) => {
    const now = ctx.currentTime + 0.01;

    // 1. Gentle low-frequency resonance (C2 = 65.41Hz)
    const low = ctx.createOscillator();
    const lowGain = ctx.createGain();
    low.type = 'sine';
    low.frequency.setValueAtTime(65.41, now);
    lowGain.gain.setValueAtTime(0.0001, now);
    lowGain.gain.linearRampToValueAtTime(0.085, now + 0.14);
    lowGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);
    low.connect(lowGain);
    lowGain.connect(ctx.destination);
    low.start(now);
    low.stop(now + 0.96);

    // 2. Warm tonal bloom chord (C4, E4, G4, D5 staggered gently)
    const chord = [
      { freq: 261.63, delay: 0, peak: 0.052 },
      { freq: 329.63, delay: 0.04, peak: 0.042 },
      { freq: 392.0, delay: 0.08, peak: 0.036 },
      { freq: 587.33, delay: 0.13, peak: 0.024 },
    ];

    chord.forEach(({ freq, delay, peak }) => {
      const startAt = now + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startAt);
      g.gain.setValueAtTime(0.0001, startAt);
      g.gain.linearRampToValueAtTime(peak, startAt + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(startAt);
      osc.stop(now + 0.98);
    });

    // 3. Delicate high-frequency shimmer (G6 = 1567.98Hz)
    const shimmer = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(1567.98, now + 0.12);
    shimmerGain.gain.setValueAtTime(0.0001, now + 0.12);
    shimmerGain.gain.linearRampToValueAtTime(0.012, now + 0.28);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.92);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(ctx.destination);
    shimmer.start(now + 0.12);
    shimmer.stop(now + 0.96);
  });
}

/**
 * Subtle tactile pulse for advancing guided worship activities or tapping counter
 */
export function playGuideTap(): void {
  withUnlockedAudio((ctx) => {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(392, now);
    osc.frequency.exponentialRampToValueAtTime(310, now + 0.055);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.048, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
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
  withUnlockedAudio((ctx) => {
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
      // Warm, peaceful luminous release (bahagia, bersyukur)
      luminous: {
        duration: 2.15,
        lowFreq: 73.42, // D2
        lowPeak: 0.072,
        padFreqs: [293.66, 369.99, 440.0, 587.33], // Warm open Dmaj
        padPeak: 0.036,
        filterStart: 1250,
        filterEnd: 340,
        shimmerFreq: 1479.98, // F#6 delicate air
        shimmerPeak: 0.011,
      },
      // Tender, comforting low-mid embrace (sedih, kesepian, kosong)
      comforting: {
        duration: 2.25,
        lowFreq: 65.41, // C2
        lowPeak: 0.078,
        padFreqs: [196.0, 261.63, 293.66, 392.0], // Soft open Csus2
        padPeak: 0.033,
        filterStart: 880,
        filterEnd: 240,
        shimmerFreq: 1174.66, // D6 gentle shimmer
        shimmerPeak: 0.0085,
      },
      // Slow, grounding, stable ambient release (cemas, gelisah, ingin-tenang)
      soothing: {
        duration: 2.3,
        lowFreq: 61.74, // B1
        lowPeak: 0.076,
        padFreqs: [185.0, 246.94, 369.99], // Calm open fifth
        padPeak: 0.032,
        filterStart: 780,
        filterEnd: 220,
        shimmerFreq: 1108.73, // C#6 very soft
        shimmerPeak: 0.0075,
      },
      // Subdued, warm, low-intensity restful fade (lelah)
      restful: {
        duration: 2.25,
        lowFreq: 58.27, // Bb1
        lowPeak: 0.068,
        padFreqs: [174.61, 233.08, 349.23], // Deep warm fifth
        padPeak: 0.026,
        filterStart: 620,
        filterEnd: 180,
        shimmerFreq: 1046.5, // C6 subtle whisper
        shimmerPeak: 0.006,
      },
      // Gently steady, clear open release (butuh-semangat)
      steady: {
        duration: 2.05,
        lowFreq: 65.41, // C2
        lowPeak: 0.074,
        padFreqs: [261.63, 329.63, 392.0, 493.88], // Clear open Cmaj7
        padPeak: 0.034,
        filterStart: 1100,
        filterEnd: 300,
        shimmerFreq: 1318.51, // E6 delicate shimmer
        shimmerPeak: 0.0095,
      },
    };

    const p = presets[profile] || presets.soothing;

    // Master smooth release envelope
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.92, now + 0.28);
    master.gain.exponentialRampToValueAtTime(0.0001, now + p.duration);
    master.connect(ctx.destination);

    // 1. Gentle low-frequency resonance
    const low = ctx.createOscillator();
    const lowGain = ctx.createGain();
    low.type = 'sine';
    low.frequency.setValueAtTime(p.lowFreq, now);
    low.frequency.exponentialRampToValueAtTime(p.lowFreq * 0.985, now + p.duration * 0.9);
    lowGain.gain.setValueAtTime(0.0001, now);
    lowGain.gain.linearRampToValueAtTime(p.lowPeak, now + 0.32);
    lowGain.gain.exponentialRampToValueAtTime(0.0001, now + p.duration);
    low.connect(lowGain);
    lowGain.connect(master);
    low.start(now);
    low.stop(now + p.duration + 0.05);

    // 2. Soft ambient release pad through a smoothly closing lowpass filter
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
      g.gain.setValueAtTime(0.0001, startAt);
      g.gain.linearRampToValueAtTime(voicePeak, startAt + 0.28);
      g.gain.exponentialRampToValueAtTime(0.0001, now + p.duration);
      osc.connect(g);
      g.connect(padFilter);
      osc.start(startAt);
      osc.stop(now + p.duration + 0.05);
    });

    // 3. Delicate high shimmer entering gently and dissolving cleanly
    const shimmer = ctx.createOscillator();
    const shimmerGain = ctx.createGain();
    const shimmerStart = now + 0.18;
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(p.shimmerFreq, shimmerStart);
    shimmerGain.gain.setValueAtTime(0.0001, shimmerStart);
    shimmerGain.gain.linearRampToValueAtTime(p.shimmerPeak, shimmerStart + 0.36);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + p.duration * 0.92);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(master);
    shimmer.start(shimmerStart);
    shimmer.stop(now + p.duration + 0.05);

    // 4. Barely-audible airy breath release for organic fade-out
    const noise = ctx.createBufferSource();
    noise.buffer = getSoftNoiseBuffer(ctx);
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.Q.setValueAtTime(1.0, now);
    band.frequency.setValueAtTime(920, now);
    band.frequency.exponentialRampToValueAtTime(320, now + p.duration * 0.9);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.012, now + 0.26);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + p.duration * 0.9);
    noise.connect(band);
    band.connect(noiseGain);
    noiseGain.connect(master);
    noise.start(now);
    noise.stop(now + p.duration + 0.05);
  });
}
