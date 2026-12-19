import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, RotateCcw, Check } from 'lucide-react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { triggerFeedback, unlockAudio } from '../utils/feedback';
import { MihrabMosqueArchSvg } from './ui/IslamicAtmosphereArtwork';

interface DhikrStage {
  id: 'subhanallah' | 'alhamdulillah' | 'allahu_akbar';
  label: string;
  arabic: string;
  latin: string;
  translation: string;
  target: number;
}

interface Point2D {
  x: number;
  y: number;
}

interface FlyingBead {
  id: number;
  stage: 0 | 1 | 2;
  slotIndex: number;
  start: Point2D;
  ctrl: Point2D;
  mouth: Point2D;
  end: Point2D;
  xFrames: number[];
  yFrames: number[];
  guidePath: string;
}

interface BeadPalette {
  highlight: string;
  mid: string;
  primary: string;
  shadow: string;
  rimBounce: string;
  accent: string;
}

const DHIKR_STAGES: DhikrStage[] = [
  {
    id: 'subhanallah',
    label: 'Subhanallah',
    arabic: 'سُبْحَانَ اللَّهِ',
    latin: 'Subhanallah',
    translation: 'Maha Suci Allah',
    target: 33,
  },
  {
    id: 'alhamdulillah',
    label: 'Alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ',
    latin: 'Alhamdulillah',
    translation: 'Segala puji bagi Allah',
    target: 33,
  },
  {
    id: 'allahu_akbar',
    label: 'Allahu Akbar',
    arabic: 'اللَّهُ أَكْبَرُ',
    latin: 'Allahu Akbar',
    translation: 'Allah Maha Besar',
    target: 33,
  },
];

// Responsive scene layout coordinates (relative to 390 x 452 viewport)
const SCENE_WIDTH = 390;
const SCENE_HEIGHT = 452;
const OUTER_MARGIN = 8;
const JAR_GAP = 13;
const JAR_WIDTH = (SCENE_WIDTH - OUTER_MARGIN * 2 - JAR_GAP * 2) / 3;
const JAR_HALF_W = JAR_WIDTH / 2;
const JAR_CX = [
  OUTER_MARGIN + JAR_HALF_W,
  OUTER_MARGIN + JAR_WIDTH + JAR_GAP + JAR_HALF_W,
  OUTER_MARGIN + (JAR_WIDTH + JAR_GAP) * 2 + JAR_HALF_W,
] as const;

const JAR_MOUTH_Y = 184;
const JAR_NECK_HALF_W = 28;
const JAR_BODY_TOP_Y = 234;
const JAR_FLOOR_Y = 394;
const JAR_WALL_THICKNESS = 3;

const BEAD_RADIUS = 10.2;
const BEAD_DX = 21.0;
const BEAD_DY = 19.2;
const BEAD_BASE_Y = JAR_FLOOR_Y - JAR_WALL_THICKNESS - BEAD_RADIUS;

const STRAND_P0: Point2D = { x: -12, y: 26 };
const STRAND_P1: Point2D = { x: 84, y: 52 };
const STRAND_P2: Point2D = { x: 174, y: 60 };
const STRAND_BEAD_TS = [0.05, 0.168, 0.286, 0.404, 0.522, 0.64, 0.758, 0.876, 0.99] as const;

function evalQuadBezier(p0: Point2D, p1: Point2D, p2: Point2D, t: number): Point2D {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * p1.x + t * t * p2.x,
    y: mt * mt * p0.y + 2 * mt * t * p1.y + t * t * p2.y,
  };
}

function getStrandPoint(t: number): Point2D {
  return evalQuadBezier(STRAND_P0, STRAND_P1, STRAND_P2, t);
}

function computeDeterministicJarGrid(cx: number): Point2D[] {
  const rowCounts = [5, 4, 5, 4, 5, 4, 5, 1] as const;
  const slots: Point2D[] = [];

  rowCounts.forEach((rowLen, rowIdx) => {
    const y = Number((BEAD_BASE_Y - rowIdx * BEAD_DY).toFixed(2));
    if (rowLen === 1) {
      slots.push({
        x: Number((cx - 1.5 * BEAD_DX).toFixed(2)),
        y,
      });
      return;
    }

    const halfSpan = (rowLen - 1) / 2;
    for (let col = 0; col < rowLen; col++) {
      const x = Number((cx + (col - halfSpan) * BEAD_DX).toFixed(2));
      slots.push({ x, y });
    }
  });

  return slots;
}

const PREDEFINED_JAR_GRIDS: readonly [Point2D[], Point2D[], Point2D[]] = [
  computeDeterministicJarGrid(JAR_CX[0]),
  computeDeterministicJarGrid(JAR_CX[1]),
  computeDeterministicJarGrid(JAR_CX[2]),
];

function getDirectionalControlPoint(stage: 0 | 1 | 2, start: Point2D, mouth: Point2D): Point2D {
  if (stage === 0) {
    return { x: (start.x + mouth.x) * 0.44, y: start.y + 24 };
  }
  if (stage === 1) {
    return { x: (start.x + mouth.x) * 0.52 + 8, y: start.y + 42 };
  }
  return { x: (start.x + mouth.x) * 0.58, y: start.y + 22 };
}

const KEYFRAME_TIMES = [0, 0.11, 0.22, 0.33, 0.44, 0.55, 0.72, 0.88, 0.96, 1] as const;

function buildFlyingBeadTrajectory(
  id: number,
  stage: 0 | 1 | 2,
  slotIndex: number,
  start: Point2D,
  end: Point2D
): FlyingBead {
  const mouth: Point2D = { x: JAR_CX[stage], y: JAR_MOUTH_Y + 4 };
  const ctrl = getDirectionalControlPoint(stage, start, mouth);

  const curveSamples = [0, 0.2, 0.4, 0.6, 0.8, 1.0].map((u) =>
    evalQuadBezier(start, ctrl, mouth, u)
  );

  const dxMouth = end.x - mouth.x;
  const dyMouth = end.y - mouth.y;
  const descentSamples: Point2D[] = [
    { x: mouth.x + dxMouth * 0.45, y: mouth.y + dyMouth * 0.38 },
    { x: mouth.x + dxMouth * 0.86, y: mouth.y + dyMouth * 0.82 },
    { x: end.x, y: end.y - 1.2 },
    { x: end.x, y: end.y },
  ];

  const allPoints = [...curveSamples, ...descentSamples];
  const guidePath = `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} Q ${ctrl.x.toFixed(1)} ${ctrl.y.toFixed(1)} ${mouth.x.toFixed(1)} ${(mouth.y - 6).toFixed(1)}`;

  return {
    id,
    stage,
    slotIndex,
    start,
    ctrl,
    mouth,
    end,
    xFrames: allPoints.map((p) => Number(p.x.toFixed(2))),
    yFrames: allPoints.map((p) => Number(p.y.toFixed(2))),
    guidePath,
  };
}

function getThemePalettes(isPink: boolean): [BeadPalette, BeadPalette, BeadPalette] {
  if (isPink) {
    return [
      {
        highlight: '#FFFFFF',
        mid: '#FFDCE8',
        primary: '#FF91B5',
        shadow: '#C84B78',
        rimBounce: '#FFC6DA',
        accent: '#FF91B5',
      },
      {
        highlight: '#FFEBF2',
        mid: '#FF91B5',
        primary: '#F14379',
        shadow: '#9F1845',
        rimBounce: '#FF75A3',
        accent: '#F14379',
      },
      {
        highlight: '#FFE0EF',
        mid: '#F472B6',
        primary: '#DB2777',
        shadow: '#7D1043',
        rimBounce: '#F9A8D4',
        accent: '#EC4899',
      },
    ];
  }

  return [
    {
      highlight: '#FFFFFF',
      mid: '#D8EDFF',
      primary: '#65B5FF',
      shadow: '#2D6FCC',
      rimBounce: '#ADD9FF',
      accent: '#65B5FF',
    },
    {
      highlight: '#E8F4FF',
      mid: '#65B5FF',
      primary: '#3484F7',
      shadow: '#1646A8',
      rimBounce: '#60A5FA',
      accent: '#3484F7',
    },
    {
      highlight: '#DCEBFF',
      mid: '#5B9BFF',
      primary: '#2563EB',
      shadow: '#122E7A',
      rimBounce: '#7CAEFF',
      accent: '#3B82F6',
    },
  ];
}

function getJarBodyPath(cx: number): string {
  const leftNeck = cx - JAR_NECK_HALF_W;
  const rightNeck = cx + JAR_NECK_HALF_W;
  const leftBody = cx - JAR_HALF_W;
  const rightBody = cx + JAR_HALF_W;
  return [
    `M ${leftNeck} 186`,
    `L ${leftNeck} 201`,
    `C ${leftNeck} 217 ${leftBody} 218 ${leftBody} ${JAR_BODY_TOP_Y}`,
    `L ${leftBody} 375`,
    `Q ${leftBody} ${JAR_FLOOR_Y} ${leftBody + 19} ${JAR_FLOOR_Y}`,
    `L ${rightBody - 19} ${JAR_FLOOR_Y}`,
    `Q ${rightBody} ${JAR_FLOOR_Y} ${rightBody} 375`,
    `L ${rightBody} ${JAR_BODY_TOP_Y}`,
    `C ${rightBody} 218 ${rightNeck} 217 ${rightNeck} 201`,
    `L ${rightNeck} 186`,
  ].join(' ');
}

function getJarClipPath(cx: number): string {
  const leftNeck = cx - (JAR_NECK_HALF_W - 2);
  const rightNeck = cx + (JAR_NECK_HALF_W - 2);
  const leftInner = cx - (JAR_HALF_W - JAR_WALL_THICKNESS + 0.5);
  const rightInner = cx + (JAR_HALF_W - JAR_WALL_THICKNESS + 0.5);
  const floorInner = JAR_FLOOR_Y - 2.5;
  return [
    `M ${leftNeck} 186`,
    `L ${leftNeck} 201`,
    `C ${leftNeck} 218 ${leftInner} 219 ${leftInner} ${JAR_BODY_TOP_Y}`,
    `L ${leftInner} 374`,
    `Q ${leftInner} ${floorInner} ${leftInner + 17.5} ${floorInner}`,
    `L ${rightInner - 17.5} ${floorInner}`,
    `Q ${rightInner} ${floorInner} ${rightInner} 374`,
    `L ${rightInner} ${JAR_BODY_TOP_Y}`,
    `C ${rightInner} 219 ${rightNeck} 218 ${rightNeck} 201`,
    `L ${rightNeck} 186 Z`,
  ].join(' ');
}

export default function TasbihView({
  navigateTo,
}: {
  navigateTo?: (tab: string, hajatCat?: string | null) => void;
}) {
  const [themeColor] = useLocalStorage<'blue' | 'pink'>('themeColor', 'blue');
  const [themeMode] = useLocalStorage<'light' | 'dark' | 'auto'>('ruangDzikir_themeMode', 'auto');
  const [stageCounts, setStageCounts] = useLocalStorage<[number, number, number]>(
    'ruangDzikir_tasbihJars_v1',
    [0, 0, 0]
  );

  const [flyingBeads, setFlyingBeads] = useState<FlyingBead[]>([]);
  const [tapPulseKey, setTapPulseKey] = useState(0);
  const [strandShiftKey, setStrandShiftKey] = useState(0);
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );

  const nextBeadIdRef = useRef(1);
  const lastTapTimeRef = useRef(0);
  const cleanupTimersRef = useRef<Map<number, number>>(new Map());

  useEffect(() => {
    unlockAudio();
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    setSystemDark(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => {
      mq.removeEventListener?.('change', onChange);
      cleanupTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      cleanupTimersRef.current.clear();
    };
  }, []);

  const isDarkMode = themeMode === 'dark' || (themeMode === 'auto' && systemDark);
  const isPink = themeColor === 'pink';
  const primaryHex = isPink ? '#F14379' : '#3484F7';
  const highlightHex = isPink ? '#FF91B5' : '#65B5FF';
  const palettes = useMemo(() => getThemePalettes(isPink), [isPink]);

  const safeCounts: [number, number, number] = [
    Math.min(33, Math.max(0, Number(stageCounts?.[0]) || 0)),
    Math.min(33, Math.max(0, Number(stageCounts?.[1]) || 0)),
    Math.min(33, Math.max(0, Number(stageCounts?.[2]) || 0)),
  ];

  const activeStageIndex: 0 | 1 | 2 | 3 =
    safeCounts[0] < 33
      ? 0
      : safeCounts[1] < 33
      ? 1
      : safeCounts[2] < 33
      ? 2
      : 3;

  const isAllComplete = activeStageIndex === 3;
  const totalCount = safeCounts[0] + safeCounts[1] + safeCounts[2];
  const displayStageIndex: 0 | 1 | 2 = isAllComplete ? 2 : activeStageIndex;
  const currentStage = DHIKR_STAGES[displayStageIndex];
  const currentStageCount = safeCounts[displayStageIndex];

  const remainingInStage = isAllComplete ? 0 : 33 - currentStageCount;
  const visibleStrandCount = Math.min(STRAND_BEAD_TS.length, remainingInStage);

  const strandPoints = useMemo(() => {
    const startIdx = STRAND_BEAD_TS.length - visibleStrandCount;
    return STRAND_BEAD_TS.slice(startIdx).map((t) => getStrandPoint(t));
  }, [visibleStrandCount]);

  const activeGuideBead = flyingBeads.length > 0 ? flyingBeads[flyingBeads.length - 1] : null;

  const handleGoBack = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!navigateTo) return;
    const source = window.localStorage.getItem('ruangDzikir_tasbihSource');
    if (source === 'setelah-sholat') {
      window.localStorage.removeItem('ruangDzikir_tasbihSource');
      navigateTo('setelah-sholat');
    } else {
      navigateTo('beranda');
    }
  };

  const removeFlyingBead = useCallback((id: number) => {
    const timer = cleanupTimersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      cleanupTimersRef.current.delete(id);
    }
    setFlyingBeads((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const handleReset = useCallback(
    (e?: React.MouseEvent) => {
      e?.stopPropagation();
      cleanupTimersRef.current.forEach((timerId) => window.clearTimeout(timerId));
      cleanupTimersRef.current.clear();
      setFlyingBeads([]);
      setStageCounts([0, 0, 0]);
      setStrandShiftKey((k) => k + 1);
    },
    [setStageCounts]
  );

  const handleTap = useCallback(() => {
    if (isAllComplete) return;

    const now = performance.now();
    if (now - lastTapTimeRef.current < 70) return;
    lastTapTimeRef.current = now;

    unlockAudio();

    const stage = activeStageIndex as 0 | 1 | 2;
    const currentInStage = safeCounts[stage];
    if (currentInStage >= 33) return;

    const nextInStage = currentInStage + 1;
    const targetSlot = PREDEFINED_JAR_GRIDS[stage][currentInStage];
    const strandTip = getStrandPoint(STRAND_BEAD_TS[STRAND_BEAD_TS.length - 1]);

    const nextCounts: [number, number, number] = [...safeCounts] as [number, number, number];
    nextCounts[stage] = nextInStage;
    setStageCounts(nextCounts);

    if (nextInStage === 33) {
      triggerFeedback('complete');
    } else {
      triggerFeedback('tap');
    }

    const beadId = nextBeadIdRef.current++;
    const flyingBead = buildFlyingBeadTrajectory(
      beadId,
      stage,
      currentInStage,
      strandTip,
      targetSlot
    );

    setFlyingBeads((prev) => {
      if (prev.some((b) => b.stage === stage && b.slotIndex === currentInStage)) {
        return prev;
      }
      return [...prev, flyingBead];
    });
    setStrandShiftKey((k) => k + 1);
    setTapPulseKey((k) => k + 1);

    const failsafe = window.setTimeout(() => {
      removeFlyingBead(beadId);
    }, 560);
    cleanupTimersRef.current.set(beadId, failsafe);
  }, [isAllComplete, activeStageIndex, safeCounts, setStageCounts, removeFlyingBead]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === 'BUTTON' || tag === 'A') return;
        e.preventDefault();
        handleTap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTap]);

  const glassStrokeBase = isDarkMode
    ? isPink
      ? 'rgba(255, 165, 200, 0.28)'
      : 'rgba(116, 184, 255, 0.28)'
    : 'rgba(52, 132, 247, 0.25)';
  const glassReflectionColor = isDarkMode
    ? 'rgba(255, 255, 255, 0.24)'
    : 'rgba(255, 255, 255, 0.85)';
  const glassFillTop = isDarkMode
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(255, 255, 255, 0.62)';
  const glassFillBottom = isDarkMode
    ? 'rgba(255, 255, 255, 0.02)'
    : 'rgba(255, 255, 255, 0.22)';

  const textPrimary = isDarkMode ? '#F4F8FF' : isPink ? '#4A1230' : '#0B1E47';
  const textSecondary = isDarkMode ? '#A6BFE8' : isPink ? '#7C4866' : '#47608E';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.18, ease: 'linear' }}
      className="flex flex-col h-full w-full overflow-hidden select-none relative"
      style={{ background: 'var(--app-bg)' }}
    >
      {/* Ambient Top Theme Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 opacity-70"
        style={{
          background: isDarkMode
            ? `radial-gradient(circle at 50% 0%, ${primaryHex}26 0%, transparent 72%)`
            : `radial-gradient(circle at 50% 0%, ${highlightHex}34 0%, transparent 72%)`,
        }}
      />

      {/* Subtle Atmospheric Mihrab Arch Silhouette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-14 flex justify-center opacity-[0.09]"
      >
        <MihrabMosqueArchSvg isDark={isDarkMode} themeColor={themeColor} className="w-[340px] h-[270px]" />
      </div>

      {/* 1. Compact Floating Frosted Header Controls */}
      <div
        role="banner"
        className="relative z-30 shrink-0 px-3.5 pt-[max(env(safe-area-inset-top),8px)] flex items-center justify-between max-w-lg mx-auto w-full"
      >
        <button
          type="button"
          onClick={handleGoBack}
          aria-label="Kembali"
          className="w-10 h-10 flex items-center justify-center rounded-full glass-subtle transition-transform active:scale-90 cursor-pointer"
          style={{ color: 'var(--text-primary)' }}
        >
          <ChevronLeft className="w-5 h-5" strokeWidth={2.3} />
        </button>

        <div
          className="glass-subtle px-4 py-2 rounded-full flex items-center gap-2 text-[11.5px] font-bold tracking-wide tabular-nums whitespace-nowrap"
          style={{ color: 'var(--text-secondary)' }}
        >
          <span>
            {isAllComplete ? 'Rangkaian Selesai' : `Dzikir ${displayStageIndex + 1} dari 3`}
          </span>
          <span aria-hidden="true" className="opacity-45">
            ·
          </span>
          <span style={{ color: 'var(--text-accent)' }} className="font-extrabold">
            {totalCount} / 99
          </span>
        </div>

        <button
          type="button"
          onClick={handleReset}
          aria-label="Reset tasbih"
          title="Muat Ulang"
          disabled={totalCount === 0}
          className="w-10 h-10 flex items-center justify-center rounded-full glass-subtle transition-transform active:scale-90 cursor-pointer disabled:opacity-35"
          style={{ color: 'var(--text-primary)' }}
        >
          <RotateCcw className="w-[17px] h-[17px]" strokeWidth={2.2} />
        </button>
      </div>

      {/* 2. Full-Screen Interactive Tasbih Surface (Tap Anywhere to Count) */}
      <main
        onClick={handleTap}
        role="button"
        tabIndex={isAllComplete ? -1 : 0}
        aria-label={
          isAllComplete
            ? 'Semua rangkaian dzikir telah selesai'
            : `Ketuk di mana saja untuk bertasbih ${currentStage.label}, hitungan ${currentStageCount} dari 33`
        }
        className={`relative z-10 flex-1 min-h-0 flex flex-col justify-between items-center w-full max-w-lg mx-auto px-2 pb-[max(env(safe-area-inset-bottom),10px)] ${
          isAllComplete ? 'cursor-default' : 'cursor-pointer'
        }`}
        style={{
          touchAction: 'manipulation',
          WebkitTapHighlightColor: 'transparent',
        }}
      >
        {/* Subtle Tap Pulse */}
        <AnimatePresence>
          {tapPulseKey > 0 && !isAllComplete && (
            <motion.div
              key={tapPulseKey}
              aria-hidden="true"
              initial={{ opacity: 0.22, scale: 0.9 }}
              animate={{ opacity: 0, scale: 1.18 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.34, ease: 'easeOut' }}
              className="pointer-events-none absolute top-[34%] w-36 h-36 rounded-full"
              style={{
                background: `radial-gradient(circle, ${primaryHex}34 0%, transparent 70%)`,
              }}
            />
          )}
        </AnimatePresence>

        {/* TOP: Current Active Dhikr */}
        <section className="w-full shrink-0 flex flex-col items-center text-center pt-4 sm:pt-6 pb-1 px-2 pointer-events-none">
          <AnimatePresence mode="wait">
            <motion.div
              key={isAllComplete ? 'done' : currentStage.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center w-full"
            >
              <p
                dir="rtl"
                className="font-arabic text-[28px] sm:text-[34px] font-bold leading-[1.45] antialiased"
                style={{
                  color: 'var(--text-primary)',
                  textShadow: isDarkMode ? `0 2px 18px ${primaryHex}34` : 'none',
                }}
              >
                {isAllComplete ? 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ' : currentStage.arabic}
              </p>

              {/* Subtle Decorative Divider */}
              <div className="flex items-center justify-center gap-2.5 w-40 my-2" aria-hidden="true">
                <div
                  className="h-[1px] flex-1"
                  style={{
                    background: `linear-gradient(90deg, transparent 0%, ${primaryHex}70 100%)`,
                  }}
                />
                <div
                  className="w-1.5 h-1.5 rotate-45 rounded-[1px]"
                  style={{ backgroundColor: primaryHex }}
                />
                <div
                  className="h-[1px] flex-1"
                  style={{
                    background: `linear-gradient(90deg, ${primaryHex}70 0%, transparent 100%)`,
                  }}
                />
              </div>

              <h1
                className="text-[18px] sm:text-[21px] font-extrabold tracking-tight leading-tight"
                style={{ color: 'var(--text-primary)' }}
              >
                {isAllComplete ? 'Rangkaian Selesai' : currentStage.latin}
              </h1>

              <div className="flex items-center justify-center gap-2 mt-0.5 text-[12px] sm:text-[13px]">
                <span style={{ color: 'var(--text-secondary)' }} className="font-medium">
                  {isAllComplete
                    ? 'Segala puji bagi Allah, Tuhan seluruh alam'
                    : currentStage.translation}
                </span>
                {!isAllComplete && (
                  <>
                    <span aria-hidden="true" className="opacity-40" style={{ color: 'var(--text-secondary)' }}>
                      ·
                    </span>
                    <span className="font-extrabold tabular-nums" style={{ color: 'var(--text-accent)' }}>
                      {currentStageCount} / 33
                    </span>
                  </>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        </section>

        {/* MIDDLE + BOTTOM: Bead Strand + Temporary Dotted Guide + 3 Large Jars + Labels */}
        <section className="w-full flex-1 min-h-0 flex items-center justify-center pointer-events-none">
          <svg
            viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`}
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-full max-w-[440px]"
            aria-label="Tasbih interaktif 3D dengan untaian manik dan tiga toples kaca"
          >
            <defs>
              {palettes.map((pal, idx) => (
                <radialGradient
                  key={`bead-grad-${idx}`}
                  id={`bead-grad-${idx}`}
                  cx="34%"
                  cy="28%"
                  r="68%"
                  fx="28%"
                  fy="22%"
                >
                  <stop offset="0%" stopColor={pal.highlight} />
                  <stop offset="22%" stopColor={pal.mid} />
                  <stop offset="65%" stopColor={pal.primary} />
                  <stop offset="91%" stopColor={pal.shadow} />
                  <stop offset="100%" stopColor={pal.rimBounce} />
                </radialGradient>
              ))}

              <radialGradient id="strand-clasp-grad" cx="35%" cy="30%" r="65%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="45%" stopColor={highlightHex} />
                <stop offset="100%" stopColor={primaryHex} />
              </radialGradient>

              <linearGradient id="glass-body-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor={glassFillTop} />
                <stop offset="20%" stopColor={glassFillBottom} />
                <stop offset="80%" stopColor={glassFillBottom} />
                <stop offset="100%" stopColor={glassFillTop} />
              </linearGradient>

              <radialGradient id="active-jar-glow" cx="50%" cy="56%" r="54%">
                <stop offset="0%" stopColor={primaryHex} stopOpacity={isDarkMode ? 0.24 : 0.16} />
                <stop offset="100%" stopColor={primaryHex} stopOpacity="0" />
              </radialGradient>

              <radialGradient id="jar-floor-shadow" cx="50%" cy="50%" r="50%">
                <stop
                  offset="0%"
                  stopColor={isDarkMode ? '#000000' : '#0B1E47'}
                  stopOpacity={isDarkMode ? 0.5 : 0.12}
                />
                <stop
                  offset="100%"
                  stopColor={isDarkMode ? '#000000' : '#0B1E47'}
                  stopOpacity="0"
                />
              </radialGradient>

              <filter id="bead-drop-shadow" x="-30%" y="-30%" width="160%" height="160%">
                <feDropShadow
                  dx="0.6"
                  dy="1.8"
                  stdDeviation="1.35"
                  floodColor={isDarkMode ? '#020617' : '#0B1E47'}
                  floodOpacity={isDarkMode ? 0.5 : 0.2}
                />
              </filter>

              {JAR_CX.map((cx, idx) => (
                <clipPath key={`jar-clip-${idx}`} id={`jar-clip-${idx}`}>
                  <path d={getJarClipPath(cx)} />
                </clipPath>
              ))}
            </defs>

            {/* HORIZONTAL BEAD STRAND */}
            <g aria-hidden="true">
              <path
                d="M -14 25 Q 84 52 191 60"
                fill="none"
                stroke={isDarkMode ? 'rgba(226, 232, 240, 0.34)' : 'rgba(52, 132, 247, 0.34)'}
                strokeWidth="2"
                strokeLinecap="round"
              />

              <circle
                cx={193}
                cy={60}
                r={4.2}
                fill="url(#strand-clasp-grad)"
                stroke={primaryHex}
                strokeWidth="0.9"
                opacity={isAllComplete ? 0.4 : 0.95}
              />

              {activeGuideBead && (
                <motion.path
                  key={`guide-${activeGuideBead.id}`}
                  d={activeGuideBead.guidePath}
                  fill="none"
                  stroke={primaryHex}
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeDasharray="3.5 5.5"
                  initial={{ opacity: 0, pathLength: 0.15 }}
                  animate={{
                    opacity: [0, 0.55, 0.45, 0],
                    pathLength: [0.15, 1, 1, 1],
                  }}
                  transition={{
                    duration: 0.44,
                    times: [0, 0.25, 0.72, 1],
                    ease: 'easeOut',
                  }}
                />
              )}

              <motion.g
                key={strandShiftKey}
                initial={strandShiftKey > 0 ? { x: -21, y: -2.0 } : false}
                animate={{ x: 0, y: 0 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                filter="url(#bead-drop-shadow)"
              >
                {strandPoints.map((pt, i) => (
                  <g key={`strand-bead-${i}`}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={BEAD_RADIUS}
                      fill={`url(#bead-grad-${displayStageIndex})`}
                    />
                    <ellipse
                      cx={pt.x - 3.4}
                      cy={pt.y - 3.7}
                      rx={2.6}
                      ry={1.6}
                      transform={`rotate(-28 ${pt.x - 3.4} ${pt.y - 3.7})`}
                      fill="#FFFFFF"
                      opacity={0.78}
                    />
                  </g>
                ))}
              </motion.g>
            </g>

            {/* THREE LARGE GLASS JARS */}
            {JAR_CX.map((cx, jarIdx) => {
              const isActiveJar = !isAllComplete && displayStageIndex === jarIdx;
              const isJarFull = safeCounts[jarIdx] >= 33;
              const flyingSlotsInJar = new Set(
                flyingBeads.filter((b) => b.stage === jarIdx).map((b) => b.slotIndex)
              );
              const gridSlots = PREDEFINED_JAR_GRIDS[jarIdx];
              const jarPalette = palettes[jarIdx];

              const jarStroke = isActiveJar
                ? primaryHex
                : isJarFull
                ? jarPalette.accent
                : glassStrokeBase;

              return (
                <g key={`jar-${jarIdx}`}>
                  <ellipse cx={cx} cy={401} rx={48} ry={6} fill="url(#jar-floor-shadow)" />

                  {isActiveJar && (
                    <ellipse cx={cx} cy={296} rx={68} ry={118} fill="url(#active-jar-glow)" />
                  )}

                  <path d={getJarBodyPath(cx)} fill="url(#glass-body-grad)" />

                  <g clipPath={`url(#jar-clip-${jarIdx})`} filter="url(#bead-drop-shadow)">
                    {gridSlots.slice(0, safeCounts[jarIdx]).map((pos, slotIdx) => {
                      if (flyingSlotsInJar.has(slotIdx)) return null;
                      return (
                        <g key={`settled-${jarIdx}-${slotIdx}`}>
                          <circle
                            cx={pos.x}
                            cy={pos.y}
                            r={BEAD_RADIUS}
                            fill={`url(#bead-grad-${jarIdx})`}
                          />
                          <ellipse
                            cx={pos.x - 3.3}
                            cy={pos.y - 3.6}
                            rx={2.5}
                            ry={1.55}
                            transform={`rotate(-28 ${pos.x - 3.3} ${pos.y - 3.6})`}
                            fill="#FFFFFF"
                            opacity={0.76}
                          />
                        </g>
                      );
                    })}
                  </g>

                  <path
                    d={`M ${cx - 47} 240 L ${cx - 47} 372`}
                    stroke={glassReflectionColor}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    opacity={0.62}
                  />
                  <path
                    d={`M ${cx - 47} 230 Q ${cx - 44} 219 ${cx - 33} 211`}
                    fill="none"
                    stroke={glassReflectionColor}
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    opacity={0.54}
                  />
                  <path
                    d={`M ${cx + 49} 252 L ${cx + 49} 362`}
                    stroke={glassReflectionColor}
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    opacity={0.34}
                  />

                  <path
                    d={`M ${cx - 38} 390 L ${cx + 38} 390`}
                    stroke={isDarkMode ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.82)'}
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />

                  <path
                    d={getJarBodyPath(cx)}
                    fill="none"
                    stroke={jarStroke}
                    strokeWidth={isActiveJar ? 1.85 : 1.35}
                    strokeOpacity={isActiveJar ? 0.94 : isJarFull ? 0.65 : 0.8}
                  />

                  <ellipse
                    cx={cx}
                    cy={JAR_MOUTH_Y}
                    rx={JAR_NECK_HALF_W + 3}
                    ry={5.6}
                    fill={isDarkMode ? 'rgba(13, 30, 66, 0.45)' : 'rgba(255, 255, 255, 0.55)'}
                    stroke={jarStroke}
                    strokeWidth={isActiveJar ? 1.8 : 1.35}
                    strokeOpacity={isActiveJar ? 0.95 : 0.8}
                  />
                  <ellipse
                    cx={cx}
                    cy={JAR_MOUTH_Y + 0.7}
                    rx={JAR_NECK_HALF_W - 3}
                    ry={3.4}
                    fill="none"
                    stroke={isDarkMode ? 'rgba(255,255,255,0.2)' : 'rgba(52,132,247,0.22)'}
                    strokeWidth="0.9"
                  />
                </g>
              );
            })}

            {/* DIRECTIONAL FLYING BEADS */}
            {flyingBeads.map((bead) => (
              <motion.g
                key={`fly-${bead.id}`}
                initial={{ x: bead.start.x, y: bead.start.y, scale: 1 }}
                animate={{
                  x: bead.xFrames,
                  y: bead.yFrames,
                  scale: [1, 1.02, 1.02, 1, 1, 1, 1, 0.98, 0.99, 1],
                }}
                transition={{
                  duration: 0.44,
                  times: [...KEYFRAME_TIMES],
                  ease: 'linear',
                }}
                style={{ transformOrigin: '0px 0px' }}
                onAnimationComplete={() => removeFlyingBead(bead.id)}
                filter="url(#bead-drop-shadow)"
              >
                <circle cx={0} cy={0} r={BEAD_RADIUS} fill={`url(#bead-grad-${bead.stage})`} />
                <ellipse
                  cx={-3.3}
                  cy={-3.6}
                  rx={2.5}
                  ry={1.55}
                  transform="rotate(-28 -3.3 -3.6)"
                  fill="#FFFFFF"
                  opacity={0.82}
                />
              </motion.g>
            ))}

            {/* THREE HORIZONTAL LABELS UNDER JARS */}
            {DHIKR_STAGES.map((stage, idx) => {
              const cx = JAR_CX[idx];
              const count = safeCounts[idx];
              const isDone = count >= stage.target;
              const isActive = !isAllComplete && displayStageIndex === idx;
              const stageAccent = palettes[idx].accent;

              const labelColor = isActive
                ? primaryHex
                : isDone
                ? textPrimary
                : textSecondary;

              const countColor = isActive
                ? primaryHex
                : isDone
                ? stageAccent
                : textSecondary;

              return (
                <g key={`jar-label-${stage.id}`}>
                  <text
                    x={cx}
                    y={424}
                    textAnchor="middle"
                    fill={labelColor}
                    fontSize="13.2"
                    fontWeight={isActive ? '700' : isDone ? '600' : '500'}
                    fontFamily="var(--font-sans)"
                  >
                    {stage.label}
                  </text>
                  <text
                    x={cx}
                    y={443}
                    textAnchor="middle"
                    fill={countColor}
                    fontSize="12.2"
                    fontWeight="600"
                    fontFamily="var(--font-sans)"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {isDone ? `${count} / ${stage.target} ✓` : `${count} / ${stage.target}`}
                  </text>
                </g>
              );
            })}
          </svg>
        </section>

        {/* Quiet Footer */}
        <section className="w-full shrink-0 pt-0.5 pb-1 flex flex-col items-center justify-center min-h-[42px]">
          {isAllComplete ? (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="flex items-center justify-center gap-3 px-4 py-1.5"
            >
              <span
                className="text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Check className="w-3.5 h-3.5" strokeWidth={2.6} style={{ color: 'var(--text-accent)' }} />
                <span>99 dzikir selesai</span>
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="px-4 py-2 rounded-full text-xs font-bold text-white flex items-center gap-1.5 active:scale-95 transition-transform cursor-pointer whitespace-nowrap shrink-0 bg-gradient-blue-active shadow-glow-blue border border-white/30"
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={2.4} />
                <span>Mulai Lagi</span>
              </button>
            </motion.div>
          ) : (
            <p
              className="text-[11px] font-medium tracking-wide pointer-events-none select-none transition-opacity duration-300"
              style={{
                color: 'var(--text-secondary)',
                opacity: totalCount === 0 ? 0.72 : 0.42,
              }}
            >
              Ketuk di mana saja untuk bertasbih
            </p>
          )}
        </section>
      </main>
    </motion.div>
  );
}
