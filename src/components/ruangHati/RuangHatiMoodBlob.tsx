import React, { useEffect, useState } from 'react';
import { EmotionId } from '../../data/ruangHatiContextEngine';

export type RGB = [number, number, number];

export interface MoodCloudPalette {
  crown: RGB;
  mid: RGB;
  lower: RGB;
}

export interface CloudShapeSpec {
  /** Left puff offset (px) & scale multiplier */
  leftX: number;
  leftY: number;
  leftScale: number;
  /** Right puff offset (px) & scale multiplier */
  rightX: number;
  rightY: number;
  rightScale: number;
  /** Upper crown puff offset (px) & scale multiplier */
  topX: number;
  topY: number;
  topScale: number;
  /** Core cloud silhouette stretch */
  coreScaleX: number;
  coreScaleY: number;
  /** Optional subtle lower drooping belly shift (px, +down / -up) */
  coreOffsetY: number;
}

export interface MoodVisualSpec {
  id: EmotionId;
  label: string;
  caption: string;
  /** Upper-right rich crown dome color (matches the vibrant top hue in reference) */
  crownLight: RGB;
  /** Velvety core body pastel */
  midLight: RGB;
  /** Dreamy lower feathered mist tint */
  lowerLight: RGB;
  /** Dark-mode calibrated variants (luminous & atmospheric without harsh white rim) */
  crownDark: RGB;
  midDark: RGB;
  lowerDark: RGB;
  /** Blob organic posture */
  scaleX: number;
  scaleY: number;
  blobTilt: number;
  /** Distinct cloud silhouette morphing parameters for this mood */
  cloudShape: CloudShapeSpec;
  /** Face placement & tilt in 200x200 viewBox */
  faceOffsetX: number;
  faceOffsetY: number;
  faceTilt: number;
  /** Left eye Quadratic Bezier: M lx1 ly1 Q lcx lcy lx2 ly2 */
  leftEye: [number, number, number, number, number, number];
  /** Right eye Quadratic Bezier: M rx1 ry1 Q rcx rcy rx2 ry2 */
  rightEye: [number, number, number, number, number, number];
  /** Optional subtle expressive brows (0 on happy/calm/neutral for pure reference minimalism) */
  browOpacity: number;
  leftBrow: [number, number, number, number];
  rightBrow: [number, number, number, number];
  /** Mouth Cubic Bezier: M x1 y1 C cx1 cy1, cx2 cy2, x2 y2 */
  mouth: [number, number, number, number, number, number, number, number];
}

/**
 * Ordered emotional spectrum from heavy/tender (left) -> calm/reflective (center) -> bright/grateful (right):
 * Abu-abu (Sedih) -> Biru (Kosong, Kesepian) -> Ungu (Cemas, Gelisah, Lelah) -> Kuning (Ingin tenang, Butuh semangat) -> Hijau (Bahagia, Bersyukur).
 */
export const MOOD_SLIDER_SPECS: ReadonlyArray<MoodVisualSpec> = [
  {
    // 0: Paling Sedih — Abu-abu lembut (Misty Dove Silver-Gray)
    id: 'sedih',
    label: 'Sedih',
    caption: 'Hati terasa berat dan butuh pelukan ketenangan',
    crownLight: [122, 130, 144],
    midLight: [166, 174, 188],
    lowerLight: [220, 226, 234],
    crownDark: [138, 148, 166],
    midDark: [96, 106, 124],
    lowerDark: [62, 70, 84],
    scaleX: 1.05,
    scaleY: 0.95,
    blobTilt: -4,
    cloudShape: {
      leftX: -14,
      leftY: 18,
      leftScale: 1.06,
      rightX: 14,
      rightY: 18,
      rightScale: 1.06,
      topX: 0,
      topY: 12,
      topScale: 0.86,
      coreScaleX: 1.12,
      coreScaleY: 0.86,
      coreOffsetY: 10,
    },
    faceOffsetX: 2,
    faceOffsetY: 6,
    faceTilt: -5,
    leftEye: [68, 79, 78, 76, 86, 72],
    rightEye: [112, 72, 120, 76, 130, 79],
    browOpacity: 0.55,
    leftBrow: [70, 65, 86, 59],
    rightBrow: [112, 59, 128, 65],
    mouth: [87, 107, 94, 96, 106, 96, 113, 107],
  },
  {
    // 1: Abu-abu ke Biru — Misty Slate-Blue
    id: 'kosong',
    label: 'Merasa kosong',
    caption: 'Terasa hampa, hening, dan seperti kehilangan arah',
    crownLight: [104, 136, 174],
    midLight: [154, 180, 212],
    lowerLight: [216, 230, 246],
    crownDark: [114, 150, 194],
    midDark: [78, 108, 148],
    lowerDark: [48, 70, 102],
    scaleX: 1.02,
    scaleY: 0.97,
    blobTilt: -1,
    cloudShape: {
      leftX: -18,
      leftY: 4,
      leftScale: 0.82,
      rightX: 18,
      rightY: 4,
      rightScale: 0.82,
      topX: 0,
      topY: 6,
      topScale: 0.78,
      coreScaleX: 1.1,
      coreScaleY: 0.84,
      coreOffsetY: 4,
    },
    faceOffsetX: 0,
    faceOffsetY: 3,
    faceTilt: 0,
    leftEye: [70, 76, 79, 76, 88, 76],
    rightEye: [112, 76, 121, 76, 130, 76],
    browOpacity: 0,
    leftBrow: [71, 64, 87, 64],
    rightBrow: [113, 64, 129, 64],
    mouth: [89, 101, 96, 101, 104, 101, 111, 101],
  },
  {
    // 2: Biru Tenang — Soft Cerulean Sky Blue
    id: 'kesepian',
    label: 'Kesepian',
    caption: 'Merasa sendiri dan ingin ditemani dengan lembut',
    crownLight: [82, 148, 222],
    midLight: [142, 192, 244],
    lowerLight: [214, 236, 254],
    crownDark: [88, 160, 238],
    midDark: [58, 116, 194],
    lowerDark: [36, 76, 138],
    scaleX: 0.97,
    scaleY: 1.02,
    blobTilt: -5,
    cloudShape: {
      leftX: -5,
      leftY: 6,
      leftScale: 0.92,
      rightX: 14,
      rightY: 12,
      rightScale: 0.72,
      topX: -8,
      topY: -2,
      topScale: 0.88,
      coreScaleX: 0.92,
      coreScaleY: 0.96,
      coreOffsetY: 4,
    },
    faceOffsetX: -3,
    faceOffsetY: 5,
    faceTilt: -4,
    leftEye: [70, 75, 79, 81, 88, 76],
    rightEye: [112, 76, 121, 81, 130, 75],
    browOpacity: 0.35,
    leftBrow: [70, 64, 86, 61],
    rightBrow: [114, 61, 130, 64],
    mouth: [89, 104, 96, 98, 104, 98, 111, 104],
  },
  {
    // 3: Biru ke Ungu — Soft Periwinkle-Indigo
    id: 'cemas',
    label: 'Sedang cemas',
    caption: 'Pikiran terasa penuh dan khawatir pada apa yang terjadi',
    crownLight: [108, 120, 228],
    midLight: [164, 172, 246],
    lowerLight: [226, 228, 254],
    crownDark: [118, 132, 246],
    midDark: [84, 94, 196],
    lowerDark: [52, 60, 140],
    scaleX: 0.95,
    scaleY: 1.04,
    blobTilt: 3,
    cloudShape: {
      leftX: 0,
      leftY: -8,
      leftScale: 0.92,
      rightX: 0,
      rightY: -6,
      rightScale: 0.92,
      topX: 0,
      topY: -18,
      topScale: 1.06,
      coreScaleX: 0.9,
      coreScaleY: 1.1,
      coreOffsetY: -6,
    },
    faceOffsetX: 2,
    faceOffsetY: 1,
    faceTilt: 2,
    leftEye: [71, 78, 79, 71, 87, 78],
    rightEye: [113, 78, 121, 71, 129, 78],
    browOpacity: 0.85,
    leftBrow: [69, 64, 87, 57],
    rightBrow: [113, 57, 131, 64],
    mouth: [88, 105, 95, 96, 105, 96, 112, 105],
  },
  {
    // 4: Ungu Lembut — Soft Amethyst Violet
    id: 'gelisah',
    label: 'Merasa gelisah',
    caption: 'Batin terasa tidak tenang dan sulit diam sejenak',
    crownLight: [148, 106, 224],
    midLight: [192, 162, 244],
    lowerLight: [238, 226, 254],
    crownDark: [166, 118, 244],
    midDark: [118, 82, 196],
    lowerDark: [76, 50, 138],
    scaleX: 1.03,
    scaleY: 0.97,
    blobTilt: 4,
    cloudShape: {
      leftX: -12,
      leftY: 12,
      leftScale: 1.05,
      rightX: 12,
      rightY: -12,
      rightScale: 0.95,
      topX: -12,
      topY: -12,
      topScale: 0.94,
      coreScaleX: 1.03,
      coreScaleY: 0.96,
      coreOffsetY: 0,
    },
    faceOffsetX: 3,
    faceOffsetY: 1,
    faceTilt: 3,
    leftEye: [70, 76, 79, 73, 88, 77],
    rightEye: [112, 77, 121, 72, 130, 75],
    browOpacity: 0.6,
    leftBrow: [70, 63, 87, 60],
    rightBrow: [113, 60, 130, 63],
    mouth: [86, 102, 94, 96, 106, 107, 114, 100],
  },
  {
    // 5: Ungu Muda Hangat — Soft Orchid Lavender
    id: 'lelah',
    label: 'Lelah',
    caption: 'Energi terasa habis dan ingin menghela napas lega',
    crownLight: [182, 124, 210],
    midLight: [218, 178, 238],
    lowerLight: [248, 232, 250],
    crownDark: [194, 134, 226],
    midDark: [140, 92, 176],
    lowerDark: [90, 58, 122],
    scaleX: 1.06,
    scaleY: 0.93,
    blobTilt: -3,
    cloudShape: {
      leftX: -18,
      leftY: 15,
      leftScale: 1.08,
      rightX: 18,
      rightY: 15,
      rightScale: 1.08,
      topX: 0,
      topY: 6,
      topScale: 0.88,
      coreScaleX: 1.15,
      coreScaleY: 0.82,
      coreOffsetY: 9,
    },
    faceOffsetX: 1,
    faceOffsetY: 5,
    faceTilt: -3,
    leftEye: [69, 75, 79, 80, 89, 76],
    rightEye: [111, 76, 121, 80, 131, 75],
    browOpacity: 0.25,
    leftBrow: [70, 64, 88, 63],
    rightBrow: [112, 63, 130, 64],
    mouth: [91, 102, 96, 105, 104, 105, 109, 102],
  },
  {
    // 6: Kuning Mentega Lembut — Warm Soft Honey-Butter
    id: 'ingin-tenang',
    label: 'Ingin tenang',
    caption: 'Mencari ruang teduh agar hati kembali lapang',
    crownLight: [232, 184, 84],
    midLight: [246, 214, 138],
    lowerLight: [254, 244, 214],
    crownDark: [238, 190, 88],
    midDark: [186, 142, 56],
    lowerDark: [126, 92, 34],
    scaleX: 1.02,
    scaleY: 0.99,
    blobTilt: -2,
    cloudShape: {
      leftX: -4,
      leftY: 0,
      leftScale: 0.98,
      rightX: 4,
      rightY: 0,
      rightScale: 0.98,
      topX: 0,
      topY: -6,
      topScale: 1.02,
      coreScaleX: 1.0,
      coreScaleY: 1.0,
      coreOffsetY: 0,
    },
    faceOffsetX: 2,
    faceOffsetY: 2,
    faceTilt: -2,
    leftEye: [69, 73, 79, 83, 89, 73],
    rightEye: [111, 73, 121, 83, 131, 73],
    browOpacity: 0,
    leftBrow: [70, 62, 88, 62],
    rightBrow: [112, 62, 130, 62],
    mouth: [88, 99, 95, 108, 105, 108, 112, 99],
  },
  {
    // 7: Kuning Cerah Hangat — Soft Luminous Sunbeam Gold
    id: 'butuh-semangat',
    label: 'Butuh semangat',
    caption: 'Ingin kembali dikuatkan dan melangkah dengan yakin',
    crownLight: [236, 192, 56],
    midLight: [250, 220, 118],
    lowerLight: [255, 246, 206],
    crownDark: [246, 200, 64],
    midDark: [194, 152, 42],
    lowerDark: [132, 100, 24],
    scaleX: 0.98,
    scaleY: 1.03,
    blobTilt: 4,
    cloudShape: {
      leftX: -6,
      leftY: -10,
      leftScale: 0.94,
      rightX: 6,
      rightY: -10,
      rightScale: 0.96,
      topX: 2,
      topY: -16,
      topScale: 1.12,
      coreScaleX: 0.95,
      coreScaleY: 1.08,
      coreOffsetY: -6,
    },
    faceOffsetX: 3,
    faceOffsetY: -1,
    faceTilt: 3,
    leftEye: [70, 78, 79, 66, 88, 77],
    rightEye: [112, 77, 121, 66, 130, 78],
    browOpacity: 0.25,
    leftBrow: [70, 61, 88, 59],
    rightBrow: [112, 59, 130, 61],
    mouth: [86, 97, 94, 110, 106, 110, 114, 97],
  },
  {
    // 8: Hijau Muda Segar — Soft Fresh Sage-Mint Green
    id: 'bahagia',
    label: 'Bahagia',
    caption: 'Hati terasa hangat, ringan, dan penuh cahaya',
    crownLight: [108, 192, 114],
    midLight: [164, 224, 162],
    lowerLight: [224, 248, 220],
    crownDark: [116, 206, 124],
    midDark: [76, 152, 86],
    lowerDark: [46, 102, 56],
    scaleX: 1.02,
    scaleY: 1.0,
    blobTilt: -6,
    cloudShape: {
      leftX: -10,
      leftY: -8,
      leftScale: 1.12,
      rightX: 10,
      rightY: -6,
      rightScale: 1.12,
      topX: -2,
      topY: -14,
      topScale: 1.14,
      coreScaleX: 1.05,
      coreScaleY: 1.04,
      coreOffsetY: -4,
    },
    faceOffsetX: 5,
    faceOffsetY: -4,
    faceTilt: -7,
    leftEye: [70, 79, 79, 66, 88, 77],
    rightEye: [112, 74, 121, 62, 130, 74],
    browOpacity: 0,
    leftBrow: [70, 60, 88, 58],
    rightBrow: [112, 58, 130, 60],
    mouth: [84, 94, 92, 116, 112, 114, 118, 92],
  },
  {
    // 9: Hijau Zamrud Teduh — Serene Emerald-Jade Green
    id: 'bersyukur',
    label: 'Bersyukur',
    caption: 'Merasakan nikmat Allah dengan hati yang lapang',
    crownLight: [64, 174, 136],
    midLight: [130, 212, 180],
    lowerLight: [212, 246, 232],
    crownDark: [72, 194, 154],
    midDark: [46, 142, 110],
    lowerDark: [28, 94, 74],
    scaleX: 1.03,
    scaleY: 1.0,
    blobTilt: -4,
    cloudShape: {
      leftX: -13,
      leftY: -4,
      leftScale: 1.1,
      rightX: 13,
      rightY: -4,
      rightScale: 1.1,
      topX: 0,
      topY: -10,
      topScale: 1.1,
      coreScaleX: 1.08,
      coreScaleY: 1.0,
      coreOffsetY: -2,
    },
    faceOffsetX: 4,
    faceOffsetY: -3,
    faceTilt: -4,
    leftEye: [69, 78, 79, 65, 89, 77],
    rightEye: [111, 77, 121, 65, 131, 78],
    browOpacity: 0,
    leftBrow: [70, 60, 88, 59],
    rightBrow: [112, 59, 130, 60],
    mouth: [85, 95, 93, 114, 109, 114, 117, 95],
  },
];

export const DEFAULT_MOOD_SLIDER_INDEX = 8; // 'bahagia'

export function getMoodIndexById(id: EmotionId | null): number {
  if (!id) return DEFAULT_MOOD_SLIDER_INDEX;
  const found = MOOD_SLIDER_SPECS.findIndex((m) => m.id === id);
  return found >= 0 ? found : DEFAULT_MOOD_SLIDER_INDEX;
}

export function getMoodCloudPalette(
  mood: EmotionId | null,
  isDarkMode: boolean
): MoodCloudPalette {
  const spec = MOOD_SLIDER_SPECS[getMoodIndexById(mood)];
  return isDarkMode
    ? {
        crown: spec.crownDark,
        mid: spec.midDark,
        lower: spec.lowerDark,
      }
    : {
        crown: spec.crownLight,
        mid: spec.midLight,
        lower: spec.lowerLight,
      };
}

export function getInterpolatedMoodPalette(
  moodValue: number,
  isDarkMode: boolean
): MoodCloudPalette {
  const maxIdx = MOOD_SLIDER_SPECS.length - 1;
  const clamped = Math.max(0, Math.min(maxIdx, moodValue));
  const loIdx = Math.floor(clamped);
  const hiIdx = Math.min(maxIdx, loIdx + 1);
  const frac = clamped - loIdx;
  const t = frac * frac * (3 - 2 * frac);
  const A = MOOD_SLIDER_SPECS[loIdx];
  const B = MOOD_SLIDER_SPECS[hiIdx];
  return {
    crown: lerpRgb(
      isDarkMode ? A.crownDark : A.crownLight,
      isDarkMode ? B.crownDark : B.crownLight,
      t
    ),
    mid: lerpRgb(
      isDarkMode ? A.midDark : A.midLight,
      isDarkMode ? B.midDark : B.midLight,
      t
    ),
    lower: lerpRgb(
      isDarkMode ? A.lowerDark : A.lowerLight,
      isDarkMode ? B.lowerDark : B.lowerLight,
      t
    ),
  };
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v)));
}

/**
 * Cleanly enhances pastel chroma around luminance so atmospheric clouds & aurora
 * stay pure, dreamy, and luminous instead of washing out into flat gray.
 */
export function boostSaturation(rgb: RGB, factor: number): RGB {
  const luma = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
  return [
    clampByte(luma + (rgb[0] - luma) * factor),
    clampByte(luma + (rgb[1] - luma) * factor),
    clampByte(luma + (rgb[2] - luma) * factor),
  ];
}

export function scaleRgb(rgb: RGB, factor: number): RGB {
  return [
    clampByte(rgb[0] * factor),
    clampByte(rgb[1] * factor),
    clampByte(rgb[2] * factor),
  ];
}

function perceptualLuma(rgb: RGB): number {
  return (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
}

export interface MoodUiTokens {
  /** Velvety soft cloud-harmonized primary button gradient */
  buttonGradient: string;
  /** WCAG-legible text color on primary cloud button (crisp dark amber on luminous yellow, white on deeper hues) */
  buttonTextColor: string;
  /** Gentle diffused ambient shadow for primary cloud buttons */
  buttonShadow: string;
  /** Soft translucent cloud-tinted glass surface for secondary pills & chips */
  softSurfaceBg: string;
  /** Soft cloud-tinted elevation shadow for secondary pills & chips */
  softSurfaceShadow: string;
  /** Frosted glassmorphism background for unselected question choice pills */
  glassPillBg: string;
  /** Crisp specular glass rim border for unselected question choice pills */
  glassPillBorder: string;
  /** Luminous bevel & ambient depth shadow for unselected glassmorphism pills */
  glassPillShadow: string;
  /** Frosted glowing mood-tinted glass fill for selected question choice pills */
  glassSelectedBg: string;
  /** Specular glass rim border for selected question choice pills */
  glassSelectedBorder: string;
  /** Soft luminous glow + inner edge refraction for selected glassmorphism pills */
  glassSelectedShadow: string;
  /** Soft tinted icon/step badge background */
  softBadgeBg: string;
  /** Readable mood-harmonized accent color for text, icons & progress dots */
  accentText: string;
  /** Soft glow color for emblems and progress highlights */
  accentGlow: string;
  /** Solid soft accent for progress fill */
  progressFill: string;
  /** Subtle mood-tinted canvas backdrop beneath the aurora */
  canvasBg: string;
}

export function getMoodUiTokensFromPalette(
  palette: MoodCloudPalette,
  isDarkMode: boolean
): MoodUiTokens {
  const { crown, mid, lower } = palette;

  if (isDarkMode) {
    const btnStart = lerpRgb(crown, [248, 248, 250], 0.08);
    const btnEnd = lerpRgb(mid, crown, 0.58);
    const avgLuma = (perceptualLuma(btnStart) + perceptualLuma(btnEnd)) * 0.5;
    const buttonTextColor = avgLuma > 0.64 ? '#2B1F06' : '#FFFFFF';
    const accent = lerpRgb(crown, [248, 248, 250], 0.36);
    const canvasTop = lerpRgb([11, 12, 16], lower, 0.28);
    const canvasMid = lerpRgb([14, 15, 20], lower, 0.34);
    const canvasBot = lerpRgb([16, 17, 23], mid, 0.24);

    return {
      buttonGradient: `linear-gradient(135deg, rgba(${btnStart[0]}, ${btnStart[1]}, ${btnStart[2]}, 0.92) 0%, rgba(${btnEnd[0]}, ${btnEnd[1]}, ${btnEnd[2]}, 0.95) 100%)`,
      buttonTextColor,
      buttonShadow: `0 10px 28px -8px rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.24)`,
      softSurfaceBg: `rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.14)`,
      softSurfaceShadow: `inset 0 1px 0 rgba(255, 255, 255, 0.09)`,
      glassPillBg: `linear-gradient(135deg, rgba(255, 255, 255, 0.14) 0%, rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.15) 54%, rgba(255, 255, 255, 0.05) 100%)`,
      glassPillBorder: `1px solid rgba(255, 255, 255, 0.22)`,
      glassPillShadow: `0 8px 24px -8px rgba(0, 0, 0, 0.42), inset 0 1px 0.5px rgba(255, 255, 255, 0.28), inset 0 -1px 1px rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.16)`,
      glassSelectedBg: `linear-gradient(135deg, rgba(${btnStart[0]}, ${btnStart[1]}, ${btnStart[2]}, 0.84) 0%, rgba(${btnEnd[0]}, ${btnEnd[1]}, ${btnEnd[2]}, 0.90) 100%)`,
      glassSelectedBorder: `1px solid rgba(255, 255, 255, 0.36)`,
      glassSelectedShadow: `0 10px 28px -6px rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.48), inset 0 1.5px 1px rgba(255, 255, 255, 0.34)`,
      softBadgeBg: `rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.22)`,
      accentText: `rgb(${accent[0]}, ${accent[1]}, ${accent[2]})`,
      accentGlow: `rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.38)`,
      progressFill: `linear-gradient(90deg, rgb(${btnStart[0]}, ${btnStart[1]}, ${btnStart[2]}) 0%, rgb(${accent[0]}, ${accent[1]}, ${accent[2]}) 100%)`,
      canvasBg: `linear-gradient(180deg, rgb(${canvasTop[0]}, ${canvasTop[1]}, ${canvasTop[2]}) 0%, rgb(${canvasMid[0]}, ${canvasMid[1]}, ${canvasMid[2]}) 55%, rgb(${canvasBot[0]}, ${canvasBot[1]}, ${canvasBot[2]}) 100%)`,
    };
  }

  // Light mode — velvety, soft, powdery cloud-harmonized gradient true to every hue (gray -> blue -> purple -> yellow -> green)
  const btnStart = lerpRgb(crown, mid, 0.18);
  const btnEnd = scaleRgb(crown, 0.86);
  const avgLuma = (perceptualLuma(btnStart) + perceptualLuma(btnEnd)) * 0.5;
  const buttonTextColor = avgLuma > 0.64 ? '#3A2805' : '#FFFFFF';
  const accent = scaleRgb(crown, avgLuma > 0.64 ? 0.56 : 0.68);
  const canvasTop = lerpRgb([252, 252, 253], lower, 0.36);
  const canvasMid = lerpRgb([249, 250, 251], lower, 0.52);
  const canvasBot = lerpRgb([245, 246, 248], mid, 0.24);

  return {
    buttonGradient: `linear-gradient(135deg, rgba(${btnStart[0]}, ${btnStart[1]}, ${btnStart[2]}, 0.92) 0%, rgba(${btnEnd[0]}, ${btnEnd[1]}, ${btnEnd[2]}, 0.96) 100%)`,
    buttonTextColor,
    buttonShadow: `0 10px 26px -8px rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.38)`,
    softSurfaceBg: `linear-gradient(180deg, rgba(255, 255, 255, 0.84) 0%, rgba(${lower[0]}, ${lower[1]}, ${lower[2]}, 0.58) 100%)`,
    softSurfaceShadow: `0 3px 14px -4px rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.92)`,
    glassPillBg: `linear-gradient(135deg, rgba(255, 255, 255, 0.58) 0%, rgba(255, 255, 255, 0.30) 56%, rgba(${lower[0]}, ${lower[1]}, ${lower[2]}, 0.38) 100%)`,
    glassPillBorder: `1px solid rgba(255, 255, 255, 0.78)`,
    glassPillShadow: `0 8px 22px -6px rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.18), 0 1px 3px rgba(15, 23, 42, 0.05), inset 0 1.5px 1px rgba(255, 255, 255, 0.94), inset 0 -1px 1px rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.10)`,
    glassSelectedBg: `linear-gradient(135deg, rgba(${btnStart[0]}, ${btnStart[1]}, ${btnStart[2]}, 0.84) 0%, rgba(${btnEnd[0]}, ${btnEnd[1]}, ${btnEnd[2]}, 0.90) 100%)`,
    glassSelectedBorder: `1px solid rgba(255, 255, 255, 0.64)`,
    glassSelectedShadow: `0 10px 26px -6px rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.42), inset 0 1.5px 1px rgba(255, 255, 255, 0.48)`,
    softBadgeBg: `rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.14)`,
    accentText: `rgb(${accent[0]}, ${accent[1]}, ${accent[2]})`,
    accentGlow: `rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.30)`,
    progressFill: `linear-gradient(90deg, rgb(${btnStart[0]}, ${btnStart[1]}, ${btnStart[2]}) 0%, rgb(${btnEnd[0]}, ${btnEnd[1]}, ${btnEnd[2]}) 100%)`,
    canvasBg: `linear-gradient(180deg, rgb(${canvasTop[0]}, ${canvasTop[1]}, ${canvasTop[2]}) 0%, rgb(${canvasMid[0]}, ${canvasMid[1]}, ${canvasMid[2]}) 56%, rgb(${canvasBot[0]}, ${canvasBot[1]}, ${canvasBot[2]}) 100%)`,
  };
}

export function getMoodUiTokens(
  mood: EmotionId | null,
  isDarkMode: boolean
): MoodUiTokens {
  return getMoodUiTokensFromPalette(getMoodCloudPalette(mood, isDarkMode), isDarkMode);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function lerpRgb(a: RGB, b: RGB, t: number): RGB {
  return [
    Math.round(lerp(a[0], b[0], t)),
    Math.round(lerp(a[1], b[1], t)),
    Math.round(lerp(a[2], b[2], t)),
  ];
}

function rgba(rgb: RGB, alpha: number): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

/**
 * Multi-stop Gaussian radial gradient matching an organic airbrushed cloud edge
 * with ZERO CSS filter: blur() (100% GPU compositor smooth, zero Android WebView flicker).
 * Reaches exact 0 alpha at 92% so container bounding boxes can NEVER show visible edges.
 */
export function gaussianCloud(
  rgb: RGB,
  peakAlpha: number,
  posX: string,
  posY: string,
  sizeX: string,
  sizeY: string
): string {
  return `radial-gradient(${sizeX} ${sizeY} at ${posX} ${posY}, ${rgba(rgb, peakAlpha)} 0%, ${rgba(
    rgb,
    +(peakAlpha * 0.84).toFixed(3)
  )} 22%, ${rgba(rgb, +(peakAlpha * 0.54).toFixed(3))} 44%, ${rgba(
    rgb,
    +(peakAlpha * 0.22).toFixed(3)
  )} 65%, ${rgba(rgb, +(peakAlpha * 0.05).toFixed(3))} 80%, ${rgba(rgb, 0)} 92%)`;
}

interface BlurredCloudBodyProps {
  crown: RGB;
  mid: RGB;
  lower: RGB;
  isDarkMode: boolean;
  blobTilt: number;
  scaleX: number;
  scaleY: number;
  cloudShape?: CloudShapeSpec;
  lively?: boolean;
}

const DEFAULT_CLOUD_SHAPE: CloudShapeSpec = {
  leftX: 0,
  leftY: 0,
  leftScale: 1,
  rightX: 0,
  rightY: 0,
  rightScale: 1,
  topX: 0,
  topY: 0,
  topScale: 1,
  coreScaleX: 1,
  coreScaleY: 1,
  coreOffsetY: 0,
};

function lerpCloudShape(a: CloudShapeSpec, b: CloudShapeSpec, t: number): CloudShapeSpec {
  return {
    leftX: lerp(a.leftX, b.leftX, t),
    leftY: lerp(a.leftY, b.leftY, t),
    leftScale: lerp(a.leftScale, b.leftScale, t),
    rightX: lerp(a.rightX, b.rightX, t),
    rightY: lerp(a.rightY, b.rightY, t),
    rightScale: lerp(a.rightScale, b.rightScale, t),
    topX: lerp(a.topX, b.topX, t),
    topY: lerp(a.topY, b.topY, t),
    topScale: lerp(a.topScale, b.topScale, t),
    coreScaleX: lerp(a.coreScaleX, b.coreScaleX, t),
    coreScaleY: lerp(a.coreScaleY, b.coreScaleY, t),
    coreOffsetY: lerp(a.coreOffsetY, b.coreOffsetY, t),
  };
}

/**
 * Multi-puff feathered blurred cloud silhouette built purely with layered Gaussian radial gradients
 * (ZERO CSS filter: blur(), 100% GPU compositor smooth & flicker-free on iOS and Android).
 * Each puff wraps its autonomous CSS drift inside a morph-driven outer layer so mood shape morphing
 * and organic puff floating compose cleanly with zero transform collision.
 */
const BlurredCloudBody: React.FC<BlurredCloudBodyProps> = ({
  crown,
  mid,
  lower,
  isDarkMode,
  blobTilt,
  scaleX,
  scaleY,
  cloudShape = DEFAULT_CLOUD_SHAPE,
  lively = false,
}) => {
  const leftPuffCore = lerpRgb(mid, crown, 0.28);
  const leftPuffMist = lerpRgb(lower, mid, 0.35);
  const rightPuffCore = lerpRgb(crown, mid, 0.38);
  const rightPuffMist = lerpRgb(lower, mid, 0.25);

  const centerCloudBg = [
    gaussianCloud(crown, isDarkMode ? 0.9 : 0.93, '52%', '38%', '42%', '36%'),
    gaussianCloud(mid, isDarkMode ? 0.85 : 0.9, '50%', '52%', '45%', '41%'),
    gaussianCloud(lower, isDarkMode ? 0.7 : 0.86, '50%', '62%', '45%', '33%'),
  ].join(', ');

  const topPuffBg = [
    gaussianCloud(crown, isDarkMode ? 0.88 : 0.92, '50%', '48%', '45%', '43%'),
    gaussianCloud(mid, isDarkMode ? 0.65 : 0.72, '50%', '56%', '44%', '38%'),
  ].join(', ');

  const leftPuffBg = [
    gaussianCloud(leftPuffCore, isDarkMode ? 0.84 : 0.88, '50%', '48%', '45%', '43%'),
    gaussianCloud(leftPuffMist, isDarkMode ? 0.72 : 0.84, '48%', '58%', '44%', '37%'),
  ].join(', ');

  const rightPuffBg = [
    gaussianCloud(rightPuffCore, isDarkMode ? 0.86 : 0.9, '50%', '46%', '45%', '43%'),
    gaussianCloud(rightPuffMist, isDarkMode ? 0.72 : 0.84, '52%', '58%', '44%', '37%'),
  ].join(', ');

  const livelyCls = lively ? ' is-lively' : '';

  return (
    <div
      className="absolute inset-0 pointer-events-none"
      style={{
        transform: `translate3d(0, 0, 0) rotate(${blobTilt.toFixed(2)}deg) scale(${scaleX.toFixed(
          3
        )}, ${scaleY.toFixed(3)})`,
        willChange: 'transform',
        WebkitBackfaceVisibility: 'hidden',
        backfaceVisibility: 'hidden',
      }}
    >
      {/* Upper-left morphing puff wrapper + independent drifting inner puff */}
      <div
        className="absolute -left-[4%] top-[6%] w-[58%] h-[58%]"
        style={{
          transform: `translate3d(${cloudShape.leftX.toFixed(2)}px, ${cloudShape.leftY.toFixed(
            2
          )}px, 0) scale(${cloudShape.leftScale.toFixed(3)})`,
          willChange: 'transform',
          WebkitBackfaceVisibility: 'hidden',
          backfaceVisibility: 'hidden',
        }}
      >
        <div
          className={`w-full h-full rh-cloud-puff-left${livelyCls}`}
          style={{
            backgroundImage: leftPuffBg,
            WebkitBackfaceVisibility: 'hidden',
            backfaceVisibility: 'hidden',
          }}
        />
      </div>

      {/* Right morphing puff wrapper + independent drifting inner puff */}
      <div
        className="absolute -right-[5%] top-[16%] w-[60%] h-[58%]"
        style={{
          transform: `translate3d(${cloudShape.rightX.toFixed(2)}px, ${cloudShape.rightY.toFixed(
            2
          )}px, 0) scale(${cloudShape.rightScale.toFixed(3)})`,
          willChange: 'transform',
          WebkitBackfaceVisibility: 'hidden',
          backfaceVisibility: 'hidden',
        }}
      >
        <div
          className={`w-full h-full rh-cloud-puff-right${livelyCls}`}
          style={{
            backgroundImage: rightPuffBg,
            WebkitBackfaceVisibility: 'hidden',
            backfaceVisibility: 'hidden',
          }}
        />
      </div>

      {/* Upper crown morphing puff wrapper + independent drifting inner puff */}
      <div
        className="absolute left-[21%] -top-[10%] w-[58%] h-[56%]"
        style={{
          transform: `translate3d(${cloudShape.topX.toFixed(2)}px, ${cloudShape.topY.toFixed(
            2
          )}px, 0) scale(${cloudShape.topScale.toFixed(3)})`,
          willChange: 'transform',
          WebkitBackfaceVisibility: 'hidden',
          backfaceVisibility: 'hidden',
        }}
      >
        <div
          className={`w-full h-full rh-cloud-puff-top${livelyCls}`}
          style={{
            backgroundImage: topPuffBg,
            WebkitBackfaceVisibility: 'hidden',
            backfaceVisibility: 'hidden',
          }}
        />
      </div>

      {/* Core fluffy central cloud body morphing proportions & belly lift smoothly per mood */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: centerCloudBg,
          transform: `translate3d(0, ${cloudShape.coreOffsetY.toFixed(
            2
          )}px, 0) scale(${cloudShape.coreScaleX.toFixed(3)}, ${cloudShape.coreScaleY.toFixed(
            3
          )})`,
          willChange: 'transform',
          WebkitBackfaceVisibility: 'hidden',
          backfaceVisibility: 'hidden',
        }}
      />
    </div>
  );
};

interface RuangHatiMoodBlobProps {
  /** Continuous floating-point index across MOOD_SLIDER_SPECS (0.0 -> 9.0) */
  moodValue: number;
  isDarkMode: boolean;
  /** Slight tactile stretch factor while actively dragging (-1..1) */
  dragVelocity?: number;
}

/**
 * Real-time continuously morphing blurred pastel organic blob character.
 * - Renders the feathered watercolor-cloud silhouette via 5 overlapping Gaussian radial-gradient lobes
 *   (no CSS filter: blur(), guaranteeing locked 60/120fps with zero flicker on iOS & Android).
 * - Continuously interpolates colors, blob posture, eyes, optional micro-brows, and cubic-Bezier mouth
 *   across every fractional slider position.
 */
export const RuangHatiMoodBlob: React.FC<RuangHatiMoodBlobProps> = ({
  moodValue,
  isDarkMode,
  dragVelocity = 0,
}) => {
  const maxIdx = MOOD_SLIDER_SPECS.length - 1;
  const clamped = Math.max(0, Math.min(maxIdx, moodValue));
  const loIdx = Math.floor(clamped);
  const hiIdx = Math.min(maxIdx, loIdx + 1);
  const frac = clamped - loIdx;
  // Subtle smoothstep for organic transitions between adjacent expressions
  const t = frac * frac * (3 - 2 * frac);

  const A = MOOD_SLIDER_SPECS[loIdx];
  const B = MOOD_SLIDER_SPECS[hiIdx];

  const crown = lerpRgb(
    isDarkMode ? A.crownDark : A.crownLight,
    isDarkMode ? B.crownDark : B.crownLight,
    t
  );
  const mid = lerpRgb(
    isDarkMode ? A.midDark : A.midLight,
    isDarkMode ? B.midDark : B.midLight,
    t
  );
  const lower = lerpRgb(
    isDarkMode ? A.lowerDark : A.lowerLight,
    isDarkMode ? B.lowerDark : B.lowerLight,
    t
  );

  // Subtle squash-and-stretch responsive to horizontal dragging
  const dragTilt = Math.max(-6, Math.min(6, dragVelocity * 4.5));
  const scaleX = lerp(A.scaleX, B.scaleX, t) + Math.min(0.045, Math.abs(dragVelocity) * 0.032);
  const scaleY = lerp(A.scaleY, B.scaleY, t) - Math.min(0.032, Math.abs(dragVelocity) * 0.022);
  const blobTilt = lerp(A.blobTilt, B.blobTilt, t) + dragTilt * 0.45;
  const morphedShape = lerpCloudShape(A.cloudShape, B.cloudShape, t);
  const cloudShape: CloudShapeSpec = {
    ...morphedShape,
    // Gentle inertial drag sway on side & crown puffs while sliding between moods
    leftX: morphedShape.leftX - dragTilt * 0.9,
    rightX: morphedShape.rightX - dragTilt * 0.65,
    topX: morphedShape.topX + dragTilt * 0.75,
  };

  const faceOffsetX = lerp(A.faceOffsetX, B.faceOffsetX, t) + dragTilt * 0.65;
  const faceOffsetY = lerp(A.faceOffsetY, B.faceOffsetY, t);
  const faceTilt = lerp(A.faceTilt, B.faceTilt, t) + dragTilt * 0.7;

  // Interpolate Left Eye Quadratic Bezier
  const le = A.leftEye.map((v, i) => lerp(v, B.leftEye[i], t));
  const leftEyePath = `M ${le[0].toFixed(1)} ${le[1].toFixed(1)} Q ${le[2].toFixed(1)} ${le[3].toFixed(1)} ${le[4].toFixed(1)} ${le[5].toFixed(1)}`;

  // Interpolate Right Eye Quadratic Bezier
  const re = A.rightEye.map((v, i) => lerp(v, B.rightEye[i], t));
  const rightEyePath = `M ${re[0].toFixed(1)} ${re[1].toFixed(1)} Q ${re[2].toFixed(1)} ${re[3].toFixed(1)} ${re[4].toFixed(1)} ${re[5].toFixed(1)}`;

  // Interpolate optional subtle brows
  const browOpacity = lerp(A.browOpacity, B.browOpacity, t);
  const lb = A.leftBrow.map((v, i) => lerp(v, B.leftBrow[i], t));
  const rb = A.rightBrow.map((v, i) => lerp(v, B.rightBrow[i], t));
  const leftBrowPath = `M ${lb[0].toFixed(1)} ${lb[1].toFixed(1)} L ${lb[2].toFixed(1)} ${lb[3].toFixed(1)}`;
  const rightBrowPath = `M ${rb[0].toFixed(1)} ${rb[1].toFixed(1)} L ${rb[2].toFixed(1)} ${rb[3].toFixed(1)}`;

  // Interpolate Mouth Cubic Bezier
  const m = A.mouth.map((v, i) => lerp(v, B.mouth[i], t));
  const mouthPath = `M ${m[0].toFixed(1)} ${m[1].toFixed(1)} C ${m[2].toFixed(1)} ${m[3].toFixed(1)}, ${m[4].toFixed(1)} ${m[5].toFixed(1)}, ${m[6].toFixed(1)} ${m[7].toFixed(1)}`;

  return (
    <div
      className="relative w-[228px] h-[220px] sm:w-[258px] sm:h-[248px] flex items-center justify-center select-none pointer-events-none"
      aria-hidden="true"
    >
      {/* Living breathing organic cloud wrapper */}
      <div
        className="relative w-full h-full flex items-center justify-center rh-mood-blob-breath"
        style={{
          WebkitBackfaceVisibility: 'hidden',
          backfaceVisibility: 'hidden',
        }}
      >
        {/* Fluffy multi-puff feathered cloud body smoothly morphing silhouette per mood */}
        <BlurredCloudBody
          crown={crown}
          mid={mid}
          lower={lower}
          isDarkMode={isDarkMode}
          blobTilt={blobTilt}
          scaleX={scaleX}
          scaleY={scaleY}
          cloudShape={cloudShape}
        />

        {/* Crisp minimalist pure-white line-art face floating inside the upper-center dome */}
        <svg
          viewBox="0 0 200 200"
          className="relative z-10 w-[68%] h-[74%] overflow-visible"
          style={{
            transform: `translate3d(${faceOffsetX.toFixed(1)}px, ${faceOffsetY.toFixed(1)}px, 0) rotate(${faceTilt.toFixed(2)}deg)`,
            WebkitBackfaceVisibility: 'hidden',
            backfaceVisibility: 'hidden',
          }}
        >
          {/* Optional subtle expressive eyebrows (only appear on tender/anxious/restless moods) */}
          {browOpacity > 0.02 && (
            <g
              stroke="#FFFFFF"
              strokeWidth="4.2"
              strokeLinecap="round"
              fill="none"
              opacity={Number(browOpacity.toFixed(3))}
            >
              <path d={leftBrowPath} />
              <path d={rightBrowPath} />
            </g>
          )}

          {/* Expressive arched / closed / tender eyes */}
          <g
            stroke="#FFFFFF"
            strokeWidth="5.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          >
            <path d={leftEyePath} />
            <path d={rightEyePath} />
          </g>

          {/* Expressive continuously-morphed cubic Bezier mouth */}
          <path
            d={mouthPath}
            stroke="#FFFFFF"
            strokeWidth="5.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      </div>
    </div>
  );
};

interface RuangHatiCraftingBlobProps {
  mood: EmotionId | null;
  isDarkMode: boolean;
  themeColor?: 'blue' | 'pink';
}

interface CraftingKeyframe {
  faceX: number;
  faceY: number;
  faceTilt: number;
  blobTilt: number;
  scaleX: number;
  scaleY: number;
  leftEye: [number, number, number, number, number, number];
  rightEye: [number, number, number, number, number, number];
  browOpacity: number;
  leftBrow: [number, number, number, number];
  rightBrow: [number, number, number, number];
  mouth: [number, number, number, number, number, number, number, number];
}

// Expressive keyframes for "sedang berpikir lembut & merangkai panduan":
// 0: Thoughtful glance upper-right ("hmm, merangkai yang paling pas...")
// 1: Soft blink mid-thought
// 2: Thoughtful glance upper-left ("menyelaraskan dzikir & doa...")
// 3: Warm knowing "aha!" smile right as the guide is ready
const CRAFTING_FRAMES: readonly CraftingKeyframe[] = [
  {
    faceX: 9,
    faceY: -7,
    faceTilt: 5,
    blobTilt: 4,
    scaleX: 0.99,
    scaleY: 1.02,
    leftEye: [73, 76, 80, 69, 87, 76],
    rightEye: [115, 76, 122, 69, 129, 76],
    browOpacity: 0.72,
    leftBrow: [73, 62, 87, 58],
    rightBrow: [114, 59, 128, 63],
    mouth: [91, 102, 96, 98, 104, 106, 110, 101],
  },
  {
    faceX: 1,
    faceY: -5,
    faceTilt: 0,
    blobTilt: 0,
    scaleX: 1.03,
    scaleY: 0.97,
    leftEye: [71, 76, 80, 77, 89, 76],
    rightEye: [112, 76, 121, 77, 130, 76],
    browOpacity: 0.45,
    leftBrow: [72, 63, 87, 62],
    rightBrow: [113, 62, 128, 63],
    mouth: [90, 102, 96, 103, 105, 103, 111, 101],
  },
  {
    faceX: -8,
    faceY: -7,
    faceTilt: -5,
    blobTilt: -4.5,
    scaleX: 0.98,
    scaleY: 1.025,
    leftEye: [71, 76, 78, 69, 85, 76],
    rightEye: [113, 76, 120, 69, 127, 76],
    browOpacity: 0.72,
    leftBrow: [71, 63, 85, 59],
    rightBrow: [113, 58, 127, 62],
    mouth: [90, 101, 97, 106, 105, 99, 111, 102],
  },
  {
    faceX: 3,
    faceY: -3,
    faceTilt: -4,
    blobTilt: -4,
    scaleX: 1.03,
    scaleY: 0.99,
    leftEye: [70, 78, 79, 66, 88, 77],
    rightEye: [112, 75, 121, 63, 130, 75],
    browOpacity: 0,
    leftBrow: [71, 60, 87, 59],
    rightBrow: [113, 59, 129, 60],
    mouth: [86, 96, 93, 113, 110, 113, 116, 95],
  },
];

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function sampleCraftingFrame(elapsedSec: number): CraftingKeyframe {
  // 2.2s smooth story loop: right-think -> quick soft blink -> left-think -> warm ready smile
  const cycle = elapsedSec % 2.2;
  let fromIdx = 0;
  let toIdx = 0;
  let localT = 0;

  if (cycle < 0.45) {
    fromIdx = 0;
    toIdx = 0;
    localT = 0;
  } else if (cycle < 0.62) {
    fromIdx = 0;
    toIdx = 1;
    localT = (cycle - 0.45) / 0.17;
  } else if (cycle < 0.85) {
    fromIdx = 1;
    toIdx = 2;
    localT = (cycle - 0.62) / 0.23;
  } else if (cycle < 1.2) {
    fromIdx = 2;
    toIdx = 2;
    localT = 0;
  } else if (cycle < 1.65) {
    fromIdx = 2;
    toIdx = 3;
    localT = (cycle - 1.2) / 0.45;
  } else if (cycle < 1.95) {
    fromIdx = 3;
    toIdx = 3;
    localT = 0;
  } else {
    fromIdx = 3;
    toIdx = 0;
    localT = (cycle - 1.95) / 0.25;
  }

  const t = smoothstep(localT);
  const A = CRAFTING_FRAMES[fromIdx];
  const B = CRAFTING_FRAMES[toIdx];

  return {
    faceX: lerp(A.faceX, B.faceX, t),
    faceY: lerp(A.faceY, B.faceY, t),
    faceTilt: lerp(A.faceTilt, B.faceTilt, t),
    blobTilt: lerp(A.blobTilt, B.blobTilt, t),
    scaleX: lerp(A.scaleX, B.scaleX, t),
    scaleY: lerp(A.scaleY, B.scaleY, t),
    leftEye: A.leftEye.map((v, i) => lerp(v, B.leftEye[i], t)) as CraftingKeyframe['leftEye'],
    rightEye: A.rightEye.map((v, i) => lerp(v, B.rightEye[i], t)) as CraftingKeyframe['rightEye'],
    browOpacity: lerp(A.browOpacity, B.browOpacity, t),
    leftBrow: A.leftBrow.map((v, i) => lerp(v, B.leftBrow[i], t)) as CraftingKeyframe['leftBrow'],
    rightBrow: A.rightBrow.map((v, i) => lerp(v, B.rightBrow[i], t)) as CraftingKeyframe['rightBrow'],
    mouth: A.mouth.map((v, i) => lerp(v, B.mouth[i], t)) as CraftingKeyframe['mouth'],
  };
}

/**
 * Expressive blurred pastel blob character for the "Merangkai panduan untukmu..." screen.
 * Reuses the exact same zero-blur-filter feathered watercolor cloud aesthetic as Question 1,
 * animated with a living thoughtful crafting expression (glancing left/right, subtle brow,
 * soft contemplative mouth -> warm knowing smile + tiny floating light motes).
 */
export const RuangHatiCraftingBlob: React.FC<RuangHatiCraftingBlobProps> = ({
  mood,
  isDarkMode,
  themeColor = 'blue',
}) => {
  const [elapsedSec, setElapsedSec] = useState<number>(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setElapsedSec((now - start) / 1000);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const moodSpec = MOOD_SLIDER_SPECS[getMoodIndexById(mood)];
  // Gently breathe luminously within the user's chosen mood hue (preserving gray, blue, purple, yellow & green faithfully)
  const baseCrown = isDarkMode ? moodSpec.crownDark : moodSpec.crownLight;
  const baseMid = isDarkMode ? moodSpec.midDark : moodSpec.midLight;
  const baseLower = isDarkMode ? moodSpec.lowerDark : moodSpec.lowerLight;

  const luminousCrown = lerpRgb(baseCrown, [252, 252, 254], isDarkMode ? 0.16 : 0.12);
  const luminousMid = lerpRgb(baseMid, baseCrown, 0.24);
  const luminousLower = lerpRgb(baseLower, baseMid, 0.18);

  const pulseMix = 0.22 + 0.2 * (0.5 + 0.5 * Math.sin(elapsedSec * 2.4));
  const crown = lerpRgb(baseCrown, luminousCrown, pulseMix);
  const mid = lerpRgb(baseMid, luminousMid, pulseMix);
  const lower = lerpRgb(baseLower, luminousLower, pulseMix);

  const frame = sampleCraftingFrame(elapsedSec);
  const leftEyePath = `M ${frame.leftEye[0].toFixed(1)} ${frame.leftEye[1].toFixed(
    1
  )} Q ${frame.leftEye[2].toFixed(1)} ${frame.leftEye[3].toFixed(1)} ${frame.leftEye[4].toFixed(
    1
  )} ${frame.leftEye[5].toFixed(1)}`;
  const rightEyePath = `M ${frame.rightEye[0].toFixed(1)} ${frame.rightEye[1].toFixed(
    1
  )} Q ${frame.rightEye[2].toFixed(1)} ${frame.rightEye[3].toFixed(1)} ${frame.rightEye[4].toFixed(
    1
  )} ${frame.rightEye[5].toFixed(1)}`;
  const leftBrowPath = `M ${frame.leftBrow[0].toFixed(1)} ${frame.leftBrow[1].toFixed(
    1
  )} L ${frame.leftBrow[2].toFixed(1)} ${frame.leftBrow[3].toFixed(1)}`;
  const rightBrowPath = `M ${frame.rightBrow[0].toFixed(1)} ${frame.rightBrow[1].toFixed(
    1
  )} L ${frame.rightBrow[2].toFixed(1)} ${frame.rightBrow[3].toFixed(1)}`;
  const mouthPath = `M ${frame.mouth[0].toFixed(1)} ${frame.mouth[1].toFixed(
    1
  )} C ${frame.mouth[2].toFixed(1)} ${frame.mouth[3].toFixed(1)}, ${frame.mouth[4].toFixed(
    1
  )} ${frame.mouth[5].toFixed(1)}, ${frame.mouth[6].toFixed(1)} ${frame.mouth[7].toFixed(1)}`;

  // 3 tiny soft luminous weaving motes orbiting gently around the upper crown
  const motes = [0, 1, 2].map((idx) => {
    const phase = elapsedSec * 1.65 + idx * ((Math.PI * 2) / 3);
    const x = 100 + Math.cos(phase) * (58 + idx * 5);
    const y = 30 + Math.sin(phase * 1.3) * 14 - idx * 3;
    const opacity = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(phase + 0.8));
    const r = idx === 1 ? 3.2 : 2.4;
    return { x, y, opacity, r };
  });

  return (
    <div
      className="relative w-[206px] h-[198px] sm:w-[234px] sm:h-[224px] flex items-center justify-center select-none pointer-events-none"
      aria-hidden="true"
    >
      <div
        className="relative w-full h-full flex items-center justify-center rh-mood-blob-breath"
        style={{
          WebkitBackfaceVisibility: 'hidden',
          backfaceVisibility: 'hidden',
        }}
      >
        {/* Fluffy multi-puff feathered cloud body preserving the chosen mood's silhouette */}
        <BlurredCloudBody
          crown={crown}
          mid={mid}
          lower={lower}
          isDarkMode={isDarkMode}
          blobTilt={frame.blobTilt}
          scaleX={frame.scaleX}
          scaleY={frame.scaleY}
          cloudShape={moodSpec.cloudShape}
          lively
        />

        {/* Minimalist pure-white line-art thoughtful crafting face + delicate weaving light motes */}
        <svg
          viewBox="0 0 200 200"
          className="relative z-10 w-[68%] h-[74%] overflow-visible"
          style={{
            WebkitBackfaceVisibility: 'hidden',
            backfaceVisibility: 'hidden',
          }}
        >
          {/* Delicate softly glowing light motes drifting above as it weaves */}
          <g>
            {motes.map((mote, i) => (
              <circle
                key={i}
                cx={mote.x.toFixed(1)}
                cy={mote.y.toFixed(1)}
                r={mote.r}
                fill="#FFFFFF"
                opacity={Number(mote.opacity.toFixed(3))}
              />
            ))}
          </g>

          {/* Expressive moving face group */}
          <g
            transform={`translate(${frame.faceX.toFixed(1)}, ${frame.faceY.toFixed(
              1
            )}) rotate(${frame.faceTilt.toFixed(2)} 100 92)`}
          >
            {frame.browOpacity > 0.02 && (
              <g
                stroke="#FFFFFF"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
                opacity={Number(frame.browOpacity.toFixed(3))}
              >
                <path d={leftBrowPath} />
                <path d={rightBrowPath} />
              </g>
            )}

            <g
              stroke="#FFFFFF"
              strokeWidth="5.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            >
              <path d={leftEyePath} />
              <path d={rightEyePath} />
            </g>

            <path
              d={mouthPath}
              stroke="#FFFFFF"
              strokeWidth="5.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </g>
        </svg>
      </div>
    </div>
  );
};
