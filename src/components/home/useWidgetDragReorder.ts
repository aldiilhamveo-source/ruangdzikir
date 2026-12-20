import { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { HomeWidgetId, HomeWidgetLayout } from './homeWidgetConfig';
import { StartWidgetDragPayload } from './EditableWidgetSlot';

export interface ActiveDragState {
  widgetId: HomeWidgetId;
  width: number;
  height: number;
  initialLeft: number;
  initialTop: number;
}

const SWAP_COOLDOWN_MS = 140;
const SAME_TARGET_HYSTERESIS_PX = 24;
const EDGE_SCROLL_ZONE_PX = 84;
const MAX_SCROLL_SPEED_PX = 12;
const FLIP_DURATION_MS = 260;

/**
 * Lightweight pointer-driven drag-to-reorder controller with silky-smooth FLIP glide animations.
 * - Moves the floating drag overlay directly via DOM `transform: translate3d(...)` (0 React re-renders per pixel).
 * - Uses native CSS FLIP transitions only on widgets whose position actually shifts, so cards glide
 *   smoothly into place on iOS, Android, and desktop with zero idle overhead.
 * - Automatically scrolls the nearest scrollable parent container near the top/bottom viewport edges.
 */
export function useWidgetDragReorder(
  isEditMode: boolean,
  layout: HomeWidgetLayout,
  onMoveToTarget: (sourceId: HomeWidgetId, targetId: HomeWidgetId) => void
) {
  const [activeDrag, setActiveDrag] = useState<ActiveDragState | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const prevRectsRef = useRef<Map<string, { left: number; top: number }> | null>(null);

  const dragRuntimeRef = useRef<{
    widgetId: HomeWidgetId;
    pointerId: number;
    offsetX: number;
    offsetY: number;
    lastClientX: number;
    lastClientY: number;
    lastSwapTargetId: HomeWidgetId | null;
    lastSwapX: number;
    lastSwapY: number;
    lastSwapTime: number;
    scrollRafId: number | null;
    scrollContainer: HTMLElement | null;
  } | null>(null);

  const onMoveRef = useRef(onMoveToTarget);
  onMoveRef.current = onMoveToTarget;

  /**
   * Captures current viewport rects of all widget slots right before a layout mutation
   * so `useLayoutEffect` can smoothly FLIP-animate every card that shifts position.
   */
  const captureLayoutPositions = useCallback(() => {
    const rects = new Map<string, { left: number; top: number }>();
    const slots = document.querySelectorAll<HTMLElement>('[data-widget-id]');
    slots.forEach((slot) => {
      const id = slot.getAttribute('data-widget-id');
      if (!id) return;
      const r = slot.getBoundingClientRect();
      rects.set(id, { left: r.left, top: r.top });
    });
    prevRectsRef.current = rects;
  }, []);

  const layoutKey = `${layout.left.join(',')}|${layout.right.join(',')}|${layout.bottom.join(',')}`;

  // FLIP glide animation strictly when widget layout order actually changes
  useLayoutEffect(() => {
    const prevRects = prevRectsRef.current;
    if (!prevRects || prevRects.size === 0) return;
    prevRectsRef.current = null;

    const draggedId = dragRuntimeRef.current?.widgetId || null;
    const slots = document.querySelectorAll<HTMLElement>('[data-widget-id]');
    const animatedEls: HTMLElement[] = [];

    slots.forEach((slot) => {
      const id = slot.getAttribute('data-widget-id');
      if (!id || id === draggedId) return;

      const prev = prevRects.get(id);
      if (!prev) return;

      // Reset any in-flight inline transform before measuring true final layout rect
      slot.style.transition = 'none';
      slot.style.transform = '';
      const next = slot.getBoundingClientRect();

      const dx = prev.left - next.left;
      const dy = prev.top - next.top;

      if (Math.abs(dx) < 0.75 && Math.abs(dy) < 0.75) return;

      slot.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      animatedEls.push(slot);
    });

    if (animatedEls.length === 0) return;

    // Commit initial inverted transforms in a single forced reflow
    void document.body.offsetHeight;

    const rafId = window.requestAnimationFrame(() => {
      animatedEls.forEach((slot) => {
        slot.style.transition = `transform ${FLIP_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`;
        slot.style.transform = 'translate3d(0, 0, 0)';
      });
    });

    const cleanupTimer = window.setTimeout(() => {
      animatedEls.forEach((slot) => {
        slot.style.transition = '';
        slot.style.transform = '';
      });
    }, FLIP_DURATION_MS + 40);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(cleanupTimer);
    };
  }, [layoutKey]);

  const findScrollableParent = (widgetId: HomeWidgetId): HTMLElement | null => {
    const startEl = document.querySelector(`[data-widget-id="${widgetId}"]`) as HTMLElement | null;
    let current = startEl?.parentElement || null;
    while (current && current !== document.body) {
      const style = window.getComputedStyle(current);
      const overflowY = style.overflowY;
      if ((overflowY === 'auto' || overflowY === 'scroll') && current.scrollHeight > current.clientHeight) {
        return current;
      }
      current = current.parentElement;
    }
    return null;
  };

  const stopAutoScroll = useCallback(() => {
    const rt = dragRuntimeRef.current;
    if (rt && rt.scrollRafId !== null) {
      window.cancelAnimationFrame(rt.scrollRafId);
      rt.scrollRafId = null;
    }
  }, []);

  const hitTestAndSwap = useCallback(
    (clientX: number, clientY: number) => {
      const rt = dragRuntimeRef.current;
      if (!rt) return;

      const elements = document.elementsFromPoint(clientX, clientY);
      let hoveredWidgetId: HomeWidgetId | null = null;

      for (const el of elements) {
        const slot = el.closest?.('[data-widget-id]') as HTMLElement | null;
        if (slot) {
          const candidateId = slot.getAttribute('data-widget-id') as HomeWidgetId | null;
          if (candidateId) {
            hoveredWidgetId = candidateId;
            break;
          }
        }
      }

      // If pointer left the previously swapped target, clear hysteresis lock
      if (hoveredWidgetId !== rt.lastSwapTargetId && hoveredWidgetId !== rt.widgetId) {
        rt.lastSwapTargetId = null;
      }

      if (!hoveredWidgetId || hoveredWidgetId === rt.widgetId) return;

      const now = performance.now();
      if (now - rt.lastSwapTime < SWAP_COOLDOWN_MS) return;

      if (rt.lastSwapTargetId === hoveredWidgetId) {
        const dist = Math.hypot(clientX - rt.lastSwapX, clientY - rt.lastSwapY);
        if (dist < SAME_TARGET_HYSTERESIS_PX) return;
      }

      rt.lastSwapTargetId = hoveredWidgetId;
      rt.lastSwapX = clientX;
      rt.lastSwapY = clientY;
      rt.lastSwapTime = now;

      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(8);
        } catch {
          // Ignore unsupported vibrate errors
        }
      }

      // Snapshot current rects so shifting widgets glide smoothly via FLIP
      captureLayoutPositions();
      onMoveRef.current(rt.widgetId, hoveredWidgetId);
    },
    [captureLayoutPositions]
  );

  const endDrag = useCallback(() => {
    stopAutoScroll();
    dragRuntimeRef.current = null;
    setActiveDrag(null);
    document.body.style.userSelect = '';
    document.body.style.touchAction = '';
  }, [stopAutoScroll]);

  const startDrag = useCallback(
    (payload: StartWidgetDragPayload) => {
      if (!isEditMode) return;

      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(14);
        } catch {
          // Ignore unsupported vibrate errors
        }
      }

      const { widgetId, pointerId, clientX, clientY, rect } = payload;

      dragRuntimeRef.current = {
        widgetId,
        pointerId,
        offsetX: clientX - rect.left,
        offsetY: clientY - rect.top,
        lastClientX: clientX,
        lastClientY: clientY,
        lastSwapTargetId: null,
        lastSwapX: clientX,
        lastSwapY: clientY,
        lastSwapTime: 0,
        scrollRafId: null,
        scrollContainer: findScrollableParent(widgetId),
      };

      document.body.style.userSelect = 'none';
      document.body.style.touchAction = 'none';

      setActiveDrag({
        widgetId,
        width: rect.width,
        height: rect.height,
        initialLeft: rect.left,
        initialTop: rect.top,
      });
    },
    [isEditMode]
  );

  // Stop drag automatically if Edit Mode exits
  useEffect(() => {
    if (!isEditMode && dragRuntimeRef.current) {
      endDrag();
    }
  }, [isEditMode, endDrag]);

  // Attach global pointer listeners only while a drag is active
  useEffect(() => {
    if (!activeDrag) return;

    const updateOverlayPosition = (clientX: number, clientY: number) => {
      const rt = dragRuntimeRef.current;
      const overlay = overlayRef.current;
      if (!rt || !overlay) return;
      const x = clientX - rt.offsetX;
      const y = clientY - rt.offsetY;
      overlay.style.transform = `translate3d(${x}px, ${y}px, 0) scale(1.03)`;
    };

    const runAutoScroll = () => {
      const rt = dragRuntimeRef.current;
      if (!rt) return;

      const vh = window.innerHeight;
      let deltaY = 0;

      if (rt.lastClientY < EDGE_SCROLL_ZONE_PX) {
        const ratio = 1 - Math.max(0, rt.lastClientY) / EDGE_SCROLL_ZONE_PX;
        deltaY = -Math.ceil(ratio * MAX_SCROLL_SPEED_PX);
      } else if (rt.lastClientY > vh - EDGE_SCROLL_ZONE_PX) {
        const ratio = 1 - Math.max(0, vh - rt.lastClientY) / EDGE_SCROLL_ZONE_PX;
        deltaY = Math.ceil(ratio * MAX_SCROLL_SPEED_PX);
      }

      if (deltaY !== 0) {
        if (rt.scrollContainer) {
          rt.scrollContainer.scrollTop += deltaY;
        } else {
          window.scrollBy(0, deltaY);
        }
        hitTestAndSwap(rt.lastClientX, rt.lastClientY);
        rt.scrollRafId = window.requestAnimationFrame(runAutoScroll);
      } else {
        rt.scrollRafId = null;
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rt = dragRuntimeRef.current;
      if (!rt || e.pointerId !== rt.pointerId) return;

      e.preventDefault();
      rt.lastClientX = e.clientX;
      rt.lastClientY = e.clientY;

      updateOverlayPosition(e.clientX, e.clientY);
      hitTestAndSwap(e.clientX, e.clientY);

      const vh = window.innerHeight;
      const nearEdge =
        e.clientY < EDGE_SCROLL_ZONE_PX || e.clientY > vh - EDGE_SCROLL_ZONE_PX;
      if (nearEdge && rt.scrollRafId === null) {
        rt.scrollRafId = window.requestAnimationFrame(runAutoScroll);
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const rt = dragRuntimeRef.current;
      if (!rt || e.pointerId !== rt.pointerId) return;
      endDrag();
    };

    const handleTouchMovePrevent = (e: TouchEvent) => {
      if (dragRuntimeRef.current) {
        e.preventDefault();
      }
    };

    if (dragRuntimeRef.current) {
      updateOverlayPosition(
        dragRuntimeRef.current.lastClientX,
        dragRuntimeRef.current.lastClientY
      );
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: false });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    window.addEventListener('touchmove', handleTouchMovePrevent, { passive: false });

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('touchmove', handleTouchMovePrevent);
      stopAutoScroll();
      document.body.style.userSelect = '';
      document.body.style.touchAction = '';
    };
  }, [activeDrag, endDrag, hitTestAndSwap, stopAutoScroll]);

  return {
    activeDrag,
    overlayRef,
    startDrag,
    endDrag,
    captureLayoutPositions,
  };
}
