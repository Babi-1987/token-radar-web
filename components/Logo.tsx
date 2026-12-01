"use client";

import { motion } from "motion/react";

/* Token Radar mark: radar rings + crosshair + rotating sweep wedge + blips.
   `animated` breaks the mark into 4 staggered vector parts (std. 1,
   brand-derived preloader) — outer ring, inner ring + crosshair, sweep,
   blips — used by the splash screen. Static everywhere else. */
export default function Logo({
  size = 40,
  className = "",
  animated = false,
}: {
  size?: number;
  className?: string;
  animated?: boolean;
}) {
  const origin = { transformOrigin: "32px 32px" } as const;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      role="img"
      aria-label="Token Radar logo"
    >
      <defs>
        <linearGradient
          id="radar-sweep"
          x1="32"
          y1="32"
          x2="53"
          y2="11"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#34d399" stopOpacity="0.95" />
          <stop offset="1" stopColor="#34d399" stopOpacity="0" />
        </linearGradient>
      </defs>
      {animated ? (
        <>
          <motion.circle
            cx="32"
            cy="32"
            r="21"
            stroke="#34d399"
            strokeWidth="2.5"
            style={origin}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
          />
          <motion.g
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.15, duration: 0.3 }}
          >
            <circle
              cx="32"
              cy="32"
              r="13"
              stroke="#34d399"
              strokeOpacity="0.35"
              strokeWidth="1.5"
            />
            <line
              x1="32"
              y1="8"
              x2="32"
              y2="56"
              stroke="#34d399"
              strokeOpacity="0.2"
              strokeWidth="1"
            />
            <line
              x1="8"
              y1="32"
              x2="56"
              y2="32"
              stroke="#34d399"
              strokeOpacity="0.2"
              strokeWidth="1"
            />
          </motion.g>
          <motion.g
            style={origin}
            initial={{ opacity: 0, rotate: -90 }}
            animate={{ opacity: 1, rotate: 0 }}
            transition={{ duration: 0.9, ease: "easeOut", delay: 0.2 }}
          >
            <path
              d="M32 32 L53 32 A21 21 0 0 0 32 11 Z"
              fill="url(#radar-sweep)"
            />
          </motion.g>
          <motion.circle
            cx="44"
            cy="20"
            r="3"
            fill="#4ade80"
            style={origin}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.45, type: "spring", stiffness: 400, damping: 18 }}
          />
          <motion.circle
            cx="32"
            cy="32"
            r="2.5"
            fill="#a7f3d0"
            style={origin}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.6, type: "spring", stiffness: 400, damping: 18 }}
          />
        </>
      ) : (
        <>
          <circle cx="32" cy="32" r="21" stroke="#34d399" strokeWidth="2.5" />
          <circle
            cx="32"
            cy="32"
            r="13"
            stroke="#34d399"
            strokeOpacity="0.35"
            strokeWidth="1.5"
          />
          <line
            x1="32"
            y1="8"
            x2="32"
            y2="56"
            stroke="#34d399"
            strokeOpacity="0.2"
            strokeWidth="1"
          />
          <line
            x1="8"
            y1="32"
            x2="56"
            y2="32"
            stroke="#34d399"
            strokeOpacity="0.2"
            strokeWidth="1"
          />
          <path d="M32 32 L53 32 A21 21 0 0 0 32 11 Z" fill="url(#radar-sweep)" />
          <circle cx="44" cy="20" r="3" fill="#4ade80" />
          <circle cx="32" cy="32" r="2.5" fill="#a7f3d0" />
        </>
      )}
    </svg>
  );
}
