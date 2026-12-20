import React, { useRef, useEffect } from 'react';
import { X, RefreshCw } from 'lucide-react';
import { HomeWidgetId, WidgetSize } from './homeWidgetConfig';

export interface StartWidgetDragPayload {
  widgetId: HomeWidgetId;
  pointerId: number;
  clientX: number;
  clientY: number;
  rect: DOMRect;
}

interface EditableWidgetSlotProps {
  widgetId: HomeWidgetId;
  widgetTitle: string;
  widgetSize: WidgetSize;
  isEditMode: boolean;
  isDraggingSelf: boolean;
  isDarkMode: boolean;
  onEnterEditMode: () => void;
  onRemove: (id: HomeWidgetId) => void;
  onRequestReplace: (id: HomeWidgetId) => void;
  onStartDrag: (payload: StartWidgetDragPayload) => void;
  className?: string;
  children: React.ReactNode;
}

const ENTER_EDIT_LONG_PRESS_MS = 480;
const EDIT_BODY_DRAG_HOLD_MS = 120;
const MOVE_CANCEL_THRESHOLD_PX = 10;
const MOUSE_DRAG_START_PX = 5;

/**
 * Wraps any Beranda widget with:
 * - Scroll-safe long-press detection to enter Edit Mode.
 * - Calm static highlight in Edit Mode (no wiggle animation).
 * - Refined frosted-glass X (Hapus) and Ganti buttons with matching geometry.
 * - Direct drag-to-reorder anywhere on the card in Edit Mode (brief 120ms touch hold or mouse drag).
 */
export const EditableWidgetSlot: React.FC<EditableWidgetSlotProps> = ({
  widgetId,
  widgetTitle,
  widgetSize,
  isEditMode,
  isDraggingSelf,
  isDarkMode,
  onEnterEditMode,
  onRemove,
  onRequestReplace,
  onStartDrag,
  className = '',
  children,
}) => {
  const slotRef = useRef<HTMLDivElement | null>(null);
  const enterEditTimerRef = useRef<number | null>(null);
  const bodyDragTimerRef = useRef<number | null>(null);
  const startPosRef = useRef<{
    x: number;
    y: number;
    pointerId: number;
    pointerType: string;
  } | null>(null);
  const suppressNextClickRef = useRef<boolean>(false);

  const isTile = widgetSize === 'tile';

  const clearTimers = () => {
    if (enterEditTimerRef.current !== null) {
      window.clearTimeout(enterEditTimerRef.current);
      enterEditTimerRef.current = null;
    }
    if (bodyDragTimerRef.current !== null) {
      window.clearTimeout(bodyDragTimerRef.current);
      bodyDragTimerRef.current = null;
    }
    startPosRef.current = null;
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const triggerDragNow = (pointerId: number, clientX: number, clientY: number) => {
    const el = slotRef.current;
    if (!el) return;
    clearTimers();
    suppressNextClickRef.current = true;
    onStartDrag({
      widgetId,
      pointerId,
      clientX,
      clientY,
      rect: el.getBoundingClientRect(),
    });
    window.setTimeout(() => {
      suppressNextClickRef.current = false;
    }, 350);
  };

  const handleBodyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    // Ignore clicks originating from the floating edit action buttons
    const target = e.target as HTMLElement | null;
    if (target?.closest('[data-widget-action="true"]')) return;

    clearTimers();
    startPosRef.current = {
      x: e.clientX,
      y: e.clientY,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
    };

    if (!isEditMode) {
      // Long-press to enter Edit Mode (scroll-safe)
      enterEditTimerRef.current = window.setTimeout(() => {
        enterEditTimerRef.current = null;
        suppressNextClickRef.current = true;
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          try {
            navigator.vibrate(16);
          } catch {
            // Ignore unsupported vibrate errors
          }
        }
        onEnterEditMode();
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 420);
      }, ENTER_EDIT_LONG_PRESS_MS);
      return;
    }

    // In Edit Mode on touch: brief 120ms hold anywhere on card picks it up to drag;
    // quick vertical swipe before 120ms scrolls the page naturally.
    if (e.pointerType !== 'mouse') {
      const capturedPointerId = e.pointerId;
      const startX = e.clientX;
      const startY = e.clientY;
      bodyDragTimerRef.current = window.setTimeout(() => {
        bodyDragTimerRef.current = null;
        triggerDragNow(capturedPointerId, startX, startY);
      }, EDIT_BODY_DRAG_HOLD_MS);
    }
  };

  const handleBodyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = startPosRef.current;
    if (!start) return;

    const dx = Math.abs(e.clientX - start.x);
    const dy = Math.abs(e.clientY - start.y);

    if (!isEditMode) {
      if (dx > MOVE_CANCEL_THRESHOLD_PX || dy > MOVE_CANCEL_THRESHOLD_PX) {
        clearTimers();
      }
      return;
    }

    // In Edit Mode with mouse: moving > 5px starts drag immediately
    if (start.pointerType === 'mouse') {
      if (dx > MOUSE_DRAG_START_PX || dy > MOUSE_DRAG_START_PX) {
        triggerDragNow(e.pointerId, e.clientX, e.clientY);
      }
      return;
    }

    // In Edit Mode with touch: moving before the 120ms hold cancels drag so user can scroll smoothly
    if (bodyDragTimerRef.current !== null && (dx > MOVE_CANCEL_THRESHOLD_PX || dy > MOVE_CANCEL_THRESHOLD_PX)) {
      clearTimers();
    }
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (suppressNextClickRef.current || isEditMode) {
      e.preventDefault();
      e.stopPropagation();
    }
  };

  const handleContextMenu = (e: React.MouseEvent<HTMLDivElement>) => {
    if (enterEditTimerRef.current !== null || bodyDragTimerRef.current !== null || isEditMode) {
      e.preventDefault();
    }
  };

  return (
    <div
      ref={slotRef}
      data-widget-id={widgetId}
      className={`relative select-none h-full ${isEditMode ? 'z-20' : 'z-10'} ${className}`}
      onPointerDown={handleBodyPointerDown}
      onPointerMove={handleBodyPointerMove}
      onPointerUp={clearTimers}
      onPointerCancel={clearTimers}
      onPointerLeave={() => {
        if (!isEditMode) clearTimers();
      }}
      onContextMenu={handleContextMenu}
    >
      {/* Widget Content Container (calm static highlight in Edit Mode, no wiggle animation) */}
      <div
        onClickCapture={handleClickCapture}
        className={`relative h-full rounded-[22px] transition-opacity duration-150 ${
          isEditMode && !isDraggingSelf ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
        style={
          isDraggingSelf
            ? {
                background: isDarkMode ? 'rgba(99, 130, 255, 0.08)' : 'var(--primary-soft)',
                border: isDarkMode
                  ? '1.5px dashed rgba(147, 197, 253, 0.45)'
                  : '1.5px dashed var(--text-accent)',
              }
            : isEditMode
            ? {
                boxShadow: isDarkMode
                  ? '0 0 0 1.5px rgba(255, 255, 255, 0.22)'
                  : '0 0 0 1.5px var(--primary-glow)',
              }
            : undefined
        }
      >
        <div
          className={`h-full ${
            isDraggingSelf
              ? 'pointer-events-none opacity-20'
              : isEditMode
              ? 'pointer-events-none opacity-[0.95]'
              : ''
          }`}
        >
          {children}
        </div>
      </div>

      {/* Edit Mode Floating Controls: Flawless Frosted X (Hapus) + Ganti */}
      {isEditMode && !isDraggingSelf && (
        <>
          {/* Top-Left Flawless Frosted-Glass Remove (X) Button */}
          <button
            type="button"
            data-widget-action="true"
            onClick={(e) => {
              e.stopPropagation();
              onRemove(widgetId);
            }}
            aria-label={`Hapus widget ${widgetTitle}`}
            title={`Hapus ${widgetTitle}`}
            className={`absolute -top-2 -left-2 z-30 rounded-full flex items-center justify-center cursor-pointer backdrop-blur-md transition-all duration-150 hover:scale-105 active:scale-90 ${
              isTile ? 'w-7 h-7' : 'w-7.5 h-7.5'
            }`}
            style={{
              background: isDarkMode
                ? 'rgba(22, 32, 58, 0.92)'
                : 'rgba(255, 255, 255, 0.94)',
              color: isDarkMode ? '#FB7185' : '#E11D48',
              border: isDarkMode
                ? '1px solid rgba(251, 113, 133, 0.28)'
                : '1px solid rgba(225, 29, 72, 0.16)',
              boxShadow: isDarkMode
                ? '0 5px 14px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.10)'
                : '0 5px 14px rgba(15, 23, 42, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
            }}
          >
            <X className={isTile ? 'w-3.5 h-3.5' : 'w-[15px] h-[15px]'} strokeWidth={2.35} />
          </button>

          {/* Top-Right Frosted-Glass Replace ("Ganti") Pill Button */}
          <button
            type="button"
            data-widget-action="true"
            onClick={(e) => {
              e.stopPropagation();
              onRequestReplace(widgetId);
            }}
            aria-label={`Ganti widget ${widgetTitle}`}
            className={`absolute -top-2 right-1.5 z-30 rounded-full inline-flex items-center gap-1 font-extrabold tracking-tight cursor-pointer backdrop-blur-md transition-all duration-150 hover:scale-[1.03] active:scale-95 whitespace-nowrap shrink-0 ${
              isTile ? 'h-7 px-2.5 text-[10.5px]' : 'h-7.5 px-3 text-[11px]'
            }`}
            style={{
              background: isDarkMode
                ? 'rgba(22, 32, 58, 0.92)'
                : 'rgba(255, 255, 255, 0.94)',
              color: 'var(--text-accent)',
              border: isDarkMode
                ? '1px solid rgba(255, 255, 255, 0.16)'
                : '1px solid var(--glass-border-accent)',
              boxShadow: isDarkMode
                ? '0 5px 14px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.10)'
                : '0 5px 14px rgba(15, 23, 42, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.95)',
            }}
          >
            <RefreshCw className="w-3 h-3" strokeWidth={2.4} />
            <span>Ganti</span>
          </button>
        </>
      )}
    </div>
  );
};
