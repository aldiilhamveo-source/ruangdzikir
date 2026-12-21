/**
 * Ruang Hati — Ambient & Processing Audio Facade
 * Delegates cleanly to the centralized VelvetAudioEngine singleton:
 *   - Session entry: 4 rotating themes (Fajar Tenang, Malam Teduh, Angin Senja, Embun Pagi)
 *     locked across mood slider & Breathe with 2.0s intro chimes + 1.8s fade-in.
 *   - Prayer / Dzikir & Exit: 1.1s smooth fade-out -> 1.2s full node stop/disconnect & ctx.suspend().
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
 * Runs 1.1s smooth fade-out to 0.0001 and stops/disconnects all nodes + suspends at 1.2s.
 */
export function resolveProgressiveAmbient(): void {
  velvetAudioEngine.fadeOutForPrayer();
}

export function stopProgressiveAmbient(
  fadeOutSec = 1.1,
  options?: { includeSfx?: boolean; includeResolving?: boolean }
): void {
  if (options?.includeSfx) {
    fadeOutRuangHatiSfx(Math.min(0.45, fadeOutSec));
  }
  velvetAudioEngine.stop(fadeOutSec);
}

export function disposeProcessingAudio(): void {
  stopProgressiveAmbient(1.1, { includeSfx: true, includeResolving: true });
}

export function startMoodAmbient(): void {
  startProgressiveAmbient('q1');
}

export function stopMoodAmbient(fadeOutSec = 1.1): void {
  stopProgressiveAmbient(fadeOutSec);
}

export function startPrayerGenerationSound(): void {
  startProgressiveAmbient('generating');
}

export function stopPrayerGenerationSound(mode: 'resolve' | 'abort' = 'resolve'): void {
  if (mode === 'resolve') {
    resolveProgressiveAmbient();
  } else {
    stopProgressiveAmbient(1.1);
  }
}
