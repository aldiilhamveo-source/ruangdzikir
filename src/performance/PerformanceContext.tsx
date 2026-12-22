import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { performanceManager } from './performanceManager';
import {
  PerformanceConfig,
  PerformanceState,
  PerformanceTier,
  RuntimeMetrics,
} from './types';

interface PerformanceContextValue extends PerformanceState {
  setManualOverride: (tier: PerformanceTier | null) => void;
}

const PerformanceContext = createContext<PerformanceContextValue | null>(null);

export const PerformanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PerformanceState>(() => performanceManager.getState());

  useEffect(() => {
    performanceManager.init();
    setState(performanceManager.getState());
    return performanceManager.subscribeState((next) => {
      setState(next);
    });
  }, []);

  const setManualOverride = useCallback((tier: PerformanceTier | null) => {
    performanceManager.setManualOverride(tier);
  }, []);

  const value = useMemo<PerformanceContextValue>(
    () => ({
      ...state,
      setManualOverride,
    }),
    [state, setManualOverride]
  );

  return <PerformanceContext.Provider value={value}>{children}</PerformanceContext.Provider>;
};

/**
 * Full adaptive performance state (re-renders ONLY when discrete tier or reduced-motion changes,
 * never on per-frame FPS telemetry ticks).
 */
export function usePerformance(): PerformanceContextValue {
  const ctx = useContext(PerformanceContext);
  if (ctx) return ctx;
  // Safe fallback if ever invoked outside provider (e.g. unit tests or isolated render)
  return {
    ...performanceManager.getState(),
    setManualOverride: (tier: PerformanceTier | null) => performanceManager.setManualOverride(tier),
  };
}

/**
 * Lightweight hook returning centralized visual effect flags for the current tier.
 */
export function usePerformanceConfig(): PerformanceConfig {
  return usePerformance().config;
}

/**
 * Registers a demanding animation session (e.g. Ruang Hati, Breathing, Shape Transition, Tasbih)
 * so the Performance Manager runs lightweight real-time frame monitoring only when needed.
 */
export function useDemandingMonitor(active: boolean, sessionTag: string): void {
  useEffect(() => {
    if (!active) return;
    performanceManager.beginDemandingSession(sessionTag);
    return () => {
      performanceManager.endDemandingSession(sessionTag);
    };
  }, [active, sessionTag]);
}

/**
 * Dev-only live FPS & frame drop telemetry hook. Only consumed by PerformanceDebugPanel
 * so production app components never re-render from telemetry updates.
 */
export function usePerformanceMetrics(): RuntimeMetrics {
  const [metrics, setMetrics] = useState<RuntimeMetrics>(() => performanceManager.getMetrics());

  useEffect(() => {
    setMetrics(performanceManager.getMetrics());
    return performanceManager.subscribeMetrics((next) => {
      setMetrics(next);
    });
  }, []);

  return metrics;
}
