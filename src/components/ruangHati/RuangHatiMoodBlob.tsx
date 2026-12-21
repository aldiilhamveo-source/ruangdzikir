import React, { useEffect, useState } from 'react';
import { EmotionId } from '../../data/ruangHatiContextEngine';

export type RGB = [number, number, number];

export interface MoodCloudPalette {
  crown: RGB;
  mid: RGB;
  lower: RGB;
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
 * Ordered emotional spectrum from heavy/tender (left) -> calm/reflective (center) -> bright/grateful (right).
 * Default initial index is 8 ('bahagia'), showcasing the signature happy periwinkle-lavender blob
 * matching the reference aesthetic while allowing smooth sliding across all 10 Ruang Hati moods.
 */
export const MOOD_SLIDER_SPECS: ReadonlyArray<MoodVisualSpec> = [
  {
    id: 'sedih',
    label: 'Sedih',
    caption: 'Hati terasa berat dan butuh pelukan ketenangan',
    crownLight: [82, 128, 212],
    midLight: [138, 174, 236],
    lowerLight: [212, 228, 252],
    crownDark: [84, 134, 224],
    midDark: [64, 102, 184],
    lowerDark: [42, 68, 136],
    scaleX: 1.05,
    scaleY: 0.95,
    blobTilt: -4,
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
    id: 'kosong',
    label: 'Merasa kosong',
    caption: 'Terasa hampa, hening, dan seperti kehilangan arah',
    crownLight: [112, 146, 218],
    midLight: [164, 186, 238],
    lowerLight: [222, 232, 252],
    crownDark: [112, 146, 222],
    midDark: [82, 108, 178],
    lowerDark: [54, 72, 128],
    scaleX: 1.02,
    scaleY: 0.97,
    blobTilt: -1,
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
    id: 'kesepian',
    label: 'Kesepian',
    caption: 'Merasa sendiri dan ingin ditemani dengan lembut',
    crownLight: [114, 114, 218],
    midLight: [168, 166, 240],
    lowerLight: [230, 224, 252],
    crownDark: [120, 116, 232],
    midDark: [88, 86, 184],
    lowerDark: [56, 54, 132],
    scaleX: 0.97,
    scaleY: 1.02,
    blobTilt: -5,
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
    id: 'cemas',
    label: 'Sedang cemas',
    caption: 'Pikiran terasa penuh dan khawatir pada apa yang terjadi',
    crownLight: [122, 98, 228],
    midLight: [172, 154, 244],
    lowerLight: [236, 224, 252],
    crownDark: [138, 106, 246],
    midDark: [96, 76, 194],
    lowerDark: [62, 48, 138],
    scaleX: 0.95,
    scaleY: 1.04,
    blobTilt: 3,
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
    id: 'gelisah',
    label: 'Merasa gelisah',
    caption: 'Batin terasa tidak tenang dan sulit diam sejenak',
    crownLight: [152, 106, 224],
    midLight: [198, 162, 242],
    lowerLight: [244, 226, 250],
    crownDark: [168, 114, 240],
    midDark: [118, 80, 188],
    lowerDark: [78, 50, 132],
    scaleX: 1.03,
    scaleY: 0.97,
    blobTilt: 4,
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
    id: 'lelah',
    label: 'Lelah',
    caption: 'Energi terasa habis dan ingin menghela napas lega',
    crownLight: [142, 128, 222],
    midLight: [194, 180, 244],
    lowerLight: [244, 232, 250],
    crownDark: [144, 130, 228],
    midDark: [102, 92, 180],
    lowerDark: [68, 60, 128],
    scaleX: 1.06,
    scaleY: 0.93,
    blobTilt: -3,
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
    id: 'ingin-tenang',
    label: 'Ingin tenang',
    caption: 'Mencari ruang teduh agar hati kembali lapang',
    crownLight: [78, 158, 224],
    midLight: [146, 198, 242],
    lowerLight: [226, 244, 252],
    crownDark: [72, 168, 238],
    midDark: [52, 124, 194],
    lowerDark: [34, 82, 144],
    scaleX: 1.02,
    scaleY: 0.99,
    blobTilt: -2,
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
    id: 'butuh-semangat',
    label: 'Butuh semangat',
    caption: 'Ingin kembali dikuatkan dan melangkah dengan yakin',
    crownLight: [108, 138, 242],
    midLight: [164, 178, 248],
    lowerLight: [238, 230, 252],
    crownDark: [108, 146, 252],
    midDark: [78, 108, 208],
    lowerDark: [50, 72, 154],
    scaleX: 0.98,
    scaleY: 1.03,
    blobTilt: 4,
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
    // Exact signature reference aesthetic: rich periwinkle-indigo crown melting into dreamy lilac-blush + cute ^ ^ U smile
    id: 'bahagia',
    label: 'Bahagia',
    caption: 'Hati terasa hangat, ringan, dan penuh cahaya',
    crownLight: [90, 116, 234],
    midLight: [158, 162, 242],
    lowerLight: [244, 228, 246],
    crownDark: [98, 126, 248],
    midDark: [122, 118, 222],
    lowerDark: [82, 72, 166],
    scaleX: 1.02,
    scaleY: 1.0,
    blobTilt: -6,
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
    id: 'bersyukur',
    label: 'Bersyukur',
    caption: 'Merasakan nikmat Allah dengan hati yang lapang',
    crownLight: [158, 112, 232],
    midLight: [212, 166, 242],
    lowerLight: [252, 230, 244],
    crownDark: [184, 122, 246],
    midDark: [148, 94, 212],
    lowerDark: [98, 58, 156],
    scaleX: 1.03,
    scaleY: 1.0,
    blobTilt: -4,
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

export interface MoodUiTokens {
  /** Velvety soft cloud-harmonized primary button gradient */
  buttonGradient: string;
  /** Gentle diffused ambient shadow for primary cloud buttons */
  buttonShadow: string;
  /** Soft translucent cloud-tinted glass surface for secondary pills & chips */
  softSurfaceBg: string;
  /** Soft cloud-tinted elevation shadow for secondary pills & chips */
  softSurfaceShadow: string;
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
    const btnStart = lerpRgb(crown, [235, 240, 255], 0.1);
    const btnEnd = lerpRgb(mid, crown, 0.55);
    const accent = lerpRgb(crown, [242, 246, 255], 0.36);
    const canvasTop = lerpRgb([8, 12, 28], lower, 0.24);
    const canvasMid = lerpRgb([11, 16, 36], lower, 0.3);
    const canvasBot = lerpRgb([13, 18, 42], mid, 0.22);

    return {
      buttonGradient: `linear-gradient(135deg, rgba(${btnStart[0]}, ${btnStart[1]}, ${btnStart[2]}, 0.92) 0%, rgba(${btnEnd[0]}, ${btnEnd[1]}, ${btnEnd[2]}, 0.94) 100%)`,
      buttonShadow: `0 10px 28px -8px rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.44), inset 0 1px 0 rgba(255, 255, 255, 0.24)`,
      softSurfaceBg: `rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.14)`,
      softSurfaceShadow: `inset 0 1px 0 rgba(255, 255, 255, 0.09)`,
      softBadgeBg: `rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.22)`,
      accentText: `rgb(${accent[0]}, ${accent[1]}, ${accent[2]})`,
      accentGlow: `rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.38)`,
      progressFill: `linear-gradient(90deg, rgb(${btnStart[0]}, ${btnStart[1]}, ${btnStart[2]}) 0%, rgb(${accent[0]}, ${accent[1]}, ${accent[2]}) 100%)`,
      canvasBg: `linear-gradient(180deg, rgb(${canvasTop[0]}, ${canvasTop[1]}, ${canvasTop[2]}) 0%, rgb(${canvasMid[0]}, ${canvasMid[1]}, ${canvasMid[2]}) 55%, rgb(${canvasBot[0]}, ${canvasBot[1]}, ${canvasBot[2]}) 100%)`,
    };
  }

  // Light mode — velvety, soft, powdery cloud-harmonized gradient (zero harsh electric saturation)
  const btnStart = lerpRgb(crown, mid, 0.22);
  const btnEnd = lerpRgb(crown, [46, 54, 108], 0.14);
  const accent = lerpRgb(crown, [32, 42, 86], 0.24);
  const canvasTop = lerpRgb([252, 253, 255], lower, 0.34);
  const canvasMid = lerpRgb([248, 250, 255], lower, 0.48);
  const canvasBot = lerpRgb([244, 246, 255], mid, 0.22);

  return {
    buttonGradient: `linear-gradient(135deg, rgba(${btnStart[0]}, ${btnStart[1]}, ${btnStart[2]}, 0.90) 0%, rgba(${btnEnd[0]}, ${btnEnd[1]}, ${btnEnd[2]}, 0.94) 100%)`,
    buttonShadow: `0 10px 26px -8px rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.38)`,
    softSurfaceBg: `linear-gradient(180deg, rgba(255, 255, 255, 0.82) 0%, rgba(${lower[0]}, ${lower[1]}, ${lower[2]}, 0.56) 100%)`,
    softSurfaceShadow: `0 3px 14px -4px rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.92)`,
    softBadgeBg: `rgba(${crown[0]}, ${crown[1]}, ${crown[2]}, 0.13)`,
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
    +(peakAlpha * 0.86).toFixed(3)
  )} 24%, ${rgba(rgb, +(peakAlpha * 0.58).toFixed(3))} 46%, ${rgba(
    rgb,
    +(peakAlpha * 0.25).toFixed(3)
  )} 68%, ${rgba(rgb, +(peakAlpha * 0.06).toFixed(3))} 85%, ${rgba(rgb, 0)} 100%)`;
}

interface BlurredCloudBodyProps {
  crown: RGB;
  mid: RGB;
  lower: RGB;
  isDarkMode: boolean;
  blobTilt: number;
  scaleX: number;
  scaleY: number;
  lively?: boolean;
}

/**
 * Multi-puff feathered blurred cloud silhouette built purely with layered Gaussian radial gradients
 * (ZERO CSS filter: blur(), 100% GPU compositor smooth & flicker-free on iOS and Android).
 * Features independent left, right, and upper crown blurred cloud puffs each drifting on its own
 * asynchronous organic cycle around the central fluffy body.
 */
const BlurredCloudBody: React.FC<BlurredCloudBodyProps> = ({
  crown,
  mid,
  lower,
  isDarkMode,
  blobTilt,
  scaleX,
  scaleY,
  lively = false,
}) => {
  const leftPuffCore = lerpRgb(mid, crown, 0.28);
  const leftPuffMist = lerpRgb(lower, mid, 0.35);
  const rightPuffCore = lerpRgb(crown, mid, 0.38);
  const rightPuffMist = lerpRgb(lower, mid, 0.25);

  const centerCloudBg = [
    gaussianCloud(crown, isDarkMode ? 0.9 : 0.93, '52%', '36%', '46%', '40%'),
    gaussianCloud(mid, isDarkMode ? 0.85 : 0.9, '50%', '52%', '50%', '44%'),
    gaussianCloud(lower, isDarkMode ? 0.7 : 0.86, '50%', '68%', '50%', '34%'),
  ].join(', ');

  const topPuffBg = [
    gaussianCloud(crown, isDarkMode ? 0.88 : 0.92, '50%', '46%', '50%', '46%'),
    gaussianCloud(mid, isDarkMode ? 0.65 : 0.72, '50%', '58%', '48%', '40%'),
  ].join(', ');

  const leftPuffBg = [
    gaussianCloud(leftPuffCore, isDarkMode ? 0.84 : 0.88, '50%', '46%', '48%', '46%'),
    gaussianCloud(leftPuffMist, isDarkMode ? 0.72 : 0.84, '46%', '62%', '48%', '40%'),
  ].join(', ');

  const rightPuffBg = [
    gaussianCloud(rightPuffCore, isDarkMode ? 0.86 : 0.9, '50%', '44%', '48%', '46%'),
    gaussianCloud(rightPuffMist, isDarkMode ? 0.72 : 0.84, '54%', '62%', '48%', '40%'),
  ].join(', ');

  const livelyCls = lively ? ' is-lively' : '';

  return (
    <div
      className="absolute inset-0 pointer-events-none"
      style={{
        transform: `translate3d(0, 0, 0) rotate(${blobTilt.toFixed(2)}deg) scale(${scaleX.toFixed(
          3
        )}, ${scaleY.toFixed(3)})`,
        WebkitBackfaceVisibility: 'hidden',
        backfaceVisibility: 'hidden',
      }}
    >
      {/* Left independent blurred cloud puff */}
      <div
        className={`absolute -left-[16%] top-[24%] w-[64%] h-[62%] rh-cloud-puff-left${livelyCls}`}
        style={{
          backgroundImage: leftPuffBg,
          WebkitBackfaceVisibility: 'hidden',
          backfaceVisibility: 'hidden',
        }}
      />

      {/* Right independent blurred cloud puff */}
      <div
        className={`absolute -right-[16%] top-[21%] w-[66%] h-[64%] rh-cloud-puff-right${livelyCls}`}
        style={{
          backgroundImage: rightPuffBg,
          WebkitBackfaceVisibility: 'hidden',
          backfaceVisibility: 'hidden',
        }}
      />

      {/* Upper crown independent blurred cloud puff */}
      <div
        className={`absolute left-[18%] -top-[6%] w-[64%] h-[56%] rh-cloud-puff-top${livelyCls}`}
        style={{
          backgroundImage: topPuffBg,
          WebkitBackfaceVisibility: 'hidden',
          backfaceVisibility: 'hidden',
        }}
      />

      {/* Core fluffy central cloud body */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: centerCloudBg,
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
  const scaleX = lerp(A.scaleX, B.scaleX, t) + Math.min(0.035, Math.abs(dragVelocity) * 0.025);
  const scaleY = lerp(A.scaleY, B.scaleY, t) - Math.min(0.025, Math.abs(dragVelocity) * 0.018);
  const blobTilt = lerp(A.blobTilt, B.blobTilt, t) + dragTilt * 0.45;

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
      className="relative w-[244px] h-[208px] sm:w-[274px] sm:h-[234px] flex items-center justify-center select-none pointer-events-none"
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
        {/* Fluffy multi-puff feathered cloud body with independent moving left/right/crown puffs */}
        <BlurredCloudBody
          crown={crown}
          mid={mid}
          lower={lower}
          isDarkMode={isDarkMode}
          blobTilt={blobTilt}
          scaleX={scaleX}
          scaleY={scaleY}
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
  // Blend user's chosen mood gently with luminous ethereal crafting aura so it feels magical & cohesive
  const craftCrownTarget: RGB =
    themeColor === 'pink'
      ? isDarkMode
        ? [196, 118, 240]
        : [176, 114, 232]
      : isDarkMode
      ? [102, 134, 250]
      : [94, 122, 238];
  const craftMidTarget: RGB =
    themeColor === 'pink'
      ? isDarkMode
        ? [144, 88, 206]
        : [214, 168, 244]
      : isDarkMode
      ? [118, 120, 224]
      : [164, 168, 244];
  const craftLowerTarget: RGB =
    themeColor === 'pink'
      ? isDarkMode
        ? [92, 54, 148]
        : [252, 228, 244]
      : isDarkMode
      ? [76, 72, 164]
      : [242, 228, 248];

  const pulseMix = 0.42 + 0.14 * Math.sin(elapsedSec * 2.4);
  const crown = lerpRgb(
    isDarkMode ? moodSpec.crownDark : moodSpec.crownLight,
    craftCrownTarget,
    pulseMix
  );
  const mid = lerpRgb(
    isDarkMode ? moodSpec.midDark : moodSpec.midLight,
    craftMidTarget,
    pulseMix
  );
  const lower = lerpRgb(
    isDarkMode ? moodSpec.lowerDark : moodSpec.lowerLight,
    craftLowerTarget,
    pulseMix
  );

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
      className="relative w-[216px] h-[184px] sm:w-[244px] sm:h-[206px] flex items-center justify-center select-none pointer-events-none"
      aria-hidden="true"
    >
      <div
        className="relative w-full h-full flex items-center justify-center rh-mood-blob-breath"
        style={{
          WebkitBackfaceVisibility: 'hidden',
          backfaceVisibility: 'hidden',
        }}
      >
        {/* Fluffy multi-puff feathered cloud body with lively independent left/right/crown puffs */}
        <BlurredCloudBody
          crown={crown}
          mid={mid}
          lower={lower}
          isDarkMode={isDarkMode}
          blobTilt={frame.blobTilt}
          scaleX={frame.scaleX}
          scaleY={frame.scaleY}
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
