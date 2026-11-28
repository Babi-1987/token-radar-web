// FLOP Testnet API — live data from faucet.flop.network.
// Two public endpoints, no key needed:
//   GET /limits -> faucet status, grant tiers, sponsor capacity
//   GET /chain  -> chain identity (genesis, token, RPC)

const FLOP_API = "https://faucet.flop.network";

export interface FlopDailyCap {
  limitFlop: string;
  usedFlop: string;
  remainingFlop: string;
  window: string;
  nextFreeAt: string;
}

export interface FlopFaucet {
  status: string;
  funded: boolean;
  balanceFlop: string;
  minBalanceFlop: string;
  dailyCap: FlopDailyCap;
  pendingGrants: number;
  anonymous: { grantFlop: number; addressCooldownSeconds: number };
  linked: {
    baseFlop: number;
    perGrantCapFlop: number;
    rolling7DayCapFlop: number;
    identityCooldownSeconds: number;
  };
  agent: {
    grantFlop: number;
    claimPath: string;
    rolling24HourCapFlop: number;
    rewardGuidance: string;
    cooldownSeconds: number;
    rolloverRequiresSpend: boolean;
  };
  perClient: {
    ipGrantsPerDay: number;
    ipRangeGrantsPerDay: number;
    ipCooldownSeconds: number;
  };
}

export interface FlopSponsorSide {
  status: string;
  spendableFlop: string;
  capacity: {
    signers: number;
    used: number;
    max: number;
    active: number;
    unbonding: number;
    other: number;
  };
  dailyNewSponsorships: { used: number; limit: number };
  dailyStakeBudget: { limitFlop: string; usedFlop: string };
  automatic: Record<string, unknown>;
}

export interface FlopLimits {
  network: string;
  faucet: FlopFaucet;
  sponsor: { miner: FlopSponsorSide; validator: FlopSponsorSide };
  asOf: string;
  stale: boolean;
}

export interface FlopChain {
  network: string;
  chain: string;
  genesisHash: string;
  caip2: string;
  ss58Format: number;
  decimals: number;
  tokenSymbol: string;
  rpc: string;
  walletConnect: boolean;
}

export async function fetchFlopLimits(): Promise<FlopLimits> {
  const res = await fetch(`${FLOP_API}/limits`);
  if (!res.ok) throw new Error(`FLOP faucet returned ${res.status}`);
  return res.json();
}

export async function fetchFlopChain(): Promise<FlopChain> {
  const res = await fetch(`${FLOP_API}/chain`);
  if (!res.ok) throw new Error(`FLOP chain returned ${res.status}`);
  return res.json();
}

export function flopStatusLabel(status: string): {
  label: string;
  pill: string;
} {
  if (status === "open")
    return { label: "Open", pill: "bg-emerald-500/15 text-emerald-300" };
  if (status === "daily_cap_reached")
    return {
      label: "Daily cap hit",
      pill: "bg-amber-500/15 text-amber-300",
    };
  if (status === "low_balance")
    return { label: "Low balance", pill: "bg-red-500/15 text-red-300" };
  return { label: status, pill: "bg-zinc-800 text-zinc-300" };
}

/** "2026-11-28T05:33:57.476Z" -> "28 Nov 2026, 12:33 WIB". */
export function fmtWib(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-GB", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }) + " WIB";
}

/** "2026-11-28T05:33:57.476Z" -> "28 Nov 2026". */
export function fmtWibDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-GB", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

/** "2026-11-28T05:33:57.476Z" -> "12:33 WIB". */
export function fmtWibTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return (
    d.toLocaleTimeString("en-GB", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }) + " WIB"
  );
}

/** Cooldown seconds -> "24h" / "7 days". */
export function fmtCooldown(seconds: number): string {
  if (seconds % 86400 === 0) {
    const days = seconds / 86400;
    return days === 1 ? "24h" : `${days} days`;
  }
  if (seconds % 3600 === 0) return `${seconds / 3600}h`;
  return `${seconds}s`;
}
