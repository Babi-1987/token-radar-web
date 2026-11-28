"use client";

import { AnimatePresence, motion } from "motion/react";
import Logo from "./Logo";
import { fmtCount, type FaucetStatus } from "../lib/coingecko";

export type View = "radar" | "watchlist";

interface SidebarProps {
  view: View;
  onViewChange: (v: View) => void;
  watchlistCount: number;
  faucet: FaucetStatus | null;
  faucetError: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function FaucetCard({
  faucet,
  faucetError,
}: {
  faucet: FaucetStatus | null;
  faucetError: boolean;
}) {
  let label = "Checking…";
  let pill = "bg-zinc-800 text-zinc-400";
  if (faucetError) {
    label = "Unreachable";
    pill = "bg-zinc-800 text-zinc-400";
  } else if (faucet) {
    if (faucet.status === "open") {
      label = "Open";
      pill = "bg-emerald-500/15 text-emerald-300";
    } else if (faucet.status === "daily_cap_reached") {
      label = "Daily cap hit";
      pill = "bg-amber-500/15 text-amber-300";
    } else if (faucet.status === "low_balance") {
      label = "Low balance";
      pill = "bg-red-500/15 text-red-300";
    } else {
      label = faucet.status;
      pill = "bg-zinc-800 text-zinc-300";
    }
  }

  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/60 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
          FLOP faucet
        </p>
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${pill}`}
        >
          {label}
        </span>
      </div>
      <p className="mt-2 font-mono text-sm text-zinc-200">
        {faucet ? `${fmtCount(parseFloat(faucet.balanceFlop))} FLOP` : "—"}
      </p>
      <p className="mt-0.5 text-xs text-zinc-500">
        {faucet
          ? `Daily left: ${fmtCount(parseFloat(faucet.remainingFlop))} FLOP`
          : "FLOP testnet • auto-claim watch is on"}
      </p>
    </div>
  );
}

function NavContent({
  view,
  onViewChange,
  watchlistCount,
  faucet,
  faucetError,
}: Omit<SidebarProps, "mobileOpen" | "onCloseMobile">) {
  const item = (active: boolean) =>
    `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
      active
        ? "bg-zinc-900 text-zinc-100 shadow-[inset_2px_0_0_#34d399]"
        : "text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-200"
    }`;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-2 pb-6">
        <Logo size={40} />
        <div>
          <p className="text-sm font-bold tracking-[0.18em] text-zinc-100">
            TOKEN RADAR
          </p>
          <p className="text-[11px] text-zinc-500">Early token discovery</p>
        </div>
      </div>

      <nav className="flex flex-col gap-1">
        <button
          type="button"
          onClick={() => onViewChange("radar")}
          className={item(view === "radar")}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="4.5" />
            <path d="M12 12 L19 5" />
            <circle cx="12" cy="12" r="1.2" fill="currentColor" />
          </svg>
          Radar
        </button>
        <button
          type="button"
          onClick={() => onViewChange("watchlist")}
          className={item(view === "watchlist")}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <path d="M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5z" />
          </svg>
          Watchlist
          <span className="ml-auto rounded-full bg-zinc-800 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
            {watchlistCount}
          </span>
        </button>
      </nav>

      <div className="mt-auto pt-6">
        <FaucetCard faucet={faucet} faucetError={faucetError} />
        <p className="mt-3 px-1 text-[11px] leading-relaxed text-zinc-600">
          Data: CoinGecko • Prices in USD
        </p>
      </div>
    </div>
  );
}

export default function Sidebar(props: SidebarProps) {
  const { mobileOpen, onCloseMobile } = props;
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-zinc-800/80 bg-zinc-950 p-4 md:block">
        <NavContent {...props} />
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              className="fixed inset-0 z-40 bg-black/60 md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
            />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-zinc-800/80 bg-zinc-950 p-4 md:hidden"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 36 }}
            >
              <div className="mb-2 flex justify-end">
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Close menu"
                  className="rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-300"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path d="M6 6l12 12M18 6L6 18" />
                  </svg>
                </button>
              </div>
              <NavContent {...props} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
