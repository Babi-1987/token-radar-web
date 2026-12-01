/* Page transition (std. 9): CSS keyframe animation with fill mode
   `backwards` — NOT motion/react filter, which would leave a non-none
   filter on the wrapper and make it the containing block for the fixed
   sidebar/header (verified 2026-11-30 on yusuf-web). */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-in">{children}</div>;
}
