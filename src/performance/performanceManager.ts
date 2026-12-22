import {
  DeviceSignals,
  PerformanceConfig,
  PerformanceState,
  PerformanceTier,
  RuntimeMetrics,
} from './types';

const TIER_ORDER: readonly PerformanceTier[] = ['minimal', 'low', 'medium', 'high'];

function tierToRank(tier: PerformanceTier): number {
  return TIER_ORDER.indexOf(tier);
}

function rankToTier(rank: number): PerformanceTier {
  const clamped = Math.max(0, Math.min(TIER_ORDER.length - 1, Math.round(rank)));
  return TIER_ORDER[clamped];
}

function clampTierToCap(tier: PerformanceTier, cap: PerformanceTier): PerformanceTier {
  return tierToRank(tier) > tierToRank(cap) ? cap : tier;
}

/**
 * Centralized visual & animation configuration matrix for all 4 performance tiers.
 * Components read these flags instead of checking OS or raw hardware specs directly.
 */
export function buildPerformanceConfig(
  tier: PerformanceTier,
  reducedMotion: boolean
): PerformanceConfig {
  // Accessibility always wins: prefers-reduced-motion forces minimal nonessential motion
  if (reducedMotion || tier === 'minimal') {
    return {
      tier: reducedMotion ? 'minimal' : tier,
      reducedMotion,
      blurMode: 'none',
      backdropBlurLgPx: 0,
      backdropBlurMdPx: 0,
      backdropBlurSmPx: 0,
      ambientSkyBlurPx: 0,
      enableGlassEffects: false,
      auroraCloudCount: 1,
      enableAuroraMotion: false,
      enableAuroraRgbGlide: false,
      shapeTransitionMode: 'minimal',
      shapeSquircleVertices: 0,
      breathingStarCount: 0,
      breathingSkyCloudCount: 0,
      enableBreathingContinuousRaf: false,
      enableMoodBlobAmbientPuffs: false,
      enableCraftingMotes: false,
      enableStaggeredEntrances: false,
      enableDecorativeAnimations: false,
      stageSwipeEnabled: false,
      modalTransitionMode: 'instant',
      useLightweightEffects: true,
      maxConcurrentRipples: 1,
    };
  }

  if (tier === 'low') {
    return {
      tier: 'low',
      reducedMotion: false,
      blurMode: 'none',
      backdropBlurLgPx: 0,
      backdropBlurMdPx: 0,
      backdropBlurSmPx: 0,
      ambientSkyBlurPx: 0,
      enableGlassEffects: false,
      auroraCloudCount: 2,
      enableAuroraMotion: false,
      enableAuroraRgbGlide: false,
      shapeTransitionMode: 'lightweight',
      shapeSquircleVertices: 0,
      breathingStarCount: 0,
      breathingSkyCloudCount: 0,
      enableBreathingContinuousRaf: true,
      enableMoodBlobAmbientPuffs: false,
      enableCraftingMotes: false,
      enableStaggeredEntrances: false,
      enableDecorativeAnimations: false,
      stageSwipeEnabled: false,
      modalTransitionMode: 'lightweight',
      useLightweightEffects: true,
      maxConcurrentRipples: 1,
    };
  }

  if (tier === 'medium') {
    return {
      tier: 'medium',
      reducedMotion: false,
      blurMode: 'reduced',
      backdropBlurLgPx: 12,
      backdropBlurMdPx: 10,
      backdropBlurSmPx: 8,
      ambientSkyBlurPx: 20,
      enableGlassEffects: true,
      auroraCloudCount: 4,
      enableAuroraMotion: true,
      enableAuroraRgbGlide: true,
      shapeTransitionMode: 'simplified',
      shapeSquircleVertices: 28,
      breathingStarCount: 4,
      breathingSkyCloudCount: 2,
      enableBreathingContinuousRaf: true,
      enableMoodBlobAmbientPuffs: true,
      enableCraftingMotes: true,
      enableStaggeredEntrances: true,
      enableDecorativeAnimations: true,
      stageSwipeEnabled: true,
      modalTransitionMode: 'full',
      useLightweightEffects: false,
      maxConcurrentRipples: 3,
    };
  }

  // HIGH tier — full lush Ruang Dzikir visual fidelity
  return {
    tier: 'high',
    reducedMotion: false,
    blurMode: 'full',
    backdropBlurLgPx: 24,
    backdropBlurMdPx: 20,
    backdropBlurSmPx: 14,
    ambientSkyBlurPx: 40,
    enableGlassEffects: true,
    auroraCloudCount: 6,
    enableAuroraMotion: true,
    enableAuroraRgbGlide: true,
    shapeTransitionMode: 'full',
    shapeSquircleVertices: 44,
    breathingStarCount: 8,
    breathingSkyCloudCount: 4,
    enableBreathingContinuousRaf: true,
    enableMoodBlobAmbientPuffs: true,
    enableCraftingMotes: true,
    enableStaggeredEntrances: true,
    enableDecorativeAnimations: true,
    stageSwipeEnabled: true,
    modalTransitionMode: 'full',
    useLightweightEffects: false,
    maxConcurrentRipples: 6,
  };
}

interface NavigatorWithDeviceHints extends Navigator {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
    effectiveType?: string;
  };
}

const SOFTWARE_RENDERER_REGEX =
  /swiftshader|llvmpipe|softpipe|software|microsoft basic render|mesa\/?offscreen|angle.*swiftshader/i;

const LOW_END_GPU_REGEX =
  /mali-4\d\d|mali-t6\d\d|mali-t7\d\d|mali-t8\d\d|adreno\s*\(tm\)\s*[234]\d\d|adreno\s*\(tm\)\s*50\d|powervr\s*ge8\d\d\d|powervr\s*sgx|videocore|intel.*hd graphics\s*[234]\d\d\d/i;

function probeWebGLCapabilities(): {
  webgl: boolean;
  webgl2: boolean;
  gpuRenderer: string | null;
  isSoftwareRenderer: boolean;
} {
  if (typeof document === 'undefined') {
    return { webgl: false, webgl2: false, gpuRenderer: null, isSoftwareRenderer: false };
  }

  let webgl = false;
  let webgl2 = false;
  let gpuRenderer: string | null = null;
  let isSoftwareRenderer = false;

  try {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;

    const gl2 = canvas.getContext('webgl2', {
      failIfMajorPerformanceCaveat: false,
      powerPreference: 'default',
    }) as WebGL2RenderingContext | null;

    let gl: WebGLRenderingContext | WebGL2RenderingContext | null = gl2;
    if (gl2) {
      webgl2 = true;
      webgl = true;
    } else {
      const gl1 = (canvas.getContext('webgl', { failIfMajorPerformanceCaveat: false }) ||
        canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
      if (gl1) {
        webgl = true;
        gl = gl1;
      }
    }

    if (gl) {
      try {
        const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
        if (debugExt) {
          const rawRenderer = gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL);
          if (typeof rawRenderer === 'string' && rawRenderer.trim().length > 0) {
            gpuRenderer = rawRenderer.trim();
            isSoftwareRenderer = SOFTWARE_RENDERER_REGEX.test(gpuRenderer);
          }
        }
      } catch {
        // Browsers with strict privacy shields may restrict WEBGL_debug_renderer_info
      }

      // Release GPU context immediately so we never consume an active WebGL slot
      try {
        const loseExt = gl.getExtension('WEBGL_lose_context');
        loseExt?.loseContext();
      } catch {
        // Ignore cleanup failure
      }
    }
  } catch {
    // Graceful fallback when WebGL is disabled or blocked
  }

  return { webgl, webgl2, gpuRenderer, isSoftwareRenderer };
}

function detectPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/**
 * Computes a conservative local hardware capability score and ceiling tier.
 * Never assumes missing APIs (like navigator.deviceMemory on Safari/Firefox) mean a flagship device.
 */
function computeHardwareSignals(): {
  signals: DeviceSignals;
  initialTier: PerformanceTier;
} {
  const nav = (typeof navigator !== 'undefined' ? navigator : {}) as NavigatorWithDeviceHints;
  const deviceMemoryGB =
    typeof nav.deviceMemory === 'number' && Number.isFinite(nav.deviceMemory) && nav.deviceMemory > 0
      ? nav.deviceMemory
      : null;

  const hardwareConcurrency =
    typeof nav.hardwareConcurrency === 'number' &&
    Number.isFinite(nav.hardwareConcurrency) &&
    nav.hardwareConcurrency > 0
      ? nav.hardwareConcurrency
      : null;

  const devicePixelRatio =
    typeof window !== 'undefined' &&
    typeof window.devicePixelRatio === 'number' &&
    Number.isFinite(window.devicePixelRatio)
      ? Math.max(1, Math.min(4, window.devicePixelRatio))
      : 1;

  const prefersReducedMotion = detectPrefersReducedMotion();
  const saveData = Boolean(nav.connection?.saveData);
  const { webgl, webgl2, gpuRenderer, isSoftwareRenderer } = probeWebGLCapabilities();

  // Weighted heuristic score (0..100). Missing fields receive a CONSERVATIVE neutral score (never high).
  let score = 50;

  if (deviceMemoryGB !== null) {
    if (deviceMemoryGB >= 8) score += 20;
    else if (deviceMemoryGB >= 6) score += 14;
    else if (deviceMemoryGB >= 4) score += 4;
    else if (deviceMemoryGB >= 3) score -= 12;
    else if (deviceMemoryGB >= 2) score -= 24;
    else score -= 36;
  } else {
    // Unknown memory (e.g., iOS Safari / Firefox): stay conservative until RAF benchmark proves 60fps
    score -= 4;
  }

  if (hardwareConcurrency !== null) {
    if (hardwareConcurrency >= 8) score += 14;
    else if (hardwareConcurrency >= 6) score += 8;
    else if (hardwareConcurrency >= 4) score += 0;
    else if (hardwareConcurrency >= 2) score -= 18;
    else score -= 30;
  } else {
    score -= 6;
  }

  if (!webgl) {
    score -= 35;
  } else if (webgl2) {
    score += 10;
  } else {
    score -= 8;
  }

  if (isSoftwareRenderer) {
    score -= 45;
  } else if (gpuRenderer && LOW_END_GPU_REGEX.test(gpuRenderer)) {
    score -= 22;
  }

  // High DPR with low RAM/cores increases fill-rate pressure
  if (devicePixelRatio >= 3 && ((deviceMemoryGB !== null && deviceMemoryGB <= 3) || (hardwareConcurrency !== null && hardwareConcurrency <= 4))) {
    score -= 8;
  }

  if (saveData) {
    score -= 18;
  }

  // Determine the maximum tier hardware is eligible to reach (even if RAF looks good)
  let hardwareCapTier: PerformanceTier = 'high';
  if (prefersReducedMotion) {
    hardwareCapTier = 'minimal';
  } else if (!webgl || isSoftwareRenderer || score < 24) {
    hardwareCapTier = 'minimal';
  } else if (score < 44 || (deviceMemoryGB !== null && deviceMemoryGB <= 2)) {
    hardwareCapTier = 'low';
  } else if (score < 60 || saveData) {
    hardwareCapTier = 'medium';
  } else {
    hardwareCapTier = 'high';
  }

  // Progressive enhancement startup:
  // Never start above 'medium' before the short non-blocking RAF benchmark verifies real rendering speed.
  let initialTier: PerformanceTier;
  if (prefersReducedMotion || hardwareCapTier === 'minimal') {
    initialTier = 'minimal';
  } else if (hardwareCapTier === 'low') {
    initialTier = 'low';
  } else {
    initialTier = 'medium';
  }

  return {
    signals: {
      deviceMemoryGB,
      hardwareConcurrency,
      webgl,
      webgl2,
      gpuRenderer,
      isSoftwareRenderer,
      devicePixelRatio,
      prefersReducedMotion,
      saveData,
      hardwareCapTier,
    },
    initialTier,
  };
}

/**
 * Syncs the active performance tier & CSS blur/motion variables onto <html>
 * so global CSS glassmorphism and decorative keyframes adapt smoothly without React churn.
 */
function applyDomPerformanceTokens(config: PerformanceConfig): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-perf-tier', config.tier);
  root.setAttribute('data-reduced-motion', config.reducedMotion ? 'true' : 'false');

  root.style.setProperty('--perf-blur-lg', config.backdropBlurLgPx > 0 ? `${config.backdropBlurLgPx}px` : '0px');
  root.style.setProperty('--perf-blur-md', config.backdropBlurMdPx > 0 ? `${config.backdropBlurMdPx}px` : '0px');
  root.style.setProperty('--perf-blur-sm', config.backdropBlurSmPx > 0 ? `${config.backdropBlurSmPx}px` : '0px');
  root.style.setProperty('--perf-blur-nav', config.backdropBlurLgPx > 0 ? `${Math.min(28, config.backdropBlurLgPx + 4)}px` : '0px');
  root.style.setProperty(
    '--perf-saturate',
    config.blurMode === 'full' ? '180%' : config.blurMode === 'reduced' ? '140%' : '100%'
  );
}

type StateListener = (state: PerformanceState) => void;
type MetricsListener = (metrics: RuntimeMetrics) => void;

const BENCHMARK_START_DELAY_MS = 360;
const BENCHMARK_DURATION_MS = 680;
const BENCHMARK_MIN_FRAMES = 18;
const MONITOR_WINDOW_MS = 1200;
const DOWNGRADE_CONSECUTIVE_WINDOWS = 2;
const UPGRADE_CONSECUTIVE_WINDOWS = 4;
const DOWNGRADE_COOLDOWN_MS = 4500;
const UPGRADE_COOLDOWN_MS = 11000;

class AdaptivePerformanceManager {
  private signals: DeviceSignals;
  private autoTier: PerformanceTier;
  private manualOverride: PerformanceTier | null = null;
  private state: PerformanceState;
  private metrics: RuntimeMetrics;

  private stateListeners = new Set<StateListener>();
  private metricsListeners = new Set<MetricsListener>();

  private demandingSessions = new Set<string>();
  private initialized = false;
  private benchmarkTimerId: number | null = null;
  private benchmarkRafId: number | null = null;
  private monitorRafId: number | null = null;
  private reducedMotionMql: MediaQueryList | null = null;
  private reducedMotionHandler: ((e: MediaQueryListEvent) => void) | null = null;
  private visibilityHandler: (() => void) | null = null;

  // Hysteresis tracking
  private consecutiveDegradedWindows = 0;
  private consecutiveHealthyWindows = 0;
  private lastTierChangeAt = 0;

  // Rolling window frame buffer
  private windowStartAt = 0;
  private lastFrameAt = 0;
  private windowFrameCount = 0;
  private windowTotalDt = 0;
  private windowDroppedFrames = 0;
  private windowSevereDrops = 0;
  private lastMetricsEmitAt = 0;

  constructor() {
    const { signals, initialTier } = computeHardwareSignals();
    this.signals = signals;
    this.autoTier = initialTier;
    const effectiveTier = this.resolveEffectiveTier();
    const config = buildPerformanceConfig(effectiveTier, this.signals.prefersReducedMotion);

    this.state = {
      tier: config.tier,
      autoTier: this.autoTier,
      manualOverride: this.manualOverride,
      config,
      signals: this.signals,
      isBenchmarked: false,
    };

    this.metrics = {
      averageFps: 60,
      averageFrameTimeMs: 16.67,
      droppedFramePercent: 0,
      severeDrops: 0,
      sampledFrames: 0,
      benchmarkCompleted: false,
      isMonitoring: false,
      activeSessions: 0,
      lastAdjustmentReason: 'Initial progressive heuristic',
    };

    applyDomPerformanceTokens(config);
  }

  public init(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;

    // 1. Live accessibility listener for prefers-reduced-motion
    if (window.matchMedia) {
      try {
        const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
        const onChange = (e: MediaQueryListEvent) => {
          this.signals = {
            ...this.signals,
            prefersReducedMotion: e.matches,
            hardwareCapTier: e.matches
              ? 'minimal'
              : computeHardwareSignals().signals.hardwareCapTier,
          };
          if (e.matches) {
            this.autoTier = 'minimal';
          }
          this.metrics = {
            ...this.metrics,
            lastAdjustmentReason: e.matches
              ? 'prefers-reduced-motion enabled'
              : 'prefers-reduced-motion disabled',
          };
          this.commitStateIfChanged();
          this.emitMetrics();
        };
        this.reducedMotionMql = mql;
        this.reducedMotionHandler = onChange;
        if (mql.addEventListener) {
          mql.addEventListener('change', onChange);
        } else if ((mql as unknown as { addListener?: (fn: (e: MediaQueryListEvent) => void) => void }).addListener) {
          (mql as unknown as { addListener: (fn: (e: MediaQueryListEvent) => void) => void }).addListener(onChange);
        }
      } catch {
        // Ignore matchMedia listener errors
      }
    }

    // 2. Visibility listener — pause RAF monitoring immediately when tab is backgrounded
    const onVisibilityChange = () => {
      if (document.hidden) {
        this.stopMonitorLoop();
        this.resetWindowCounters();
      } else if (this.shouldRunMonitorLoop()) {
        this.startMonitorLoop();
      }
    };
    this.visibilityHandler = onVisibilityChange;
    document.addEventListener('visibilitychange', onVisibilityChange);

    // 3. Non-blocking initial RAF benchmark scheduled after initial paint settles
    this.scheduleInitialBenchmark();
  }

  public dispose(): void {
    if (this.benchmarkTimerId !== null) {
      window.clearTimeout(this.benchmarkTimerId);
      this.benchmarkTimerId = null;
    }
    if (this.benchmarkRafId !== null) {
      window.cancelAnimationFrame(this.benchmarkRafId);
      this.benchmarkRafId = null;
    }
    this.stopMonitorLoop();

    if (this.reducedMotionMql && this.reducedMotionHandler) {
      if (this.reducedMotionMql.removeEventListener) {
        this.reducedMotionMql.removeEventListener('change', this.reducedMotionHandler);
      }
      this.reducedMotionMql = null;
      this.reducedMotionHandler = null;
    }

    if (this.visibilityHandler && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
    this.initialized = false;
  }

  public getState(): PerformanceState {
    return this.state;
  }

  public getMetrics(): RuntimeMetrics {
    return this.metrics;
  }

  public subscribeState(listener: StateListener): () => void {
    this.stateListeners.add(listener);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  public subscribeMetrics(listener: MetricsListener): () => void {
    this.metricsListeners.add(listener);
    // When dev debug panel subscribes, allow lightweight FPS sampling even outside demanding sessions
    if (this.initialized && !document.hidden && this.shouldRunMonitorLoop()) {
      this.startMonitorLoop();
    }
    return () => {
      this.metricsListeners.delete(listener);
      if (!this.shouldRunMonitorLoop()) {
        this.stopMonitorLoop();
      }
    };
  }

  public beginDemandingSession(sessionId: string): void {
    this.demandingSessions.add(sessionId);
    this.metrics = {
      ...this.metrics,
      activeSessions: this.demandingSessions.size,
    };
    if (this.initialized && !document.hidden && this.shouldRunMonitorLoop()) {
      this.startMonitorLoop();
    }
    this.emitMetrics();
  }

  public endDemandingSession(sessionId: string): void {
    this.demandingSessions.delete(sessionId);
    this.metrics = {
      ...this.metrics,
      activeSessions: this.demandingSessions.size,
    };
    if (!this.shouldRunMonitorLoop()) {
      this.stopMonitorLoop();
    }
    this.emitMetrics();
  }

  /**
   * Dev-only override so developers can inspect and test HIGH / MEDIUM / LOW / MINIMAL tiers directly.
   */
  public setManualOverride(tier: PerformanceTier | null): void {
    if (!import.meta.env.DEV) return;
    this.manualOverride = tier;
    this.metrics = {
      ...this.metrics,
      lastAdjustmentReason: tier ? `Dev override -> ${tier.toUpperCase()}` : 'Returned to Auto detection',
    };
    this.commitStateIfChanged(true);
    this.emitMetrics();
  }

  private resolveEffectiveTier(): PerformanceTier {
    if (this.manualOverride !== null && import.meta.env.DEV) {
      return this.manualOverride;
    }
    if (this.signals.prefersReducedMotion) {
      return 'minimal';
    }
    return clampTierToCap(this.autoTier, this.signals.hardwareCapTier);
  }

  private commitStateIfChanged(force = false): void {
    const effectiveTier = this.resolveEffectiveTier();
    const respectReduced = this.manualOverride !== null && import.meta.env.DEV
      ? false
      : this.signals.prefersReducedMotion;
    const nextConfig = buildPerformanceConfig(effectiveTier, respectReduced);

    const changed =
      force ||
      nextConfig.tier !== this.state.tier ||
      nextConfig.reducedMotion !== this.state.config.reducedMotion ||
      this.autoTier !== this.state.autoTier ||
      this.manualOverride !== this.state.manualOverride ||
      this.metrics.benchmarkCompleted !== this.state.isBenchmarked;

    if (!changed) return;

    this.state = {
      tier: nextConfig.tier,
      autoTier: this.autoTier,
      manualOverride: this.manualOverride,
      config: nextConfig,
      signals: this.signals,
      isBenchmarked: this.metrics.benchmarkCompleted,
    };

    applyDomPerformanceTokens(nextConfig);

    this.stateListeners.forEach((fn) => {
      try {
        fn(this.state);
      } catch {
        // Isolate subscriber errors
      }
    });
  }

  private emitMetrics(): void {
    if (this.metricsListeners.size === 0) return;
    this.metricsListeners.forEach((fn) => {
      try {
        fn(this.metrics);
      } catch {
        // Isolate subscriber errors
      }
    });
  }

  private scheduleInitialBenchmark(): void {
    if (typeof window === 'undefined') return;
    if (this.signals.prefersReducedMotion || this.signals.hardwareCapTier === 'minimal') {
      this.metrics = {
        ...this.metrics,
        benchmarkCompleted: true,
        lastAdjustmentReason: this.signals.prefersReducedMotion
          ? 'Reduced motion active'
          : 'Constrained hardware baseline',
      };
      this.commitStateIfChanged(true);
      this.emitMetrics();
      return;
    }

    this.benchmarkTimerId = window.setTimeout(() => {
      this.benchmarkTimerId = null;
      this.runInitialBenchmark();
    }, BENCHMARK_START_DELAY_MS);
  }

  /**
   * Short, completely non-blocking requestAnimationFrame benchmark (~680ms)
   * measuring real frame stability after initial paint, then smoothly promoting
   * or demoting from the progressive startup baseline.
   */
  private runInitialBenchmark(): void {
    if (typeof window === 'undefined' || document.hidden) {
      // Retry gently once visible again
      const retry = () => {
        if (!document.hidden) {
          document.removeEventListener('visibilitychange', retry);
          this.runInitialBenchmark();
        }
      };
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', retry);
      }
      return;
    }

    let startedAt = 0;
    let prevTs = 0;
    let frameCount = 0;
    let totalDt = 0;
    let dropped = 0;
    let severe = 0;

    const step = (now: number) => {
      if (document.hidden) {
        this.benchmarkRafId = null;
        this.finalizeBenchmark(frameCount, totalDt, dropped, severe);
        return;
      }

      if (startedAt === 0) {
        startedAt = now;
        prevTs = now;
        this.benchmarkRafId = window.requestAnimationFrame(step);
        return;
      }

      const dt = now - prevTs;
      prevTs = now;

      // Ignore outlier pauses > 250ms caused by tab switch or OS modal
      if (dt > 0 && dt < 250) {
        frameCount++;
        totalDt += dt;
        if (dt > 24) dropped++;
        if (dt > 50) severe++;
      }

      const elapsed = now - startedAt;
      if (elapsed < BENCHMARK_DURATION_MS || (frameCount < BENCHMARK_MIN_FRAMES && elapsed < 1200)) {
        this.benchmarkRafId = window.requestAnimationFrame(step);
      } else {
        this.benchmarkRafId = null;
        this.finalizeBenchmark(frameCount, totalDt, dropped, severe);
      }
    };

    this.benchmarkRafId = window.requestAnimationFrame(step);
  }

  private finalizeBenchmark(
    frameCount: number,
    totalDt: number,
    dropped: number,
    severe: number
  ): void {
    const avgDt = frameCount > 0 ? totalDt / frameCount : 16.67;
    const avgFps = Math.min(120, Math.max(1, 1000 / avgDt));
    const droppedPct = frameCount > 0 ? (dropped / frameCount) * 100 : 0;

    let benchTier: PerformanceTier = this.autoTier;
    let reason = 'Initial benchmark steady';

    if (avgFps >= 53 && droppedPct <= 8 && severe === 0) {
      // Smooth real-time frame pacing -> allow promoting up to hardware cap (e.g. HIGH)
      benchTier = this.signals.hardwareCapTier;
      reason = `Benchmark ${Math.round(avgFps)} FPS -> ${benchTier.toUpperCase()}`;
    } else if (avgFps >= 43 && droppedPct <= 22) {
      benchTier = clampTierToCap('medium', this.signals.hardwareCapTier);
      reason = `Benchmark ${Math.round(avgFps)} FPS (${Math.round(droppedPct)}% drops) -> MEDIUM`;
    } else if (avgFps >= 28 && droppedPct <= 45) {
      benchTier = clampTierToCap('low', this.signals.hardwareCapTier);
      reason = `Benchmark ${Math.round(avgFps)} FPS (${Math.round(droppedPct)}% drops) -> LOW`;
    } else {
      benchTier = 'minimal';
      reason = `Benchmark ${Math.round(avgFps)} FPS (${Math.round(droppedPct)}% drops) -> MINIMAL`;
    }

    this.autoTier = benchTier;
    this.lastTierChangeAt = performance.now();
    this.metrics = {
      ...this.metrics,
      averageFps: Math.round(avgFps),
      averageFrameTimeMs: Number(avgDt.toFixed(1)),
      droppedFramePercent: Number(droppedPct.toFixed(1)),
      severeDrops: severe,
      sampledFrames: this.metrics.sampledFrames + frameCount,
      benchmarkCompleted: true,
      lastAdjustmentReason: reason,
    };

    this.commitStateIfChanged(true);
    this.emitMetrics();

    if (this.shouldRunMonitorLoop() && !document.hidden) {
      this.startMonitorLoop();
    }
  }

  private shouldRunMonitorLoop(): boolean {
    if (typeof window === 'undefined') return false;
    return this.demandingSessions.size > 0 || this.metricsListeners.size > 0;
  }

  private resetWindowCounters(): void {
    this.windowStartAt = 0;
    this.lastFrameAt = 0;
    this.windowFrameCount = 0;
    this.windowTotalDt = 0;
    this.windowDroppedFrames = 0;
    this.windowSevereDrops = 0;
  }

  private startMonitorLoop(): void {
    if (this.monitorRafId !== null || typeof window === 'undefined') return;
    this.resetWindowCounters();
    this.metrics = { ...this.metrics, isMonitoring: true };
    this.emitMetrics();

    const tick = (now: number) => {
      if (document.hidden || !this.shouldRunMonitorLoop()) {
        this.stopMonitorLoop();
        return;
      }

      if (this.windowStartAt === 0) {
        this.windowStartAt = now;
        this.lastFrameAt = now;
        this.monitorRafId = window.requestAnimationFrame(tick);
        return;
      }

      const dt = now - this.lastFrameAt;
      this.lastFrameAt = now;

      // Ignore huge spikes (>300ms) caused by OS interruptions or app backgrounding
      if (dt > 0 && dt < 300) {
        this.windowFrameCount++;
        this.windowTotalDt += dt;
        if (dt > 24.5) this.windowDroppedFrames++;
        if (dt > 50) this.windowSevereDrops++;
      }

      const windowElapsed = now - this.windowStartAt;
      if (windowElapsed >= MONITOR_WINDOW_MS && this.windowFrameCount >= 10) {
        this.evaluateRuntimeWindow(now);
        this.resetWindowCounters();
        this.windowStartAt = now;
        this.lastFrameAt = now;
      } else if (
        this.metricsListeners.size > 0 &&
        now - this.lastMetricsEmitAt >= 600 &&
        this.windowFrameCount >= 6
      ) {
        const instantAvgDt = this.windowTotalDt / this.windowFrameCount;
        this.metrics = {
          ...this.metrics,
          averageFps: Math.min(120, Math.max(1, Math.round(1000 / instantAvgDt))),
          averageFrameTimeMs: Number(instantAvgDt.toFixed(1)),
          droppedFramePercent: Number(
            ((this.windowDroppedFrames / this.windowFrameCount) * 100).toFixed(1)
          ),
          severeDrops: this.windowSevereDrops,
        };
        this.lastMetricsEmitAt = now;
        this.emitMetrics();
      }

      this.monitorRafId = window.requestAnimationFrame(tick);
    };

    this.monitorRafId = window.requestAnimationFrame(tick);
  }

  private stopMonitorLoop(): void {
    if (this.monitorRafId !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(this.monitorRafId);
      this.monitorRafId = null;
    }
    if (this.metrics.isMonitoring) {
      this.metrics = { ...this.metrics, isMonitoring: false };
      this.emitMetrics();
    }
  }

  /**
   * Hysteresis-based runtime tier adaptation:
   * - Downgrades 1 step only after sustained frame degradation across consecutive windows + cooldown.
   * - Upgrades 1 step only after sustained smooth frame recovery across 4 consecutive windows + cooldown.
   * - Never oscillates rapidly and never overrides prefers-reduced-motion.
   */
  private evaluateRuntimeWindow(now: number): void {
    const avgDt = this.windowTotalDt / this.windowFrameCount;
    const avgFps = Math.min(120, Math.max(1, 1000 / avgDt));
    const droppedPct = (this.windowDroppedFrames / this.windowFrameCount) * 100;
    const severe = this.windowSevereDrops;

    this.metrics = {
      ...this.metrics,
      averageFps: Math.round(avgFps),
      averageFrameTimeMs: Number(avgDt.toFixed(1)),
      droppedFramePercent: Number(droppedPct.toFixed(1)),
      severeDrops: severe,
      sampledFrames: this.metrics.sampledFrames + this.windowFrameCount,
    };
    this.lastMetricsEmitAt = now;

    // Only auto-adjust when demanding animations are running, initial benchmark is done,
    // no dev manual override is set, and reduced-motion isn't forcing minimal.
    if (
      this.demandingSessions.size > 0 &&
      this.metrics.benchmarkCompleted &&
      this.manualOverride === null &&
      !this.signals.prefersReducedMotion
    ) {
      const isDegraded = avgFps < 41 || droppedPct > 28 || severe >= 4;
      const isHealthy = avgFps >= 54 && droppedPct < 6 && severe === 0;
      const sinceLastChange = now - this.lastTierChangeAt;

      if (isDegraded) {
        this.consecutiveDegradedWindows++;
        this.consecutiveHealthyWindows = 0;

        if (
          this.consecutiveDegradedWindows >= DOWNGRADE_CONSECUTIVE_WINDOWS &&
          sinceLastChange >= DOWNGRADE_COOLDOWN_MS
        ) {
          const currentRank = tierToRank(this.autoTier);
          if (currentRank > 0) {
            const nextTier = rankToTier(currentRank - 1);
            this.autoTier = nextTier;
            this.lastTierChangeAt = now;
            this.consecutiveDegradedWindows = 0;
            this.metrics = {
              ...this.metrics,
              lastAdjustmentReason: `Sustained drops (${Math.round(avgFps)} FPS, ${Math.round(droppedPct)}% drop) -> ${nextTier.toUpperCase()}`,
            };
            this.commitStateIfChanged();
          }
        }
      } else if (isHealthy) {
        this.consecutiveHealthyWindows++;
        this.consecutiveDegradedWindows = 0;

        if (
          this.consecutiveHealthyWindows >= UPGRADE_CONSECUTIVE_WINDOWS &&
          sinceLastChange >= UPGRADE_COOLDOWN_MS
        ) {
          const currentRank = tierToRank(this.autoTier);
          const capRank = tierToRank(this.signals.hardwareCapTier);
          if (currentRank < capRank) {
            const nextTier = rankToTier(currentRank + 1);
            this.autoTier = nextTier;
            this.lastTierChangeAt = now;
            this.consecutiveHealthyWindows = 0;
            this.metrics = {
              ...this.metrics,
              lastAdjustmentReason: `Sustained recovery (${Math.round(avgFps)} FPS) -> ${nextTier.toUpperCase()}`,
            };
            this.commitStateIfChanged();
          }
        }
      } else {
        // Middle/neutral zone: gently decay streaks without flipping
        this.consecutiveDegradedWindows = Math.max(0, this.consecutiveDegradedWindows - 1);
        this.consecutiveHealthyWindows = 0;
      }
    }

    this.emitMetrics();
  }
}

export const performanceManager = new AdaptivePerformanceManager();
