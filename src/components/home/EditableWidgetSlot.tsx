import React, { useRef, useEffect, useState } from 'react';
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
  isJustAdded?: boolean;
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
const REMOVE_EXIT_MS = 165;

/**
 * Wraps any Beranda widget with:
 * - Scroll-safe long-press detection to enter Edit Mode.
 * - Silky one-shot scale/focus transition into & out of Edit Mode (zero idle wiggle).
 * - Smooth shrink-and-fade removal transition when tapping X, plus pop-in when restored.
 * - Direct drag-to-reorder anywhere on the card in Edit Mode (brief 120ms touch hold or mouse drag).
 */
export const EditableWidgetSlot: React.FC<EditableWidgetSlotProps> = ({
  widgetId,
  widgetTitle,
  widgetSize,
  isEditMode,
  isDraggingSelf,
  isJustAdded = false,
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
  const removeTimerRef = useRef<number | null>(null);
  const startPosRef = useRef<{
    x: number;
    y: number;
    pointerId: number;
    pointerType: string;
  } | null>(null);
  const suppressNextClickRef = useRef<boolean>(false);
  const [isRemoving, setIsRemoving] = useState(false);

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
    return () => {
      clearTimers();
      if (removeTimerRef.current !== null) {
        window.clearTimeout(removeTimerRef.current);
      }
    };
  }, []);

  const triggerDragNow = (pointerId: number, clientX: number, clientY: number) => {
    const el = slotRef.current;
    if (!el || isRemoving) return;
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

  const handleRemoveWithTransition = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (isRemoving) return;
    setIsRemoving(true);
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(10);
      } catch {
        // Ignore unsupported vibrate errors
      }
    }
    removeTimerRef.current = window.setTimeout(() => {
      onRemove(widgetId);
    }, REMOVE_EXIT_MS);
  };

  const handleBodyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isRemoving) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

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
    if (!start || isRemoving) return;

    const dx = Math.abs(e.clientX - start.x);
    const dy = Math.abs(e.clientY - start.y);

    if (!isEditMode) {
      if (dx > MOVE_CANCEL_THRESHOLD_PX || dy > MOVE_CANCEL_THRESHOLD_PX) {
        clearTimers();
      }
      return;
    }

    if (start.pointerType === 'mouse') {
      if (dx > MOUSE_DRAG_START_PX || dy > MOUSE_DRAG_START_PX) {
        triggerDragNow(e.pointerId, e.clientX, e.clientY);
      }
      return;
    }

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
      className={`relative select-none h-full ${isEditMode ? 'z-20' : 'z-10'} ${
        isJustAdded ? 'hw-card-pop-in' : ''
      } ${className}`}
      onPointerDown={handleBodyPointerDown}
      onPointerMove={handleBodyPointerMove}
      onPointerUp={clearTimers}
      onPointerCancel={clearTimers}
      onPointerLeave={() => {
        if (!isEditMode) clearTimers();
      }}
      onContextMenu={handleContextMenu}
    >
      {/* Smooth One-Shot Focus Scale Wrapper (subtly pulls back in Edit Mode, shrinks softly on X) */}
      <div
        onClickCapture={handleClickCapture}
        className={`relative h-full rounded-[22px] transition-[transform,opacity,box-shadow] duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isEditMode && !isDraggingSelf && !isRemoving ? 'cursor-grab active:cursor-grabbing' : ''
        }`}
        style={{
          transform: isRemoving
            ? 'scale(0.86)'
            : isEditMode && !isDraggingSelf
            ? 'scale(0.978)'
            : 'scale(1)',
          opacity: isRemoving ? 0 : 1,
          ...(isDraggingSelf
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
            : {}),
        }}
      >
        <div
          className={`h-full transition-opacity duration-200 ${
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

      {/* Edit Mode Floating Controls: Smooth Pop-In Frosted X (Hapus) + Ganti */}
      {isEditMode && !isDraggingSelf && !isRemoving && (
        <>
          {/* Top-Left Flawless Frosted-Glass Remove (X) Button */}
          <button
            type="button"
            data-widget-action="true"
            onClick={handleRemoveWithTransition}
            aria-label={`Hapus widget ${widgetTitle}`}
            title={`Hapus ${widgetTitle}`}
            className={`hw-control-pop-in absolute -top-2 -left-2 z-30 rounded-full flex items-center justify-center cursor-pointer backdrop-blur-md transition-transform duration-150 hover:scale-105 active:scale-90 ${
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
            className={`hw-control-pop-in absolute -top-2 right-1.5 z-30 rounded-full inline-flex items-center gap-1 font-extrabold tracking-tight cursor-pointer backdrop-blur-md transition-transform duration-150 hover:scale-[1.03] active:scale-95 whitespace-nowrap shrink-0 ${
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
