"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import Logo from "./Logo";

export type View = "radar" | "watchlist";

interface SidebarProps {
  view: View;
  onViewChange: (v: View) => void;
  watchlistCount: number;
  /** Which route this sidebar is rendered on. */
  page: "home" | "flop";
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function NavContent({
  view,
  onViewChange,
  watchlistCount,
  page,
  onCloseMobile,
}: Omit<SidebarProps, "mobileOpen">) {
  const item = (active: boolean) =>
    `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
      active
        ? "bg-zinc-900 text-zinc-100 shadow-[inset_2px_0_0_#34d399]"
        : "text-zinc-400 hover:bg-zinc-900/60 hover:text-zinc-200"
    }`;

  const radarIcon = (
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
  );

  const starIcon = (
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
  );

  const flopIcon = (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
      <circle cx="12" cy="12" r="6.5" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
    </svg>
  );

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-2 pb-6">
        <Logo size={40} />
        <div>
          <p className="font-display text-sm font-bold tracking-[0.18em] text-zinc-100">
            TOKEN RADAR
          </p>
          <p className="text-[11px] text-zinc-500">Early token discovery</p>
        </div>
      </div>

      <nav className="flex flex-col gap-1">
        <p className="px-3 pb-1 pt-1 font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-600">
          Markets
        </p>
        {page === "home" ? (
          <>
            <button
              type="button"
              onClick={() => onViewChange("radar")}
              className={item(view === "radar")}
            >
              {radarIcon}
              Radar
            </button>
            <button
              type="button"
              onClick={() => onViewChange("watchlist")}
              className={item(view === "watchlist")}
            >
              {starIcon}
              Watchlist
              <span className="ml-auto rounded-full bg-zinc-800 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                {watchlistCount}
              </span>
            </button>
          </>
        ) : (
          <>
            <Link href="/" className={item(false)} onClick={onCloseMobile}>
              {radarIcon}
              Radar
            </Link>
            <Link href="/" className={item(false)} onClick={onCloseMobile}>
              {starIcon}
              Watchlist
              <span className="ml-auto rounded-full bg-zinc-800 px-2 py-0.5 font-mono text-[11px] text-zinc-300">
                {watchlistCount}
              </span>
            </Link>
          </>
        )}
        <p className="px-3 pb-1 pt-4 font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-600">
          Testnet
        </p>
        <Link
          href="/flop"
          className={item(page === "flop")}
          onClick={onCloseMobile}
        >
          {flopIcon}
          FLOP
          <span className="ml-auto rounded-full bg-zinc-800 px-2 py-0.5 font-mono text-[11px] text-zinc-500">
            testnet
          </span>
        </Link>
      </nav>

      <div className="mt-auto pt-6">
        <p className="px-1 text-[11px] leading-relaxed text-zinc-600">
          Data: CoinGecko • FLOP testnet • Prices in USD
        </p>
      </div>
    </div>
  );
}

export default function Sidebar(props: SidebarProps) {
  const { mobileOpen, onCloseMobile } = props;
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-zinc-800/80 bg-zinc-950 p-4 md:block">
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
