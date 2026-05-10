"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTimes,
  faSpinner,
  faProjectDiagram,
  faExpand,
  faCompress,
} from "@fortawesome/free-solid-svg-icons";

// ─── Types ───────────────────────────────────────────────────────────────────

// Simplified tree structure for the mind map
type MindMapNode = {
  id: string; // Unique identifier (Database ID for topics)
  label: string; // Text to display
  summary?: string; // Pre-loaded summary
  children: MindMapNode[]; // Recursive child nodes
};

// ─── Layout Engine ───────────────────────────────────────────────────────────

// LayoutNode extends MindMapNode with computed positions (x, y)
type LayoutNode = MindMapNode & {
  x: number;
  y: number;
  depth: number; // Level of the tree (0 = Root)
  nodeH: number; // Dynamic height calculated based on text
  childrenLayout: LayoutNode[];
};

const NODE_WIDTH = 160;
const NODE_HEIGHT = 44;
const H_GAP = 24;   // Horizontal spacing between siblings
const V_GAP = 80;   // Vertical spacing between parent and children levels

/**
 * Estimates the height needed for a node base based on its label's character count.
 * Uses a simple wrap logic (max ~18 chars per line).
 */
function estimateNodeHeight(label: string, fontSize: number): number {
  const words = label.split(" ");
  let linesCount = 1;
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > 18) {
      linesCount++;
      line = w;
    } else {
      line = (line + " " + w).trim();
    }
  }
  return Math.max(NODE_HEIGHT, linesCount * (fontSize + 4) + 16);
}

/**
 * Recursively calculates the total width a subtree will take on screen.
 * This is used to ensure horizontal centering of parent nodes above their children.
 */
function measureSubtreeWidth(node: MindMapNode): number {
  if (!node.children || node.children.length === 0) return NODE_WIDTH;
  const childrenW = node.children.reduce(
    (sum, c) => sum + measureSubtreeWidth(c) + H_GAP,
    -H_GAP
  );
  return Math.max(NODE_WIDTH, childrenW);
}

/**
 * The core layout engine. Recursively creates a LayoutNode tree with absolute (x, y) coordinates.
 * Placement logic: 
 * 1. Calculate node height.
 * 2. If children exist, distribute them horizontally around the parent's center.
 * 3. Position parent exactly above children's combined center.
 */
function layoutTree(node: MindMapNode, x: number, y: number, depth: number): LayoutNode {
  const childrenLayout: LayoutNode[] = [];
  const fs = depth === 0 ? 14 : depth === 1 ? 12 : 11;
  const nodeH = estimateNodeHeight(node.label, fs);

  if (!node.children || node.children.length === 0) {
    return { ...node, x, y, depth, nodeH, childrenLayout };
  }

  const totalW = node.children.reduce(
    (sum, c) => sum + measureSubtreeWidth(c) + H_GAP,
    -H_GAP
  );

  let curX = x - totalW / 2;
  for (const child of node.children) {
    const subtreeW = measureSubtreeWidth(child);
    const childCenterX = curX + subtreeW / 2;
    childrenLayout.push(
      layoutTree(child, childCenterX, y + nodeH + V_GAP, depth + 1)
    );
    curX += subtreeW + H_GAP;
  }

  return { ...node, x, y, depth, nodeH, childrenLayout };
}

// ─── Theme colors (globals.css — chart + semantic tokens) ─────────────────

const DEPTH_COLOR_VARS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;

function depthColor(depth: number): string {
  return DEPTH_COLOR_VARS[depth % DEPTH_COLOR_VARS.length];
}

/** SVG fills that must track light/dark theme */
const svgTheme = {
  nodeSurface: "var(--card)",
  onAccent: "var(--primary-foreground)",
  cardStroke: "var(--card)",
} as const;

// ─── SVG Renderer ────────────────────────────────────────────────────────────

function renderEdges(node: LayoutNode): React.ReactNode[] {
  const edges: React.ReactNode[] = [];
  for (const child of node.childrenLayout) {
    // Parent bottom center (use actual dynamic height)
    const x1 = node.x;
    const y1 = node.y + node.nodeH/2;
    // Child top center (use actual dynamic height)
    const x2 = child.x;
    const y2 = child.y - child.nodeH/2;
    
    const my = (y1 + y2) / 2;
    edges.push(
      <path
        key={`edge-${node.id}-${child.id}`}
        d={`M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`}
        fill="none"
        stroke={depthColor(child.depth)}
        strokeWidth={child.depth === 1 ? 2.5 : 1.5}
        strokeOpacity={0.55}
      />
    );
    edges.push(...renderEdges(child));
  }
  return edges;
}

/**
 * Renders the nodes of the tree.
 * Each node is an SVG group containing:
 * 1. An opaque white rect (hides lines piercing through)
 * 2. A themed colored rect (main node body)
 * 3. Wrapped text labels
 * 4. Conditional 'Summary' button for Level-1 nodes
 */
function renderNodes(
  node: LayoutNode,
  onHover: (id: string | null) => void,
  hoveredId: string | null,
  onSummaryRequest: (id: string, label: string) => void
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const isHovered = hoveredId === node.id;
  const color = depthColor(node.depth);

  const rx = node.depth === 0 ? 22 : 14;
  const fw = node.depth === 0 ? 700 : node.depth === 1 ? 600 : 500;
  const fs = node.depth === 0 ? 14 : node.depth === 1 ? 12 : 11;
  const nodeH = node.nodeH;

  // Wrap label
  const words = node.label.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > 18) {
      lines.push(line.trim());
      line = w;
    } else {
      line = (line + " " + w).trim();
    }
  }
  if (line) lines.push(line);

  const lineH = fs + 4;
  const textH = lines.length * lineH;

  // Buttons for Topics (Level 1 only)
  const showSummaryBtn = isHovered && node.depth === 1;
  const btnW = 90;
  const btnH = 26;

  nodes.push(
    <g
      key={node.id}
      onMouseEnter={() => onHover(node.id)}
      onMouseLeave={() => onHover(null)}
      onClick={(e) => {
        e.stopPropagation();
        onHover(hoveredId === node.id ? null : node.id);
      }}
      style={{ cursor: "default" }}
    >
      {/* Invisible bridge/hit-area to prevent 'losing' hover between node and button */}
      <rect
        x={node.x - NODE_WIDTH / 2 - 10}
        y={node.y - nodeH / 2 - 10}
        width={NODE_WIDTH + 20}
        height={nodeH + (showSummaryBtn ? (btnH + 15) : 0) + 20}
        fill="transparent"
      />

      <g transform={`translate(${node.x - NODE_WIDTH / 2}, ${node.y - nodeH / 2})`}>
        {/* Opaque White Background to hide lines underneath */}
        <rect
          width={NODE_WIDTH}
          height={nodeH}
          rx={rx}
          fill={svgTheme.nodeSurface}
          fillOpacity={1}
        />
        <rect
          width={NODE_WIDTH}
          height={nodeH}
          rx={rx}
          fill={color}
          fillOpacity={isHovered ? 0.15 : 0.08}
          stroke={color}
          strokeWidth={isHovered ? 2.5 : 1.5}
          strokeOpacity={isHovered ? 1 : 0.7}
        />
        {lines.map((l, i) => (
          <text
            key={i}
            x={NODE_WIDTH / 2}
            y={nodeH / 2 - textH / 2 + i * lineH + lineH * 0.75}
            textAnchor="middle"
            fill={color}
            fontWeight={fw}
            fontSize={fs}
            fontFamily="Inter, system-ui, sans-serif"
          >
            {l}
          </text>
        ))}
      </g>

      {showSummaryBtn && (
        <g
          transform={`translate(${node.x - btnW / 2}, ${node.y + nodeH / 2 + 8})`}
          onClick={(e) => {
            e.stopPropagation();
            onSummaryRequest(node.id, node.label);
          }}
          style={{ cursor: "pointer" }}
          className="animate-in fade-in slide-in-from-top-1 duration-200"
        >
          <rect
            width={btnW}
            height={btnH}
            rx={8}
            fill={color}
            stroke={svgTheme.cardStroke}
            strokeWidth={1.5}
            className="shadow-lg"
          />
          <text
            x={btnW / 2}
            y={btnH / 2 + 4}
            textAnchor="middle"
            fill={svgTheme.onAccent}
            fontSize={10}
            fontWeight={900}
            style={{ pointerEvents: "none" }}
          >
            📘 SUMMARY
          </text>
        </g>
      )}
    </g>
  );

  for (const child of node.childrenLayout) {
    nodes.push(...renderNodes(child, onHover, hoveredId, onSummaryRequest));
  }
  return nodes;
}

// ─── Main Component ──────────────────────────────────────────────────────────

interface ChapterMindMapModalProps {
  chapterId: number;
  chapterTitle: string;
  isOpen: boolean;
  onClose: () => void;
}

export function ChapterMindMapModal({
  chapterId,
  chapterTitle,
  isOpen,
  onClose,
}: ChapterMindMapModalProps) {
  const [mindMap, setMindMap] = useState<MindMapNode | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [fullscreen, setFullscreen] = useState(false);

  // Pan + zoom state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragging = useRef(false);
  const lastPos = useRef({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);
  const [selectedTopic, setSelectedTopic] = useState<{ id: string; label: string; summary?: string } | null>(null);

  // Derive layout (needed by openSummary)
  const layout = mindMap ? layoutTree(mindMap, 200, 100, 0) : null;

  const fetchMindMap = useCallback(
    async () => {
      setLoading(true);
      setError(null);
      try {
        const url = `/api/mindmap/${chapterId}`;
        const res = await fetch(url);
        if (!res.ok) throw new Error("Failed to generate mind map");
        const data = await res.json();
        setMindMap(data.mindMap);
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : "Unknown error";
        setError(message);
      } finally {
        setLoading(false);
      }
    },
    [chapterId]
  );

  const openSummary = useCallback(
    (topicId: string, label: string) => {
      if (!layout) return;

      let foundSummary = "No insights found.";
      const findNode = (n: LayoutNode) => {
        if (n.id === topicId) {
          foundSummary = n.summary || foundSummary;
          return;
        }
        n.childrenLayout.forEach(findNode);
      };
      findNode(layout);

      setSelectedTopic({ id: topicId, label, summary: foundSummary });
    },
    [layout]
  );

  useEffect(() => {
    if (isOpen && !mindMap) {
      fetchMindMap();
      const isMobile = typeof window !== "undefined" && window.innerWidth < 768;
      setZoom(isMobile ? 0.6 : 1);
      setPan({ x: isMobile ? 10 : 20, y: 0 });
    }
  }, [isOpen, mindMap, fetchMindMap]);

  // Compute bounding box for viewBox
  let minX = 0, maxX = 0, minY = 0, maxY = 0;
  if (layout) {
    const allNodes: LayoutNode[] = [];
    const collect = (n: LayoutNode) => {
      allNodes.push(n);
      n.childrenLayout.forEach(collect);
    };
    collect(layout);
    minX = Math.min(...allNodes.map((n) => n.x - NODE_WIDTH / 2)) - 60;
    maxX = Math.max(...allNodes.map((n) => n.x + NODE_WIDTH / 2)) + 60;
    minY = Math.min(...allNodes.map((n) => n.y - NODE_HEIGHT)) - 60;
    maxY = Math.max(...allNodes.map((n) => n.y + NODE_HEIGHT)) + 60;
  }

  // Pan handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    dragging.current = true;
    lastPos.current = { x: e.clientX, y: e.clientY };
  };
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging.current) return;
    const dx = e.clientX - lastPos.current.x;
    const dy = e.clientY - lastPos.current.y;
    setPan((p) => ({ x: p.x + dx / zoom, y: p.y + dy / zoom }));
    lastPos.current = { x: e.clientX, y: e.clientY };
  };
  const handleMouseUp = () => { dragging.current = false; };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    setZoom((z) => Math.min(3, Math.max(0.3, z - e.deltaY * 0.001)));
  };

  if (!isOpen) return null;

  const modalClass = fullscreen
    ? "fixed inset-0 z-50 flex flex-col bg-background"
    : "fixed inset-0 z-50 flex items-center justify-center sm:p-4";

  const containerClass = fullscreen
    ? "flex flex-col w-full h-full"
    : "flex flex-col bg-background rounded-none sm:rounded-2xl shadow-2xl border-none sm:border border-border w-full h-full sm:max-w-5xl sm:max-h-[90vh]";

  return (
    <div className={modalClass}>
      {/* Backdrop */}
      {!fullscreen && (
        <div
          className="absolute inset-0 bg-foreground/50 backdrop-blur-sm"
          onClick={onClose}
        />
      )}

      <div className={`relative ${containerClass}`}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sidebar-accent flex items-center justify-center">
              <FontAwesomeIcon icon={faProjectDiagram} className="text-sidebar-primary w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-foreground text-base leading-tight">Mind Map</h2>
              <p className="text-xs text-muted-foreground">{chapterTitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFullscreen(!fullscreen)}
              className="w-8 h-8 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:bg-muted transition-colors"
            >
              <FontAwesomeIcon icon={fullscreen ? faCompress : faExpand} className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-lg border border-border flex items-center justify-center text-muted-foreground hover:bg-muted transition-colors"
            >
              <FontAwesomeIcon icon={faTimes} className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Zoom controls */}
        <div className="absolute top-20 right-4 flex flex-col gap-1 z-10">
          <button
            onClick={() => setZoom((z) => Math.min(3, z + 0.2))}
            className="w-7 h-7 rounded-lg bg-card border border-border text-sm font-bold text-foreground hover:bg-muted flex items-center justify-center"
          >+</button>
          <button
            onClick={() => setZoom(1)}
            className="w-7 h-7 rounded-lg bg-card border border-border text-xs font-bold text-muted-foreground hover:bg-muted flex items-center justify-center"
          >1x</button>
          <button
            onClick={() => setZoom((z) => Math.max(0.3, z - 0.2))}
            className="w-7 h-7 rounded-lg bg-card border border-border text-sm font-bold text-foreground hover:bg-muted flex items-center justify-center"
          >-</button>
        </div>

        {/* Canvas */}
        <div
          className="flex-1 overflow-hidden relative"
          style={{ cursor: dragging.current ? "grabbing" : "grab" }}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchStart={(e) => {
            dragging.current = true;
            const touch = e.touches[0];
            lastPos.current = { x: touch.clientX, y: touch.clientY };
          }}
          onTouchMove={(e) => {
            if (!dragging.current) return;
            const touch = e.touches[0];
            const dx = touch.clientX - lastPos.current.x;
            const dy = touch.clientY - lastPos.current.y;
            setPan((p) => ({ x: p.x + dx / zoom, y: p.y + dy / zoom }));
            lastPos.current = { x: touch.clientX, y: touch.clientY };
          }}
          onTouchEnd={() => { dragging.current = false; }}
          onWheel={handleWheel}
        >
          {loading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background/80">
              <FontAwesomeIcon icon={faSpinner} className="w-8 h-8 text-primary animate-spin" />
              <p className="text-sm text-muted-foreground font-medium">Generating mind map…</p>
            </div>
          )}

          {error && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <p className="text-destructive font-semibold mb-2">Failed to load</p>
                <p className="text-sm text-muted-foreground mb-4">{error}</p>
                <button
                  onClick={() => fetchMindMap()}
                  className="px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-semibold"
                >
                  Retry
                </button>
              </div>
            </div>
          )}

          {layout && !loading && (
            <svg
              ref={svgRef}
              width="100%"
              height="100%"
              style={{ userSelect: "none" }}
              onClick={() => setHoveredId(null)}
            >
              <g
                transform={`scale(${zoom}) translate(${pan.x}, ${pan.y + Math.abs(minY) + 30})`}
              >
                {/* Grid dots */}
                <defs>
                  <pattern id="mm-grid" x="0" y="0" width="30" height="30" patternUnits="userSpaceOnUse">
                    <circle cx="1" cy="1" r="1" fill="currentColor" opacity="0.1" className="text-border" />
                  </pattern>
                </defs>
                <rect
                  x={minX - 200}
                  y={minY - 200}
                  width={maxX - minX + 400}
                  height={maxY - minY + 400}
                  fill="url(#mm-grid)"
                />

                {/* Edges */}
                {renderEdges(layout)}

                {/* Nodes */}
                {renderNodes(layout, setHoveredId, hoveredId, openSummary)}
              </g>
            </svg>
          )}
        </div>

        {/* Summary Popover */}
        {selectedTopic && (
          <div className="absolute inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-foreground/20 backdrop-blur-[2px]">
            <div className="bg-card text-card-foreground border border-border rounded-2xl sm:rounded-3xl shadow-2xl w-full max-w-sm sm:max-w-md p-6 sm:p-8 animate-in zoom-in-95 duration-200">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-sidebar-accent flex items-center justify-center">
                    <FontAwesomeIcon icon={faProjectDiagram} className="text-sidebar-primary w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-black text-foreground tracking-tight leading-none uppercase text-xs mb-1">
                      Topic Insights
                    </h3>
                    <p className="text-sm font-bold text-muted-foreground">{selectedTopic.label}</p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedTopic(null)}
                  className="w-10 h-10 rounded-2xl bg-muted text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all flex items-center justify-center shadow-sm"
                >
                  <FontAwesomeIcon icon={faTimes} />
                </button>
              </div>

              <div className="space-y-4">
                  <div className="p-5 bg-muted/50 rounded-2xl border border-border relative">
                    <div className="absolute -top-3 left-6 px-3 py-1 bg-primary text-primary-foreground text-[10px] font-black uppercase tracking-tighter rounded-full shadow-lg">
                      AI Summary
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed font-medium mt-1">
                      {selectedTopic.summary || "No insights found."}
                    </p>
                  </div>
              </div>

              <div className="mt-8">
                <button
                  onClick={() => setSelectedTopic(null)}
                  className="w-full py-4 rounded-2xl bg-primary text-primary-foreground font-black text-sm uppercase tracking-widest hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl"
                >
                  Got it, Thanks
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="px-6 py-2 border-t border-border shrink-0 flex items-center justify-between text-xs text-muted-foreground">
          <span>Scroll to zoom • Drag to pan</span>
          <span>
            {layout ? `${mindMap?.children?.length ?? 0} topics` : ""}
          </span>
        </div>
      </div>
    </div>
  );
}

