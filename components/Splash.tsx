"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Logo from "./Logo";

const KEY = "token-radar-splash-seen";

/* Brand-derived preloader (std. 1 + 2): the radar logo itself animates
   in 4 staggered parts (Logo `animated`) — no generic spinner, no plain
   "Loading..." text. Once per session, click to dismiss, skipped for
   prefers-reduced-motion. */
export default function Splash() {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
      }
      if (!sessionStorage.getItem(KEY)) {
        setVisible(true);
        const t = setTimeout(() => {
          setVisible(false);
          sessionStorage.setItem(KEY, "1");
        }, 1100);
        return () => clearTimeout(t);
      }
    } catch {
      // Storage unavailable — skip the splash.
    }
  }, []);

  const dismiss = () => {
    setVisible(false);
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {
      // Ignore storage errors.
    }
  };

  if (!mounted) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-zinc-950"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.04 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          onClick={dismiss}
          role="button"
          aria-label="Skip intro"
        >
          <Logo size={96} animated />
          <motion.p
            className="mt-6 font-display text-sm font-bold tracking-[0.35em] text-zinc-100"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.3 }}
          >
            TOKEN RADAR
          </motion.p>
          <motion.p
            className="mt-2 font-mono text-xs tracking-widest text-zinc-500"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.65, duration: 0.3 }}
          >
            EARLY TOKEN DISCOVERY
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
