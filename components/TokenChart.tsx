"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { fmtPct, fmtUsd } from "../lib/coingecko";

const H = 260;
const TICK_H = 18;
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
  // Click-to-inspect (std. 4): tap/click pins a point — the inspector
  // panel below stays put with exact values until cleared.
  const [pinned, setPinned] = useState<number | null>(null);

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

  // A pinned point belongs to the current dataset — clear it on change.
  useEffect(() => {
    setPinned(null);
  }, [data]);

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
    // 18% headroom above the highest point (std. 5) so peak labels never
    // hit the card's top edge; tiny bottom pad so the line never touches
    // the axis.
    const range = max - min;
    const dispMax = max + range * 0.18;
    const dispMin = min - range * 0.02;
    const innerH = H - PAD * 2;
    const pts: Pt[] = data.map(([ts, p], i) => ({
      x: PAD + (i / (data.length - 1)) * (width - PAD * 2),
      y: PAD + (1 - (p - dispMin) / (dispMax - dispMin)) * innerH,
    }));
    const line = smoothPath(pts);
    const area = `${line} L ${pts[pts.length - 1].x.toFixed(2)} ${H} L ${pts[0].x.toFixed(2)} ${H} Z`;
    // X-axis ticks, throttled on mobile so labels never overlap (std. 5).
    const tickCount = width < 480 ? 3 : 5;
    const ticks = Array.from({ length: tickCount }, (_, k) => {
      const idx = Math.round((k / (tickCount - 1)) * (data.length - 1));
      return { idx, ts: data[idx][0], x: pts[idx].x };
    });
    return { pts, line, area, min, max, dispMin, dispMax, ticks };
  }, [data, width]);

  if (!geom) {
    return (
      <div className="flex h-[278px] items-center justify-center text-sm text-zinc-500">
        No chart data for this timeframe yet.
      </div>
    );
  }

  const activeIdx = hover ?? pinned;
  const activePt = activeIdx !== null ? geom.pts[activeIdx] : null;
  const activePrice = activeIdx !== null ? data[activeIdx][1] : null;
  const activeTs = activeIdx !== null ? data[activeIdx][0] : null;

  const pinnedChange =
    pinned !== null && data.length >= 2
      ? ((data[pinned][1] - data[0][1]) / data[0][1]) * 100
      : null;

  const idxFromEvent = (clientX: number, rectLeft: number, rectWidth: number) => {
    const x = clientX - rectLeft;
    const idx = Math.round((x / rectWidth) * (data.length - 1));
    return Math.max(0, Math.min(data.length - 1, idx));
  };

  return (
    <div ref={wrapRef} className="relative w-full">
      {activePt && activePrice !== null && activeTs !== null && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-lg border border-zinc-700 bg-zinc-900/95 px-2.5 py-1.5 text-center shadow-lg shadow-black/40"
          style={{
            left: Math.max(64, Math.min(width - 64, activePt.x)),
            top: 4,
          }}
        >
          <p className="font-mono text-sm font-semibold text-zinc-100">
            {fmtUsd(activePrice)}
          </p>
          <p className="font-mono text-[11px] text-zinc-500">
            {formatTime(activeTs, timeframeLabel)}
          </p>
        </div>
      )}
      <svg
        data-testid="price-chart"
        width={width}
        height={H + TICK_H}
        className="block w-full cursor-crosshair"
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setHover(idxFromEvent(e.clientX, rect.left, rect.width));
        }}
        onMouseLeave={() => setHover(null)}
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const idx = idxFromEvent(e.clientX, rect.left, rect.width);
          setPinned((prev) => (prev === idx ? null : idx));
        }}
      >
        <defs>
          <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor={color} stopOpacity="0.25" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0.25, 0.5, 0.75].map((f) => {
          const y = PAD + f * (H - PAD * 2);
          const val = geom.dispMax - f * (geom.dispMax - geom.dispMin);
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

        {geom.ticks.map((t) => (
          <text
            key={t.idx}
            x={Math.max(24, Math.min(width - 24, t.x))}
            y={H + 13}
            textAnchor="middle"
            fontSize="10"
            fill="#71717a"
            fontFamily="ui-monospace, monospace"
          >
            {formatTime(t.ts, timeframeLabel)}
          </text>
        ))}

        {activePt && (
          <g>
            <line
              x1={activePt.x}
              x2={activePt.x}
              y1={PAD}
              y2={H - PAD}
              stroke="#52525b"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle
              cx={activePt.x}
              cy={activePt.y}
              r="5"
              fill={color}
              stroke="#09090b"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>

      {pinned !== null && activePrice !== null && activeTs !== null && (
        <div
          data-testid="chart-inspector"
          className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-zinc-800 bg-zinc-950/70 px-4 py-3"
        >
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
              Pinned
            </p>
            <p className="font-mono text-sm font-semibold text-zinc-100">
              {fmtUsd(activePrice)}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
              Time
            </p>
            <p className="font-mono text-sm text-zinc-300">
              {formatTime(activeTs, timeframeLabel)}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
              Change vs range start
            </p>
            <p
              className={`font-mono text-sm font-semibold ${
                (pinnedChange ?? 0) >= 0 ? "text-emerald-400" : "text-red-400"
              }`}
            >
              {pinnedChange !== null ? fmtPct(pinnedChange) : "—"}
            </p>
          </div>
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
              Range high / low
            </p>
            <p className="font-mono text-sm text-zinc-300">
              {fmtUsd(geom.max)} / {fmtUsd(geom.min)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPinned(null)}
            className="ml-auto rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-emerald-500/60 hover:text-emerald-300"
          >
            Clear
          </button>
        </div>
      )}
    </div>
  );
}
