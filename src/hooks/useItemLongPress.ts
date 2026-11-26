import { useCallback, useEffect, useRef } from 'react';
import type React from 'react';

export function useItemLongPress<T>(
  onTrigger: (item: T) => void,
  delayMs = 460
) {
  const timerRef = useRef<number | null>(null);
  const resetTimerRef = useRef<number | null>(null);
  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const triggeredRef = useRef(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    startPosRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      clearTimer();
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, [clearTimer]);

  const scheduleFlagReset = useCallback(() => {
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    if (triggeredRef.current) {
      resetTimerRef.current = window.setTimeout(() => {
        triggeredRef.current = false;
        resetTimerRef.current = null;
      }, 350);
    }
  }, []);

  const consumeLongPress = useCallback(() => {
    if (triggeredRef.current) {
      triggeredRef.current = false;
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
        resetTimerRef.current = null;
      }
      return true;
    }
    return false;
  }, []);

  const getHandlers = useCallback(
    (item: T, disabled = false) => ({
      onPointerDown: (e: React.PointerEvent) => {
        if (disabled || e.button === 2) return;
        const targetEl = e.target as HTMLElement | null;
        if (targetEl?.closest('[data-no-longpress="true"], input, label')) {
          return;
        }
        clearTimer();
        triggeredRef.current = false;
        startPosRef.current = { x: e.clientX, y: e.clientY };
        timerRef.current = window.setTimeout(() => {
          triggeredRef.current = true;
          timerRef.current = null;
          startPosRef.current = null;
          try {
            navigator.vibrate?.(12);
          } catch {
            // Ignore when vibration is unsupported
          }
          onTrigger(item);
        }, delayMs);
      },
      onPointerMove: (e: React.PointerEvent) => {
        if (!startPosRef.current) return;
        const dx = e.clientX - startPosRef.current.x;
        const dy = e.clientY - startPosRef.current.y;
        if (Math.hypot(dx, dy) > 10) {
          clearTimer();
        }
      },
      onPointerUp: () => {
        clearTimer();
        scheduleFlagReset();
      },
      onPointerCancel: () => {
        clearTimer();
        scheduleFlagReset();
      },
      onPointerLeave: () => {
        clearTimer();
      },
      onContextMenu: (e: React.MouseEvent) => {
        if (disabled) return;
        const targetEl = e.target as HTMLElement | null;
        if (targetEl?.closest('input')) return;
        e.preventDefault();
        clearTimer();
        triggeredRef.current = false;
        onTrigger(item);
      },
    }),
    [clearTimer, delayMs, onTrigger, scheduleFlagReset]
  );

  return { getHandlers, consumeLongPress };
}
