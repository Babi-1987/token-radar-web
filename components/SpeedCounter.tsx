"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValueEvent, useSpring } from "motion/react";

/* Kinetic SpeedCounter (std. 5): hero metric numbers roll mechanically
   on load and on every value change. One vertical digit reel per digit
   (0–9 stack in a clipped 1em window, fixed width w-[0.62em] so the
   card never shifts); non-digit characters ($ . , % + - T B M K) render
   static. Limit: 3–6 hero numbers per page — bulk table cells keep
   static tabular-nums text. */

function ReelDigit({ digit }: { digit: string }) {
  const n = parseInt(digit, 10);
  return (
    <span className="inline-block h-[1em] w-[0.62em] overflow-hidden align-top tabular-nums">
      <motion.span
        className="flex flex-col leading-[1em]"
        animate={{ y: `-${Number.isNaN(n) ? 0 : n}em` }}
        transition={{ type: "spring", stiffness: 170, damping: 26 }}
      >
        {["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <span key={d} className="h-[1em] leading-[1em]">
            {d}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

export default function SpeedCounter({
  value,
  format,
  className = "",
}: {
  value: number;
  format: (n: number) => string;
  className?: string;
}) {
  const spring = useSpring(0, { stiffness: 120, damping: 22 });
  const [text, setText] = useState(() => format(0));

  useEffect(() => {
    spring.set(value);
  }, [value, spring]);

  useMotionValueEvent(spring, "change", (v) => {
    setText(format(v));
  });

  return (
    <span className={className}>
      {/* Reels are visual only — each contains all 10 digits in the DOM,
          so hide them from assistive tech and expose the real value. */}
      <span aria-hidden="true">
        {text.split("").map((ch, i) =>
          ch >= "0" && ch <= "9" ? (
            <ReelDigit key={i} digit={ch} />
          ) : (
            <span key={i} className="inline-block">
              {ch}
            </span>
          ),
        )}
      </span>
      <span className="sr-only">{format(value)}</span>
    </span>
  );
}
