import React, { useState } from 'react';
import { usePerformance, usePerformanceMetrics } from './PerformanceContext';
import { PerformanceTier } from './types';

const TIER_COLORS: Record<PerformanceTier, { bg: string; text: string; dot: string }> = {
  high: { bg: 'rgba(16, 185, 129, 0.18)', text: '#34d399', dot: '#10b981' },
  medium: { bg: 'rgba(59, 130, 246, 0.18)', text: '#60a5fa', dot: '#3b82f6' },
  low: { bg: 'rgba(245, 158, 11, 0.18)', text: '#fbbf24', dot: '#f59e0b' },
  minimal: { bg: 'rgba(239, 68, 68, 0.18)', text: '#f87171', dot: '#ef4444' },
};

const OVERRIDE_OPTIONS: ReadonlyArray<{ label: string; value: PerformanceTier | null }> = [
  { label: 'Auto', value: null },
  { label: 'HIGH', value: 'high' },
  { label: 'MED', value: 'medium' },
  { label: 'LOW', value: 'low' },
  { label: 'MIN', value: 'minimal' },
];

/**
 * Development-only Adaptive Performance Diagnostic Overlay.
 * Strictly guarded by import.meta.env.DEV so it NEVER renders in production builds.
 */
export const PerformanceDebugPanel: React.FC = () => {
  if (!import.meta.env.DEV) {
    return null;
  }

  return <PerformanceDebugPanelInner />;
};

const PerformanceDebugPanelInner: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { tier, autoTier, manualOverride, config, signals, setManualOverride } = usePerformance();
  const metrics = usePerformanceMetrics();

  const badge = TIER_COLORS[tier];

  return (
    <div
      className="fixed left-3 z-[200] font-mono text-[11px] select-none pointer-events-auto"
      style={{
        top: 'max(10px, env(safe-area-inset-top, 10px))',
      }}
    >
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          title="Open Adaptive Performance Debug Panel (Dev Only)"
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full cursor-pointer shadow-lg border border-white/15"
          style={{
            background: 'rgba(15, 23, 42, 0.86)',
            color: '#f8fafc',
          }}
        >
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ background: badge.dot }}
          />
          <span className="font-bold uppercase tracking-wider">{tier}</span>
          <span className="opacity-75 tabular-nums">{metrics.averageFps}fps</span>
        </button>
      ) : (
        <div
          className="w-[292px] max-w-[calc(100vw-24px)] rounded-2xl p-3 shadow-2xl border border-white/15 text-slate-100"
          style={{
            background: 'rgba(11, 16, 28, 0.94)',
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full" style={{ background: badge.dot }} />
              <span className="font-bold text-[11px] tracking-wide text-white">
                PERF ENGINE (DEV)
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span
                className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase"
                style={{ background: badge.bg, color: badge.text }}
              >
                {tier}
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                aria-label="Close Performance Debug Panel"
              >
                ×
              </button>
            </div>
          </div>

          {/* Tier Simulator Override */}
          <div className="mb-2.5">
            <div className="text-[9.5px] uppercase tracking-wider text-slate-400 mb-1">
              Tier Override (Auto: {autoTier.toUpperCase()} / Cap: {signals.hardwareCapTier.toUpperCase()})
            </div>
            <div className="grid grid-cols-5 gap-1">
              {OVERRIDE_OPTIONS.map((opt) => {
                const active = manualOverride === opt.value;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => setManualOverride(opt.value)}
                    className={`py-1 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                      active
                        ? 'bg-sky-500 text-white'
                        : 'bg-white/8 text-slate-300 hover:bg-white/15'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Frame Telemetry */}
          <div className="grid grid-cols-3 gap-1.5 mb-2.5">
            <div className="rounded-lg bg-white/5 px-2 py-1.5">
              <div className="text-[9px] text-slate-400">AVG FPS</div>
              <div className="text-[13px] font-bold tabular-nums text-white">
                {metrics.averageFps}
              </div>
            </div>
            <div className="rounded-lg bg-white/5 px-2 py-1.5">
              <div className="text-[9px] text-slate-400">FRAME MS</div>
              <div className="text-[13px] font-bold tabular-nums text-white">
                {metrics.averageFrameTimeMs}
              </div>
            </div>
            <div className="rounded-lg bg-white/5 px-2 py-1.5">
              <div className="text-[9px] text-slate-400">DROPPED</div>
              <div
                className={`text-[13px] font-bold tabular-nums ${
                  metrics.droppedFramePercent > 20 ? 'text-amber-400' : 'text-emerald-400'
                }`}
              >
                {metrics.droppedFramePercent}%
              </div>
            </div>
          </div>

          {/* Local Device Signals */}
          <div className="space-y-1 text-[10px] border-t border-white/10 pt-2 mb-2">
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Memory / Cores</span>
              <span className="text-slate-100 tabular-nums">
                {signals.deviceMemoryGB !== null ? `${signals.deviceMemoryGB} GB` : 'N/A'} ·{' '}
                {signals.hardwareConcurrency !== null ? `${signals.hardwareConcurrency} cores` : 'N/A'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">WebGL / DPR</span>
              <span className="text-slate-100">
                {signals.webgl2 ? 'WebGL2' : signals.webgl ? 'WebGL1' : 'None'} · {signals.devicePixelRatio.toFixed(1)}x
              </span>
            </div>
            {signals.gpuRenderer && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-400 shrink-0">GPU</span>
                <span className="text-slate-200 truncate text-right" title={signals.gpuRenderer}>
                  {signals.gpuRenderer}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <span className="text-slate-400">Reduced Motion / SaveData</span>
              <span className="text-slate-100">
                {signals.prefersReducedMotion ? 'ON' : 'OFF'} / {signals.saveData ? 'ON' : 'OFF'}
              </span>
            </div>
          </div>

          {/* Active Visual Effects Summary */}
          <div className="space-y-1 text-[10px] border-t border-white/10 pt-2">
            <div className="text-[9.5px] uppercase tracking-wider text-slate-400 mb-0.5">
              Active Visual Effects
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Blur / Glass</span>
              <span className="text-slate-100">
                {config.blurMode} ({config.backdropBlurMdPx}px)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Aurora Layers</span>
              <span className="text-slate-100">
                {config.auroraCloudCount} ({config.enableAuroraMotion ? 'animated' : 'static'})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Shape Transition</span>
              <span className="text-slate-100">{config.shapeTransitionMode}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Breathe Sky</span>
              <span className="text-slate-100">
                {config.breathingStarCount} stars · {config.breathingSkyCloudCount} clouds
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Stagger / Decorative</span>
              <span className="text-slate-100">
                {config.enableStaggeredEntrances ? 'ON' : 'OFF'} / {config.enableDecorativeAnimations ? 'ON' : 'OFF'}
              </span>
            </div>
            <div className="text-[9.5px] text-slate-400 pt-1 truncate" title={metrics.lastAdjustmentReason}>
              Note: {metrics.lastAdjustmentReason}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PerformanceDebugPanel;
