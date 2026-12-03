"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import GlobeBackdrop from "../components/GlobeBackdrop";
import Logo from "../components/Logo";
import Sidebar, { type View } from "../components/Sidebar";
import SpeedCounter from "../components/SpeedCounter";
import TokenChart from "../components/TokenChart";
import TokenList from "../components/TokenList";
import TimeframeDropdown from "../components/TimeframeDropdown";
import {
  fetchChart,
  fetchMarkets,
  fmtCompact,
  fmtPct,
  fmtUsd,
  TIMEFRAMES,
  type MarketCoin,
  type Timeframe,
} from "../lib/coingecko";

const WATCH_KEY = "token-radar-watchlist";

/* Bento telemetry stat card (std. 5): header bar (bold label left, small
   tag right), kinetic SpeedCounter hero number, one-line tabular
   breakdown below. Equal height via h-full flex col justify-between. */
function Stat({
  label,
  tag,
  value,
  format,
  tone,
  breakdown,
}: {
  label: string;
  tag: string;
  value: number;
  format: (n: number) => string;
  tone?: "up" | "down";
  breakdown?: string;
}) {
  return (
    <div className="flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900/60 px-4 py-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-zinc-400">
          {label}
        </p>
        <span className="shrink-0 rounded-full bg-zinc-800 px-2 py-0.5 font-mono text-[10px] text-zinc-400">
          {tag}
        </span>
      </div>
      <p
        className={`mt-1.5 truncate font-mono text-lg font-semibold ${
          tone === "up"
            ? "text-emerald-400"
            : tone === "down"
              ? "text-red-400"
              : "text-zinc-100"
        }`}
      >
        <SpeedCounter value={value} format={format} />
      </p>
      {breakdown && (
        <p className="mt-1 truncate font-mono text-[11px] text-zinc-500">
          {breakdown}
        </p>
      )}
    </div>
  );
}

function SkeletonRows() {
  return (
    <div className="animate-pulse px-4 py-2 sm:px-5" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex items-center gap-3 border-b border-zinc-800/50 py-3 last:border-0">
          <div className="h-8 w-8 rounded-full bg-zinc-800" />
          <div className="flex-1">
            <div className="h-3 w-24 rounded bg-zinc-800" />
            <div className="mt-1.5 h-2.5 w-12 rounded bg-zinc-800" />
          </div>
          <div className="h-3 w-16 rounded bg-zinc-800" />
        </div>
      ))}
    </div>
  );
}

function ExternalLinkIcon() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 17L17 7" />
      <path d="M8 7h9v9" />
    </svg>
  );
}

export default function Home() {
  const [coins, setCoins] = useState<MarketCoin[]>([]);
  const [coinsLoading, setCoinsLoading] = useState(true);
  const [coinsError, setCoinsError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [timeframe, setTimeframe] = useState<Timeframe>(TIMEFRAMES[2]); // 24H
  const [chart, setChart] = useState<[number, number][]>([]);
  const [chartLoading, setChartLoading] = useState(false);
  const [view, setView] = useState<View>("radar");
  const [query, setQuery] = useState("");
  const [watchlist, setWatchlist] = useState<Set<string>>(new Set());
  const [drawerOpen, setDrawerOpen] = useState(false);

  const loadMarkets = useCallback(async () => {
    setCoinsLoading(true);
    setCoinsError(null);
    try {
      const data = await fetchMarkets();
      setCoins(data);
      setSelectedId(
        (prev) =>
          prev ?? data.find((c) => c.id === "bitcoin")?.id ?? data[0]?.id ?? null,
      );
    } catch (e) {
      setCoinsError(
        e instanceof Error ? e.message : "Failed to load markets",
      );
    } finally {
      setCoinsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMarkets();
  }, [loadMarkets]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(WATCH_KEY);
      if (raw) setWatchlist(new Set(JSON.parse(raw) as string[]));
    } catch {
      // Corrupt storage — start with an empty watchlist.
    }
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    setChartLoading(true);
    fetchChart(selectedId, timeframe)
      .then((d) => {
        if (!cancelled) setChart(d);
      })
      .catch(() => {
        if (!cancelled) setChart([]);
      })
      .finally(() => {
        if (!cancelled) setChartLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedId, timeframe]);

  const toggleStar = (id: string) => {
    setWatchlist((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(WATCH_KEY, JSON.stringify([...next]));
      } catch {
        // Storage unavailable — watchlist lives in memory only.
      }
      return next;
    });
  };

  const selected = coins.find((c) => c.id === selectedId) ?? null;

  const visibleCoins = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list =
      view === "watchlist"
        ? coins.filter((c) => watchlist.has(c.id))
        : coins;
    if (q)
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.symbol.toLowerCase().includes(q),
      );
    return list;
  }, [coins, view, watchlist, query]);

  const chartUp =
    chart.length >= 2 ? chart[chart.length - 1][1] >= chart[0][1] : true;
  const chartChange =
    chart.length >= 2
      ? ((chart[chart.length - 1][1] - chart[0][1]) / chart[0][1]) * 100
      : 0;

  const totalTopVolume = useMemo(
    () => coins.reduce((s, c) => s + (c.total_volume || 0), 0),
    [coins],
  );

  return (
    <div className="flex min-h-screen bg-zinc-950 text-zinc-100">
      <Sidebar
        view={view}
        onViewChange={(v) => {
          setView(v);
          setDrawerOpen(false);
        }}
        watchlistCount={watchlist.size}
        page="home"
        mobileOpen={drawerOpen}
        onCloseMobile={() => setDrawerOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col md:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-zinc-800/80 bg-zinc-950/90 px-4 py-3 backdrop-blur md:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-200"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <Logo size={28} />
          <span className="font-display text-sm font-bold tracking-[0.2em]">
            TOKEN RADAR
          </span>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          <div>
            {/* Vaultra ambient globe: decorative layer behind the hero
                title + KPI grid only. Content sits above it (z-10);
                the wrapper clips the globe so it never overflows. */}
            <div className="relative overflow-hidden">
              <GlobeBackdrop coins={coins} />
              <div className="relative z-10">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <p className="font-mono text-xs uppercase tracking-[0.25em] text-emerald-400">
                  Live • CoinGecko
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                  {view === "watchlist" ? "Watchlist" : "Radar"}
                </h1>
                <p className="mt-1 text-sm text-zinc-400">
                  Top tokens by 24h volume. Tap a token to inspect its chart.
                </p>
              </div>
              <div className="relative">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search token…"
                  aria-label="Search token"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-sm text-zinc-100 outline-none placeholder:text-zinc-500 focus:border-emerald-500/60 sm:w-64"
                />
              </div>
            </div>

            {selected && (
              <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <Stat
                  label="Price"
                  tag="USD"
                  value={selected.current_price}
                  format={fmtUsd}
                  breakdown={`Range ${timeframe.label}: ${fmtPct(chartChange)}`}
                />
                <Stat
                  label="24h Change"
                  tag="24H"
                  value={selected.price_change_percentage_24h}
                  format={fmtPct}
                  tone={
                    selected.price_change_percentage_24h >= 0 ? "up" : "down"
                  }
                  breakdown="24h window • vs USD"
                />
                <Stat
                  label="Market Cap"
                  tag="USD"
                  value={selected.market_cap}
                  format={fmtCompact}
                  breakdown={
                    selected.market_cap > 0
                      ? `Vol / Mcap ${((selected.total_volume / selected.market_cap) * 100).toFixed(1)}%`
                      : undefined
                  }
                />
                <Stat
                  label="24h Volume"
                  tag="USD"
                  value={selected.total_volume}
                  format={fmtCompact}
                  breakdown={
                    totalTopVolume > 0
                      ? `Top-12 share: ${((selected.total_volume / totalTopVolume) * 100).toFixed(1)}%`
                      : undefined
                  }
                />
              </div>
            )}
              </div>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900/60">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 px-4 py-4 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  {selected && (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-zinc-800">
                      <img
                        src={selected.image}
                        alt=""
                        width={40}
                        height={40}
                        className="h-10 w-10 rounded-full"
                        onError={(e) => {
                          // CoinGecko image failed — the zinc circle stays
                          // as the clean neutral mark (std. 3).
                          e.currentTarget.style.display = "none";
                        }}
                      />
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold text-zinc-100">
                      {selected ? selected.name : "—"}
                      <span className="ml-2 font-mono text-xs font-normal uppercase text-zinc-500">
                        {selected?.symbol ?? ""}
                      </span>
                    </p>
                    <p className="font-mono text-sm text-zinc-400">
                      {selected ? fmtUsd(selected.current_price) : "—"}{" "}
                      {chart.length >= 2 && (
                        <span
                          className={
                            chartChange >= 0
                              ? "text-emerald-400"
                              : "text-red-400"
                          }
                        >
                          {fmtPct(chartChange)}
                        </span>
                      )}{" "}
                      <span className="text-zinc-600">· {timeframe.label}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {/* Non-blocking background refresh (std. 1): the old
                      chart stays on screen, only a small badge spins. */}
                  {chartLoading && chart.length >= 2 && (
                    <span className="flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-mono text-[11px] text-zinc-400">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                      syncing…
                    </span>
                  )}
                  <TimeframeDropdown value={timeframe} onChange={setTimeframe} />
                </div>
              </div>
              <div className="relative px-2 py-4 sm:px-4">
                {chartLoading && chart.length < 2 ? (
                  <div
                    className="flex h-[278px] animate-pulse items-center justify-center"
                    aria-hidden="true"
                  >
                    <div className="h-40 w-11/12 rounded-xl bg-zinc-800/70" />
                  </div>
                ) : chart.length >= 2 ? (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${selectedId}-${timeframe.label}`}
                      initial={{ opacity: 0, scaleY: 0.12, y: 14 }}
                      animate={{ opacity: 1, scaleY: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{
                        type: "spring",
                        stiffness: 320,
                        damping: 28,
                      }}
                      style={{ transformOrigin: "bottom" }}
                    >
                      <TokenChart
                        data={chart}
                        up={chartUp}
                        timeframeLabel={timeframe.label}
                      />
                    </motion.div>
                  </AnimatePresence>
                ) : (
                  <p className="flex h-[278px] items-center justify-center text-sm text-zinc-500">
                    Chart unavailable — try another timeframe.
                  </p>
                )}
              </div>
              <p className="flex items-center justify-between gap-3 border-t border-zinc-800/80 px-5 py-3 text-xs text-zinc-500">
                <span>
                  Prices in USD • {timeframe.label} range
                </span>
                <a
                  href="https://www.coingecko.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex shrink-0 items-center gap-1 font-medium text-zinc-400 transition-colors hover:text-zinc-200"
                >
                  Source: CoinGecko
                  <ExternalLinkIcon />
                </a>
              </p>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900/60">
              <div className="flex items-center justify-between border-b border-zinc-800/80 px-4 py-3 sm:px-5">
                <h2 className="font-display text-sm font-bold text-zinc-100">
                  {view === "watchlist" ? "Your watchlist" : "Trending by volume"}
                </h2>
                <span className="font-mono text-xs text-zinc-500">
                  {visibleCoins.length} token
                  {visibleCoins.length === 1 ? "" : "s"}
                </span>
              </div>
              {coinsLoading ? (
                <SkeletonRows />
              ) : coinsError ? (
                <div className="px-5 py-10 text-center">
                  <p className="text-sm text-zinc-400">
                    Couldn&apos;t load markets: {coinsError}
                  </p>
                  <button
                    type="button"
                    onClick={loadMarkets}
                    className="mt-4 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-200 transition-colors hover:border-emerald-500/60 hover:text-emerald-300"
                  >
                    Retry
                  </button>
                </div>
              ) : view === "watchlist" && visibleCoins.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-zinc-500">
                  Nothing starred yet — tap the star on any token to pin it
                  here.
                </p>
              ) : (
                <TokenList
                  coins={visibleCoins}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  watchlist={watchlist}
                  onToggleStar={toggleStar}
                />
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
