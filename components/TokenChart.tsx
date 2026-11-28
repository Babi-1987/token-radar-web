"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { fmtUsd } from "../lib/coingecko";

const H = 260;
const PAD = 8;

interface Pt {
  x: number;
  y: number;
}

function smoothPath(pts: Pt[]): string {
  if (pts.length < 2) return "";
  const f = (n: number) => n.toFixed(2);
  let d = `M ${f(pts[0].x)} ${f(pts[0].y)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${f(c1x)} ${f(c1y)}, ${f(c2x)} ${f(c2y)}, ${f(p2.x)} ${f(p2.y)}`;
  }
  return d;
}

function formatTime(ts: number, timeframeLabel: string): string {
  const d = new Date(ts);
  if (["1H", "4H", "24H"].includes(timeframeLabel)) {
    return d.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export default function TokenChart({
  data,
  up,
  timeframeLabel,
}: {
  data: [number, number][];
  up: boolean;
  timeframeLabel: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const w = entries[0].contentRect.width;
      if (w > 0) setWidth(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const color = up ? "#34d399" : "#f87171";

  const geom = useMemo(() => {
    if (data.length < 2) return null;
    const values = data.map(([, p]) => p);
    let min = Math.min(...values);
    let max = Math.max(...values);
    if (max === min) {
      max = min + Math.abs(min) * 0.01 + 1;
      min = min - Math.abs(min) * 0.01 - 1;
    }
    const innerH = H - PAD * 2;
    const pts: Pt[] = data.map(([ts, p], i) => ({
      x: PAD + (i / (data.length - 1)) * (width - PAD * 2),
      y: PAD + (1 - (p - min) / (max - min)) * innerH,
    }));
    const line = smoothPath(pts);
    const area = `${line} L ${pts[pts.length - 1].x.toFixed(2)} ${H} L ${pts[0].x.toFixed(2)} ${H} Z`;
    return { pts, line, area, min, max };
  }, [data, width]);

  if (!geom) {
    return (
      <div className="flex h-[260px] items-center justify-center text-sm text-zinc-500">
        No chart data for this timeframe yet.
      </div>
    );
  }

  const hoverPt = hover !== null ? geom.pts[hover] : null;
  const hoverPrice = hover !== null ? data[hover][1] : null;
  const hoverTs = hover !== null ? data[hover][0] : null;

  return (
    <div ref={wrapRef} className="relative w-full">
      {hoverPt && hoverPrice !== null && hoverTs !== null && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-lg border border-zinc-700 bg-zinc-900/95 px-2.5 py-1.5 text-center shadow-lg shadow-black/40"
          style={{
            left: Math.max(64, Math.min(width - 64, hoverPt.x)),
            top: 4,
          }}
        >
          <p className="font-mono text-sm font-semibold text-zinc-100">
            {fmtUsd(hoverPrice)}
          </p>
          <p className="font-mono text-[11px] text-zinc-500">
            {formatTime(hoverTs, timeframeLabel)}
          </p>
        </div>
      )}
      <svg
        data-testid="price-chart"
        width={width}
        height={H}
        className="block w-full"
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const idx = Math.round((x / rect.width) * (data.length - 1));
          setHover(Math.max(0, Math.min(data.length - 1, idx)));
        }}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor={color} stopOpacity="0.25" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75].map((f) => {
          const y = PAD + f * (H - PAD * 2);
          const val = geom.max - f * (geom.max - geom.min);
          return (
            <g key={f}>
              <line
                x1={PAD}
                x2={width - PAD}
                y1={y}
                y2={y}
                stroke="#27272a"
                strokeWidth="1"
              />
              <text
                x={width - PAD}
                y={y - 4}
                textAnchor="end"
                fontSize="10"
                fill="#71717a"
                fontFamily="ui-monospace, monospace"
              >
                {fmtUsd(val)}
              </text>
            </g>
          );
        })}

        <path d={geom.area} fill="url(#chartFill)" />
        <path
          d={geom.line}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {hoverPt && (
          <g>
            <line
              x1={hoverPt.x}
              x2={hoverPt.x}
              y1={PAD}
              y2={H - PAD}
              stroke="#52525b"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle
              cx={hoverPt.x}
              cy={hoverPt.y}
              r="5"
              fill={color}
              stroke="#09090b"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>
    </div>
  );
}
