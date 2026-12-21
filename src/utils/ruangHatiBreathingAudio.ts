/**
 * Ruang Hati — Guided Breathing Audio Facade
 * Delegates directly to the centralized VelvetAudioEngine singleton so
 * chord frequencies glide seamlessly from Ruang Hati into Breathe,
 * fade out breath noise on "Sudah siap?", and auto fade-out the entire engine
 * to silence when entering the Prayer / Dzikir section.
 */

import { velvetAudioEngine, VelvetBreathPhase } from './velvetAudioEngine';

export type BreathingAudioPhase = VelvetBreathPhase;

export function startBreathingGuideAudio(initialPhase: BreathingAudioPhase = 'countdown'): void {
  velvetAudioEngine.start({
    mode: 'breathe',
    breathPhase: initialPhase,
  });
}

export function setBreathingAudioPhase(phase: BreathingAudioPhase): void {
  velvetAudioEngine.setBreathPhase(phase);
}

/**
 * Gently fades out ONLY the breath noise (keeping the warm Velvet pad softly floating on "Sudah siap?").
 */
export function stopBreathingNoiseOnly(fadeSec = 0.6): void {
  velvetAudioEngine.stopBreathNoise(fadeSec);
}

/**
 * Auto fade-out to total silence (1.15s fade -> ctx.suspend after 1300ms) when entering Prayer / Dzikir.
 */
export function fadeOutBreathingForPrayer(): void {
  velvetAudioEngine.fadeOutForPrayer();
}

/**
 * Smooth fade-out (0.7s -> ctx.suspend) on explicit mute / close / exit Ruang Hati.
 */
export function stopBreathingGuideAudio(fadeOutSec = 0.7): void {
  velvetAudioEngine.stop(fadeOutSec);
}
