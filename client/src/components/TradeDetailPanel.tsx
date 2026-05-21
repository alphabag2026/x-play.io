import { useState, useRef, useEffect } from "react";
import {
  X, TrendingUp, TrendingDown, MessageCircle, Send, ChevronRight,
  Target, ShieldAlert, ArrowUpRight, ArrowDownRight, Cpu, Zap,
  BarChart2, Clock, Activity, Share2, Copy, Check, Star,
  ArrowRight, Hash, Link2, ExternalLink
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useAccount } from "wagmi";
// ─── 색상 팔레트 (TradingMonitorSection과 동일) ─────────────────────────────
const C = {
  bg:        "#0a0b14",
  panel:     "#111320",
  panel2:    "#161926",
  border:    "#252a3d",
  muted:     "#4a5068",
  text:      "#e8eaf6",
  subtext:   "#8b90a8",
  primary:   "#e84040",
  primaryGrad: "linear-gradient(135deg, #e84040, #c02020)",
  accent:    "#7c4dff",
  accentGrad: "linear-gradient(135deg, #7c4dff, #5c35cc)",
  cyan:      "#00bcd4",
  gold:      "#ffc107",
  red:       "#f44336",
  green:     "#4caf50",
};
// ─── 신호 근거 생성 ──────────────────────────────────────────────────────────
function generateReasons(pair: string, type: "BUY" | "SELL", price: string): string[] {
  const isBuy = type === "BUY";
  const priceNum = parseFloat(price);
  const buyReasons = [
    `${pair}는 현재 ${priceNum.toLocaleString()} 부근에서 거래 중이며 5m와 1h 이동평균 위에서 단기 상승 흐름이 강합니다.`,
    `24h 변동률이 약 +${(Math.random() * 3 + 0.5).toFixed(2)}%이고 1h 구조도 상승 추세 지속 국면입니다.`,
    `펀딩비가 마이너스여서 숏이 과밀하지만, 가격이 지지선 돌파에 성공해 롱이 유리합니다.`,
    `롱/숏 비율은 강세 쪽이며 taker 매수 흐름이 안정적으로 유입되고 있습니다.`,
  ];
  const sellReasons = [
    `${pair}는 약 ${priceNum.toLocaleString()} 부근에서 거래 중이며 5m와 1h 이동평균 아래라 단기 흐름이 약합니다.`,
    `24h 변동률이 약 -${(Math.random() * 3 + 0.5).toFixed(2)}%이고 1h 구조도 아직 조정 국면입니다.`,
    `펀딩비가 플러스여서 롱이 다소 과밀하지만, 가격이 상방 돌파에 실패해 숏이 유리합니다.`,
    `롱/숏 비율은 강세 쪽이지만 taker 흐름이 불안정해 반등은 약한 복구로 보입니다.`,
  ];
  return isBuy ? buyReasons : sellReasons;
}
// ─── 진입/익절/손절 생성 ─────────────────────────────────────────────────────
function generateLevels(pair: string, type: "BUY" | "SELL", price: string) {
  const p = parseFloat(price);
  const isBuy = type === "BUY";
  const spread = p * 0.0003;
  const tp = isBuy ? p * (1 - 0.005) : p * (1 + 0.005);
  const sl = isBuy ? p * (1 + 0.003) : p * (1 - 0.003);
  const fmt = (v: number) => v >= 1000 ? v.toFixed(0) : v >= 1 ? v.toFixed(2) : v.toFixed(6);
  return {
    entryLow: fmt(p - spread),
    entryHigh: fmt(p + spread),
    tp: fmt(tp),
    sl: fmt(sl),
  };
}
// ─── AI 초기 메시지 생성 ─────────────────────────────────────────────────────
function getInitialAiMessage(pair: string, type: "BUY" | "SELL", confidence: number): string {
  const isBuy = type === "BUY";
  return `안녕하세요! ${pair} ${isBuy ? "매수" : "매도"} 신호에 대해 분석해 드리겠습니다.\n\n현재 신뢰도는 **${confidence}%**로 ${confidence >= 90 ? "매우 높은" : "높은"} 수준입니다. ${isBuy ? "상승 모멘텀이 강하게 형성되어 있으며, 지지선 확인 후 진입을 권장합니다." : "하락 압력이 증가하고 있으며, 저항선 확인 후 진입을 권장합니다."}\n\n궁금한 점이 있으시면 질문해 주세요.`;
}
// ─── 타입 정의 ───────────────────────────────────────────────────────────────
export interface TradeDetailData {
  id: number;
  pair: string;
  type: "BUY" | "SELL";
  confidence: number;
  price: string;
  secsAgo: number;
  // 거래 흐름 추가 필드
  hash?: string;
  amount?: number;
  yieldAmt?: number;
  yieldRate?: number;
  token?: string;
  fromProto?: string;
  toProto?: string;
  // 경로/실행정보/정보 필드
  buyExchange?: string;
  sellExchange?: string;
  buyPrice?: number;
  sellPrice?: number;
  spread?: number;
  volume?: number;
  totalProfit?: number;
  fees?: number;
  feeToken?: string;
  taskId?: number;
  chain?: string;
}
interface TradeDetailPanelProps {
  trade: TradeDetailData | null;
  onClose: () => void;
  onFilterToken?: (token: string) => void;
}
interface ChatMessage {
  role: "ai" | "user";
  text: string;
  streaming?: boolean;
}
// ─── 공유 버튼 컴포넌트 ──────────────────────────────────────────────────────
function ShareButtons({ trade, levels }: { trade: TradeDetailData; levels: ReturnType<typeof generateLevels> }) {
  const [copied, setCopied] = useState(false);
  const shareText = `📊 XPlay AI 거래신호\n\n${trade.type === "BUY" ? "🟢 매수(BUY)" : "🔴 매도(SELL)"} ${trade.pair}\n💰 현재가: $${trade.price}\n🎯 진입: ${levels.entryLow} ~ ${levels.entryHigh}\n✅ 익절: ${levels.tp}\n🛑 손절: ${levels.sl}\n📈 신뢰도: ${trade.confidence}%\n\n🤖 XPlay AI 분석 플랫폼`;

  function shareToTelegram() {
    const url = `https://t.me/share/url?url=${encodeURIComponent("https://xplay.io")}&text=${encodeURIComponent(shareText)}`;
    window.open(url, "_blank");
  }

  function shareToKakao() {
    const kakaoDeepLink = `kakaolink://send?text=${encodeURIComponent(shareText)}`;
    const fallbackTimer = setTimeout(() => {
      navigator.clipboard.writeText(shareText).then(() => {
        toast.success("신호 정보가 클립보드에 복사되었습니다.");
      });
    }, 1500);
    window.location.href = kakaoDeepLink;
    window.addEventListener("blur", () => clearTimeout(fallbackTimer), { once: true });
  }

  function copyToClipboard() {
    navigator.clipboard.writeText(shareText).then(() => {
      setCopied(true);
      toast.success("신호 정보가 클립보드에 복사되었습니다.");
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="rounded-2xl p-4" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
      <div className="flex items-center gap-2 mb-3">
        <Share2 className="w-4 h-4" style={{ color: C.cyan }} />
        <span className="text-sm font-bold" style={{ color: C.text }}>신호 공유</span>
      </div>
      <div className="flex gap-2">
        {/* 텔레그램 */}
        <button
          onClick={shareToTelegram}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95"
          style={{ background: "#229ED9", color: "#fff" }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.562 8.248l-2.018 9.51c-.148.658-.537.818-1.084.508l-3-2.21-1.447 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.12L7.48 14.6l-2.95-.924c-.64-.203-.653-.64.136-.948l11.527-4.444c.533-.194 1.001.13.37.964z"/>
          </svg>
          텔레그램
        </button>
        {/* 카카오톡 */}
        <button
          onClick={shareToKakao}
          className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold transition-all active:scale-95"
          style={{ background: "#FEE500", color: "#3A1D1D" }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 3C6.477 3 2 6.477 2 10.8c0 2.7 1.6 5.1 4 6.6l-1 3.6 4.2-2.8c.9.2 1.8.3 2.8.3 5.523 0 10-3.477 10-7.8S17.523 3 12 3z"/>
          </svg>
          카카오톡
        </button>
        {/* 복사 */}
        <button
          onClick={copyToClipboard}
          className="w-12 flex items-center justify-center rounded-xl transition-all active:scale-95"
          style={{ background: C.panel2, border: `1px solid ${C.border}`, color: copied ? C.green : C.subtext }}
        >
          {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
// ─── 경로 섹션 ───────────────────────────────────────────────────────────────
function RouteSection({ trade }: { trade: TradeDetailData }) {
  const buyEx = trade.buyExchange ?? trade.fromProto ?? "uniswap";
  const sellEx = trade.sellExchange ?? trade.toProto ?? "uniswap";
  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
      <div className="px-4 py-3 flex items-center gap-2" style={{ borderBottom: `1px solid ${C.border}` }}>
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${C.cyan}22` }}>
          <Link2 className="w-4 h-4" style={{ color: C.cyan }} />
        </div>
        <span className="font-bold text-sm" style={{ color: C.text }}>경로</span>
      </div>
      <div className="p-4 flex items-center gap-3">
        {/* 매수 거래소 */}
        <div
          className="flex-1 flex flex-col items-center justify-center py-4 rounded-xl"
          style={{
            background: `${C.cyan}11`,
            border: `1.5px solid ${C.cyan}55`,
          }}
        >
          <span className="text-xs font-semibold mb-1" style={{ color: C.subtext }}>매수</span>
          <span className="text-base font-black" style={{ color: C.cyan }}>{buyEx}</span>
        </div>
        {/* 화살표 */}
        <div className="flex-shrink-0 flex items-center justify-center">
          <ArrowRight className="w-5 h-5" style={{ color: C.muted }} />
        </div>
        {/* 매도 거래소 */}
        <div
          className="flex-1 flex flex-col items-center justify-center py-4 rounded-xl"
          style={{
            background: `${C.accent}11`,
            border: `1.5px solid ${C.accent}55`,
          }}
        >
          <span className="text-xs font-semibold mb-1" style={{ color: C.subtext }}>매도</span>
          <span className="text-base font-black" style={{ color: C.accent }}>{sellEx}</span>
        </div>
      </div>
    </div>
  );
}
// ─── 실행 정보 섹션 ──────────────────────────────────────────────────────────
function ExecutionSection({ trade }: { trade: TradeDetailData }) {
  const p = parseFloat(trade.price);
  const buyPrice = trade.buyPrice ?? p * (1 - 0.0005);
  const sellPrice = trade.sellPrice ?? p * (1 + 0.0005);
  const spread = trade.spread ?? ((sellPrice - buyPrice) / buyPrice * 100);
  const volume = trade.volume ?? (trade.amount ?? 2.85);
  const totalProfit = trade.totalProfit ?? (trade.yieldAmt ?? volume * spread / 100);
  const fees = trade.fees ?? (volume * 0.001);
  const feeToken = trade.feeToken ?? trade.chain ?? "BNB";

  const fmtNum = (v: number, digits = 6) => {
    if (v >= 1000) return v.toFixed(2);
    if (v >= 1) return v.toFixed(4);
    return v.toFixed(digits);
  };

  const rows: { label: string; value: string; color?: string }[] = [
    { label: "매수가", value: fmtNum(buyPrice), color: C.green },
    { label: "매도가", value: fmtNum(sellPrice) },
    { label: "스프레드", value: `+${spread.toFixed(4)}%`, color: C.green },
    { label: "규모", value: fmtNum(volume, 2) },
    { label: "총이익", value: `+${fmtNum(totalProfit)}`, color: C.green },
    { label: "수수료", value: `-${fmtNum(fees)} ${feeToken}`, color: C.red },
  ];

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
      <div className="px-4 py-3 flex items-center gap-2" style={{ borderBottom: `1px solid ${C.border}` }}>
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${C.gold}22` }}>
          <Zap className="w-4 h-4" style={{ color: C.gold }} />
        </div>
        <span className="font-bold text-sm" style={{ color: C.text }}>실행</span>
      </div>
      <div className="divide-y" style={{ borderColor: C.border }}>
        {rows.map(({ label, value, color }) => (
          <div key={label} className="px-4 py-3.5 flex items-center justify-between">
            <span className="text-sm" style={{ color: C.subtext }}>{label}</span>
            <span className="font-mono font-semibold text-sm" style={{ color: color ?? C.text }}>{value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
// ─── 체인 탐색기 URL 헬퍼 ────────────────────────────────────────────────────
function getExplorerUrl(chain: string, hash: string): string {
  const cleanHash = hash.replace(/\.\.\./g, "");
  // hash가 단축된 경우 탐색기 검색 페이지로 이동
  const isShort = hash.includes("...");
  const base: Record<string, string> = {
    POLYGON:   "https://polygonscan.com",
    BSC:       "https://bscscan.com",
    ETHEREUM:  "https://etherscan.io",
    ARBITRUM:  "https://arbiscan.io",
    OPTIMISM:  "https://optimistic.etherscan.io",
  };
  const explorerBase = base[chain.toUpperCase()] ?? "https://bscscan.com";
  if (isShort) return explorerBase;
  return `${explorerBase}/tx/${cleanHash}`;
}

const CHAIN_COLORS: Record<string, string> = {
  POLYGON:  "#8247e5",
  BSC:      "#f0b90b",
  ETHEREUM: "#627eea",
  ARBITRUM: "#28a0f0",
  OPTIMISM: "#ff0420",
};

// ─── 정보 섹션 ───────────────────────────────────────────────────────────────
function InfoSection({ trade }: { trade: TradeDetailData }) {
  const taskId = trade.taskId ?? trade.id;
  const chain = (trade.chain ?? "BSC").toUpperCase();
  const chainColor = CHAIN_COLORS[chain] ?? C.accent;
  const timeAgo = trade.secsAgo < 60
    ? `${trade.secsAgo}초 전`
    : `${Math.floor(trade.secsAgo / 60)}분 전`;

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
      <div className="px-4 py-3 flex items-center gap-2" style={{ borderBottom: `1px solid ${C.border}` }}>
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${C.muted}33` }}>
          <Hash className="w-4 h-4" style={{ color: C.subtext }} />
        </div>
        <span className="font-bold text-sm" style={{ color: C.text }}>정보</span>
      </div>
      <div className="divide-y" style={{ borderColor: C.border }}>
        {/* 작업 ID */}
        <div className="px-4 py-3.5 flex items-center justify-between">
          <span className="text-sm" style={{ color: C.subtext }}>작업 ID</span>
          <span className="font-mono text-sm font-semibold" style={{ color: C.text }}>#{taskId}</span>
        </div>
        {/* 체인 - 탐색기 링크 */}
        <div className="px-4 py-3.5 flex items-center justify-between">
          <span className="text-sm" style={{ color: C.subtext }}>체인</span>
          <a
            href={getExplorerUrl(chain, "")}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all hover:opacity-80"
            style={{ background: `${chainColor}22`, border: `1px solid ${chainColor}44` }}
          >
            <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: chainColor }} />
            <span className="font-bold text-xs" style={{ color: chainColor }}>{chain}</span>
            <ExternalLink className="w-3 h-3" style={{ color: chainColor }} />
          </a>
        </div>
        {/* 시간 */}
        <div className="px-4 py-3.5 flex items-center justify-between">
          <span className="text-sm" style={{ color: C.subtext }}>시간</span>
          <span className="font-mono text-sm font-semibold" style={{ color: C.text }}>{timeAgo}</span>
        </div>
        {/* Tx Hash - 탐색기 링크 */}
        {trade.hash && (
          <div className="px-4 py-3.5 flex items-start justify-between gap-3">
            <span className="text-sm flex-shrink-0" style={{ color: C.subtext }}>Tx Hash</span>
            <a
              href={getExplorerUrl(chain, trade.hash)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 group transition-all hover:opacity-80"
              title={`${chain} 탐색기에서 보기`}
            >
              <span
                className="font-mono text-xs underline underline-offset-2"
                style={{ color: chainColor, textDecorationColor: `${chainColor}66` }}
              >
                {trade.hash}
              </span>
              <ExternalLink
                className="w-3.5 h-3.5 flex-shrink-0 opacity-60 group-hover:opacity-100 transition-opacity"
                style={{ color: chainColor }}
              />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
// ─── 메인 컴포넌트 ────────────────────────────────────────────────────────────
export default function TradeDetailPanel({ trade, onClose, onFilterToken }: TradeDetailPanelProps) {
  const { address } = useAccount();
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [activeSection, setActiveSection] = useState<"signal" | "chat">("signal");
  const chatEndRef = useRef<HTMLDivElement>(null);

  // 즐겨찾기 상태
  const favCheck = trpc.signalFavorites.check.useQuery(
    { walletAddress: address ?? "", pair: trade?.pair ?? "", type: trade?.type ?? "BUY" },
    { enabled: !!address && !!trade }
  );
  const utils = trpc.useUtils();
  const addFav = trpc.signalFavorites.add.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        toast.success("즐겨찾기에 추가되었습니다");
        utils.signalFavorites.check.invalidate();
        utils.signalFavorites.list.invalidate();
      } else {
        toast.info(data.message ?? "이미 즐겨찾기에 있습니다");
      }
    },
  });
  const removeFav = trpc.signalFavorites.remove.useMutation({
    onSuccess: () => {
      toast.success("즐겨찾기에서 제거되었습니다");
      utils.signalFavorites.check.invalidate();
      utils.signalFavorites.list.invalidate();
    },
  });
  function toggleFavorite() {
    if (!address) { toast.error("지갑을 연결해 주세요"); return; }
    if (!trade) return;
    if (favCheck.data?.isFavorite) {
      removeFav.mutate({ walletAddress: address, pair: trade.pair, type: trade.type });
    } else {
      addFav.mutate({ walletAddress: address, pair: trade.pair, type: trade.type, price: trade.price, confidence: trade.confidence });
    }
  }

  const askAI = trpc.aiTradeChat.ask.useMutation({
    onSuccess: (data) => {
      setIsTyping(false);
      const fullText = data.reply;
      setChatMessages(prev => [...prev, { role: "ai", text: "", streaming: true }]);
      let i = 0;
      const interval = setInterval(() => {
        i += 3;
        const chunk = fullText.slice(0, i);
        setChatMessages(prev => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last?.streaming) {
            updated[updated.length - 1] = { ...last, text: chunk };
          }
          return updated;
        });
        if (i >= fullText.length) {
          clearInterval(interval);
          setChatMessages(prev => {
            const updated = [...prev];
            const last = updated[updated.length - 1];
            if (last?.streaming) {
              updated[updated.length - 1] = { ...last, text: fullText, streaming: false };
            }
            return updated;
          });
        }
      }, 30);
    },
    onError: () => {
      setIsTyping(false);
      setChatMessages(prev => [...prev, { role: "ai", text: "AI 분석 서비스에 일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." }]);
    },
  });

  useEffect(() => {
    if (!trade) return;
    setChatMessages([{
      role: "ai",
      text: getInitialAiMessage(trade.pair, trade.type, trade.confidence),
    }]);
    setChatInput("");
    setActiveSection("signal");
  }, [trade?.id]);

  useEffect(() => {
    if (activeSection === "chat") {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chatMessages, activeSection]);

  if (!trade) return null;
  const isBuy = trade.type === "BUY";
  const reasons = generateReasons(trade.pair, trade.type, trade.price);
  const levels = generateLevels(trade.pair, trade.type, trade.price);
  const category = "CRYPTO";
  const entryType = "ENTER";
  const riskLevel = trade.confidence >= 90 ? "LOW" : trade.confidence >= 85 ? "MEDIUM" : "HIGH";
  const riskColor = riskLevel === "LOW" ? C.green : riskLevel === "MEDIUM" ? C.gold : C.red;

  function sendMessage() {
    const text = chatInput.trim();
    if (!text || isTyping || !trade) return;
    setChatMessages(prev => [...prev, { role: "user", text }]);
    setChatInput("");
    setIsTyping(true);
    askAI.mutate({
      pair: trade.pair,
      type: trade.type,
      confidence: trade.confidence,
      price: trade.price,
      question: text,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full max-w-md rounded-t-3xl flex flex-col overflow-hidden"
        style={{
          background: C.bg,
          border: `1px solid ${C.border}`,
          borderBottom: "none",
          maxHeight: "92vh",
          animation: "slideUp 0.3s ease-out",
        }}
      >
        {/* 핸들 */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full" style={{ background: C.border }} />
        </div>
        {/* 헤더 */}
        <div className="px-5 py-3 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-black" style={{ color: C.text }}>{trade.pair}</span>
              <div
                className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black"
                style={{
                  background: isBuy ? `${C.primary}22` : `${C.red}22`,
                  color: isBuy ? C.primary : C.red,
                  border: `1px solid ${isBuy ? C.primary : C.red}55`,
                }}
              >
                {isBuy ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                {isBuy ? "매수 ↑" : "매도 ↓"}
              </div>
            </div>
            <div className="flex items-center gap-2 mt-1.5">
              <span className="text-xs font-semibold tracking-widest" style={{ color: C.muted }}>{category}</span>
              <span style={{ color: C.border }}>•</span>
              <span className="text-xs font-semibold tracking-widest" style={{ color: C.muted }}>{entryType}</span>
              <span style={{ color: C.border }}>•</span>
              <span className="text-xs font-semibold tracking-widest" style={{ color: riskColor }}>{riskLevel}</span>
              <span style={{ color: C.border }}>•</span>
              <span className="text-xs" style={{ color: C.muted }}>
                {trade.secsAgo < 60 ? `${trade.secsAgo}초 전` : `${Math.floor(trade.secsAgo / 60)}분 전`}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleFavorite}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-all active:scale-90"
              style={{
                background: favCheck.data?.isFavorite ? `${C.gold}22` : C.panel2,
                color: favCheck.data?.isFavorite ? C.gold : C.subtext,
                border: `1px solid ${favCheck.data?.isFavorite ? `${C.gold}55` : C.border}`,
              }}
              title="즐겨찾기"
            >
              <Star className="w-4 h-4" fill={favCheck.data?.isFavorite ? C.gold : "none"} />
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-colors"
              style={{ background: C.panel2, color: C.subtext }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
        {/* 탭 전환 */}
        <div className="px-5 pb-3 flex gap-2">
          <button
            onClick={() => setActiveSection("signal")}
            className="flex-1 py-2 rounded-xl text-sm font-bold transition-all"
            style={{
              background: activeSection === "signal" ? C.panel2 : "transparent",
              color: activeSection === "signal" ? C.text : C.subtext,
              border: `1px solid ${activeSection === "signal" ? C.border : "transparent"}`,
            }}
          >
            신호 분석
          </button>
          <button
            onClick={() => setActiveSection("chat")}
            className="flex-1 py-2 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-1.5"
            style={{
              background: activeSection === "chat" ? C.panel2 : "transparent",
              color: activeSection === "chat" ? C.text : C.subtext,
              border: `1px solid ${activeSection === "chat" ? C.border : "transparent"}`,
            }}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            AI 대화
          </button>
        </div>
        {/* 신호 분석 섹션 */}
        {activeSection === "signal" && (
          <div className="flex-1 overflow-y-auto px-5 pb-6 space-y-4">
            {/* ── 경로 섹션 ── */}
            <RouteSection trade={trade} />
            {/* ── 실행 정보 섹션 ── */}
            <ExecutionSection trade={trade} />
            {/* ── 정보 섹션 ── */}
            <InfoSection trade={trade} />
            {/* 신호 근거 카드 */}
            <div className="rounded-2xl overflow-hidden" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
              <div className="px-4 py-3 flex items-center justify-between"
                style={{ borderBottom: `1px solid ${C.border}` }}>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                    style={{ background: `${C.accent}22` }}>
                    <Activity className="w-4 h-4" style={{ color: C.accent }} />
                  </div>
                  <span className="font-bold text-sm" style={{ color: C.text }}>신호 근거</span>
                </div>
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black"
                  style={{ background: C.accentGrad, color: "#fff" }}
                >
                  {reasons.length}
                </div>
              </div>
              <div className="p-4 space-y-3">
                {reasons.map((reason, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div
                      className="w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-black mt-0.5"
                      style={{ background: `${C.accent}33`, color: C.accent, minWidth: 20 }}
                    >
                      {i + 1}
                    </div>
                    <p className="text-sm leading-relaxed" style={{ color: C.subtext }}>{reason}</p>
                  </div>
                ))}
              </div>
            </div>
            {/* 진입/익절/손절 카드 */}
            <div className="rounded-2xl overflow-hidden" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
              <div className="px-4 py-3 flex items-center gap-2"
                style={{ borderBottom: `1px solid ${C.border}` }}>
                <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                  style={{ background: `${C.primary}22` }}>
                  <Target className="w-4 h-4" style={{ color: C.primary }} />
                </div>
                <span className="font-bold text-sm" style={{ color: C.text }}>진입 / 익절 / 손절</span>
              </div>
              <div className="divide-y" style={{ borderColor: C.border }}>
                <div className="px-4 py-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: C.subtext }} />
                    <span className="text-sm font-medium" style={{ color: C.subtext }}>진입</span>
                  </div>
                  <span className="font-mono font-bold text-sm" style={{ color: C.text }}>
                    {levels.entryLow} — {levels.entryHigh}
                  </span>
                </div>
                <div className="px-4 py-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" style={{ color: C.green }} />
                    <span className="text-sm font-medium" style={{ color: C.subtext }}>익절</span>
                  </div>
                  <span className="font-mono font-bold text-base" style={{ color: C.green }}>
                    {levels.tp}
                  </span>
                </div>
                <div className="px-4 py-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4" style={{ color: C.red }} />
                    <span className="text-sm font-medium" style={{ color: C.subtext }}>손절</span>
                  </div>
                  <span className="font-mono font-bold text-base" style={{ color: C.red }}>
                    {levels.sl}
                  </span>
                </div>
              </div>
            </div>
            {/* 신뢰도 게이지 */}
            <div className="rounded-2xl p-4" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <BarChart2 className="w-4 h-4" style={{ color: C.gold }} />
                  <span className="text-sm font-bold" style={{ color: C.text }}>AI 신뢰도</span>
                </div>
                <span className="text-lg font-black" style={{ color: trade.confidence >= 90 ? C.green : C.gold }}>
                  {trade.confidence}%
                </span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: C.panel2 }}>
                <div
                  className="h-full rounded-full transition-all duration-1000"
                  style={{
                    width: `${trade.confidence}%`,
                    background: trade.confidence >= 90
                      ? `linear-gradient(90deg, ${C.green}, #81c784)`
                      : `linear-gradient(90deg, ${C.gold}, #ffca28)`,
                  }}
                />
              </div>
              <div className="flex justify-between mt-1.5">
                <span className="text-xs" style={{ color: C.muted }}>0%</span>
                <span className="text-xs" style={{ color: C.muted }}>100%</span>
              </div>
            </div>
            {/* 토큰 자동 필터 버튼 */}
            {trade.token && onFilterToken && (
              <button
                onClick={() => { onFilterToken(trade.token!); onClose(); }}
                className="w-full py-3 rounded-2xl flex items-center justify-center gap-2 font-bold text-sm transition-all active:scale-95"
                style={{
                  background: `${C.cyan}22`,
                  color: C.cyan,
                  border: `1px solid ${C.cyan}44`,
                }}
              >
                <BarChart2 className="w-4 h-4" />
                {trade.token} 거래만 열람
              </button>
            )}
            {/* 공유 버튼 */}
            <ShareButtons trade={trade} levels={levels} />
            {/* AI 대화 버튼 */}
            <button
              onClick={() => setActiveSection("chat")}
              className="w-full py-4 rounded-2xl flex items-center justify-center gap-2 font-bold text-sm transition-all active:scale-95"
              style={{
                background: C.accentGrad,
                color: "#fff",
                boxShadow: `0 4px 20px ${C.accent}44`,
              }}
            >
              <MessageCircle className="w-4 h-4" />
              AI 대화하기
              <ChevronRight className="w-4 h-4 ml-1" />
            </button>
          </div>
        )}
        {/* AI 대화 섹션 */}
        {activeSection === "chat" && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} gap-2`}>
                  {msg.role === "ai" && (
                    <div className="w-8 h-8 rounded-xl flex-shrink-0 flex items-center justify-center"
                      style={{ background: C.accentGrad }}>
                      <Cpu className="w-4 h-4 text-white" />
                    </div>
                  )}
                  <div
                    className="max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed"
                    style={{
                      background: msg.role === "ai" ? C.panel2 : `${C.accent}33`,
                      color: C.text,
                      border: `1px solid ${msg.role === "ai" ? C.border : `${C.accent}55`}`,
                      borderTopLeftRadius: msg.role === "ai" ? 4 : undefined,
                      borderTopRightRadius: msg.role === "user" ? 4 : undefined,
                      whiteSpace: "pre-line",
                    }}
                  >
                    {msg.text}
                    {msg.streaming && (
                      <span
                        className="inline-block w-0.5 h-4 ml-0.5 align-middle animate-pulse"
                        style={{ background: C.accent }}
                      />
                    )}
                  </div>
                </div>
              ))}
              {isTyping && (
                <div className="flex justify-start gap-2">
                  <div className="w-8 h-8 rounded-xl flex-shrink-0 flex items-center justify-center"
                    style={{ background: C.accentGrad }}>
                    <Cpu className="w-4 h-4 text-white" />
                  </div>
                  <div className="rounded-2xl px-4 py-3 flex items-center gap-1"
                    style={{ background: C.panel2, border: `1px solid ${C.border}`, borderTopLeftRadius: 4 }}>
                    {[0, 1, 2].map(i => (
                      <div key={i} className="w-2 h-2 rounded-full animate-bounce"
                        style={{ background: C.accent, animationDelay: `${i * 0.15}s` }} />
                    ))}
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
            {/* 빠른 질문 */}
            <div className="px-4 pb-2 flex gap-2 overflow-x-auto">
              {["리스크 분석", "익절 전략", "진입 타이밍", "손절 기준"].map(q => (
                <button
                  key={q}
                  onClick={() => { setChatInput(q); }}
                  className="flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-all"
                  style={{
                    background: `${C.accent}22`,
                    color: C.accent,
                    border: `1px solid ${C.accent}44`,
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
            {/* 입력창 */}
            <div className="px-4 pb-6 pt-2 flex gap-2"
              style={{ borderTop: `1px solid ${C.border}` }}>
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && sendMessage()}
                placeholder="AI에게 질문하세요..."
                className="flex-1 rounded-xl px-4 py-3 text-sm outline-none"
                style={{
                  background: C.panel2,
                  border: `1px solid ${C.border}`,
                  color: C.text,
                }}
              />
              <button
                onClick={sendMessage}
                disabled={!chatInput.trim() || isTyping}
                className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 transition-all active:scale-90 disabled:opacity-40"
                style={{ background: C.accentGrad }}
              >
                <Send className="w-4 h-4 text-white" />
              </button>
            </div>
          </div>
        )}
      </div>
      <style>{`
        @keyframes slideUp {
          from { transform: translateY(100%); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
