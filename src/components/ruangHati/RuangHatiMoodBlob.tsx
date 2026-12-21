import React from 'react';
import { EmotionId } from '../../data/ruangHatiContextEngine';

type RGB = [number, number, number];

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
    crownLight: [92, 118, 178],
    midLight: [148, 168, 214],
    lowerLight: [219, 226, 244],
    crownDark: [84, 118, 198],
    midDark: [66, 92, 160],
    lowerDark: [44, 62, 118],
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
    crownLight: [130, 144, 186],
    midLight: [178, 186, 218],
    lowerLight: [232, 234, 246],
    crownDark: [114, 130, 182],
    midDark: [86, 98, 146],
    lowerDark: [56, 66, 104],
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
    crownLight: [114, 112, 204],
    midLight: [168, 164, 232],
    lowerLight: [232, 224, 248],
    crownDark: [118, 112, 224],
    midDark: [86, 82, 174],
    lowerDark: [56, 52, 124],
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
    crownLight: [122, 98, 226],
    midLight: [172, 154, 242],
    lowerLight: [236, 224, 250],
    crownDark: [138, 104, 244],
    midDark: [96, 74, 190],
    lowerDark: [62, 46, 134],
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
    crownLight: [148, 106, 220],
    midLight: [194, 162, 238],
    lowerLight: [244, 226, 248],
    crownDark: [164, 112, 238],
    midDark: [116, 78, 184],
    lowerDark: [76, 48, 128],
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
    crownLight: [142, 132, 214],
    midLight: [194, 182, 238],
    lowerLight: [244, 232, 246],
    crownDark: [140, 130, 222],
    midDark: [100, 92, 174],
    lowerDark: [66, 60, 124],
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

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(a: RGB, b: RGB, t: number): RGB {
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
function gaussianCloud(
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

  // Layered multi-lobe blurred organic cloud background (matches reference image softness without CSS blur)
  const blobBackground = [
    // 1. Rich vibrant upper-right dome crown (signature color density of the reference)
    gaussianCloud(crown, isDarkMode ? 0.92 : 0.94, '54%', '33%', '44%', '38%'),
    // 2. Soft upper-left organic shoulder lobe (gives the natural hand-painted oval curve)
    gaussianCloud(mid, isDarkMode ? 0.78 : 0.82, '37%', '43%', '38%', '36%'),
    // 3. Central velvety cloud body
    gaussianCloud(mid, isDarkMode ? 0.84 : 0.88, '50%', '50%', '48%', '44%'),
    // 4. Lower-right dreamy pastel melt
    gaussianCloud(lower, isDarkMode ? 0.72 : 0.86, '58%', '64%', '46%', '36%'),
    // 5. Lower-left airy mist halo diffusing softly into the canvas
    gaussianCloud(lower, isDarkMode ? 0.62 : 0.8, '40%', '63%', '44%', '36%'),
  ].join(', ');

  return (
    <div
      className="relative w-[228px] h-[212px] sm:w-[258px] sm:h-[238px] flex items-center justify-center select-none pointer-events-none"
      aria-hidden="true"
    >
      {/* Living breathing organic wrapper */}
      <div
        className="relative w-full h-full flex items-center justify-center rh-mood-blob-breath"
        style={{
          WebkitBackfaceVisibility: 'hidden',
          backfaceVisibility: 'hidden',
        }}
      >
        {/* Feathered 5-lobe diffused pastel blob body */}
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: blobBackground,
            transform: `translate3d(0, 0, 0) rotate(${blobTilt.toFixed(2)}deg) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`,
            WebkitBackfaceVisibility: 'hidden',
            backfaceVisibility: 'hidden',
          }}
        />

        {/* Crisp minimalist pure-white line-art face floating inside the upper-center dome */}
        <svg
          viewBox="0 0 200 200"
          className="relative z-10 w-[72%] h-[72%] overflow-visible"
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
