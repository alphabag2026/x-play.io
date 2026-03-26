import { useState } from "react";
import { useConnect, useAccount, useDisconnect, useChainId, useSwitchChain } from "wagmi";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, X, Copy, CheckCircle, LogOut, ChevronDown } from "lucide-react";
import { CHAIN_NAMES } from "@/lib/wagmi";
import { toast } from "sonner";
import { useLocation } from "wouter";

// ─── Wallet icons (SVG inline) ─────────────────────────────────────────────────
const WALLET_ICONS: Record<string, string> = {
  metaMask: "🦊",
  walletConnect: "🔗",
  okxwallet: "⭕",
  trustwallet: "🛡️",
  binancewallet: "🟡",
  tokenpocket: "💎",
  gatewallet: "🔑",
  coinbaseWalletSDK: "🔵",
};

const WALLET_DISPLAY_NAMES: Record<string, string> = {
  metaMask: "MetaMask",
  walletConnect: "WalletConnect",
  okxwallet: "OKX Wallet",
  trustwallet: "Trust Wallet",
  binancewallet: "Binance Wallet",
  tokenpocket: "TokenPocket",
  gatewallet: "Gate Wallet",
  coinbaseWalletSDK: "Coinbase Wallet",
  injected: "Browser Wallet",
};

// ─── WalletConnectModal ────────────────────────────────────────────────────────
interface WalletConnectModalProps {
  open: boolean;
  onClose: () => void;
}

export function WalletConnectModal({ open, onClose }: WalletConnectModalProps) {
  const [, navigate] = useLocation();
  const { connectors, connect, isPending, variables } = useConnect({
    mutation: {
      onSuccess() {
        toast.success("지갑이 연결되었습니다!");
        onClose();
        navigate("/dashboard");
      },
      onError(error) {
        toast.error("연결 실패: " + (error.message || "알 수 없는 오류"));
      },
    },
  });

  const pendingConnectorId = isPending ? (variables?.connector as any)?.id : undefined;

  // Deduplicate connectors (injected may appear multiple times)
  const seen = new Set<string>();
  const uniqueConnectors = connectors.filter((c) => {
    const key = c.id;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="bg-[oklch(0.1_0.018_260)] border border-[oklch(0.25_0.035_260)] text-white max-w-sm rounded-2xl p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-[oklch(0.22_0.035_260)]">
          <DialogTitle className="text-lg font-display font-bold text-white">
            지갑 연결
          </DialogTitle>
          <p className="text-sm text-[oklch(0.6_0.02_260)] mt-1">
            연결할 지갑을 선택하세요
          </p>
        </DialogHeader>

        <div className="p-4 space-y-2">
          {uniqueConnectors.map((connector) => {
            const isLoading = pendingConnectorId === connector.id;
            const icon = WALLET_ICONS[connector.id] || "💼";
            const displayName = WALLET_DISPLAY_NAMES[connector.id] || connector.name;

            return (
              <button
                key={connector.id}
                onClick={() => connect({ connector })}
                disabled={isPending}
                className="w-full flex items-center gap-4 px-4 py-3.5 rounded-xl border border-[oklch(0.22_0.035_260)] hover:border-[oklch(0.55_0.22_25/0.5)] hover:bg-[oklch(0.55_0.22_25/0.08)] transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed group"
              >
                <span className="text-2xl w-8 text-center">{icon}</span>
                <span className="flex-1 text-left text-sm font-medium text-[oklch(0.85_0.02_260)] group-hover:text-white transition-colors">
                  {displayName}
                </span>
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[oklch(0.65_0.22_25)]" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-[oklch(0.45_0.02_260)] -rotate-90 group-hover:text-[oklch(0.65_0.22_25)] transition-colors" />
                )}
              </button>
            );
          })}
        </div>

        <div className="px-6 pb-5 text-center">
          <p className="text-xs text-[oklch(0.45_0.02_260)]">
            지갑을 연결하면 서비스 이용약관에 동의하는 것으로 간주됩니다
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── WalletStatus (연결 후 상태 표시 + 해제) ──────────────────────────────────
export function WalletStatus({ onDisconnect }: { onDisconnect?: () => void }) {
  const { address, chain } = useAccount();
  const { disconnect } = useDisconnect();
  const { chains, switchChain } = useSwitchChain();
  const [copied, setCopied] = useState(false);
  const [showChainMenu, setShowChainMenu] = useState(false);

  if (!address) return null;

  const shortAddress = `${address.slice(0, 6)}...${address.slice(-4)}`;
  const chainName = chain ? (CHAIN_NAMES[chain.id] || chain.name) : "Unknown";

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
          <span className="w-2 h-2 rounded-full bg-green-400 inline-block" />
          <span className="hidden sm:inline">{chainName}</span>
          <ChevronDown className="w-3 h-3" />
        </button>
        {showChainMenu && (
          <div className="absolute right-0 top-full mt-1 w-40 bg-[oklch(0.12_0.022_260)] border border-[oklch(0.25_0.035_260)] rounded-xl shadow-2xl z-50 overflow-hidden">
            {chains.map((c) => (
              <button
                key={c.id}
                onClick={() => { switchChain({ chainId: c.id }); setShowChainMenu(false); }}
                className={`w-full px-3 py-2 text-xs text-left transition-colors ${
                  chain?.id === c.id
                    ? "bg-[oklch(0.55_0.22_25/0.2)] text-white"
                    : "text-[oklch(0.7_0.02_260)] hover:bg-[oklch(0.18_0.025_260)] hover:text-white"
                }`}
              >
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
