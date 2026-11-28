export default function Logo({
  size = 40,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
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
    </svg>
  );
}
