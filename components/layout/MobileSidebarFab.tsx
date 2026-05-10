"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const FAB_SIZE = 56;
const SAFE_MARGIN = 16;
const DRAG_THRESHOLD_PX = 8;

type Point = { x: number; y: number };

export type MobileSidebarFabProps = {
  onOpen: () => void;
  /** Distinct per surface so student vs teacher FAB positions do not clash. */
  storageKey: string;
};

function clampPosition(x: number, y: number): Point {
  if (typeof window === "undefined") {
    return { x, y };
  }
  const maxX = window.innerWidth - FAB_SIZE - SAFE_MARGIN;
  const maxY = window.innerHeight - FAB_SIZE - SAFE_MARGIN;
  return {
    x: Math.min(Math.max(SAFE_MARGIN, x), maxX),
    y: Math.min(Math.max(SAFE_MARGIN, y), maxY),
  };
}

function defaultPosition(): Point {
  if (typeof window === "undefined") {
    return { x: SAFE_MARGIN, y: SAFE_MARGIN };
  }
  return clampPosition(
    window.innerWidth - FAB_SIZE - SAFE_MARGIN,
    window.innerHeight - FAB_SIZE - SAFE_MARGIN,
  );
}

function parseStoredPosition(raw: string | null): Point | null {
  if (!raw) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !("x" in parsed) ||
      !("y" in parsed)
    ) {
      return null;
    }
    const rec = parsed as { x: unknown; y: unknown };
    if (typeof rec.x !== "number" || typeof rec.y !== "number") {
      return null;
    }
    return clampPosition(rec.x, rec.y);
  } catch {
    return null;
  }
}

export function MobileSidebarFab({ onOpen, storageKey }: MobileSidebarFabProps): React.ReactElement | null {
  const [position, setPosition] = useState<Point | null>(null);
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    left: number;
    top: number;
  } | null>(null);
  const isDraggingRef = useRef(false);

  useLayoutEffect(() => {
    const stored = parseStoredPosition(localStorage.getItem(storageKey));
    // Client-only: load saved FAB coordinates from localStorage after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional mount-only read; avoids SSR/localStorage mismatch
    setPosition(stored ?? defaultPosition());
  }, [storageKey]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const handleResize = (): void => {
      setPosition((prev) => (prev ? clampPosition(prev.x, prev.y) : defaultPosition()));
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (position === null) {
        return;
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      dragStartRef.current = {
        clientX: e.clientX,
        clientY: e.clientY,
        left: position.x,
        top: position.y,
      };
      isDraggingRef.current = false;
    },
    [position],
  );

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLButtonElement>) => {
    const start = dragStartRef.current;
    if (start === null) {
      return;
    }
    const dx = e.clientX - start.clientX;
    const dy = e.clientY - start.clientY;
    if (!isDraggingRef.current && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
      isDraggingRef.current = true;
    }
    if (isDraggingRef.current) {
      setPosition(clampPosition(start.left + dx, start.top + dy));
    }
  }, []);

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      const start = dragStartRef.current;
      dragStartRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore if already released
      }
      if (start === null) {
        isDraggingRef.current = false;
        return;
      }
      const dx = e.clientX - start.clientX;
      const dy = e.clientY - start.clientY;
      const distance = Math.hypot(dx, dy);
      if (isDraggingRef.current || distance > DRAG_THRESHOLD_PX) {
        const finalPos = clampPosition(start.left + dx, start.top + dy);
        setPosition(finalPos);
        isDraggingRef.current = false;
        try {
          localStorage.setItem(storageKey, JSON.stringify(finalPos));
        } catch {
          // ignore quota / private mode
        }
        return;
      }
      isDraggingRef.current = false;
      onOpen();
    },
    [onOpen, storageKey],
  );

  if (position === null) {
    return null;
  }

  return createPortal(
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label="Open navigation menu"
      className={cn(
        "md:hidden fixed z-100 h-14 w-14 rounded-full border-2 bg-card shadow-lg",
        "touch-none select-none tour-allow-click",
      )}
      style={{
        left: position.x,
        top: position.y,
        width: FAB_SIZE,
        height: FAB_SIZE,
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <Menu className="h-6 w-6" aria-hidden />
    </Button>,
    document.body,
  );
}
