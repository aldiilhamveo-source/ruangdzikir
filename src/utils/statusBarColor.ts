/**
 * Dynamic status bar & browser chrome color synchronization.
 * Keeps `<meta name="theme-color">`, `document.documentElement.style.backgroundColor`,
 * and `document.body.style.backgroundColor` matched to the topmost background stop
 * of the active app theme or Ruang Hati mood.
 */

import { EmotionId } from '../data/ruangHatiContextEngine';
import { getMoodCloudPalette, lerpRgb } from '../components/ruangHati/RuangHatiMoodBlob';

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Topmost background hex color for primary app screens (Beranda, Dzikir, Detail, Profil).
 */
export function getAppThemeTopHex(themeColor: 'blue' | 'pink', isDarkMode: boolean): string {
  if (isDarkMode) {
    return themeColor === 'pink' ? '#16091A' : '#07122B';
  }
  return themeColor === 'pink' ? '#FCE4EF' : '#DCEBFF';
}

/**
 * Topmost background hex color matching Ruang Hati's active mood cloud canvas gradient.
 */
export function getMoodTopHex(mood: EmotionId | null | undefined, isDarkMode: boolean): string {
  const palette = getMoodCloudPalette(mood ?? 'bahagia', isDarkMode);
  const topRgb = isDarkMode
    ? lerpRgb([11, 12, 16], palette.lower, 0.28)
    : lerpRgb([252, 252, 253], palette.lower, 0.36);
  return rgbToHex(topRgb[0], topRgb[1], topRgb[2]);
}

/**
 * Applies the active hex color to `<meta name="theme-color">`, `<html>`, and `<body>`.
 * When `bodyBgHex` is provided (e.g., matching the bottom gradient stop on Breathe screens),
 * `<html>` and `<body>` use `bodyBgHex` so zero white/page-behind noise can bleed through
 * a 1-2px Retina subpixel edge at the bottom of iOS PWAs.
 */
export function applySystemStatusBarColor(statusBarHex: string, bodyBgHex?: string): void {
  if (typeof document === 'undefined' || !statusBarHex) return;

  const metaTheme =
    document.getElementById('theme-color-meta') ||
    document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', statusBarHex);
  }

  const pageBg = bodyBgHex || statusBarHex;
  document.documentElement.style.backgroundColor = pageBg;
  if (document.body) {
    document.body.style.backgroundColor = pageBg;
  }
}
