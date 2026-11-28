export interface MarketCoin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  total_volume: number;
  price_change_percentage_24h: number;
  sparkline_in_7d?: { price: number[] };
}

export interface Timeframe {
  label: string;
  days: number;
  sliceHours?: number;
}

// More than 4 options -> rendered as a dropdown (Fullstack UI Architect std. 4).
export const TIMEFRAMES: Timeframe[] = [
  { label: "1H", days: 1, sliceHours: 1 },
  { label: "4H", days: 1, sliceHours: 4 },
  { label: "24H", days: 1 },
  { label: "7D", days: 7 },
  { label: "30D", days: 30 },
  { label: "90D", days: 90 },
  { label: "1Y", days: 365 },
];

const COINGECKO = "https://api.coingecko.com/api/v3";

export async function fetchMarkets(): Promise<MarketCoin[]> {
  const res = await fetch(
    `${COINGECKO}/coins/markets?vs_currency=usd&order=volume_desc&per_page=12&page=1&sparkline=true&price_change_percentage=24h`,
  );
  if (!res.ok) throw new Error(`CoinGecko returned ${res.status}`);
  return res.json();
}

export async function fetchChart(
  id: string,
  tf: Timeframe,
): Promise<[number, number][]> {
  const res = await fetch(
    `${COINGECKO}/coins/${id}/market_chart?vs_currency=usd&days=${tf.days}`,
  );
  if (!res.ok) throw new Error(`CoinGecko returned ${res.status}`);
  const json = await res.json();
  let prices: [number, number][] = json.prices ?? [];
  if (tf.sliceHours) {
    const cut = Date.now() - tf.sliceHours * 3600_000;
    prices = prices.filter(([ts]) => ts >= cut);
  }
  return prices;
}

export interface FaucetStatus {
  status: string;
  funded: boolean;
  balanceFlop: string;
  remainingFlop: string;
  nextFreeAt?: string;
}

export async function fetchFaucet(): Promise<FaucetStatus> {
  const res = await fetch("https://faucet.flop.network/limits");
  if (!res.ok) throw new Error(`Faucet returned ${res.status}`);
  const json = await res.json();
  return {
    status: json.faucet.status,
    funded: json.faucet.funded,
    balanceFlop: String(json.faucet.balanceFlop),
    remainingFlop: String(json.faucet.dailyCap?.remainingFlop ?? "0"),
    nextFreeAt: json.faucet.dailyCap?.nextFreeAt,
  };
}

export function fmtUsd(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (n === 0) return "$0";
  if (n >= 1000)
    return (
      "$" +
      n.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    );
  if (n >= 1) return "$" + n.toFixed(2);
  return "$" + n.toFixed(6).replace(/0+$/, "").replace(/\.$/, "");
}

export function fmtCompact(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (n >= 1e12) return "$" + (n / 1e12).toFixed(2) + "T";
  if (n >= 1e9) return "$" + (n / 1e9).toFixed(2) + "B";
  if (n >= 1e6) return "$" + (n / 1e6).toFixed(2) + "M";
  if (n >= 1e3) return "$" + (n / 1e3).toFixed(1) + "K";
  return fmtUsd(n);
}

export function fmtCount(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (n >= 1e9) return (n / 1e9).toFixed(1) + "B";
  if (n >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1) + "K";
  return String(Math.round(n));
}

export function fmtPct(n: number): string {
  if (!Number.isFinite(n)) return "—";
  return (n >= 0 ? "+" : "") + n.toFixed(2) + "%";
}
