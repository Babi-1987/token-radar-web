"use client";

import { useCallback, useEffect, useState } from "react";
import Logo from "../../components/Logo";
import Sidebar from "../../components/Sidebar";
import SpeedCounter from "../../components/SpeedCounter";
import { fmtCount } from "../../lib/coingecko";
import {
  fetchFlopChain,
  fetchFlopLimits,
  flopStatusLabel,
  fmtCooldown,
  fmtWib,
  fmtWibDate,
  fmtWibTime,
  type FlopChain,
  type FlopLimits,
  type FlopSponsorSide,
} from "../../lib/flop";

const WATCH_KEY = "token-radar-watchlist";

/* Bento telemetry stat card (std. 5): header bar (bold label left, small
   tag right), kinetic SpeedCounter for numeric values, one-line sub
   below. Equal height via h-full flex col justify-between. */
function Stat({
  label,
  tag,
  value,
  counter,
  sub,
}: {
  label: string;
  tag: string;
  value: string;
  counter?: { value: number; format: (n: number) => string };
  sub?: string;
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
      <p className="mt-1.5 truncate font-mono text-lg font-semibold leading-snug text-zinc-100">
        {counter ? (
          <SpeedCounter value={counter.value} format={counter.format} />
        ) : (
          value
        )}
      </p>
      {sub && <p className="mt-0.5 truncate text-xs text-zinc-500">{sub}</p>}
    </div>
  );
}

function Bar({ pct }: { pct: number }) {
  const safe = Math.max(0, Math.min(100, pct));
  return (
    <div className="h-2 overflow-hidden rounded-full bg-zinc-800">
      <div
        className="h-full rounded-full bg-emerald-400 transition-all"
        style={{ width: `${safe}%` }}
      />
    </div>
  );
}

function Row({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex min-w-0 items-baseline justify-between gap-3 border-b border-zinc-800/50 py-2.5 last:border-0">
      <span className="min-w-0 shrink-0 text-sm text-zinc-400">{label}</span>
      <span className="min-w-0 truncate text-right font-mono text-sm text-zinc-100">{value}</span>
    </div>
  );
}

function SponsorCard({
  title,
  side,
}: {
  title: string;
  side: FlopSponsorSide;
}) {
  const cap = side.capacity;
  const capPct = cap.max > 0 ? (cap.used / cap.max) * 100 : 0;
  const stakeLimit = parseFloat(side.dailyStakeBudget.limitFlop);
  const stakeUsed = parseFloat(side.dailyStakeBudget.usedFlop);
  const stakePct = stakeLimit > 0 ? (stakeUsed / stakeLimit) * 100 : 0;
  return (
    <div className="flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-sm font-bold text-zinc-100">{title}</h3>
        <span className="rounded-full bg-zinc-800 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
          {side.status}
        </span>
      </div>
      <div className="mt-4 min-w-0">
        <Row label="Active" value={`${cap.active} / ${cap.max} slots`} />
        <Row label="Capacity used" value={`${cap.used} / ${cap.max}`} />
        <div className="py-2.5">
          <Bar pct={capPct} />
        </div>
        <Row
          label="Daily sponsorships"
          value={`${side.dailyNewSponsorships.used} / ${side.dailyNewSponsorships.limit}`}
        />
        <Row
          label="Stake budget today"
          value={`${fmtCount(stakeUsed)} / ${fmtCount(stakeLimit)} FLOP`}
        />
        <div className="py-2.5">
          <Bar pct={stakePct} />
        </div>
        <Row
          label="Spendable"
          value={`${fmtCount(parseFloat(side.spendableFlop))} FLOP`}
        />
      </div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="animate-pulse" aria-hidden="true">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-[92px] rounded-2xl border border-zinc-800/80 bg-zinc-900/60"
          />
        ))}
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <div className="h-64 rounded-2xl border border-zinc-800/80 bg-zinc-900/60" />
        <div className="h-64 rounded-2xl border border-zinc-800/80 bg-zinc-900/60" />
      </div>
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

export default function FlopPage() {
  const [limits, setLimits] = useState<FlopLimits | null>(null);
  const [chain, setChain] = useState<FlopChain | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [watchlistCount, setWatchlistCount] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [l, c] = await Promise.all([
        fetchFlopLimits(),
        fetchFlopChain(),
      ]);
      setLimits(l);
      setChain(c);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load FLOP data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(WATCH_KEY);
      if (raw) setWatchlistCount((JSON.parse(raw) as string[]).length);
    } catch {
      // Storage unavailable — badge stays 0.
    }
  }, []);

  const faucet = limits?.faucet ?? null;
  const status = faucet ? flopStatusLabel(faucet.status) : null;
  const cap = faucet?.dailyCap;
  const capUsed = cap ? parseFloat(cap.usedFlop) : 0;
  const capLimit = cap ? parseFloat(cap.limitFlop) : 0;
  const capPct = capLimit > 0 ? (capUsed / capLimit) * 100 : 0;

  return (
    <div className="flex min-h-screen bg-zinc-950 text-zinc-100">
      <Sidebar
        view="radar"
        onViewChange={() => undefined}
        watchlistCount={watchlistCount}
        page="flop"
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
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div className="min-w-0">
                <p className="font-mono text-xs uppercase tracking-[0.25em] text-emerald-400">
                  Live • FLOP Testnet
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                  FLOP Testnet
                </h1>
                <p className="mt-1 text-sm text-zinc-400">
                  Faucet balance, daily cap, grants and network capacity —
                  straight from the FLOP testnet API.
                </p>
              </div>
              <button
                type="button"
                onClick={load}
                disabled={loading}
                className="shrink-0 rounded-xl border border-zinc-700 bg-zinc-900 px-4 py-2.5 text-sm font-medium text-zinc-200 transition-colors hover:border-emerald-500/60 hover:text-emerald-300 disabled:opacity-50"
              >
                {loading ? "Refreshing…" : "Refresh"}
              </button>
            </div>

            {loading && !limits ? (
              <div className="mt-6">
                <Skeleton />
              </div>
            ) : error && !limits ? (
              <div className="mt-6 rounded-2xl border border-zinc-800/80 bg-zinc-900/60 px-5 py-10 text-center">
                <p className="text-sm text-zinc-400">
                  Couldn&apos;t load FLOP data: {error}
                </p>
                <button
                  type="button"
                  onClick={load}
                  className="mt-4 rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-sm font-medium text-zinc-200 transition-colors hover:border-emerald-500/60 hover:text-emerald-300"
                >
                  Retry
                </button>
              </div>
            ) : limits && faucet ? (
              <>
                <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <Stat
                    label="Faucet balance"
                    tag="FLOP"
                    value={`${fmtCount(parseFloat(faucet.balanceFlop))} FLOP`}
                    counter={{
                      value: parseFloat(faucet.balanceFlop),
                      format: (n) => `${fmtCount(n)} FLOP`,
                    }}
                    sub={faucet.funded ? "Funded" : "Not funded"}
                  />
                  <Stat
                    label="Daily cap left"
                    tag="FLOP"
                    value={`${fmtCount(parseFloat(cap?.remainingFlop ?? "0"))} FLOP`}
                    counter={{
                      value: parseFloat(cap?.remainingFlop ?? "0"),
                      format: (n) => `${fmtCount(n)} FLOP`,
                    }}
                    sub={`of ${fmtCount(capLimit)} per day`}
                  />
                  <Stat
                    label="Faucet status"
                    tag="Live"
                    value={status?.label ?? "—"}
                    sub={`Pending grants: ${faucet.pendingGrants}`}
                  />
                  <Stat
                    label="Next refill"
                    tag="WIB"
                    value={cap?.nextFreeAt ? fmtWibTime(cap.nextFreeAt) : "—"}
                    sub={cap?.nextFreeAt ? fmtWibDate(cap.nextFreeAt) : "Rolling 24h window"}
                  />
                </div>

                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  <div className="flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-sm font-bold text-zinc-100">
                        Daily cap
                      </h2>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${status?.pill}`}
                      >
                        {status?.label}
                      </span>
                    </div>
                    <p className="mt-3 font-mono text-sm text-zinc-200">
                      {fmtCount(capUsed)} / {fmtCount(capLimit)} FLOP used
                    </p>
                    <div className="mt-2">
                      <Bar pct={capPct} />
                    </div>
                    <div className="mt-4 min-w-0">
                      <Row
                        label="Remaining today"
                        value={`${fmtCount(parseFloat(cap?.remainingFlop ?? "0"))} FLOP`}
                      />
                      <Row
                        label="Min faucet balance"
                        value={`${fmtCount(parseFloat(faucet.minBalanceFlop))} FLOP`}
                      />
                      <Row
                        label="Window"
                        value={cap?.window ?? "—"}
                      />
                      <Row
                        label="Next free at"
                        value={cap?.nextFreeAt ? fmtWib(cap.nextFreeAt) : "—"}
                      />
                    </div>
                  </div>

                  <div className="flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 sm:p-5">
                    <h2 className="font-display text-sm font-bold text-zinc-100">
                      Claim grants
                    </h2>
                    <div className="mt-4 min-w-0">
                      <Row
                        label="Anonymous"
                        value={`${faucet.anonymous.grantFlop} FLOP • cooldown ${fmtCooldown(faucet.anonymous.addressCooldownSeconds)}`}
                      />
                      <Row
                        label="Linked identity"
                        value={`${faucet.linked.baseFlop} FLOP base, up to ${fmtCount(faucet.linked.perGrantCapFlop)}`}
                      />
                      <Row
                        label="Linked 7-day cap"
                        value={`${fmtCount(faucet.linked.rolling7DayCapFlop)} FLOP`}
                      />
                      <Row
                        label="Agent claim"
                        value={`${faucet.agent.grantFlop} FLOP • 24h cap ${faucet.agent.rolling24HourCapFlop}`}
                      />
                      <Row
                        label="Agent claim path"
                        value={faucet.agent.claimPath}
                      />
                      <Row
                        label="IP grants / day"
                        value={`${faucet.perClient.ipGrantsPerDay} per IP, ${faucet.perClient.ipRangeGrantsPerDay} per range`}
                      />
                    </div>
                    <p className="mt-4 rounded-xl bg-zinc-950/70 px-3 py-2.5 text-xs leading-relaxed text-zinc-400">
                      {faucet.agent.rewardGuidance}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <h2 className="px-1 font-display text-sm font-bold text-zinc-100">
                    Sponsor capacity
                  </h2>
                  <div className="mt-3 grid gap-3 md:grid-cols-2">
                    <SponsorCard title="Miners" side={limits.sponsor.miner} />
                    <SponsorCard
                      title="Validators"
                      side={limits.sponsor.validator}
                    />
                  </div>
                </div>

                {chain && (
                  <div className="mt-4 rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-4 sm:p-5">
                    <h2 className="font-display text-sm font-bold text-zinc-100">
                      Chain
                    </h2>
                    <div className="mt-3 grid gap-x-8 sm:grid-cols-2">
                      <Row label="Network" value={chain.chain} />
                      <Row label="Token" value={chain.tokenSymbol} />
                      <Row label="Decimals" value={String(chain.decimals)} />
                      <Row label="SS58 format" value={String(chain.ss58Format)} />
                      <Row label="RPC" value={chain.rpc} />
                      <Row label="CAIP-2" value={chain.caip2} />
                    </div>
                    <p className="mt-3 break-all font-mono text-xs text-zinc-500">
                      Genesis: {chain.genesisHash}
                    </p>
                  </div>
                )}

                <footer className="mt-6 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-xs text-zinc-600">
                  <span>
                    FLOP Testnet
                    {limits.stale ? " • Data may be stale" : ""} • as of{" "}
                    {fmtWib(limits.asOf)}
                  </span>
                  <a
                    href="https://faucet.flop.network"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 font-medium text-zinc-400 transition-colors hover:text-zinc-200"
                  >
                    Source: faucet.flop.network
                    <ExternalLinkIcon />
                  </a>
                </footer>
              </>
            ) : null}
          </div>
        </main>
      </div>
    </div>
  );
}
