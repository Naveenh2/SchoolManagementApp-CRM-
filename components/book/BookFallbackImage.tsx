"use client";

import { cn } from "@/lib/utils";

interface BookFallbackImageProps {
  title: string;
  className?: string;
  showTitle?: boolean;
  student?: boolean;
}

/**
 * Fallback image component that displays book title initials.
 * When student=true, renders a full book-cover-style fallback
 * with a decorative pattern and title — matching the card image area.
 */
export function BookFallbackImage({
  title,
  className,
  showTitle = true,
  student = false,
}: BookFallbackImageProps) {
  // Extract initials (max 2 chars)
  const getInitials = (title: string): string => {
    const words = title.trim().split(/\s+/);
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return words
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase();
  };

  // Deterministic color pair (bg + accent) from title hash
  const getPalette = (title: string) => {
    const palettes: Array<{ bg: string; accent: string; text: string }> = [
      { bg: "#4F8EF7", accent: "#A8C8FF", text: "#ffffff" },   // blue
      { bg: "#43B89C", accent: "#A8EDD8", text: "#ffffff" },   // teal
      { bg: "#9B6DFF", accent: "#D4BFFF", text: "#ffffff" },   // purple
      { bg: "#F76F72", accent: "#FFB8B9", text: "#ffffff" },   // coral
      { bg: "#F0A500", accent: "#FFD97A", text: "#ffffff" },   // amber
      { bg: "#3BBFCE", accent: "#A8EAF2", text: "#ffffff" },   // cyan
      { bg: "#5CB85C", accent: "#B2EAB2", text: "#ffffff" },   // green
      { bg: "#E8636A", accent: "#F4ADAF", text: "#ffffff" },   // rose
      { bg: "#7B68EE", accent: "#C4BCFF", text: "#ffffff" },   // slate-purple
      { bg: "#FF8C42", accent: "#FFCAA0", text: "#ffffff" },   // orange
    ];
    let hash = 0;
    for (let i = 0; i < title.length; i++) {
      hash = title.charCodeAt(i) + ((hash << 5) - hash);
    }
    return palettes[Math.abs(hash) % palettes.length];
  };

  const initials = getInitials(title);
  const palette = getPalette(title);
  const subject = title.split("-")[0].trim().toUpperCase();

  // ── Student book-cover style fallback ──────────────────────────────────────
  if (student) {
    return (
      <div
        className={cn("relative w-full h-full overflow-hidden flex flex-col", className)}
        style={{ background: palette.bg }}
      >
        {/* Decorative top band */}
        {/* <div
          className="w-full"
          style={{ height: "8px", background: palette.accent, opacity: 0.6 }}
        /> */}

        {/* Decorative circles — background layer */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div
            className="absolute rounded-full opacity-20"
            style={{
              width: "220px",
              height: "220px",
              background: palette.accent,
              top: "-60px",
              right: "-60px",
            }}
          />
          <div
            className="absolute rounded-full opacity-15"
            style={{
              width: "160px",
              height: "160px",
              background: palette.accent,
              bottom: "20px",
              left: "-40px",
            }}
          />
          <div
            className="absolute rounded-full opacity-10"
            style={{
              width: "80px",
              height: "80px",
              background: "color-mix(in srgb, var(--background) 92%, transparent)",
              bottom: "80px",
              right: "20px",
            }}
          />
        </div>

        {/* Subject label pill */}
        <div className="absolute top-4 left-4">
          <span
            className="text-xs font-black uppercase tracking-widest px-3 py-1 rounded-full"
            style={{
              background: "rgba(255,255,255,0.25)",
              color: palette.text,
              backdropFilter: "blur(4px)",
            }}
          >
            {subject}
          </span>
        </div>

        {/* Central initials badge */}
        <div className="flex-1 flex items-center justify-center">
          <div
            className="flex items-center justify-center rounded-2xl shadow-lg"
            style={{
              width: "96px",
              height: "96px",
              background: "rgba(255,255,255,0.22)",
              backdropFilter: "blur(6px)",
              border: "2px solid rgba(255,255,255,0.35)",
            }}
          >
            <span
              className="font-black select-none"
              style={{ fontSize: "2.8rem", color: palette.text }}
            >
              {initials}
            </span>
          </div>
        </div>

        {/* Title strip at bottom */}
        {/* {showTitle && (
          <div
            className="px-4 pb-4 pt-2"
            style={{ background: "rgba(0,0,0,0.18)" }}
          >
            <p
              className="text-sm font-bold leading-snug line-clamp-2"
              style={{ color: palette.text }}
            >
              {title}
            </p>
          </div>
        )} */}

        {/* Decorative bottom band */}
        {/* <div
          className="w-full shrink-0"
          style={{ height: "6px", background: palette.accent, opacity: 0.5 }}
        /> */}
      </div>
    );
  }

  // ── Default (non-student) fallback ─────────────────────────────────────────
  return (
    <div
      className={cn(
        "relative w-full h-full flex flex-col items-center justify-center",
        className
      )}
      style={{ background: palette.bg }}
    >
      <div
        className="flex items-center justify-center rounded-2xl font-semibold"
        style={{
          width: "96px",
          height: "96px",
          background: "rgba(255,255,255,0.2)",
        }}
      >
        <span className="text-6xl text-white font-bold">{initials}</span>
      </div>

      {showTitle && (
        <div className="absolute bottom-3 left-3 right-3">
          <p className="text-md capitalize font-semibold text-white leading-tight line-clamp-3">
            {title}
          </p>
        </div>
      )}
    </div>
  );
}