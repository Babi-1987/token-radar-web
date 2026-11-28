"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import Logo from "../components/Logo";
import Sidebar, { type View } from "../components/Sidebar";
import TokenChart from "../components/TokenChart";
import TokenList from "../components/TokenList";
import TimeframeDropdown from "../components/TimeframeDropdown";
import {
  fetchChart,
  fetchFaucet,
  fetchMarkets,
  fmtCompact,
  fmtPct,
  fmtUsd,
  TIMEFRAMES,
  type FaucetStatus,
  type MarketCoin,
  type Timeframe,
} from "../lib/coingecko";

const WATCH_KEY = "token-radar-watchlist";

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "up" | "down";
}) {
  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/60 px-4 py-3.5">
      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-zinc-500">
        {label}
      </p>
      <p
        className={`mt-1.5 truncate font-mono text-lg font-semibold ${
          tone === "up"
            ? "text-emerald-400"
            : tone === "down"
              ? "text-red-400"
              : "text-zinc-100"
        }`}
      >
        {value}
      </p>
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
  const [faucet, setFaucet] = useState<FaucetStatus | null>(null);
  const [faucetError, setFaucetError] = useState(false);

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
    let cancelled = false;
    fetchFaucet()
      .then((f) => {
        if (!cancelled) setFaucet(f);
      })
      .catch(() => {
        if (!cancelled) setFaucetError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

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

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-zinc-950 text-zinc-100">
      <Sidebar
        view={view}
        onViewChange={(v) => {
          setView(v);
          setDrawerOpen(false);
        }}
        watchlistCount={watchlist.size}
        faucet={faucet}
        faucetError={faucetError}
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
          <span className="text-sm font-semibold tracking-[0.2em]">
            TOKEN RADAR
          </span>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.25em] text-emerald-400">
                  Live • CoinGecko
                </p>
                <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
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
                <Stat label="Price" value={fmtUsd(selected.current_price)} />
                <Stat
                  label="24h Change"
                  value={fmtPct(selected.price_change_percentage_24h)}
                  tone={
                    selected.price_change_percentage_24h >= 0 ? "up" : "down"
                  }
                />
                <Stat label="Market Cap" value={fmtCompact(selected.market_cap)} />
                <Stat label="24h Volume" value={fmtCompact(selected.total_volume)} />
              </div>
            )}

            <div className="mt-4 overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900/60">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 px-4 py-4 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  {selected && (
                    <img
                      src={selected.image}
                      alt=""
                      width={40}
                      height={40}
                      className="h-10 w-10 shrink-0 rounded-full bg-zinc-800"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-zinc-100">
                      {selected ? selected.name : "—"}
                      <span className="ml-2 font-mono text-xs uppercase text-zinc-500">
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
                <TimeframeDropdown value={timeframe} onChange={setTimeframe} />
              </div>
              <div className="relative px-2 py-4 sm:px-4">
                {chartLoading ? (
                  <div
                    className="flex h-[260px] animate-pulse items-center justify-center"
                    aria-hidden="true"
                  >
                    <div className="h-40 w-11/12 rounded-xl bg-zinc-800/70" />
                  </div>
                ) : chart.length >= 2 ? (
                  <TokenChart
                    data={chart}
                    up={chartUp}
                    timeframeLabel={timeframe.label}
                  />
                ) : (
                  <p className="flex h-[260px] items-center justify-center text-sm text-zinc-500">
                    Chart unavailable — try another timeframe.
                  </p>
                )}
              </div>
              <p className="border-t border-zinc-800/80 px-5 py-3 text-xs text-zinc-500">
                Source: CoinGecko • Prices in USD • {timeframe.label} range
              </p>
            </div>

            <div className="mt-4 overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900/60">
              <div className="flex items-center justify-between border-b border-zinc-800/80 px-4 py-3 sm:px-5">
                <h2 className="text-sm font-semibold text-zinc-100">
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

            <footer className="mt-6 text-center text-xs text-zinc-600">
              Token Radar — built with the Fullstack UI Architect standards •
              Data: CoinGecko
            </footer>
          </motion.div>
        </main>
      </div>
    </div>
  );
}
