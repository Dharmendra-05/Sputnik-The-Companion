import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Copy, Check, Compass, ZoomIn, ZoomOut } from 'lucide-react';
import { CAMPUS_LANDMARKS, CAMPUS_EDGES } from '../data/campusGraphData';
import { LandmarkNode, NavigationResponse } from '../types/sputnik';

interface TopologyMapSVGProps {
  navigationResult: NavigationResponse;
  onSelectOrigin: (id: string) => void;
  onSelectDestination: (id: string) => void;
  onResetView: () => void;
}

// SVG logical dimensions
const SVG_W = 800;
const SVG_H = 520;
const MIN_SCALE = 1.0;
const MAX_SCALE = 4.0;
const ZOOM_STEP = 0.3;

export const TopologyMapSVG: React.FC<TopologyMapSVGProps> = ({
  navigationResult,
  onSelectOrigin,
  onSelectDestination,
  onResetView,
}) => {
  const [copied, setCopied] = useState(false);
  const [hoveredNode, setHoveredNode] = useState<LandmarkNode | null>(null);
  const [selectedNode, setSelectedNode] = useState<LandmarkNode | null>(null);

  // Pan / zoom state
  const [scale, setScale] = useState(1);
  const [panX, setPanX] = useState(0);
  const [panY, setPanY] = useState(0);

  // Pointer refs — never trigger re-renders
  const svgContainerRef = useRef<SVGSVGElement>(null);
  const activePointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragOrigin = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const pinchStartDist = useRef(0);
  const pinchStartScale = useRef(1);
  const hasDragged = useRef(false);

  const clampPan = useCallback(
    (px: number, py: number, s: number): [number, number] => {
      const maxX = SVG_W * (1 - 1 / s);
      const maxY = SVG_H * (1 - 1 / s);
      return [
        Math.min(Math.max(px, 0), maxX),
        Math.min(Math.max(py, 0), maxY),
      ];
    },
    []
  );

  const applyZoom = useCallback(
    (factor: number, centerSvgX = SVG_W / 2, centerSvgY = SVG_H / 2) => {
      setScale((prev) => {
        const next = Math.min(Math.max(prev * factor, MIN_SCALE), MAX_SCALE);
        // Zoom towards the cursor point
        setPanX((px) => {
          setPanY((py) => {
            const [cx, cy] = clampPan(
              centerSvgX - (centerSvgX - px) * (next / prev),
              centerSvgY - (centerSvgY - py) * (next / prev),
              next
            );
            // Use timeout trick so React batches correctly with the outer setScale
            setTimeout(() => {
              setPanX(cx);
              setPanY(cy);
            }, 0);
            return py;
          });
          return px;
        });
        return next;
      });
    },
    [clampPan]
  );

  // Zoom centred on a point in SVG-space
  const zoomAt = useCallback(
    (factor: number, centerSvgX: number, centerSvgY: number) => {
      setScale((prevScale) => {
        const next = Math.min(Math.max(prevScale * factor, MIN_SCALE), MAX_SCALE);
        const newPanX = centerSvgX - (centerSvgX - panX) * (next / prevScale);
        const newPanY = centerSvgY - (centerSvgY - panY) * (next / prevScale);
        const [cx, cy] = clampPan(newPanX, newPanY, next);
        setPanX(cx);
        setPanY(cy);
        return next;
      });
    },
    [panX, panY, clampPan]
  );

  const resetView = useCallback(() => {
    setScale(1);
    setPanX(0);
    setPanY(0);
  }, []);

  // ── Pointer Events ──────────────────────────────────────────────────────────
  const getPointerPair = (): [PointerEvent, PointerEvent] | null => {
    const vals = Array.from(activePointers.current.values()) as unknown as [
      { x: number; y: number },
      { x: number; y: number }
    ];
    if (vals.length < 2) return null;
    return vals as unknown as [PointerEvent, PointerEvent];
  };

  const dist2D = (
    a: { x: number; y: number },
    b: { x: number; y: number }
  ) => Math.hypot(a.x - b.x, a.y - b.y);

  const svgPoint = (
    e: React.PointerEvent<SVGSVGElement>
  ): { x: number; y: number } => {
    const rect = svgContainerRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * SVG_W,
      y: ((e.clientY - rect.top) / rect.height) * SVG_H,
    };
  };

  const onPointerDown = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      hasDragged.current = false;

      if (activePointers.current.size === 1) {
        // Single pointer — start drag
        const pt = svgPoint(e);
        dragOrigin.current = { x: e.clientX, y: e.clientY, px: panX, py: panY };
      } else if (activePointers.current.size === 2) {
        // Second pointer — start pinch
        const pts = Array.from(activePointers.current.values());
        pinchStartDist.current = dist2D(pts[0], pts[1]);
        pinchStartScale.current = scale;
        dragOrigin.current = null;
      }
    },
    [panX, panY, scale]
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.current.size === 1 && dragOrigin.current && scale > 1) {
        const dx = e.clientX - dragOrigin.current.x;
        const dy = e.clientY - dragOrigin.current.y;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) hasDragged.current = true;
        const rect = svgContainerRef.current!.getBoundingClientRect();
        const svgDx = (dx / rect.width) * SVG_W;
        const svgDy = (dy / rect.height) * SVG_H;
        const [cx, cy] = clampPan(
          dragOrigin.current.px - svgDx,
          dragOrigin.current.py - svgDy,
          scale
        );
        setPanX(cx);
        setPanY(cy);
      } else if (activePointers.current.size === 2) {
        hasDragged.current = true;
        const pts = Array.from(activePointers.current.values());
        const currentDist = dist2D(pts[0], pts[1]);
        const newScale = Math.min(
          Math.max(pinchStartScale.current * (currentDist / pinchStartDist.current), MIN_SCALE),
          MAX_SCALE
        );
        // Pinch centre in SVG coords
        const rect = svgContainerRef.current!.getBoundingClientRect();
        const midClientX = (pts[0].x + pts[1].x) / 2;
        const midClientY = (pts[0].y + pts[1].y) / 2;
        const midSvgX = ((midClientX - rect.left) / rect.width) * SVG_W;
        const midSvgY = ((midClientY - rect.top) / rect.height) * SVG_H;
        const [cx, cy] = clampPan(
          midSvgX - (midSvgX - panX) * (newScale / scale),
          midSvgY - (midSvgY - panY) * (newScale / scale),
          newScale
        );
        setScale(newScale);
        setPanX(cx);
        setPanY(cy);
      }
    },
    [scale, panX, panY, clampPan]
  );

  const onPointerUp = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      e.currentTarget.releasePointerCapture(e.pointerId);
      activePointers.current.delete(e.pointerId);
      if (activePointers.current.size < 2) {
        pinchStartDist.current = 0;
      }
    },
    []
  );

  // Wheel zoom
  const onWheel = useCallback(
    (e: React.WheelEvent<SVGSVGElement>) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
      const pt = { x: 0, y: 0 };
      const rect = svgContainerRef.current!.getBoundingClientRect();
      pt.x = ((e.clientX - rect.left) / rect.width) * SVG_W;
      pt.y = ((e.clientY - rect.top) / rect.height) * SVG_H;
      zoomAt(factor, pt.x, pt.y);
    },
    [zoomAt]
  );

  // ── Existing helpers ────────────────────────────────────────────────────────
  const pathNodes = navigationResult.path_nodes || [];
  const activePathSet = new Set(pathNodes);

  const isEdgeOnPath = (fromId: string, toId: string): boolean => {
    for (let i = 0; i < pathNodes.length - 1; i++) {
      if (
        (pathNodes[i] === fromId && pathNodes[i + 1] === toId) ||
        (pathNodes[i] === toId && pathNodes[i + 1] === fromId)
      ) {
        return true;
      }
    }
    return false;
  };

  const handleCopySteps = () => {
    const text = [
      `Sputnik Campus Navigation: ${navigationResult.origin_name} to ${navigationResult.destination_name}`,
      `Total Distance: ${navigationResult.distance_meters}m (~${navigationResult.estimated_minutes} mins)`,
      `Path: ${navigationResult.path_names.join(' → ')}`,
      '',
      'Turn-by-Turn Steps:',
      ...navigationResult.instructions.map(
        (inst) =>
          `${inst.step}. ${inst.instructionText} (${inst.distanceMeters}m · ~${inst.estimatedMinutes} mins)`
      ),
    ].join('\n');

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getNodeLegIndex = (id: string): number | null => {
    const idx = pathNodes.indexOf(id);
    return idx >= 0 ? idx : null;
  };

  return (
    <div className="bg-white border border-[#EBEBEB] rounded-lg p-5 shadow-xs flex flex-col">
      {/* Map Header & Legend */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[14px] font-semibold tracking-[-0.2px] text-[#171717]">Campus topology</h3>
          <p className="mt-0.5 font-mono text-[10.5px] uppercase tracking-[0.4px] text-[#888888]">
            14 vertices · 20 walkway edges · 160-acre grid
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px]">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0070F3]" />
            <span className="text-[#4D4D4D]">Active route</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C7C7C7]" />
            <span className="text-[#888888]">Walkway</span>
          </div>
        </div>
      </div>

      {/* Map viewport */}
      <div className="relative w-full overflow-hidden rounded-md border border-[#EBEBEB]">

        {/* ── F16: Zoom Toolbar ─────────────────────────────────────────── */}
        <div className="absolute left-3 bottom-3 z-20 flex items-center gap-1">
          <button
            type="button"
            onClick={() => zoomAt(1 + ZOOM_STEP, SVG_W / 2, SVG_H / 2)}
            aria-label="Zoom in"
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#EBEBEB] bg-white/90 shadow-xs backdrop-blur-xs hover:bg-[#EBEBEB] transition-colors"
          >
            <ZoomIn className="h-3.5 w-3.5 text-[#171717]" />
          </button>
          <button
            type="button"
            onClick={() => zoomAt(1 / (1 + ZOOM_STEP), SVG_W / 2, SVG_H / 2)}
            aria-label="Zoom out"
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#EBEBEB] bg-white/90 shadow-xs backdrop-blur-xs hover:bg-[#EBEBEB] transition-colors"
          >
            <ZoomOut className="h-3.5 w-3.5 text-[#171717]" />
          </button>
          <button
            type="button"
            onClick={resetView}
            aria-label="Reset zoom"
            className="inline-flex h-7 items-center rounded border border-[#EBEBEB] bg-white/90 px-2 font-mono text-[10px] text-[#555555] shadow-xs backdrop-blur-xs hover:bg-[#EBEBEB] transition-colors"
          >
            {Math.round(scale * 100)}%
          </button>
        </div>

        {/* Scale badge */}
        <div className="pointer-events-none absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded border border-[#EBEBEB] bg-white/90 px-2.5 py-1 font-mono text-[10.5px] text-[#555555] shadow-xs backdrop-blur-xs">
          <span className="h-1.5 w-1.5 rounded-full bg-[#047857]" />
          <span>Scale 1:2500 · Planar</span>
        </div>

        <div className="pointer-events-none absolute bottom-3 right-3 z-10 flex items-center gap-1 rounded border border-[#EBEBEB] bg-white/90 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[#171717] shadow-xs backdrop-blur-xs">
          <Compass className="h-3.5 w-3.5 text-[#0070F3]" />
          <span>NORTH 000°</span>
        </div>

        {/* ── F17: Landmark Action Popover ──────────────────────────────── */}
        {selectedNode && (
          <div
            className="absolute left-1/2 top-1/2 z-30 -translate-x-1/2 -translate-y-1/2 w-56 rounded-lg border border-[#EBEBEB] bg-white shadow-lg p-4 flex flex-col gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[13px] font-semibold text-[#171717] leading-tight">{selectedNode.name}</div>
                <div className="font-mono text-[10px] text-[#888888]">{selectedNode.nodeCode}</div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNode(null)}
                className="ml-2 flex-shrink-0 text-[#A1A1A1] hover:text-[#171717] text-[16px] leading-none"
                aria-label="Close"
              >
                ×
              </button>
            </div>
            <div className="flex flex-col gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => { onSelectOrigin(selectedNode.id); setSelectedNode(null); }}
                className="w-full rounded border border-[#EBEBEB] bg-[#F5F5F5] px-3 py-1.5 text-left text-[12px] font-medium text-[#171717] hover:bg-[#E5E5E5] transition-colors"
              >
                📍 Set as Origin
              </button>
              <button
                type="button"
                onClick={() => { onSelectDestination(selectedNode.id); setSelectedNode(null); }}
                className="w-full rounded border border-[#0070F3] bg-[#EFF6FF] px-3 py-1.5 text-left text-[12px] font-medium text-[#0070F3] hover:bg-[#DBEAFE] transition-colors"
              >
                🏁 Set as Destination
              </button>
            </div>
          </div>
        )}

        {/* ── SVG Map (F15: dynamic viewBox pan/zoom) ───────────────────── */}
        {/* Dismiss popover on outside click */}
        <div
          className="map-grid-bg relative aspect-[800/520] select-none"
          onClick={() => setSelectedNode(null)}
        >
          {/* Desktop hover tooltip */}
          {hoveredNode && !selectedNode && (
            <div className="pointer-events-none absolute right-3 top-3 z-10 max-w-[240px] rounded bg-[#171717] px-2.5 py-1.5 text-xs text-white shadow-md">
              <div className="font-semibold">{hoveredNode.name}</div>
              <div className="font-mono text-[10px] text-[#A1A1A1]">{hoveredNode.nodeCode}</div>
              <div className="mt-0.5 text-[10px] text-[#D4D4D4]">
                Tap to set origin / destination
              </div>
            </div>
          )}

          <svg
            ref={svgContainerRef}
            viewBox={`${panX} ${panY} ${SVG_W / scale} ${SVG_H / scale}`}
            className="h-full w-full touch-none cursor-grab active:cursor-grabbing"
            preserveAspectRatio="xMidYMid meet"
            aria-label="Interactive campus topology map with 14 landmarks and the active walking route"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onWheel={onWheel}
          >
            {/* Defs */}
            <defs>
              <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
              <radialGradient id="destGradient" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#0070F3" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#0070F3" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* 1. Inactive Walkway Edges */}
            <g id="inactive-edges">
              {CAMPUS_EDGES.map((edge, idx) => {
                const fromN = CAMPUS_LANDMARKS.find((l) => l.id === edge.from);
                const toN = CAMPUS_LANDMARKS.find((l) => l.id === edge.to);
                if (!fromN || !toN) return null;
                const active = isEdgeOnPath(edge.from, edge.to);
                if (active) return null;
                return (
                  <line
                    key={`edge-inactive-${idx}`}
                    x1={fromN.x}
                    y1={fromN.y}
                    x2={toN.x}
                    y2={toN.y}
                    stroke="#D8D8D8"
                    strokeWidth="2"
                  />
                );
              })}
            </g>

            {/* 2. Active Route Edges */}
            <g id="active-edges">
              {CAMPUS_EDGES.map((edge, idx) => {
                const fromN = CAMPUS_LANDMARKS.find((l) => l.id === edge.from);
                const toN = CAMPUS_LANDMARKS.find((l) => l.id === edge.to);
                if (!fromN || !toN) return null;
                const active = isEdgeOnPath(edge.from, edge.to);
                if (!active) return null;
                const midX = (fromN.x + toN.x) / 2;
                const midY = (fromN.y + toN.y) / 2;
                return (
                  <g key={`edge-active-${idx}`}>
                    <line x1={fromN.x} y1={fromN.y} x2={toN.x} y2={toN.y} stroke="#0070F3" strokeWidth="8" strokeOpacity="0.2" />
                    <line x1={fromN.x} y1={fromN.y} x2={toN.x} y2={toN.y} stroke="#0070F3" strokeWidth="3.5" strokeLinecap="round" />
                    <g transform={`translate(${midX}, ${midY})`}>
                      <rect x="-20" y="-10" width="40" height="18" rx="4" fill="#FFFFFF" stroke="#0070F3" strokeWidth="1.25" />
                      <text textAnchor="middle" dominantBaseline="central" className="text-[11px] font-mono font-semibold" fill="#0070F3">
                        {edge.distance}m
                      </text>
                    </g>
                  </g>
                );
              })}
            </g>

            {/* 3. Landmark Vertices */}
            <g id="nodes">
              {CAMPUS_LANDMARKS.map((node) => {
                const legIdx = getNodeLegIndex(node.id);
                const isOrigin = node.id === navigationResult.origin;
                const isDest = node.id === navigationResult.destination;
                const isOnPath = activePathSet.has(node.id);
                const isSelected = selectedNode?.id === node.id;

                return (
                  <g
                    key={node.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredNode(node)}
                    onMouseLeave={() => setHoveredNode(null)}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!hasDragged.current) {
                        setSelectedNode(node);
                      }
                    }}
                  >
                    {/* Large invisible touch target */}
                    <circle cx={node.x} cy={node.y} r="22" fill="transparent" />

                    {/* Selection ring */}
                    {isSelected && (
                      <circle cx={node.x} cy={node.y} r="14" fill="none" stroke="#0070F3" strokeWidth="2" strokeDasharray="4 2" />
                    )}

                    {/* Destination pulse halo */}
                    {isDest && (
                      <circle cx={node.x} cy={node.y} r="18" fill="url(#destGradient)" className="animate-pulse" />
                    )}

                    {/* Node circle */}
                    {isOrigin ? (
                      <g>
                        <circle cx={node.x} cy={node.y} r="9" fill="#FFFFFF" stroke="#171717" strokeWidth="3" />
                        <circle cx={node.x} cy={node.y} r="4" fill="#0070F3" />
                      </g>
                    ) : isDest ? (
                      <g>
                        <circle cx={node.x} cy={node.y} r="9" fill="#FFFFFF" stroke="#0070F3" strokeWidth="3.5" />
                        <circle cx={node.x} cy={node.y} r="4.5" fill="#0070F3" />
                      </g>
                    ) : isOnPath ? (
                      <g>
                        <circle cx={node.x} cy={node.y} r="7.5" fill="#FFFFFF" stroke="#0070F3" strokeWidth="3" />
                        <circle cx={node.x} cy={node.y} r="2.5" fill="#0070F3" />
                      </g>
                    ) : (
                      <circle cx={node.x} cy={node.y} r="6" fill="#FFFFFF" stroke="#A1A1A1" strokeWidth="2" />
                    )}

                    {/* Labels */}
                    <g className="pointer-events-none select-none">
                      {(() => {
                        let dx = 12;
                        let dy = -6;
                        let anchor: 'start' | 'end' | 'middle' = 'start';

                        if (node.id === 'main_gate') { dx = -12; dy = 26; anchor = 'middle'; }
                        else if (node.id === 'health_center') { dx = 0; dy = 24; anchor = 'middle'; }
                        else if (node.id === 'gh') { dx = 14; dy = 22; anchor = 'start'; }
                        else if (node.id === 'sports_complex') { dx = -14; dy = -12; anchor = 'end'; }
                        else if (node.id === 'library') { dx = -12; dy = -6; anchor = 'end'; }
                        else if (node.id === 'admin_block') { dx = 12; dy = -4; anchor = 'start'; }
                        else if (node.id === 'central_mess') { dx = 14; dy = 10; anchor = 'start'; }
                        else if (node.id === 'bh1' || node.id === 'bh2' || node.id === 'bh3') { dx = 14; dy = 0; anchor = 'start'; }

                        return (
                          <>
                            <text
                              x={node.x + dx}
                              y={node.y + dy}
                              textAnchor={anchor}
                              paintOrder="stroke"
                              stroke="#FFFFFF"
                              strokeWidth="3"
                              strokeLinejoin="round"
                              className={`text-[14.5px] font-sans ${
                                isOrigin || isDest
                                  ? 'font-bold fill-[#0070F3]'
                                  : isOnPath
                                  ? 'font-semibold fill-[#0070F3]'
                                  : 'font-medium fill-[#333333]'
                              }`}
                            >
                              {node.shortLabel}
                              {isOrigin ? ' (Origin)' : isDest ? ' (Dest)' : ''}
                            </text>
                            <text
                              x={node.x + dx}
                              y={node.y + dy + 13}
                              textAnchor={anchor}
                              paintOrder="stroke"
                              stroke="#FFFFFF"
                              strokeWidth="3"
                              strokeLinejoin="round"
                              className="text-[10.5px] font-mono fill-[#777777]"
                            >
                              {node.nodeCode}
                              {legIdx !== null && legIdx > 0 && !isDest
                                ? ` [LEG ${legIdx}]`
                                : isDest
                                ? ' [TERMINUS]'
                                : ''}
                            </text>
                          </>
                        );
                      })()}
                    </g>
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
      </div>

      {/* Map Bottom Telemetry & Utility Actions */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#EBEBEB] pt-3.5">
        <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-[#666666]">
          <span className="rounded border border-[#EBEBEB] bg-[#F5F5F5] px-2 py-1 text-[#171717]">
            Dijkstra: {navigationResult.execution_ms}ms
          </span>
          <span className="hidden text-[#888888] sm:inline">Density 0.22 · sparse planar</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetView}
            className="inline-flex h-8 touch-manipulation items-center gap-1.5 rounded-md border border-[#EBEBEB] bg-[#F5F5F5] px-2.5 text-[11px] font-medium text-[#171717] transition-colors hover:bg-[#EBEBEB]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleCopySteps}
            className="inline-flex h-8 touch-manipulation items-center gap-1.5 rounded-md border border-[#EBEBEB] bg-[#F5F5F5] px-2.5 text-[11px] font-medium text-[#171717] transition-colors hover:bg-[#EBEBEB]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-emerald-600">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy steps</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
