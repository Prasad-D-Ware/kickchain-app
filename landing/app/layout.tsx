import type { Metadata, Viewport } from "next";
import { Oswald, Bodoni_Moda } from "next/font/google";
import "./globals.css";

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-oswald",
  display: "swap",
});

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["700"],
  variable: "--font-bodoni",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://kickchain.vercel.app"),
  title: "Kickchain — World Cup calls, minted as collectible proof",
  description:
    "Pick live TxLINE odds, mint the prediction on Solana, and reveal a rarity-tiered card. Correct long-shots score the most — the binder becomes the scoreboard.",
  keywords: ["Solana", "World Cup", "prediction market", "NFT", "collectible", "Metaplex"],
  openGraph: {
    title: "Kickchain — World Cup calls, minted as collectible proof",
    description:
      "Prediction markets turned into on-chain collectible cards on Solana. Predict, mint, collect, win.",
    type: "website",
    siteName: "Kickchain",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kickchain — World Cup calls, minted as collectible proof",
    description:
      "Prediction markets turned into on-chain collectible cards on Solana. Predict, mint, collect, win.",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0b12",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${oswald.variable} ${bodoni.variable}`}>
      <body>{children}</body>
    </html>
  );
}
