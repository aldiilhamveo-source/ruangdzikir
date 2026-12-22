import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  RotateCcw,
  X,
  Check,
  Clock,
  Sparkles,
  CalendarDays,
  ListChecks,
  Sun,
  LayoutGrid,
  Compass,
  MoonStar,
  PenLine,
  BookOpen,
  HandHeart,
  BookMarked,
  Droplets,
  ScrollText,
  Sunrise,
  ArrowLeftRight,
  Plus,
  Coins,
  MessageCircle,
  GraduationCap,
  ShieldCheck,
  Globe,
  Heart,
  ArchiveRestore,
} from 'lucide-react';
import {
  DEFAULT_WIDGET_ID_SET,
  HOME_WIDGET_CATALOG,
  HomeWidgetId,
  HomeWidgetLayout,
  HomeWidgetMeta,
  SavedRemovedWidget,
  getActiveWidgetIds,
  getWidgetMeta,
  isDefaultWidgetLayout,
} from './homeWidgetConfig';
import { GlassIconBadge } from '../ui/GlassUI';
import { RubElHizbIcon, TasbihBeadsIcon } from '../ui/IslamicAtmosphereArtwork';

function renderWidgetIcon(iconKey: HomeWidgetMeta['iconKey']) {
  switch (iconKey) {
    case 'clock':
      return <Clock className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'sparkles':
      return <Sparkles className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'calendar':
      return <CalendarDays className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'check':
      return <ListChecks className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'sun':
      return <Sun className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'grid':
      return <LayoutGrid className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'compass':
      return <Compass className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'moon':
      return <MoonStar className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'pen':
      return <PenLine className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'book-open':
      return <BookOpen className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'heart':
      return <Heart className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'book-marked':
      return <BookMarked className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'tasbih':
      return <TasbihBeadsIcon className="w-[18px] h-[18px]" />;
    case 'hands':
      return <HandHeart className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'droplets':
      return <Droplets className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'scroll':
      return <ScrollText className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'sunrise':
      return <Sunrise className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'coins':
      return <Coins className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'message':
      return <MessageCircle className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'graduation':
      return <GraduationCap className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'shield':
      return <ShieldCheck className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'globe':
      return <Globe className="w-[18px] h-[18px]" strokeWidth={1.9} />;
    case 'rub-el-hizb':
      return <RubElHizbIcon className="w-[18px] h-[18px]" />;
    default:
      return <LayoutGrid className="w-[18px] h-[18px]" strokeWidth={1.9} />;
  }
}

interface HomeEditFloatingHeaderProps {
  isOpen: boolean;
  isDarkMode: boolean;
  layout: HomeWidgetLayout;
  justReset: boolean;
  onResetDefault: () => void;
  onDone: () => void;
}

/**
 * Floating top header card displayed during Custom Widget Edit Mode:
 * "Atur seperti semula?" + "OK" button.
 */
export const HomeEditFloatingHeader: React.FC<HomeEditFloatingHeaderProps> = ({
  isOpen,
  isDarkMode,
  layout,
  justReset,
  onResetDefault,
  onDone,
}) => {
  const alreadyDefault = isDefaultWidgetLayout(layout);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="home-edit-floating-header"
          initial={{ opacity: 0, y: -26, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -22, scale: 0.96 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-x-4 z-[65] flex justify-center pointer-events-none"
          style={{ top: 'calc(env(safe-area-inset-top, 0px) + 10px)' }}
        >
          <div
            className="pointer-events-auto w-full max-w-[440px] rounded-full px-2.5 py-2 flex items-center justify-between gap-2 backdrop-blur-sm"
            style={{
              background: isDarkMode ? 'rgba(13, 22, 46, 0.93)' : 'rgba(255, 255, 255, 0.94)',
              border: isDarkMode
                ? '1px solid rgba(255, 255, 255, 0.14)'
                : '1px solid var(--glass-border-accent)',
              boxShadow: isDarkMode
                ? '0 14px 36px rgba(0, 0, 0, 0.48)'
                : '0 14px 34px rgba(15, 23, 42, 0.12)',
            }}
          >
            {/* Left Action: "Atur seperti semula?" */}
            <button
              type="button"
              onClick={onResetDefault}
              disabled={alreadyDefault && !justReset}
              className="h-9 px-3.5 rounded-full inline-flex items-center gap-2 text-[12px] font-bold tracking-tight transition-all active:scale-95 cursor-pointer disabled:opacity-60 disabled:cursor-default min-w-0"
              style={{
                background: isDarkMode ? 'rgba(255, 255, 255, 0.08)' : 'var(--primary-soft)',
                color: justReset ? '#10B981' : 'var(--text-primary)',
              }}
            >
              {justReset ? (
                <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.6} />
              ) : (
                <RotateCcw className="w-3.5 h-3.5 shrink-0" strokeWidth={2.3} />
              )}
              <span className="truncate">
                {justReset ? 'Sudah seperti semula' : 'Atur seperti semula?'}
              </span>
            </button>

            {/* Right Action: "OK" */}
            <button
              type="button"
              onClick={onDone}
              className="h-9 px-5 rounded-full bg-gradient-blue-active text-white text-[12.5px] font-extrabold tracking-wide shadow-glow-blue transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
            >
              OK
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface HomeWidgetPickerModalProps {
  mode: 'replace' | 'add' | null;
  targetWidgetId: HomeWidgetId | null;
  layout: HomeWidgetLayout;
  savedRemovedWidgets: SavedRemovedWidget[];
  isDarkMode: boolean;
  onSelect: (chosenWidgetId: HomeWidgetId) => void;
  onClose: () => void;
}

/**
 * Clean bottom-sheet widget selector modal opened when tapping "Ganti" or "+ Tambah Widget Lainnya".
 * Clearly separates "Widget Tersimpan" (removed/hidden widgets ready to restore) from bonus widgets.
 */
export const HomeWidgetPickerModal: React.FC<HomeWidgetPickerModalProps> = ({
  mode,
  targetWidgetId,
  layout,
  savedRemovedWidgets,
  isDarkMode,
  onSelect,
  onClose,
}) => {
  const isOpen = mode !== null;
  const activeIds = getActiveWidgetIds(layout);
  const activeSet = new Set<HomeWidgetId>(activeIds);
  const targetMeta = targetWidgetId ? getWidgetMeta(targetWidgetId) : null;

  const sortByMatchingSize = (list: HomeWidgetMeta[]) => {
    if (!targetMeta) return list;
    return [...list].sort((a, b) => {
      const aMatch = a.size === targetMeta.size ? 0 : 1;
      const bMatch = b.size === targetMeta.size ? 0 : 1;
      return aMatch - bMatch;
    });
  };

  // Build "Widget Tersimpan": explicitly removed widgets (most-recently removed first)
  // plus any default Beranda widgets that are currently not active.
  const savedOrderIds: HomeWidgetId[] = [];
  const savedSeen = new Set<HomeWidgetId>();

  for (const rec of savedRemovedWidgets) {
    if (!activeSet.has(rec.id) && !savedSeen.has(rec.id)) {
      savedSeen.add(rec.id);
      savedOrderIds.push(rec.id);
    }
  }
  for (const widget of HOME_WIDGET_CATALOG) {
    if (
      DEFAULT_WIDGET_ID_SET.has(widget.id) &&
      !activeSet.has(widget.id) &&
      !savedSeen.has(widget.id)
    ) {
      savedSeen.add(widget.id);
      savedOrderIds.push(widget.id);
    }
  }

  const savedWidgets = savedOrderIds.map((id) => getWidgetMeta(id));

  // Bonus/additional widgets not active and not already listed under Widget Tersimpan
  const extraWidgets = sortByMatchingSize(
    HOME_WIDGET_CATALOG.filter((w) => !activeSet.has(w.id) && !savedSeen.has(w.id))
  );

  const swappableWidgets =
    mode === 'replace' && targetWidgetId
      ? sortByMatchingSize(
          HOME_WIDGET_CATALOG.filter((w) => activeSet.has(w.id) && w.id !== targetWidgetId)
        )
      : [];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="home-widget-picker-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4"
          style={{
            background: isDarkMode ? 'rgba(4, 8, 20, 0.72)' : 'rgba(15, 23, 42, 0.42)',
            backdropFilter: 'blur(6px)',
            WebkitBackdropFilter: 'blur(6px)',
          }}
        >
          <motion.div
            key="home-widget-picker-sheet"
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 36, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[82dvh] flex flex-col rounded-t-[28px] sm:rounded-[28px] overflow-hidden"
            style={{
              background: isDarkMode ? '#0D1733' : '#F8FAFF',
              border: isDarkMode
                ? '1px solid rgba(255, 255, 255, 0.12)'
                : '1px solid rgba(255, 255, 255, 0.9)',
              boxShadow: '0 -12px 40px rgba(0, 0, 0, 0.24)',
              paddingBottom: 'env(safe-area-inset-bottom, 0px)',
            }}
          >
            {/* Mobile Grab Handle */}
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
              <div
                className="w-10 h-1 rounded-full"
                style={{
                  background: isDarkMode ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.16)',
                }}
              />
            </div>

            {/* Sheet Header */}
            <div
              className="px-5 pt-3 pb-3.5 flex items-start justify-between gap-3 border-b"
              style={{ borderColor: 'var(--divider-color)' }}
            >
              <div className="flex flex-col text-left min-w-0">
                <h3
                  className="text-[16px] font-extrabold tracking-tight"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {mode === 'replace' ? 'Ganti Widget' : 'Tambah Widget'}
                </h3>
                <p
                  className="text-[12px] font-medium mt-0.5 truncate"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {mode === 'replace' && targetMeta
                    ? `Mau ganti "${targetMeta.title}" dengan apa?`
                    : 'Pilih widget yang ingin ditampilkan di Beranda'}
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup pilihan widget"
                className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-90"
                style={{
                  background: isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.06)',
                  color: 'var(--text-secondary)',
                }}
              >
                <X className="w-4 h-4" strokeWidth={2.4} />
              </button>
            </div>

            {/* Scrollable Options */}
            <div className="flex-1 overflow-y-auto scrollbar-none p-4 flex flex-col gap-5">
              {/* Section 1: Widget Tersimpan (Removed / Hidden Default Widgets) */}
              {savedWidgets.length > 0 && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between px-1">
                    <span
                      className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-left"
                      style={{ color: 'var(--text-accent)' }}
                    >
                      <ArchiveRestore className="w-3.5 h-3.5" strokeWidth={2.3} />
                      <span>Widget Tersimpan</span>
                    </span>
                    <span
                      className="text-[10.5px] font-bold"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {savedWidgets.length} tersimpan
                    </span>
                  </div>

                  <div className="flex flex-col gap-2">
                    {savedWidgets.map((widget) => (
                      <button
                        key={widget.id}
                        type="button"
                        onClick={() => onSelect(widget.id)}
                        className="w-full p-3.5 rounded-[20px] glass-card flex items-center justify-between gap-3 text-left cursor-pointer transition-transform active:scale-[0.985]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <GlassIconBadge size="sm" accent>
                            {renderWidgetIcon(widget.iconKey)}
                          </GlassIconBadge>
                          <div className="flex flex-col min-w-0">
                            <span
                              className="text-[13px] font-bold truncate"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {widget.title}
                            </span>
                            <span
                              className="text-[11px] font-medium truncate mt-0.5"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {widget.description}
                            </span>
                          </div>
                        </div>

                        <span
                          className="h-7.5 px-3 rounded-full inline-flex items-center gap-1 text-[11px] font-extrabold shrink-0"
                          style={{
                            background: 'var(--primary-soft)',
                            color: 'var(--text-accent)',
                          }}
                        >
                          <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
                          <span>{mode === 'replace' ? 'Pilih' : 'Pasang'}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Section 2: Widget Tambahan Lainnya (Bonus Widgets) */}
              {extraWidgets.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span
                    className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] px-1 text-left"
                    style={{ color: savedWidgets.length > 0 ? 'var(--text-secondary)' : 'var(--text-accent)' }}
                  >
                    Widget Tambahan Lainnya
                  </span>

                  <div className="flex flex-col gap-2">
                    {extraWidgets.map((widget) => (
                      <button
                        key={widget.id}
                        type="button"
                        onClick={() => onSelect(widget.id)}
                        className="w-full p-3.5 rounded-[20px] glass-card flex items-center justify-between gap-3 text-left cursor-pointer transition-transform active:scale-[0.985]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <GlassIconBadge size="sm" accent>
                            {renderWidgetIcon(widget.iconKey)}
                          </GlassIconBadge>
                          <div className="flex flex-col min-w-0">
                            <span
                              className="text-[13px] font-bold truncate"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {widget.title}
                            </span>
                            <span
                              className="text-[11px] font-medium truncate mt-0.5"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {widget.description}
                            </span>
                          </div>
                        </div>

                        <span
                          className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                          style={{
                            background: 'var(--primary-soft)',
                            color: 'var(--text-accent)',
                          }}
                        >
                          <Plus className="w-4 h-4" strokeWidth={2.4} />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Section 3: Swap with currently active widgets (only in replace mode) */}
              {swappableWidgets.length > 0 && (
                <div className="flex flex-col gap-2">
                  <span
                    className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] px-1 text-left"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Tukar Posisi dengan Widget Aktif
                  </span>

                  <div className="flex flex-col gap-2">
                    {swappableWidgets.map((widget) => (
                      <button
                        key={widget.id}
                        type="button"
                        onClick={() => onSelect(widget.id)}
                        className="w-full p-3.5 rounded-[20px] glass-card flex items-center justify-between gap-3 text-left cursor-pointer transition-transform active:scale-[0.985]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <GlassIconBadge size="sm">
                            {renderWidgetIcon(widget.iconKey)}
                          </GlassIconBadge>
                          <div className="flex flex-col min-w-0">
                            <span
                              className="text-[13px] font-bold truncate"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {widget.title}
                            </span>
                            <span
                              className="text-[11px] font-medium truncate mt-0.5"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {widget.description}
                            </span>
                          </div>
                        </div>

                        <span
                          className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                          style={{
                            background: isDarkMode
                              ? 'rgba(255,255,255,0.07)'
                              : 'rgba(15,23,42,0.05)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" strokeWidth={2.2} />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {savedWidgets.length === 0 && extraWidgets.length === 0 && swappableWidgets.length === 0 && (
                <div className="py-8 text-center">
                  <p className="text-[13px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                    Semua widget sudah ditampilkan di Beranda.
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
