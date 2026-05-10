"use client";

import { useEffect, useRef, useState } from "react";

interface ResizableRightPanelProps {
  children: React.ReactNode;
}

const MIN_WIDTH = 320;
const MAX_WIDTH_PX = 600;
const MAX_WIDTH_RATIO = 0.5; // 50% of viewport

export function ResizableRightPanel({ children }: ResizableRightPanelProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState<number>(400);
  const [maxWidth, setMaxWidth] = useState<number>(MAX_WIDTH_PX);
  const [isResizing, setIsResizing] = useState(false);

  useEffect(() => {
    const updateMaxWidth = () => {
      const vw = window.innerWidth || MAX_WIDTH_PX * 2;
      setMaxWidth(Math.min(MAX_WIDTH_PX, vw * MAX_WIDTH_RATIO));
    };

    updateMaxWidth();
    window.addEventListener("resize", updateMaxWidth);
    return () => window.removeEventListener("resize", updateMaxWidth);
  }, []);

  useEffect(() => {
    if (!isResizing) return;

    const handleMouseMove = (event: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const newWidth = rect.right - event.clientX;
      const clamped = Math.max(MIN_WIDTH, Math.min(maxWidth, newWidth));
      setWidth(clamped);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isResizing, maxWidth]);

  return (
    <div
      ref={containerRef}
      className="self-start shrink-0 pl-6 pr-6"
      style={{ width: `${width}px` }}
    >
      <div className="relative h-full">
        <button
          type="button"
          onMouseDown={() => setIsResizing(true)}
          className="absolute -left-1 top-1/2 -translate-y-1/2 flex h-10 w-4 cursor-col-resize items-center justify-center rounded-full bg-border/20 hover:bg-border/40"
          aria-label="Resize notes panel"
        >
          <div className="h-6 w-0.5 rounded-full bg-border" />
        </button>
        <div className="block">{children}</div>
      </div>
    </div>
  );
}

