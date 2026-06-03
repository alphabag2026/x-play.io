import { useState, useEffect } from "react";
import { useConnect, useAccount, useDisconnect, useChainId, useSwitchChain } from "wagmi";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, Copy, CheckCircle, LogOut, ChevronDown, ExternalLink, Smartphone, QrCode } from "lucide-react";
import { CHAIN_NAMES, CHAIN_ICONS, isMobile, detectWalletProvider, getWalletDeepLink } from "@/lib/wagmi";
import { toast } from "sonner";
import { useLocation } from "wouter";

// ─── 지갑 메타데이터 ──────────────────────────────────────────────────────────
interface WalletMeta {
  id: string;
  name: string;
  icon: string;
  installUrl?: string;
  mobileDeepLinkId?: string;
  description?: string;
}

const WALLET_META: WalletMeta[] = [
  {
    id: "tokenpocket",
    name: "TokenPocket",
    icon: "https://static.tokenpocket.pro/icon.png",
    installUrl: "https://www.tokenpocket.pro/en/download/app",
    mobileDeepLinkId: "tokenpocket",
    description: "모바일 DeFi 지갑",
  },
  {
    id: "metaMask",
    name: "MetaMask",
    icon: "https://upload.wikimedia.org/wikipedia/commons/3/36/MetaMask_Fox.svg",
    installUrl: "https://metamask.io/download/",
    mobileDeepLinkId: "metamask",
    description: "가장 인기 있는 Web3 지갑",
  },
  {
    id: "walletConnect",
    name: "WalletConnect",
    icon: "https://avatars.githubusercontent.com/u/37784886?s=200&v=4",
    description: "QR 코드로 모든 지갑 연결",
  },
  {
    id: "okxwallet",
    name: "OKX Wallet",
    icon: "https://static.okx.com/cdn/assets/imgs/247/58E63FEA47A2B7D7.png",
    installUrl: "https://www.okx.com/web3",
    mobileDeepLinkId: "okxwallet",
    description: "OKX 거래소 공식 지갑",
  },
  {
    id: "trustwallet",
    name: "Trust Wallet",
    icon: "https://trustwallet.com/assets/images/media/assets/TWT.png",
    installUrl: "https://trustwallet.com/download",
    mobileDeepLinkId: "trust",
    description: "Binance 공식 지갑",
  },
  {
    id: "binancewallet",
    name: "Binance Wallet",
    icon: "https://bin.bnbstatic.com/static/images/common/favicon.ico",
    installUrl: "https://www.binance.com/en/web3wallet",
    description: "Binance 거래소 지갑",
  },
  {
    id: "coinbaseWalletSDK",
    name: "Coinbase Wallet",
    icon: "https://avatars.githubusercontent.com/u/1885080?s=200&v=4",
    installUrl: "https://www.coinbase.com/wallet/downloads",
    description: "Coinbase 공식 지갑",
  },
  {
    id: "imtoken",
    name: "imToken",
    icon: "https://token.im/img/imTokenLogo.svg",
    installUrl: "https://token.im/download",
    mobileDeepLinkId: "imtoken",
    description: "아시아 인기 모바일 지갑",
  },
  {
    id: "safepal",
    name: "SafePal",
    icon: "https://s2.coinmarketcap.com/static/img/coins/64x64/8119.png",
    installUrl: "https://www.safepal.com/download",
    mobileDeepLinkId: "safepal",
    description: "하드웨어 & 소프트웨어 지갑",
  },
  {
    id: "bitkeep",
    name: "Bitget Wallet",
    icon: "https://img.bitkeep.com/uploads/2023/11/bitget-wallet.png",
    installUrl: "https://web3.bitget.com/en/wallet-download",
    mobileDeepLinkId: "bitkeep",
    description: "Bitget 공식 Web3 지갑",
  },
  {
    id: "gatewallet",
    name: "Gate Wallet",
    icon: "https://www.gate.io/images/icon/gate_logo.png",
    installUrl: "https://www.gate.io/mobileapp",
    description: "Gate.io 공식 지갑",
  },
];

// ─── WalletConnectModal ────────────────────────────────────────────────────────
interface WalletConnectModalProps {
  open: boolean;
  onClose: () => void;
}

export function WalletConnectModal({ open, onClose }: WalletConnectModalProps) {
  const [, navigate] = useLocation();
  const [installedMap, setInstalledMap] = useState<Record<string, boolean>>({});
  const mobile = isMobile();

  const { connectors, connect, isPending, variables } = useConnect({
    mutation: {
      onSuccess() {
        toast.success("지갑이 연결되었습니다!");
        onClose();
        navigate("/dashboard");
      },
      onError(error) {
        const msg = error.message || "";
        if (msg.includes("User rejected") || msg.includes("user rejected")) {
          toast.error("연결이 취소되었습니다.");
        } else if (msg.includes("Already processing")) {
          toast.warning("이미 연결 요청이 진행 중입니다. 지갑 앱을 확인해주세요.");
        } else {
          toast.error("연결 실패: " + (msg.slice(0, 80) || "알 수 없는 오류"));
        }
      },
    },
  });

  // 설치된 지갑 감지
  useEffect(() => {
    if (!open) return;
    const detected = detectWalletProvider();
    setInstalledMap({
      tokenpocket: detected.isTokenPocket,
      metaMask: detected.isMetaMask,
      okxwallet: detected.isOKX,
      trustwallet: detected.isTrust,
      binancewallet: detected.isBinance,
      coinbaseWalletSDK: detected.isCoinbase,
      imtoken: detected.isImToken,
      safepal: detected.isSafepal,
      bitkeep: detected.isBitKeep,
    });
  }, [open]);

  const pendingConnectorId = isPending ? (variables?.connector as any)?.id : undefined;

  // 중복 제거
  const seen = new Set<string>();
  const uniqueConnectors = connectors.filter((c) => {
    const key = c.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  // 설치된 지갑 우선 정렬 + WalletConnect는 항상 상단
  const sortedConnectors = [...uniqueConnectors].sort((a, b) => {
    if (a.id === "walletConnect") return -1;
    if (b.id === "walletConnect") return 1;
    const aInstalled = installedMap[a.id] ? 1 : 0;
    const bInstalled = installedMap[b.id] ? 1 : 0;
    return bInstalled - aInstalled;
  });

  const handleConnect = (connector: (typeof connectors)[0]) => {
    const meta = WALLET_META.find((m) => m.id === connector.id);
    const isInstalled = installedMap[connector.id];

    // 모바일에서 미설치 지갑 → 딥링크 시도
    if (mobile && !isInstalled && meta?.mobileDeepLinkId) {
      const deepLink = getWalletDeepLink(meta.mobileDeepLinkId, window.location.href);
      if (deepLink) {
        window.location.href = deepLink;
        return;
      }
    }

    connect({ connector });
  };

  const handleInstall = (meta: WalletMeta) => {
    if (meta.installUrl) {
      window.open(meta.installUrl, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="bg-[oklch(0.1_0.018_260)] border border-[oklch(0.25_0.035_260)] text-white max-w-md rounded-2xl p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-[oklch(0.22_0.035_260)]">
          <DialogTitle className="text-lg font-bold text-white flex items-center gap-2">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-sm">🔗</span>
            지갑 연결
          </DialogTitle>
          <p className="text-sm text-[oklch(0.6_0.02_260)] mt-1">
            {mobile ? "앱에서 연결하거나 WalletConnect로 스캔하세요" : "연결할 지갑을 선택하세요"}
          </p>
        </DialogHeader>

        <div className="p-4 space-y-2 max-h-[60vh] overflow-y-auto">
          {sortedConnectors.map((connector) => {
            const isLoading = pendingConnectorId === connector.id;
            const meta = WALLET_META.find((m) => m.id === connector.id);
            const isInstalled = installedMap[connector.id];
            const isWC = connector.id === "walletConnect";
            const isInjected = connector.id === "injected";

            // injected (generic) 는 설치된 지갑이 없을 때만 표시
            if (isInjected && Object.values(installedMap).some(Boolean)) return null;

            const displayName = meta?.name || connector.name;
            const icon = meta?.icon;
            const description = meta?.description;

            return (
              <div key={connector.id} className="flex items-center gap-3">
                <button
                  onClick={() => handleConnect(connector)}
                  disabled={isPending}
                  className={`flex-1 flex items-center gap-3 px-4 py-3 rounded-xl border transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed group ${
                    isInstalled
                      ? "border-[oklch(0.55_0.22_25/0.4)] bg-[oklch(0.55_0.22_25/0.06)] hover:bg-[oklch(0.55_0.22_25/0.12)]"
                      : isWC
                      ? "border-blue-500/40 bg-blue-500/05 hover:bg-blue-500/10"
                      : "border-[oklch(0.22_0.035_260)] hover:border-[oklch(0.55_0.22_25/0.4)] hover:bg-[oklch(0.55_0.22_25/0.06)]"
                  }`}
                >
                  {/* 지갑 아이콘 */}
                  <div className="w-9 h-9 rounded-xl overflow-hidden flex-shrink-0 bg-white/5 flex items-center justify-center">
                    {icon ? (
                      <img
                        src={icon}
                        alt={displayName}
                        className="w-7 h-7 object-contain"
                        onError={(e) => {
                          (e.target as HTMLImageElement).style.display = "none";
                        }}
                      />
                    ) : (
                      <span className="text-xl">💼</span>
                    )}
                  </div>

                  {/* 이름 및 설명 */}
                  <div className="flex-1 text-left min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white truncate">{displayName}</span>
                      {isInstalled && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-500/20 text-green-400 font-medium flex-shrink-0">
                          설치됨
                        </span>
                      )}
                      {isWC && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-500/20 text-blue-400 font-medium flex-shrink-0 flex items-center gap-1">
                          <QrCode className="w-2.5 h-2.5" /> QR
                        </span>
                      )}
                      {mobile && !isInstalled && !isWC && meta?.mobileDeepLinkId && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-orange-500/20 text-orange-400 font-medium flex-shrink-0 flex items-center gap-1">
                          <Smartphone className="w-2.5 h-2.5" /> 앱 열기
                        </span>
                      )}
                    </div>
                    {description && (
                      <p className="text-[11px] text-[oklch(0.55_0.02_260)] truncate mt-0.5">{description}</p>
                    )}
                  </div>

                  {/* 로딩/화살표 */}
                  {isLoading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-purple-400 flex-shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[oklch(0.45_0.02_260)] -rotate-90 group-hover:text-purple-400 transition-colors flex-shrink-0" />
                  )}
                </button>

                {/* 설치 버튼 (미설치 지갑) */}
                {!isInstalled && !isWC && meta?.installUrl && !mobile && (
                  <button
                    onClick={() => handleInstall(meta)}
                    className="p-2.5 rounded-xl border border-[oklch(0.22_0.035_260)] hover:border-blue-500/40 hover:bg-blue-500/10 transition-all text-[oklch(0.5_0.02_260)] hover:text-blue-400"
                    title="설치하기"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="px-6 pb-5 pt-2 border-t border-[oklch(0.18_0.025_260)]">
          <p className="text-xs text-[oklch(0.4_0.02_260)] text-center">
            지갑을 연결하면 서비스 이용약관에 동의하는 것으로 간주됩니다
          </p>
          {mobile && (
            <p className="text-xs text-[oklch(0.5_0.15_260)] text-center mt-1">
              📱 TokenPocket 등 모바일 지갑 앱에서 DApp 브라우저로 접속하면 자동 연결됩니다
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── WalletStatus (연결 후 상태 표시 + 해제) ──────────────────────────────────
export function WalletStatus({ onDisconnect }: { onDisconnect?: () => void }) {
  const { address, chain, connector } = useAccount();
  const { disconnect } = useDisconnect();
  const { chains, switchChain } = useSwitchChain();
  const [copied, setCopied] = useState(false);
  const [showChainMenu, setShowChainMenu] = useState(false);

  if (!address) return null;

  const shortAddress = `${address.slice(0, 6)}...${address.slice(-4)}`;
  const chainName = chain ? (CHAIN_NAMES[chain.id] || chain.name) : "Unknown";
  const chainIcon = chain ? CHAIN_ICONS[chain.id] : undefined;

  const handleCopy = () => {
    navigator.clipboard.writeText(address);
    setCopied(true);
    toast.success("주소가 복사되었습니다");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDisconnect = () => {
    disconnect();
    toast.info("지갑 연결이 해제되었습니다");
    onDisconnect?.();
  };

  return (
    <div className="flex items-center gap-2">
      {/* Chain switcher */}
      <div className="relative">
        <button
          onClick={() => setShowChainMenu(!showChainMenu)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[oklch(0.55_0.22_25/0.1)] border border-[oklch(0.55_0.22_25/0.3)] text-xs text-[oklch(0.75_0.22_25)] hover:bg-[oklch(0.55_0.22_25/0.2)] transition-colors"
        >
          {chainIcon ? (
            <img src={chainIcon} alt={chainName} className="w-3.5 h-3.5 rounded-full object-cover" />
          ) : (
            <span className="w-2 h-2 rounded-full bg-green-400 inline-block" />
          )}
          <span className="hidden sm:inline max-w-[80px] truncate">{chainName}</span>
          <ChevronDown className="w-3 h-3" />
        </button>
        {showChainMenu && (
          <div className="absolute right-0 top-full mt-1 w-44 bg-[oklch(0.12_0.022_260)] border border-[oklch(0.25_0.035_260)] rounded-xl shadow-2xl z-50 overflow-hidden">
            {chains.map((c) => (
              <button
                key={c.id}
                onClick={() => { switchChain({ chainId: c.id }); setShowChainMenu(false); }}
                className={`w-full px-3 py-2 text-xs text-left flex items-center gap-2 transition-colors ${
                  chain?.id === c.id
                    ? "bg-[oklch(0.55_0.22_25/0.2)] text-white"
                    : "text-[oklch(0.7_0.02_260)] hover:bg-[oklch(0.18_0.025_260)] hover:text-white"
                }`}
              >
                {CHAIN_ICONS[c.id] && (
                  <img src={CHAIN_ICONS[c.id]} alt={c.name} className="w-4 h-4 rounded-full object-cover" />
                )}
                {CHAIN_NAMES[c.id] || c.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Address */}
      <button
        onClick={handleCopy}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[oklch(0.14_0.022_260)] border border-[oklch(0.25_0.035_260)] text-xs text-[oklch(0.8_0.02_260)] hover:border-[oklch(0.55_0.22_25/0.5)] transition-colors font-mono"
      >
        {copied ? <CheckCircle className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
        {shortAddress}
      </button>

      {/* Disconnect */}
      <button
        onClick={handleDisconnect}
        className="p-1.5 rounded-lg text-[oklch(0.55_0.02_260)] hover:text-red-400 hover:bg-red-500/10 transition-colors"
        title="지갑 연결 해제"
      >
        <LogOut className="w-4 h-4" />
      </button>
    </div>
  );
}
