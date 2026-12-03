// Vaultra-pattern ambient globe (decorative only): a dotted-sphere SVG
// (dots + thin latitude lines, magenta glow left / blue-violet glow right)
// with three floating coin badges taken from the page's own fetched
// markets data (top-3 by 24h volume). Drawn with code, never video —
// Vaultra's own video preview failed to load once, so this must always
// render. Slow CSS-keyframe drift/bob only (transform + opacity, GPU
// properties); static under prefers-reduced-motion. pointer-events-none,
// aria-hidden: it must never block or distract from the KPI numbers.
import type { MarketCoin } from "../lib/coingecko";

// Deterministic PRNG (fixed seed) so the dot field is identical on the
// server and the client — no Math.random() in render, no hydration
// mismatch (std. 6).
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Dot = { x: number; y: number; r: number; o: number };

const R = 250;
const CX = 280;
const CY = 280;
const TILT = (22 * Math.PI) / 180;

function buildDots(): Dot[] {
  const rand = mulberry32(20261204);
  const dots: Dot[] = [];
  const lats = [-60, -40, -20, 0, 20, 40, 60];
  for (const latDeg of lats) {
    const lat = (latDeg * Math.PI) / 180;
    const ringR = R * Math.cos(lat);
    // Dot spacing ~38px around the ring; front hemisphere only.
    const count = Math.max(8, Math.floor((2 * Math.PI * ringR) / 38));
    for (let i = 0; i < count; i++) {
      const lon = -Math.PI / 2 + (i / count) * Math.PI + (rand() - 0.5) * 0.12;
      const z = Math.cos(lat) * Math.cos(lon);
      if (z <= 0.02) continue;
      const x = CX + R * Math.cos(lat) * Math.sin(lon);
      const y = CY - R * Math.sin(lat) + (rand() - 0.5) * 2;
      dots.push({
        x,
        y,
        r: 1.6 + 1.8 * z,
        o: 0.35 + 0.65 * z,
      });
    }
  }
  return dots;
}

const DOTS = buildDots();
const LAT_LINES = [-60, -40, -20, 0, 20, 40, 60].map((latDeg) => {
  const lat = (latDeg * Math.PI) / 180;
  const rx = R * Math.cos(lat);
  return { rx, ry: rx * Math.sin(TILT), cy: CY - R * Math.sin(lat) };
});

const BOB = [
  // Badge tops kept inside the desktop wrapper band (wrapper ~208px
  // tall, globe top -40px, globe 520px): tops 16–40% land inside.
  { left: "10%", top: "22%", dur: "6s", delay: "0s" },
  { left: "72%", top: "16%", dur: "7.5s", delay: "1.4s" },
  { left: "48%", top: "40%", dur: "6.8s", delay: "2.6s" },
];

export default function GlobeBackdrop({ coins }: { coins: MarketCoin[] }) {
  const top3 = [...coins]
    .sort((a, b) => (b.total_volume || 0) - (a.total_volume || 0))
    .slice(0, 3);

  return (
    <div
      aria-hidden="true"
      className="vaultra-globe pointer-events-none absolute -right-16 -top-10 z-0 h-[420px] w-[420px] select-none sm:-right-16 sm:h-[520px] sm:w-[520px]"
    >
      {/* Glow: magenta left, blue-violet right (Vaultra accents only). */}
      <div className="vaultra-glow vaultra-glow-magenta absolute left-[-10%] top-[30%] h-56 w-56 rounded-full" />
      <div className="vaultra-glow vaultra-glow-blue absolute right-[-5%] top-[5%] h-64 w-64 rounded-full" />

      {/* Dotted sphere + latitude lines. */}
      <svg
        viewBox="0 0 560 560"
        className="vaultra-drift absolute inset-0 h-full w-full"
        role="presentation"
      >
        <circle
          cx={CX}
          cy={CY}
          r={R}
          fill="none"
          stroke="#52525b"
          strokeOpacity="0.35"
          strokeWidth="1"
        />
        {/* Meridian (vertical great circle). */}
        <ellipse
          cx={CX}
          cy={CY}
          rx={R * Math.sin(TILT)}
          ry={R}
          fill="none"
          stroke="#52525b"
          strokeOpacity="0.22"
          strokeWidth="1"
        />
        {LAT_LINES.map((l, i) => (
          <ellipse
            key={i}
            cx={CX}
            cy={l.cy}
            rx={l.rx}
            ry={l.ry}
            fill="none"
            stroke="#52525b"
            strokeOpacity="0.22"
            strokeWidth="1"
          />
        ))}
        {DOTS.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r={d.r} fill="#d4d4d8" opacity={d.o} />
        ))}
      </svg>

      {/* Floating coin badges (real token images from fetched data). */}
      {top3.map((coin, i) => (
        <span
          key={coin.id}
          className="vaultra-coin absolute flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-zinc-700/70 bg-zinc-900/85 shadow-lg shadow-black/40 backdrop-blur"
          style={{
            left: BOB[i].left,
            top: BOB[i].top,
            animationDuration: BOB[i].dur,
            animationDelay: BOB[i].delay,
          }}
        >
          {/* Symbol fallback under the image: if the CoinGecko CDN
              image fails, the coin symbol shows instead of an empty
              circle (std. 3). The image covers it when it loads. */}
          <span className="absolute inset-0 flex items-center justify-center font-mono text-[9px] font-bold uppercase text-zinc-400">
            {coin.symbol}
          </span>
          <img
            src={coin.image}
            alt=""
            width={28}
            height={28}
            className="relative z-10 h-7 w-7 rounded-full bg-zinc-900"
            onError={(e) => {
              // CoinGecko image failed — the symbol above stays as the
              // clean neutral mark (std. 3).
              e.currentTarget.style.display = "none";
            }}
          />
        </span>
      ))}
    </div>
  );
}
