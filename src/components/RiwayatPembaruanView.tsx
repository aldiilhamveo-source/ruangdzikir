import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck, ChevronDown } from 'lucide-react';
import AppDetailHeader from './AppDetailHeader';
import { APP_CHANGELOG, APP_VERSION } from '../config/appConfig';
import { GlassCard, GlassIconBadge } from './ui/GlassUI';

interface RiwayatPembaruanViewProps {
  onBack: () => void;
  themeColor?: 'blue' | 'pink';
}

export default function RiwayatPembaruanView({ onBack }: RiwayatPembaruanViewProps) {
  const [expandedVersion, setExpandedVersion] = useState<string | null>(
    APP_CHANGELOG[0]?.version || null
  );

  const toggleVersion = (version: string) => {
    setExpandedVersion((prev) => (prev === version ? null : version));
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 12 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="flex flex-col h-full overflow-hidden relative z-40 bg-transparent"
    >
      <AppDetailHeader
        title="Riwayat Pembaruan"
        subtitle={`Ruang Dzikir v${APP_VERSION}`}
        onBack={onBack}
      />

      <div className="flex-1 overflow-y-auto px-5 py-5 scrollbar-none">
        <div className="w-full max-w-md mx-auto flex flex-col gap-4 pb-24">
          {/* Active Version Summary */}
          <GlassCard radius="24px" className="p-4.5 flex items-center gap-3.5 text-left">
            <GlassIconBadge size="md">
              <ShieldCheck className="w-5 h-5" strokeWidth={2} />
            </GlassIconBadge>
            <div className="flex flex-col">
              <div className="flex items-center gap-2">
                <span className="text-[15px] font-extrabold" style={{ color: 'var(--text-primary)' }}>
                  Ruang Dzikir
                </span>
                <span
                  className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border tabular-nums"
                  style={{
                    background: 'var(--primary-soft)',
                    borderColor: 'var(--glass-border-accent)',
                    color: 'var(--text-accent)',
                  }}
                >
                  v{APP_VERSION}
                </span>
              </div>
              <span className="text-[11.5px] font-medium mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                Versi terbaru terpasang
              </span>
            </div>
          </GlassCard>

          {/* Changelog Accordion List */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between px-1">
              <span
                className="text-[11px] font-extrabold uppercase tracking-[0.12em]"
                style={{ color: 'var(--text-secondary)' }}
              >
                Daftar Rilis
              </span>
              <span className="text-[11.5px] font-medium" style={{ color: 'var(--text-muted)' }}>
                {APP_CHANGELOG.length} Versi
              </span>
            </div>

            {APP_CHANGELOG.map((log, index) => {
              const isLatest = index === 0;
              const isExpanded = expandedVersion === log.version;

              return (
                <GlassCard
                  key={log.version}
                  radius="22px"
                  className="text-left overflow-hidden"
                  style={isLatest ? { borderColor: 'var(--glass-border-accent)' } : undefined}
                >
                  <button
                    type="button"
                    onClick={() => toggleVersion(log.version)}
                    className="w-full p-4 flex items-center justify-between gap-3 text-left cursor-pointer select-none active:opacity-85 transition-opacity"
                    aria-expanded={isExpanded}
                  >
                    <div className="flex flex-col gap-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="text-[14.5px] font-extrabold tracking-tight tabular-nums"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          v{log.version}
                        </span>

                        {isLatest && (
                          <span className="text-[9.5px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/25 uppercase tracking-wider">
                            Terbaru
                          </span>
                        )}

                        <span
                          className="text-[10.5px] font-semibold"
                          style={{ color: 'var(--text-accent)' }}
                        >
                          · {log.category}
                        </span>
                      </div>

                      <span className="text-[11.5px] font-medium" style={{ color: 'var(--text-muted)' }}>
                        {log.date}
                      </span>
                    </div>

                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border transition-all duration-200"
                      style={
                        isExpanded
                          ? {
                              background: 'var(--primary-soft)',
                              borderColor: 'var(--glass-border-accent)',
                              color: 'var(--text-accent)',
                            }
                          : {
                              background: 'var(--glass-bg-subtle)',
                              borderColor: 'var(--glass-border)',
                              color: 'var(--text-muted)',
                            }
                      }
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                        strokeWidth={2.2}
                      />
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        className="overflow-hidden"
                      >
                        <div
                          className="px-4 pb-4 pt-3 border-t flex flex-col gap-2.5"
                          style={{ borderColor: 'var(--divider-color)' }}
                        >
                          {log.title && (
                            <h4 className="text-[13px] font-bold leading-snug" style={{ color: 'var(--text-primary)' }}>
                              {log.title}
                            </h4>
                          )}

                          <ul className="flex flex-col gap-1.5">
                            {log.changes.map((item, cIdx) => (
                              <li
                                key={cIdx}
                                className="text-[12px] flex items-start gap-2 leading-relaxed"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                <span className="font-bold shrink-0" style={{ color: 'var(--text-accent)' }}>
                                  •
                                </span>
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </GlassCard>
              );
            })}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
