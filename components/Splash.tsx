"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import Logo from "./Logo";

const KEY = "token-radar-splash-seen";

export default function Splash() {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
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
          <div className="relative flex items-center justify-center">
            <div className="animate-radar-spin absolute h-28 w-28 rounded-full border-2 border-transparent border-t-emerald-400" />
            <Logo size={96} />
          </div>
          <p className="mt-6 text-sm font-semibold tracking-[0.35em] text-zinc-100">
            TOKEN RADAR
          </p>
          <p className="mt-2 text-xs tracking-widest text-zinc-500">
            EARLY TOKEN DISCOVERY
          </p>
          <div className="mt-8 h-0.5 w-40 overflow-hidden rounded bg-zinc-800">
            <div className="animate-loadbar h-full w-full bg-emerald-400" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
