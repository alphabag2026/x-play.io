import { createConfig, http } from "wagmi";
import {
  mainnet,
  bsc,
  polygon,
  arbitrum,
  optimism,
  avalanche,
  base,
  tron,
} from "wagmi/chains";
import { metaMask, walletConnect, injected, coinbaseWallet } from "wagmi/connectors";

const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || "demo-project-id";

export const wagmiConfig = createConfig({
  chains: [mainnet, bsc, polygon, arbitrum, optimism, avalanche, base],
  connectors: [
    metaMask(),
    walletConnect({
      projectId,
      metadata: {
        name: "XPlayBot",
        description: "Lightning Network Crypto Trading Bot",
        url: typeof window !== "undefined" ? window.location.origin : "https://xplaybot.io",
        icons: ["https://xplaybot.io/logo.png"],
      },
    }),
    injected({ target: "metaMask" }),
    coinbaseWallet({ appName: "XPlayBot" }),
    // OKX Wallet (injected)
    injected({
      target() {
        return {
          id: "okxwallet",
          name: "OKX Wallet",
          provider: typeof window !== "undefined" ? (window as any).okxwallet : undefined,
        };
      },
    }),
    // Trust Wallet (injected)
    injected({
      target() {
        return {
          id: "trustwallet",
          name: "Trust Wallet",
          provider: typeof window !== "undefined" ? (window as any).trustwallet : undefined,
        };
      },
    }),
    // Binance Wallet (injected)
    injected({
      target() {
        return {
          id: "binancewallet",
          name: "Binance Wallet",
          provider: typeof window !== "undefined" ? (window as any).BinanceChain : undefined,
        };
      },
    }),
    // TokenPocket (injected)
    injected({
      target() {
        return {
          id: "tokenpocket",
          name: "TokenPocket",
          provider: typeof window !== "undefined" ? (window as any).tokenpocket : undefined,
        };
      },
    }),
    // Gate Wallet (injected)
    injected({
      target() {
        return {
          id: "gatewallet",
          name: "Gate Wallet",
          provider: typeof window !== "undefined" ? (window as any).gatewallet : undefined,
        };
      },
    }),
  ],
  transports: {
    [mainnet.id]: http(),
    [bsc.id]: http(),
    [polygon.id]: http(),
    [arbitrum.id]: http(),
    [optimism.id]: http(),
    [avalanche.id]: http(),
    [base.id]: http(),
  },
});

export type SupportedChain = typeof mainnet | typeof bsc | typeof polygon | typeof arbitrum | typeof optimism | typeof avalanche | typeof base;

export const CHAIN_NAMES: Record<number, string> = {
  [mainnet.id]: "Ethereum",
  [bsc.id]: "BNB Chain",
  [polygon.id]: "Polygon",
  [arbitrum.id]: "Arbitrum",
  [optimism.id]: "Optimism",
  [avalanche.id]: "Avalanche",
  [base.id]: "Base",
};
