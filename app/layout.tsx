import type { Metadata } from "next";
import "./globals.css";
import Splash from "../components/Splash";

export const metadata: Metadata = {
  title: "Token Radar — Early Token Discovery",
  description:
    "Live token radar: trending tokens by volume, interactive price charts with timeframe control, and a personal watchlist. Data by CoinGecko.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full overflow-x-hidden bg-zinc-950 font-sans text-zinc-100 antialiased">
        <Splash />
        {children}
      </body>
    </html>
  );
}
