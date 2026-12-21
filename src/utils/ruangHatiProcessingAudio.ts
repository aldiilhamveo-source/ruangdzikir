/**
 * Ruang Hati — Ambient & Processing Audio Facade
 * Delegates seamlessly to the centralized VelvetAudioEngine singleton so
 * question selection, mood sliding, generation, breathing, and prayer sequences
 * all share ONE lush, continuous, click-free DSP signal chain with zero double drones.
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
 * Seamlessly resolves generation into the gentle ambient pad with a soft shimmer chime,
 * keeping the VelvetAudioEngine continuously alive without cutting or restarting.
 */
export function resolveProgressiveAmbient(): void {
  velvetAudioEngine.setMode('prayer');
  velvetAudioEngine.playSoftShimmerChime(undefined, 0.9);
}

export function stopProgressiveAmbient(
  fadeOutSec = 0.65,
  options?: { includeSfx?: boolean; includeResolving?: boolean }
): void {
  if (options?.includeSfx) {
    fadeOutRuangHatiSfx(Math.min(0.45, fadeOutSec));
  }
  velvetAudioEngine.stop(fadeOutSec);
}

export function disposeProcessingAudio(): void {
  stopProgressiveAmbient(0.65, { includeSfx: true, includeResolving: true });
}

export function startMoodAmbient(): void {
  startProgressiveAmbient('q1');
}

export function stopMoodAmbient(fadeOutSec = 0.65): void {
  stopProgressiveAmbient(fadeOutSec);
}

export function startPrayerGenerationSound(): void {
  startProgressiveAmbient('generating');
}

export function stopPrayerGenerationSound(mode: 'resolve' | 'abort' = 'resolve'): void {
  if (mode === 'resolve') {
    resolveProgressiveAmbient();
  } else {
    stopProgressiveAmbient(0.65);
  }
}
