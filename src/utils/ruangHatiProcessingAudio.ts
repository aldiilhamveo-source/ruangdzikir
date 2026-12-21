/**
 * Ruang Hati — Ambient & Processing Audio Facade
 * Delegates seamlessly to the centralized VelvetAudioEngine singleton:
 *   - Ruang Hati & Mood selection: warm default ambient pad (1.2s fade-in, breath muted)
 *   - Breathe mode: mood-matched chord + audible dual-formant natural breath synthesis
 *   - Prayer / Dzikir section: mandatory silent section (auto 1.15s fade-out -> ctx.suspend)
 */

import { fadeOutRuangHatiSfx } from './ruangHatiAudio';
import { velvetAudioEngine } from './velvetAudioEngine';

export type ProgressiveAudioStage = 'q1' | 'q2' | 'q3' | 'q4' | 'generating';

export function startProgressiveAmbient(
  stage: ProgressiveAudioStage = 'q1',
  _fadeInSec?: number
): void {
  velvetAudioEngine.start({
    mode: stage === 'generating' ? 'generating' : 'ambient',
  });
}

export function setProgressiveAudioStage(stage: ProgressiveAudioStage): void {
  velvetAudioEngine.setMode(stage === 'generating' ? 'generating' : 'ambient');
}

export function updateGenerationSound(rawProgress: number): void {
  velvetAudioEngine.setGenerationIntensity(rawProgress);
}

/**
 * Entering Prayer / Dzikir section: Prayer MUST be silent (no music).
 * Runs mandatory 1.15s auto fade-out to 0.0001 and suspends AudioContext after 1300ms.
 */
export function resolveProgressiveAmbient(): void {
  velvetAudioEngine.fadeOutForPrayer();
}

export function stopProgressiveAmbient(
  fadeOutSec = 0.7,
  options?: { includeSfx?: boolean; includeResolving?: boolean }
): void {
  if (options?.includeSfx) {
    fadeOutRuangHatiSfx(Math.min(0.45, fadeOutSec));
  }
  velvetAudioEngine.stop(fadeOutSec);
}

export function disposeProcessingAudio(): void {
  stopProgressiveAmbient(0.7, { includeSfx: true, includeResolving: true });
}

export function startMoodAmbient(): void {
  startProgressiveAmbient('q1');
}

export function stopMoodAmbient(fadeOutSec = 0.7): void {
  stopProgressiveAmbient(fadeOutSec);
}

export function startPrayerGenerationSound(): void {
  startProgressiveAmbient('generating');
}

export function stopPrayerGenerationSound(mode: 'resolve' | 'abort' = 'resolve'): void {
  if (mode === 'resolve') {
    resolveProgressiveAmbient();
  } else {
    stopProgressiveAmbient(0.7);
  }
}
