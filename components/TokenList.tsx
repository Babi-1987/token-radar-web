"use client";

import { fmtPct, fmtUsd, type MarketCoin } from "../lib/coingecko";

function Sparkline({
  prices,
  up,
}: {
  prices: number[];
  up: boolean;
}) {
  const W = 72;
  const H = 28;
  if (prices.length < 2) return <div style={{ width: W, height: H }} />;
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;
  const pts = prices
    .map((p, i) => {
      const x = (i / (prices.length - 1)) * W;
      const y = 2 + (1 - (p - min) / range) * (H - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg
      width={W}
      height={H}
      className="hidden shrink-0 sm:block"
      aria-hidden="true"
    >
      <polyline
        points={pts}
        fill="none"
        stroke={up ? "#34d399" : "#f87171"}
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function TokenList({
  coins,
  selectedId,
  onSelect,
  watchlist,
  onToggleStar,
}: {
  coins: MarketCoin[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  watchlist: Set<string>;
  onToggleStar: (id: string) => void;
}) {
  if (coins.length === 0) {
    return (
      <p className="px-5 py-10 text-center text-sm text-zinc-500">
        No tokens here yet.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-zinc-800/80">
      {coins.map((c) => {
        const up = c.price_change_percentage_24h >= 0;
        const selected = c.id === selectedId;
        const starred = watchlist.has(c.id);
        return (
          <li key={c.id}>
            <div
              role="button"
              tabIndex={0}
              onClick={() => onSelect(c.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") onSelect(c.id);
              }}
              className={`flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-zinc-900/60 sm:px-5 ${
                selected
                  ? "bg-zinc-900 shadow-[inset_2px_0_0_#34d399]"
                  : ""
              }`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-800">
                <img
                  src={c.image}
                  alt=""
                  width={32}
                  height={32}
                  className="h-8 w-8 rounded-full"
                  loading="lazy"
                  onError={(e) => {
                    // CoinGecko image failed — the zinc circle stays as the
                    // clean neutral mark (std. 3).
                    e.currentTarget.style.display = "none";
                  }}
                />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-zinc-100">
                  {c.name}
                </p>
                <p className="font-mono text-xs uppercase text-zinc-500">
                  {c.symbol}
                </p>
              </div>
              <Sparkline
                prices={c.sparkline_in_7d?.price ?? []}
                up={up}
              />
              <div className="w-24 shrink-0 text-right sm:w-28">
                <p className="font-mono text-sm text-zinc-100">
                  {fmtUsd(c.current_price)}
                </p>
                <p
                  className={`font-mono text-xs ${
                    up ? "text-emerald-400" : "text-red-400"
                  }`}
                >
                  {fmtPct(c.price_change_percentage_24h)}
                </p>
              </div>
              <button
                type="button"
                aria-label={starred ? `Remove ${c.name} from watchlist` : `Add ${c.name} to watchlist`}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleStar(c.id);
                }}
                className="shrink-0 rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-amber-300"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill={starred ? "#fbbf24" : "none"}
                  stroke={starred ? "#fbbf24" : "currentColor"}
                  strokeWidth="1.8"
                  aria-hidden="true"
                >
                  <path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5z" />
                </svg>
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
