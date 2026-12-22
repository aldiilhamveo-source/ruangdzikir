export type PerformanceTier = 'high' | 'medium' | 'low' | 'minimal';

export type ShapeTransitionMode = 'full' | 'simplified' | 'lightweight' | 'minimal';

export type BlurMode = 'full' | 'reduced' | 'none';

export type ModalTransitionMode = 'full' | 'lightweight' | 'instant';

export interface DeviceSignals {
  /** navigator.deviceMemory in GB, or null if unsupported by browser */
  deviceMemoryGB: number | null;
  /** navigator.hardwareConcurrency, or null if unsupported */
  hardwareConcurrency: number | null;
  /** WebGL 1 context availability */
  webgl: boolean;
  /** WebGL 2 context availability */
  webgl2: boolean;
  /** GPU renderer string when safely accessible via WEBGL_debug_renderer_info */
  gpuRenderer: string | null;
  /** True if GPU renderer indicates software/CPU rasterization (e.g. SwiftShader, llvmpipe) */
  isSoftwareRenderer: boolean;
  /** window.devicePixelRatio (clamped to sane range) */
  devicePixelRatio: number;
  /** Media query (prefers-reduced-motion: reduce) */
  prefersReducedMotion: boolean;
  /** Network Information API saveData flag */
  saveData: boolean;
  /** Conservative hardware capability ceiling computed strictly locally */
  hardwareCapTier: PerformanceTier;
}

export interface RuntimeMetrics {
  /** Rolling average FPS */
  averageFps: number;
  /** Rolling average frame delta in milliseconds */
  averageFrameTimeMs: number;
  /** Percentage of frames exceeding target budget (> 24ms) */
  droppedFramePercent: number;
  /** Number of severe stall frames (> 50ms) in the latest window */
  severeDrops: number;
  /** Total frames sampled across sessions */
  sampledFrames: number;
  /** Whether the initial non-blocking RAF benchmark has completed */
  benchmarkCompleted: boolean;
  /** True while actively monitoring demanding animation sessions */
  isMonitoring: boolean;
  /** Count of active demanding animation sessions */
  activeSessions: number;
  /** Last tier adjustment reason for dev diagnostics */
  lastAdjustmentReason: string;
}

export interface PerformanceConfig {
  tier: PerformanceTier;
  reducedMotion: boolean;

  /** Glassmorphism & backdrop-filter complexity */
  blurMode: BlurMode;
  backdropBlurLgPx: number;
  backdropBlurMdPx: number;
  backdropBlurSmPx: number;
  ambientSkyBlurPx: number;
  enableGlassEffects: boolean;

  /** Ruang Hati Aurora layers & motion */
  auroraCloudCount: 6 | 4 | 2 | 1;
  enableAuroraMotion: boolean;
  enableAuroraRgbGlide: boolean;

  /** Ruang Hati Shape Transition complexity */
  shapeTransitionMode: ShapeTransitionMode;
  shapeSquircleVertices: number;

  /** Ruang Hati Breathing Stage visual richness */
  breathingStarCount: 8 | 4 | 0;
  breathingSkyCloudCount: 4 | 2 | 0;
  enableBreathingContinuousRaf: boolean;

  /** Mood Blob & Crafting Blob decorative motion */
  enableMoodBlobAmbientPuffs: boolean;
  enableCraftingMotes: boolean;

  /** Entrance & stage transitions */
  enableStaggeredEntrances: boolean;
  enableDecorativeAnimations: boolean;
  stageSwipeEnabled: boolean;
  modalTransitionMode: ModalTransitionMode;

  /** Tasbih & prayer guide ripple/glow complexity */
  useLightweightEffects: boolean;
  maxConcurrentRipples: number;
}

export interface PerformanceState {
  tier: PerformanceTier;
  autoTier: PerformanceTier;
  manualOverride: PerformanceTier | null;
  config: PerformanceConfig;
  signals: DeviceSignals;
  isBenchmarked: boolean;
}
