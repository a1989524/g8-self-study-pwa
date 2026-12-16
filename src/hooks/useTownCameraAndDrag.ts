import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';
import {
  MIGA_ROOM_BY_ID,
  MIGA_ROOMS_META,
  MIGA_WORLD_HEIGHT,
  MIGA_WORLD_WIDTH,
  type MigaRoomId,
} from '../data/cabinCatalog';

export const WORLD_W = MIGA_WORLD_WIDTH;
export const WORLD_H = MIGA_WORLD_HEIGHT;
export const MIN_ZOOM = 0.22;
export const MAX_ZOOM = 1.5;
export const EDGE_PAN_THRESHOLD_PX = 56;
export const TAP_SLOP_PX = 6;

export type TownGestureMode = 'idle' | 'pan' | 'pinch' | 'drag-entity';

export type EntityRoomZone = 'floor' | 'wall' | 'rug' | 'pet' | 'prop' | 'doll';

export interface CameraTransform {
  tx: number;
  ty: number;
  scale: number;
}

export interface DraggableEntityPayload {
  entityType: 'furniture' | 'doll';
  id: string;
  roomId: MigaRoomId;
  roomZone: EntityRoomZone;
  startXPct: number;
  startYPct: number;
}

export interface ActiveDragInfo {
  entityType: 'furniture' | 'doll';
  id: string;
  moved: boolean;
}

export interface EntityDropCommit {
  entity: DraggableEntityPayload;
  roomId: MigaRoomId;
  xPct: number;
  yPct: number;
  worldX: number;
  worldY: number;
}

export interface UseTownCameraAndDragOptions {
  canDragFurniture: boolean;
  onCommitDrop: (commit: EntityDropCommit) => void;
  onTapEntity?: (entity: DraggableEntityPayload) => void;
  onTapBackground?: () => void;
  onDragHoverWorld?: (
    entity: DraggableEntityPayload,
    worldX: number,
    worldY: number
  ) => void;
  onDragHoverEnd?: () => void;
}

interface TrackedPointer {
  x: number;
  y: number;
}

interface PendingDragState {
  pointerId: number;
  payload: DraggableEntityPayload;
  element: HTMLElement;
  startClientX: number;
  startClientY: number;
  lastClientX: number;
  lastClientY: number;
  originWorldX: number;
  originWorldY: number;
  originZIndex: string;
  currentWorldX: number;
  currentWorldY: number;
  pointerOffsetWorldX: number;
  pointerOffsetWorldY: number;
  moved: boolean;
}

interface PanState {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startTx: number;
  startTy: number;
  moved: boolean;
}

interface PinchState {
  pointerA: number;
  pointerB: number;
  startDistance: number;
  startScale: number;
  anchorWorldX: number;
  anchorWorldY: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function applyRubberBand(value: number, min: number, max: number, maxStretch: number): number {
  if (value < min) {
    const over = min - value;
    return min - (over * maxStretch) / (over + maxStretch);
  }
  if (value > max) {
    const over = value - max;
    return max + (over * maxStretch) / (over + maxStretch);
  }
  return value;
}

export function clampEntityRoomPct(
  roomZone: EntityRoomZone,
  xPct: number,
  yPct: number
): { xPct: number; yPct: number } {
  if (roomZone === 'wall') {
    return {
      xPct: Math.round(clamp(xPct, 8, 92) * 10) / 10,
      yPct: Math.round(clamp(yPct, 22, 62) * 10) / 10,
    };
  }
  if (roomZone === 'rug') {
    return {
      xPct: Math.round(clamp(xPct, 14, 86) * 10) / 10,
      yPct: Math.round(clamp(yPct, 76, 96) * 10) / 10,
    };
  }
  return {
    xPct: Math.round(clamp(xPct, 6, 94) * 10) / 10,
    yPct: Math.round(clamp(yPct, 64, 96) * 10) / 10,
  };
}

export function roomToWorldCoords(
  roomId: MigaRoomId,
  xPct: number,
  yPct: number
): { worldX: number; worldY: number } {
  const meta = MIGA_ROOM_BY_ID[roomId] ?? MIGA_ROOMS_META[0]!;
  return {
    worldX: meta.bounds.x + (clamp(xPct, 0, 100) / 100) * meta.bounds.width,
    worldY: meta.bounds.y + (clamp(yPct, 0, 100) / 100) * meta.bounds.height,
  };
}

export function worldToRoomCoords(
  worldX: number,
  worldY: number,
  roomZone: EntityRoomZone = 'floor',
  fallbackRoomId: MigaRoomId = 'room-living'
): { roomId: MigaRoomId; xPct: number; yPct: number } {
  const clampedWX = clamp(worldX, 0, WORLD_W);
  const clampedWY = clamp(worldY, 0, WORLD_H);

  let bestRoom = MIGA_ROOM_BY_ID[fallbackRoomId] ?? MIGA_ROOMS_META[0]!;
  let bestDistSq = Number.POSITIVE_INFINITY;

  for (const room of MIGA_ROOMS_META) {
    const { x, y, width, height } = room.bounds;
    const rx = clamp(clampedWX, x, x + width);
    const ry = clamp(clampedWY, y, y + height);
    const dx = clampedWX - rx;
    const dy = clampedWY - ry;
    const distSq = dx * dx + dy * dy;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestRoom = room;
    }
  }

  const rawXPct = ((clampedWX - bestRoom.bounds.x) / bestRoom.bounds.width) * 100;
  const rawYPct = ((clampedWY - bestRoom.bounds.y) / bestRoom.bounds.height) * 100;
  const clamped = clampEntityRoomPct(roomZone, rawXPct, rawYPct);
  return {
    roomId: bestRoom.id,
    xPct: clamped.xPct,
    yPct: clamped.yPct,
  };
}

export function clampCameraTransform(
  transform: CameraTransform,
  viewportW: number,
  viewportH: number,
  allowRubberBand = false
): CameraTransform {
  const scale = clamp(transform.scale, MIN_ZOOM, MAX_ZOOM);
  const scaledW = WORLD_W * scale;
  const scaledH = WORLD_H * scale;
  const safeVW = Math.max(240, viewportW);
  const safeVH = Math.max(200, viewportH);

  let minTx: number;
  let maxTx: number;
  if (scaledW <= safeVW) {
    const centered = (safeVW - scaledW) / 2;
    minTx = centered;
    maxTx = centered;
  } else {
    minTx = safeVW - scaledW;
    maxTx = 0;
  }

  let minTy: number;
  let maxTy: number;
  if (scaledH <= safeVH) {
    const centered = (safeVH - scaledH) / 2;
    minTy = centered;
    maxTy = centered;
  } else {
    minTy = safeVH - scaledH;
    maxTy = 0;
  }

  const tx = allowRubberBand
    ? applyRubberBand(transform.tx, minTx, maxTx, 34)
    : clamp(transform.tx, minTx, maxTx);
  const ty = allowRubberBand
    ? applyRubberBand(transform.ty, minTy, maxTy, 34)
    : clamp(transform.ty, minTy, maxTy);

  return { tx, ty, scale };
}

export function computeFitTransform(
  viewportW: number,
  viewportH: number,
  target: MigaRoomId | 'all'
): CameraTransform {
  const safeVW = Math.max(280, viewportW);
  const safeVH = Math.max(220, viewportH);

  if (target === 'all') {
    const pad = 14;
    const fitScale = Math.min((safeVW - pad * 2) / WORLD_W, (safeVH - pad * 2) / WORLD_H);
    const scale = clamp(fitScale, MIN_ZOOM, MAX_ZOOM);
    const tx = (safeVW - WORLD_W * scale) / 2;
    const ty = (safeVH - WORLD_H * scale) / 2;
    return clampCameraTransform({ tx, ty, scale }, safeVW, safeVH, false);
  }

  const room = MIGA_ROOM_BY_ID[target];
  const pad = 18;
  const fitScale = Math.min(
    (safeVW - pad * 2) / room.bounds.width,
    (safeVH - pad * 2) / room.bounds.height
  );
  const scale = clamp(fitScale, MIN_ZOOM, MAX_ZOOM);
  const centerX = room.bounds.x + room.bounds.width / 2;
  const centerY = room.bounds.y + room.bounds.height / 2;
  const tx = safeVW / 2 - centerX * scale;
  const ty = safeVH / 2 - centerY * scale;
  return clampCameraTransform({ tx, ty, scale }, safeVW, safeVH, false);
}

export interface UseTownCameraAndDragReturn {
  viewportRef: React.RefObject<HTMLDivElement | null>;
  worldLayerRef: React.RefObject<HTMLDivElement | null>;
  gestureMode: TownGestureMode;
  activeDrag: ActiveDragInfo | null;
  focusedRoom: MigaRoomId | 'all';
  zoomPct: number;
  isRecentDragOrPan: () => boolean;
  viewportPointerHandlers: {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerCancel: (e: React.PointerEvent<HTMLDivElement>) => void;
    onLostPointerCapture: (e: React.PointerEvent<HTMLDivElement>) => void;
    onWheel: (e: React.WheelEvent<HTMLDivElement>) => void;
  };
  createEntityPointerDownHandler: (
    payload: DraggableEntityPayload
  ) => (e: React.PointerEvent<HTMLElement>) => void;
  focusRoom: (target: MigaRoomId | 'all') => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
}

export function useTownCameraAndDrag(
  options: UseTownCameraAndDragOptions
): UseTownCameraAndDragReturn {
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const worldLayerRef = useRef<HTMLDivElement | null>(null);

  const cameraRef = useRef<CameraTransform>({ tx: 0, ty: 0, scale: 0.42 });
  const viewportSizeRef = useRef<{ w: number; h: number }>({ w: 960, h: 560 });
  const focusedRoomRef = useRef<MigaRoomId | 'all'>('all');

  const activePointersRef = useRef<Map<number, TrackedPointer>>(new Map());
  const panRef = useRef<PanState | null>(null);
  const pinchRef = useRef<PinchState | null>(null);
  const dragRef = useRef<PendingDragState | null>(null);
  const edgePanRafRef = useRef<number | null>(null);
  const lastEdgeFrameRef = useRef<number>(0);
  const lastDragEndAtRef = useRef<number>(0);

  const isRecentDragOrPan = useCallback((): boolean => {
    const endedAt = lastDragEndAtRef.current;
    return endedAt > 0 && Date.now() - endedAt < 150;
  }, []);

  const [gestureMode, setGestureMode] = useState<TownGestureMode>('idle');
  const [activeDrag, setActiveDrag] = useState<ActiveDragInfo | null>(null);
  const [focusedRoom, setFocusedRoom] = useState<MigaRoomId | 'all'>('all');
  const [zoomPct, setZoomPct] = useState<number>(42);

  const applyCameraToDom = useCallback((next: CameraTransform, animate: boolean) => {
    cameraRef.current = next;
    const layer = worldLayerRef.current;
    if (layer) {
      layer.style.transition = animate
        ? 'transform 280ms cubic-bezier(0.22, 1, 0.36, 1)'
        : 'none';
      layer.style.transform = `translate3d(${next.tx.toFixed(2)}px, ${next.ty.toFixed(2)}px, 0) scale(${next.scale.toFixed(4)})`;
    }
    const nextPct = Math.round(next.scale * 100);
    setZoomPct((prev) => (prev === nextPct ? prev : nextPct));
  }, []);

  const readViewportRect = useCallback((): { left: number; top: number; w: number; h: number } => {
    const vp = viewportRef.current;
    if (!vp) {
      return { left: 0, top: 0, w: viewportSizeRef.current.w, h: viewportSizeRef.current.h };
    }
    const rect = vp.getBoundingClientRect();
    const w = rect.width > 0 ? rect.width : viewportSizeRef.current.w;
    const h = rect.height > 0 ? rect.height : viewportSizeRef.current.h;
    viewportSizeRef.current = { w, h };
    return { left: rect.left, top: rect.top, w, h };
  }, []);

  const clientToWorld = useCallback(
    (clientX: number, clientY: number): { worldX: number; worldY: number } => {
      const rect = readViewportRect();
      const cam = cameraRef.current;
      return {
        worldX: (clientX - rect.left - cam.tx) / cam.scale,
        worldY: (clientY - rect.top - cam.ty) / cam.scale,
      };
    },
    [readViewportRect]
  );

  const stopEdgePanLoop = useCallback(() => {
    if (edgePanRafRef.current !== null) {
      window.cancelAnimationFrame(edgePanRafRef.current);
      edgePanRafRef.current = null;
    }
    lastEdgeFrameRef.current = 0;
  }, []);

  const syncDraggedElementPosition = useCallback((drag: PendingDragState) => {
    const pt = clientToWorld(drag.lastClientX, drag.lastClientY);
    const nextWX = clamp(pt.worldX + drag.pointerOffsetWorldX, 24, WORLD_W - 24);
    const nextWY = clamp(pt.worldY + drag.pointerOffsetWorldY, 128, WORLD_H - 12);
    drag.currentWorldX = nextWX;
    drag.currentWorldY = nextWY;
    drag.element.style.left = `${nextWX.toFixed(1)}px`;
    drag.element.style.top = `${nextWY.toFixed(1)}px`;
    optionsRef.current.onDragHoverWorld?.(drag.payload, nextWX, nextWY);
  }, [clientToWorld]);

  const startEdgePanLoop = useCallback(() => {
    if (edgePanRafRef.current !== null || typeof window.requestAnimationFrame !== 'function') {
      return;
    }
    const step = (now: number) => {
      const drag = dragRef.current;
      if (!drag || !drag.moved) {
        stopEdgePanLoop();
        return;
      }
      const dt = lastEdgeFrameRef.current > 0 ? Math.min(48, now - lastEdgeFrameRef.current) : 16;
      lastEdgeFrameRef.current = now;

      const rect = readViewportRect();
      const localX = drag.lastClientX - rect.left;
      const localY = drag.lastClientY - rect.top;

      let panDx = 0;
      let panDy = 0;
      const speedPxPerMs = 0.58;

      if (localX < EDGE_PAN_THRESHOLD_PX) {
        const ratio = clamp((EDGE_PAN_THRESHOLD_PX - localX) / EDGE_PAN_THRESHOLD_PX, 0, 1);
        panDx = ratio * speedPxPerMs * dt;
      } else if (localX > rect.w - EDGE_PAN_THRESHOLD_PX) {
        const ratio = clamp(
          (localX - (rect.w - EDGE_PAN_THRESHOLD_PX)) / EDGE_PAN_THRESHOLD_PX,
          0,
          1
        );
        panDx = -ratio * speedPxPerMs * dt;
      }

      if (localY < EDGE_PAN_THRESHOLD_PX) {
        const ratio = clamp((EDGE_PAN_THRESHOLD_PX - localY) / EDGE_PAN_THRESHOLD_PX, 0, 1);
        panDy = ratio * speedPxPerMs * dt;
      } else if (localY > rect.h - EDGE_PAN_THRESHOLD_PX) {
        const ratio = clamp(
          (localY - (rect.h - EDGE_PAN_THRESHOLD_PX)) / EDGE_PAN_THRESHOLD_PX,
          0,
          1
        );
        panDy = -ratio * speedPxPerMs * dt;
      }

      if (panDx !== 0 || panDy !== 0) {
        const cam = cameraRef.current;
        const clampedCam = clampCameraTransform(
          { tx: cam.tx + panDx, ty: cam.ty + panDy, scale: cam.scale },
          rect.w,
          rect.h,
          false
        );
        if (clampedCam.tx !== cam.tx || clampedCam.ty !== cam.ty) {
          applyCameraToDom(clampedCam, false);
          syncDraggedElementPosition(drag);
        }
      }

      edgePanRafRef.current = window.requestAnimationFrame(step);
    };

    edgePanRafRef.current = window.requestAnimationFrame(step);
  }, [applyCameraToDom, readViewportRect, stopEdgePanLoop, syncDraggedElementPosition]);

  const restoreDragVisual = useCallback((drag: PendingDragState) => {
    drag.element.style.left = `${drag.originWorldX.toFixed(1)}px`;
    drag.element.style.top = `${drag.originWorldY.toFixed(1)}px`;
    drag.element.style.zIndex = drag.originZIndex;
  }, []);

  const cancelAllGestures = useCallback(() => {
    stopEdgePanLoop();
    const drag = dragRef.current;
    if (drag) {
      restoreDragVisual(drag);
      dragRef.current = null;
      optionsRef.current.onDragHoverEnd?.();
    }
    panRef.current = null;
    pinchRef.current = null;
    activePointersRef.current.clear();

    const rect = readViewportRect();
    const settled = clampCameraTransform(cameraRef.current, rect.w, rect.h, false);
    applyCameraToDom(settled, true);
    setActiveDrag(null);
    setGestureMode('idle');
  }, [applyCameraToDom, readViewportRect, restoreDragVisual, stopEdgePanLoop]);

  const tryCapturePointer = useCallback((el: Element | null, pointerId: number) => {
    if (!el || typeof el.setPointerCapture !== 'function') return;
    try {
      el.setPointerCapture(pointerId);
    } catch (err) {
      // jsdom or synthetic events may not register active pointer IDs for capture
      void err;
    }
  }, []);

  const tryReleasePointer = useCallback((el: Element | null, pointerId: number) => {
    if (!el || typeof el.releasePointerCapture !== 'function') return;
    try {
      if (typeof el.hasPointerCapture === 'function' && el.hasPointerCapture(pointerId)) {
        el.releasePointerCapture(pointerId);
      }
    } catch (err) {
      void err;
    }
  }, []);

  const beginPinchFromActivePointers = useCallback(() => {
    const entries = Array.from(activePointersRef.current.entries());
    if (entries.length < 2) return;
    const first = entries[0]!;
    const second = entries[1]!;

    // Capture active pinch pointers at viewport level once 2+ fingers engage
    tryCapturePointer(viewportRef.current, first[0]);
    tryCapturePointer(viewportRef.current, second[0]);

    // Cancel any ongoing drag or pan so 2-finger pinch always wins cleanly
    stopEdgePanLoop();
    if (dragRef.current) {
      restoreDragVisual(dragRef.current);
      dragRef.current = null;
      setActiveDrag(null);
      optionsRef.current.onDragHoverEnd?.();
    }
    panRef.current = null;

    const dx = second[1].x - first[1].x;
    const dy = second[1].y - first[1].y;
    const startDistance = Math.max(12, Math.hypot(dx, dy));
    const midClientX = (first[1].x + second[1].x) / 2;
    const midClientY = (first[1].y + second[1].y) / 2;
    const anchor = clientToWorld(midClientX, midClientY);

    pinchRef.current = {
      pointerA: first[0],
      pointerB: second[0],
      startDistance,
      startScale: cameraRef.current.scale,
      anchorWorldX: anchor.worldX,
      anchorWorldY: anchor.worldY,
    };
    setGestureMode('pinch');
  }, [clientToWorld, restoreDragVisual, stopEdgePanLoop, tryCapturePointer]);

  const focusRoom = useCallback(
    (target: MigaRoomId | 'all') => {
      cancelAllGestures();
      focusedRoomRef.current = target;
      setFocusedRoom(target);
      const rect = readViewportRect();
      const next = computeFitTransform(rect.w, rect.h, target);
      applyCameraToDom(next, true);
    },
    [applyCameraToDom, cancelAllGestures, readViewportRect]
  );

  const zoomBy = useCallback(
    (delta: number) => {
      const rect = readViewportRect();
      const cam = cameraRef.current;
      const nextScale = clamp(cam.scale + delta, MIN_ZOOM, MAX_ZOOM);
      if (Math.abs(nextScale - cam.scale) < 0.001) return;
      const centerWorldX = (rect.w / 2 - cam.tx) / cam.scale;
      const centerWorldY = (rect.h / 2 - cam.ty) / cam.scale;
      const nextTx = rect.w / 2 - centerWorldX * nextScale;
      const nextTy = rect.h / 2 - centerWorldY * nextScale;
      const clamped = clampCameraTransform(
        { tx: nextTx, ty: nextTy, scale: nextScale },
        rect.w,
        rect.h,
        false
      );
      applyCameraToDom(clamped, true);
    },
    [applyCameraToDom, readViewportRect]
  );

  const zoomIn = useCallback(() => zoomBy(0.15), [zoomBy]);
  const zoomOut = useCallback(() => zoomBy(-0.15), [zoomBy]);
  const resetView = useCallback(() => focusRoom('all'), [focusRoom]);

  // Fit house cleanly on mount and on viewport resize
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;

    const syncFit = () => {
      const rect = readViewportRect();
      const next = computeFitTransform(rect.w, rect.h, focusedRoomRef.current);
      applyCameraToDom(next, false);
    };

    syncFit();

    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(() => {
        if (dragRef.current || panRef.current || pinchRef.current) return;
        const rect = readViewportRect();
        const next = clampCameraTransform(cameraRef.current, rect.w, rect.h, false);
        applyCameraToDom(next, false);
      });
      observer.observe(vp);
      return () => {
        observer.disconnect();
      };
    }

    const onWindowResize = () => {
      if (dragRef.current || panRef.current || pinchRef.current) return;
      const rect = readViewportRect();
      const next = clampCameraTransform(cameraRef.current, rect.w, rect.h, false);
      applyCameraToDom(next, false);
    };
    window.addEventListener('resize', onWindowResize);
    return () => {
      window.removeEventListener('resize', onWindowResize);
    };
  }, [applyCameraToDom, readViewportRect]);

  // Safety cleanup on window blur, tab hide, outside-viewport release, or unmount
  useEffect(() => {
    const handleBlur = () => {
      cancelAllGestures();
    };
    const handleVisibilityChange = () => {
      if (document.hidden) {
        cancelAllGestures();
      }
    };
    const handleWindowPointerEnd = (ev: PointerEvent) => {
      if (!activePointersRef.current.has(ev.pointerId)) return;
      activePointersRef.current.delete(ev.pointerId);

      const drag = dragRef.current;
      if (drag && drag.pointerId === ev.pointerId) {
        stopEdgePanLoop();
        const wasMoved = drag.moved;
        restoreDragVisual(drag);
        dragRef.current = null;
        optionsRef.current.onDragHoverEnd?.();
        if (!wasMoved && ev.type === 'pointerup') {
          lastDragEndAtRef.current = 0;
          optionsRef.current.onTapEntity?.(drag.payload);
        }
        setActiveDrag(null);
        setGestureMode('idle');
        return;
      }

      const pan = panRef.current;
      if (pan && pan.pointerId === ev.pointerId) {
        panRef.current = null;
        const rect = readViewportRect();
        const settled = clampCameraTransform(cameraRef.current, rect.w, rect.h, false);
        applyCameraToDom(settled, true);
        setGestureMode('idle');
        return;
      }

      if (pinchRef.current) {
        if (activePointersRef.current.size < 2) {
          pinchRef.current = null;
          const rect = readViewportRect();
          const settled = clampCameraTransform(cameraRef.current, rect.w, rect.h, false);
          applyCameraToDom(settled, true);
          setGestureMode('idle');
        } else if (
          !activePointersRef.current.has(pinchRef.current.pointerA) ||
          !activePointersRef.current.has(pinchRef.current.pointerB)
        ) {
          beginPinchFromActivePointers();
        }
      }
    };

    window.addEventListener('blur', handleBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pointerup', handleWindowPointerEnd);
    window.addEventListener('pointercancel', handleWindowPointerEnd);
    return () => {
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pointerup', handleWindowPointerEnd);
      window.removeEventListener('pointercancel', handleWindowPointerEnd);
      stopEdgePanLoop();
    };
  }, [
    applyCameraToDom,
    beginPinchFromActivePointers,
    cancelAllGestures,
    readViewportRect,
    restoreDragVisual,
    stopEdgePanLoop,
  ]);

  const createEntityPointerDownHandler = useCallback(
    (payload: DraggableEntityPayload) => (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      // Register pointer WITHOUT calling setPointerCapture immediately on pointerdown,
      // so native child <button> click events are never swallowed on clean taps.
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointersRef.current.size >= 2) {
        e.stopPropagation();
        tryCapturePointer(viewportRef.current, e.pointerId);
        if (!pinchRef.current) {
          beginPinchFromActivePointers();
        }
        return;
      }

      const canDrag =
        payload.entityType === 'doll' || optionsRef.current.canDragFurniture;

      e.stopPropagation();

      const origin = roomToWorldCoords(payload.roomId, payload.startXPct, payload.startYPct);
      const pointerWorld = clientToWorld(e.clientX, e.clientY);

      dragRef.current = {
        pointerId: e.pointerId,
        payload,
        element: e.currentTarget,
        startClientX: e.clientX,
        startClientY: e.clientY,
        lastClientX: e.clientX,
        lastClientY: e.clientY,
        originWorldX: origin.worldX,
        originWorldY: origin.worldY,
        originZIndex: e.currentTarget.style.zIndex,
        currentWorldX: origin.worldX,
        currentWorldY: origin.worldY,
        pointerOffsetWorldX: canDrag ? origin.worldX - pointerWorld.worldX : 0,
        pointerOffsetWorldY: canDrag ? origin.worldY - pointerWorld.worldY : 0,
        moved: false,
      };
    },
    [beginPinchFromActivePointers, clientToWorld, tryCapturePointer]
  );

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      tryCapturePointer(e.currentTarget, e.pointerId);

      if (activePointersRef.current.size >= 2) {
        if (!pinchRef.current) {
          beginPinchFromActivePointers();
        }
        return;
      }

      // Single finger on empty house background -> pan mode
      panRef.current = {
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startTx: cameraRef.current.tx,
        startTy: cameraRef.current.ty,
        moved: false,
      };
    },
    [beginPinchFromActivePointers, tryCapturePointer]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!activePointersRef.current.has(e.pointerId)) return;
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      // 1. Pinch zoom arbitration (2+ fingers)
      const pinch = pinchRef.current;
      if (pinch && activePointersRef.current.size >= 2) {
        const ptA = activePointersRef.current.get(pinch.pointerA);
        const ptB = activePointersRef.current.get(pinch.pointerB);
        if (!ptA || !ptB) {
          beginPinchFromActivePointers();
          return;
        }
        const dist = Math.max(12, Math.hypot(ptB.x - ptA.x, ptB.y - ptA.y));
        const nextScale = clamp(
          pinch.startScale * (dist / pinch.startDistance),
          MIN_ZOOM,
          MAX_ZOOM
        );
        const rect = readViewportRect();
        const midLocalX = (ptA.x + ptB.x) / 2 - rect.left;
        const midLocalY = (ptA.y + ptB.y) / 2 - rect.top;
        const nextTx = midLocalX - pinch.anchorWorldX * nextScale;
        const nextTy = midLocalY - pinch.anchorWorldY * nextScale;
        const clamped = clampCameraTransform(
          { tx: nextTx, ty: nextTy, scale: nextScale },
          rect.w,
          rect.h,
          true
        );
        applyCameraToDom(clamped, false);
        return;
      }

      // 2. Entity drag arbitration (zero React re-renders per frame)
      const drag = dragRef.current;
      if (drag && drag.pointerId === e.pointerId) {
        drag.lastClientX = e.clientX;
        drag.lastClientY = e.clientY;
        const canDrag =
          drag.payload.entityType === 'doll' || optionsRef.current.canDragFurniture;
        const dist = Math.hypot(e.clientX - drag.startClientX, e.clientY - drag.startClientY);

        if (!canDrag) {
          // Play mode on furniture: once moved past TAP_SLOP_PX, hand off smoothly to camera pan
          if (dist > TAP_SLOP_PX) {
            dragRef.current = null;
            tryCapturePointer(viewportRef.current, e.pointerId);
            const startTx = cameraRef.current.tx;
            const startTy = cameraRef.current.ty;
            panRef.current = {
              pointerId: e.pointerId,
              startClientX: drag.startClientX,
              startClientY: drag.startClientY,
              startTx,
              startTy,
              moved: true,
            };
            setGestureMode('pan');
            const dx = e.clientX - drag.startClientX;
            const dy = e.clientY - drag.startClientY;
            const rect = readViewportRect();
            const next = clampCameraTransform(
              {
                tx: startTx + dx,
                ty: startTy + dy,
                scale: cameraRef.current.scale,
              },
              rect.w,
              rect.h,
              true
            );
            applyCameraToDom(next, false);
          }
          return;
        }

        if (!drag.moved && dist > TAP_SLOP_PX) {
          drag.moved = true;
          tryCapturePointer(viewportRef.current, e.pointerId);
          drag.element.style.zIndex = '480';
          setGestureMode('drag-entity');
          setActiveDrag({
            entityType: drag.payload.entityType,
            id: drag.payload.id,
            moved: true,
          });
          startEdgePanLoop();
        }
        if (drag.moved) {
          syncDraggedElementPosition(drag);
        }
        return;
      }

      // 3. Camera pan arbitration
      const pan = panRef.current;
      if (pan && pan.pointerId === e.pointerId) {
        const dx = e.clientX - pan.startClientX;
        const dy = e.clientY - pan.startClientY;
        if (!pan.moved && Math.hypot(dx, dy) > TAP_SLOP_PX) {
          pan.moved = true;
          setGestureMode('pan');
        }
        if (pan.moved) {
          const rect = readViewportRect();
          const next = clampCameraTransform(
            {
              tx: pan.startTx + dx,
              ty: pan.startTy + dy,
              scale: cameraRef.current.scale,
            },
            rect.w,
            rect.h,
            true
          );
          applyCameraToDom(next, false);
        }
      }
    },
    [
      applyCameraToDom,
      beginPinchFromActivePointers,
      readViewportRect,
      startEdgePanLoop,
      syncDraggedElementPosition,
      tryCapturePointer,
    ]
  );

  const finishPointer = useCallback(
    (e: React.PointerEvent<HTMLDivElement>, cancelled: boolean) => {
      activePointersRef.current.delete(e.pointerId);
      tryReleasePointer(e.currentTarget, e.pointerId);

      // Pinch lifecycle: end when < 2 pointers remain, or re-anchor if 3+ finger lift invalidated A/B
      if (pinchRef.current) {
        if (activePointersRef.current.size < 2) {
          pinchRef.current = null;
          const rect = readViewportRect();
          const settled = clampCameraTransform(cameraRef.current, rect.w, rect.h, false);
          applyCameraToDom(settled, true);
          setGestureMode('idle');
          return;
        }
        if (
          !activePointersRef.current.has(pinchRef.current.pointerA) ||
          !activePointersRef.current.has(pinchRef.current.pointerB)
        ) {
          beginPinchFromActivePointers();
        }
        return;
      }

      // End entity drag or tap
      const drag = dragRef.current;
      if (drag && drag.pointerId === e.pointerId) {
        stopEdgePanLoop();
        dragRef.current = null;
        // CRITICAL: Never clear inline zIndex to '' (that wipes React's zIndex prop and drops items behind room-bg z-index:2!)
        if (drag.moved) {
          drag.element.style.zIndex = drag.originZIndex;
        }
        optionsRef.current.onDragHoverEnd?.();

        if (cancelled) {
          if (drag.moved) {
            restoreDragVisual(drag);
          }
        } else if (drag.moved) {
          lastDragEndAtRef.current = Date.now();
          const mapped = worldToRoomCoords(
            drag.currentWorldX,
            drag.currentWorldY,
            drag.payload.roomZone,
            drag.payload.roomId
          );
          const snappedWorld = roomToWorldCoords(mapped.roomId, mapped.xPct, mapped.yPct);
          // Reset DOM back to React's last rendered coords before committing state so same-anchor drops never desync!
          drag.element.style.left = `${drag.originWorldX.toFixed(1)}px`;
          drag.element.style.top = `${drag.originWorldY.toFixed(1)}px`;
          optionsRef.current.onCommitDrop({
            entity: drag.payload,
            roomId: mapped.roomId,
            xPct: mapped.xPct,
            yPct: mapped.yPct,
            worldX: snappedWorld.worldX,
            worldY: snappedWorld.worldY,
          });
        } else {
          lastDragEndAtRef.current = 0;
          optionsRef.current.onTapEntity?.(drag.payload);
        }

        setActiveDrag(null);
        setGestureMode('idle');
        return;
      }

      // End camera pan or background tap
      const pan = panRef.current;
      if (pan && pan.pointerId === e.pointerId) {
        panRef.current = null;
        if (pan.moved) {
          lastDragEndAtRef.current = Date.now();
        }
        const rect = readViewportRect();
        const settled = clampCameraTransform(cameraRef.current, rect.w, rect.h, false);
        applyCameraToDom(settled, true);
        if (!cancelled && !pan.moved) {
          optionsRef.current.onTapBackground?.();
        }
        setGestureMode('idle');
      }
    },
    [
      applyCameraToDom,
      beginPinchFromActivePointers,
      readViewportRect,
      restoreDragVisual,
      stopEdgePanLoop,
      tryReleasePointer,
    ]
  );

  const onPointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => finishPointer(e, false),
    [finishPointer]
  );

  const onPointerCancel = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (activePointersRef.current.size <= 1) {
        finishPointer(e, true);
      } else {
        cancelAllGestures();
      }
    },
    [cancelAllGestures, finishPointer]
  );

  const onLostPointerCapture = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (activePointersRef.current.has(e.pointerId)) {
        finishPointer(e, true);
      }
    },
    [finishPointer]
  );

  // Native non-passive wheel listener for smooth Ctrl/Meta pinch-to-zoom without React passive warnings
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const handleNativeWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const rect = readViewportRect();
      const cam = cameraRef.current;
      const factor = e.deltaY < 0 ? 1.09 : 0.92;
      const nextScale = clamp(cam.scale * factor, MIN_ZOOM, MAX_ZOOM);
      if (Math.abs(nextScale - cam.scale) < 0.001) return;
      const localX = e.clientX - rect.left;
      const localY = e.clientY - rect.top;
      const anchorWX = (localX - cam.tx) / cam.scale;
      const anchorWY = (localY - cam.ty) / cam.scale;
      const nextTx = localX - anchorWX * nextScale;
      const nextTy = localY - anchorWY * nextScale;
      const clamped = clampCameraTransform(
        { tx: nextTx, ty: nextTy, scale: nextScale },
        rect.w,
        rect.h,
        false
      );
      applyCameraToDom(clamped, false);
    };
    vp.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => vp.removeEventListener('wheel', handleNativeWheel);
  }, [applyCameraToDom, readViewportRect]);

  const onWheel = useCallback((_e: React.WheelEvent<HTMLDivElement>) => {
    // Handled by native non-passive wheel listener on viewportRef
  }, []);

  return {
    viewportRef,
    worldLayerRef,
    gestureMode,
    activeDrag,
    focusedRoom,
    zoomPct,
    isRecentDragOrPan,
    viewportPointerHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onLostPointerCapture,
      onWheel,
    },
    createEntityPointerDownHandler,
    focusRoom,
    zoomIn,
    zoomOut,
    resetView,
  };
}
