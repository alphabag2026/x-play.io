import { createConfig, http } from "wagmi";
import {
  mainnet,
  bsc,
  polygon,
  arbitrum,
  optimism,
  avalanche,
  base,
} from "wagmi/chains";
import { metaMask, walletConnect, injected, coinbaseWallet } from "wagmi/connectors";

const projectId = import.meta.env.VITE_WALLETCONNECT_PROJECT_ID || "demo-project-id";

// ─── 모바일 환경 감지 ──────────────────────────────────────────────────────────
export function isMobile(): boolean {
  if (typeof window === "undefined") return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
}

// ─── 지갑 provider 감지 ────────────────────────────────────────────────────────
export function detectWalletProvider() {
  if (typeof window === "undefined") {
    return {
      isTokenPocket: false, isMetaMask: false, isOKX: false,
      isTrust: false, isBinance: false, isGate: false,
      isCoinbase: false, isImToken: false, isSafepal: false, isBitKeep: false,
    };
  }
  const w = window as any;
  return {
    isTokenPocket: !!(w.tokenpocket || w.ethereum?.isTokenPocket),
    isMetaMask: !!(w.ethereum?.isMetaMask && !w.ethereum?.isTokenPocket),
    isOKX: !!(w.okxwallet || w.ethereum?.isOKExWallet),
    isTrust: !!(w.trustwallet || w.ethereum?.isTrust),
    isBinance: !!(w.BinanceChain),
    isGate: !!(w.gatewallet || w.ethereum?.isGate),
    isCoinbase: !!(w.coinbaseWalletExtension || w.ethereum?.isCoinbaseWallet),
    isImToken: !!(w.imToken || w.ethereum?.isImToken),
    isSafepal: !!(w.safepalProvider || w.ethereum?.isSafePal),
    isBitKeep: !!(w.bitkeep || w.ethereum?.isBitKeep),
  };
}

// ─── 딥링크 URL 생성 ──────────────────────────────────────────────────────────
export function getWalletDeepLink(walletId: string, dappUrl: string): string | null {
  const encoded = encodeURIComponent(dappUrl);
  const deepLinks: Record<string, string> = {
    tokenpocket: `tpoutside://pull.activity?param={"action":"dapp","actionType":"open","callbackUrl":"","dappUrl":"${dappUrl}"}`,
    metamask: `https://metamask.app.link/dapp/${dappUrl.replace(/^https?:\/\//, "")}`,
    trust: `https://link.trustwallet.com/open_url?coin_id=60&url=${encoded}`,
    okxwallet: `okx://wallet/dapp/url?dappUrl=${encoded}`,
    imtoken: `imtokenv2://navigate/DAppBrowser?url=${encoded}`,
    safepal: `safepal://dapp?url=${encoded}`,
    bitkeep: `bitkeep://dapp?url=${encoded}`,
  };
  return deepLinks[walletId] || null;
}

// ─── wagmi 설정 ────────────────────────────────────────────────────────────────
export const wagmiConfig = createConfig({
  chains: [mainnet, bsc, polygon, arbitrum, optimism, avalanche, base],
  connectors: [
    // MetaMask
    metaMask({
      dappMetadata: {
        name: "XPlay",
        url: typeof window !== "undefined" ? window.location.origin : "https://x-play.io",
        iconUrl: "https://x-play.io/logo.png",
      },
    }),

    // WalletConnect v2 (QR 스캔 / 모바일 연결)
    walletConnect({
      projectId,
      metadata: {
        name: "XPlay",
        description: "AI Arbitrage Trading Bot Platform",
        url: typeof window !== "undefined" ? window.location.origin : "https://x-play.io",
        icons: ["https://x-play.io/logo.png"],
      },
      showQrModal: true,
    }),

    // TokenPocket
    injected({
      target() {
        return {
          id: "tokenpocket",
          name: "TokenPocket",
          provider: typeof window !== "undefined"
            ? ((window as any).tokenpocket || ((window as any).ethereum?.isTokenPocket ? (window as any).ethereum : undefined))
            : undefined,
        };
      },
    }),

    // OKX Wallet
    injected({
      target() {
        return {
          id: "okxwallet",
          name: "OKX Wallet",
          provider: typeof window !== "undefined"
            ? ((window as any).okxwallet || ((window as any).ethereum?.isOKExWallet ? (window as any).ethereum : undefined))
            : undefined,
        };
      },
    }),

    // Trust Wallet
    injected({
      target() {
        return {
          id: "trustwallet",
          name: "Trust Wallet",
          provider: typeof window !== "undefined"
            ? ((window as any).trustwallet || ((window as any).ethereum?.isTrust ? (window as any).ethereum : undefined))
            : undefined,
        };
      },
    }),

    // Binance Wallet
    injected({
      target() {
        return {
          id: "binancewallet",
          name: "Binance Wallet",
          provider: typeof window !== "undefined" ? (window as any).BinanceChain : undefined,
        };
      },
    }),

    // Coinbase Wallet
    coinbaseWallet({
      appName: "XPlay",
      appLogoUrl: "https://x-play.io/logo.png",
    }),

    // imToken
    injected({
      target() {
        return {
          id: "imtoken",
          name: "imToken",
          provider: typeof window !== "undefined"
            ? ((window as any).imToken || ((window as any).ethereum?.isImToken ? (window as any).ethereum : undefined))
            : undefined,
        };
      },
    }),

    // SafePal
    injected({
      target() {
        return {
          id: "safepal",
          name: "SafePal",
          provider: typeof window !== "undefined"
            ? ((window as any).safepalProvider || ((window as any).ethereum?.isSafePal ? (window as any).ethereum : undefined))
            : undefined,
        };
      },
    }),

    // Bitget Wallet (BitKeep)
    injected({
      target() {
        return {
          id: "bitkeep",
          name: "Bitget Wallet",
          provider: typeof window !== "undefined"
            ? ((window as any).bitkeep?.ethereum || ((window as any).ethereum?.isBitKeep ? (window as any).ethereum : undefined))
            : undefined,
        };
      },
    }),

    // Gate Wallet
    injected({
      target() {
        return {
          id: "gatewallet",
          name: "Gate Wallet",
          provider: typeof window !== "undefined"
            ? ((window as any).gatewallet || ((window as any).ethereum?.isGate ? (window as any).ethereum : undefined))
            : undefined,
        };
      },
    }),

    // Generic injected (기타 브라우저 지갑)
    injected({ shimDisconnect: true }),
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

export type SupportedChain =
  | typeof mainnet
  | typeof bsc
  | typeof polygon
  | typeof arbitrum
  | typeof optimism
  | typeof avalanche
  | typeof base;

export const CHAIN_NAMES: Record<number, string> = {
  [mainnet.id]: "Ethereum",
  [bsc.id]: "BNB Chain",
  [polygon.id]: "Polygon",
  [arbitrum.id]: "Arbitrum",
  [optimism.id]: "Optimism",
  [avalanche.id]: "Avalanche",
  [base.id]: "Base",
};

export const CHAIN_ICONS: Record<number, string> = {
  [mainnet.id]: "https://assets.coingecko.com/coins/images/279/small/ethereum.png",
  [bsc.id]: "https://assets.coingecko.com/coins/images/825/small/bnb-icon2_2x.png",
  [polygon.id]: "https://assets.coingecko.com/coins/images/4713/small/matic-token-icon.png",
  [arbitrum.id]: "https://assets.coingecko.com/coins/images/16547/small/photo_2023-03-29_21.47.00.jpeg",
  [optimism.id]: "https://assets.coingecko.com/coins/images/25244/small/Optimism.png",
  [avalanche.id]: "https://assets.coingecko.com/coins/images/12559/small/Avalanche_Circle_RedWhite_Trans.png",
  [base.id]: "https://assets.coingecko.com/coins/images/32133/small/base-token.png",
};
