/**
 * Ruang Hati — Guided Breathing Audio Facade
 * Delegates to the centralized VelvetAudioEngine singleton:
 *   - Ambience theme stays 100% locked when entering Breathe
 *   - Only mounts/enables the looping dual-formant Pink Noise breath layer
 *   - Leaving/skipping Breathe fades out breath in 0.5s and stops/disconnects breath nodes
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
 * Synchronizes the 3-phase Breathe Nature Soundscape (Rain -> Distant Birds -> Night Crickets)
 * smoothly with the live dynamic sky session progress (0..1).
 */
export function setBreathingNatureProgress(progress: number): void {
  velvetAudioEngine.setBreathNatureProgress(progress);
}

/**
 * Plays a very soft wooden/water-drop Web Audio pulse synchronized with each dimming dot
 * during the Breathe "Tahan" (Hold) phase.
 */
export function playBreathingHoldPulse(): void {
  velvetAudioEngine.playBreathHoldPulse();
}

/**
 * Gently fades out the breath & nature soundscape in 0.5s and stops/disconnects their nodes.
 */
export function stopBreathingNoiseOnly(fadeSec = 0.5): void {
  velvetAudioEngine.stopBreathNoise(fadeSec);
}

/**
 * Smooth 1.1s fade-out -> 1.2s full teardown & ctx.suspend when entering Prayer / Dzikir.
 */
export function fadeOutBreathingForPrayer(): void {
  velvetAudioEngine.fadeOutForPrayer();
}

/**
 * Smooth fade-out (default 1.1s -> full teardown) on exit/close Ruang Hati.
 */
export function stopBreathingGuideAudio(fadeOutSec = 1.1): void {
  velvetAudioEngine.stop(fadeOutSec);
}
