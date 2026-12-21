/**
 * Ruang Hati — Guided Breathing Audio Facade
 * Delegates directly to the centralized VelvetAudioEngine singleton so
 * chord frequencies glide seamlessly from Ruang Hati into Breathe and then
 * softly drop the dual-formant breath synthesis when continuing to prayer.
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
 * Gently fades out ONLY the breath noise (keeping the warm Velvet pad flowing into prayer).
 */
export function stopBreathingNoiseOnly(fadeSec = 0.55): void {
  velvetAudioEngine.stopBreathNoise(fadeSec);
}

/**
 * Full engine fade-out (used only on explicit mute / close / exit Ruang Hati).
 */
export function stopBreathingGuideAudio(fadeOutSec = 0.65): void {
  velvetAudioEngine.stop(fadeOutSec);
}
