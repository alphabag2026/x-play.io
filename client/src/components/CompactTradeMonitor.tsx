/**
 * CompactTradeMonitor
 * TradingMonitorSection의 "AI 거래 흐름" + "AI 거래 신호" 섹션만 추출한 컴팩트 버전.
 * UserDashboard의 "트레이딩 모니터" 섹션과 봇 오버레이에서 사용.
 */
import { useState, useRef, useEffect, useMemo } from "react";
import { ChevronRight, Radio, Filter, X } from "lucide-react";
import TradeDetailPanel, { type TradeDetailData } from "./TradeDetailPanel";

// ─── 색상 팔레트 ──────────────────────────────────────────────────────────────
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

// ─── 체인 색상 ────────────────────────────────────────────────────────────────
const CHAIN_COLORS: Record<string, string> = {
  POLYGON:  "#8247e5",
  BSC:      "#f0b90b",
  ETHEREUM: "#627eea",
  ARBITRUM: "#28a0f0",
  OPTIMISM: "#ff0420",
};

// ─── 상수 ─────────────────────────────────────────────────────────────────────
const XP_BASE_PRICE = 1.0000;
const XUSD_BASE_PRICE = 1.0003;
const TOKENS = ["WETH", "USDC", "XP", "IDL", "XUSD", "WBTC", "MATIC", "BNB", "LINK", "UNI"];
const PROTOCOLS = ["uniswap", "quickswap", "pancakeswap", "sushiswap", "curve"];
// BSC 체인 위주로 설정 (USDT는 BSC BEP-20 기준)
const CHAINS_LIST = ["BSC", "BSC", "BSC", "ETHEREUM", "ARBITRUM"];
const FEE_TOKENS: Record<string, string> = { POLYGON: "MATIC", BSC: "BNB", ETHEREUM: "ETH", ARBITRUM: "ETH", OPTIMISM: "ETH" };
const SIGNAL_PAIRS = ["XP/USDT", "BTC/USDT", "ETH/USDT", "BNB/USDT", "SOL/USDT", "XUSD/USDT"];

// 필터에 노출할 주요 토큰 (전체 목록보다 간결하게)
const FILTER_TOKENS = ["ALL", "XP", "XUSD", "WETH", "WBTC", "USDC", "BNB", "MATIC"];
const FILTER_CHAINS = ["ALL", "POLYGON", "BSC", "ETHEREUM", "ARBITRUM", "OPTIMISM"];

function randomHash() {
  const chars = "0123456789abcdef";
  let h = "0x";
  for (let i = 0; i < 64; i++) h += chars[Math.floor(Math.random() * 16)];
  return h.slice(0, 6) + "..." + h.slice(-6);
}

interface TradeItem {
  id: number; hash: string; amount: number; yieldAmt: number;
  yieldRate: number; token: string; fromProto: string; toProto: string;
  buyExchange: string; sellExchange: string;
  buyPrice: number; sellPrice: number; spread: number;
  volume: number; totalProfit: number; fees: number; feeToken: string;
  taskId: number; chain: string;
}

function generateTrade(id: number): TradeItem {
  const token = TOKENS[Math.floor(Math.random() * TOKENS.length)];
  const proto1 = PROTOCOLS[Math.floor(Math.random() * PROTOCOLS.length)];
  let proto2 = PROTOCOLS[Math.floor(Math.random() * PROTOCOLS.length)];
  while (proto2 === proto1) proto2 = PROTOCOLS[Math.floor(Math.random() * PROTOCOLS.length)];
  const amount = parseFloat((Math.random() * 900 + 1).toFixed(4));
  const yieldAmt = parseFloat((Math.random() * 2).toFixed(6));
  const yieldRate = parseFloat((Math.random() * 2).toFixed(4));
  const basePrice = token === "XP" ? XP_BASE_PRICE
    : token === "XUSD" ? XUSD_BASE_PRICE
    : token === "WBTC" ? 104200
    : token === "WETH" ? 2519
    : parseFloat((Math.random() * 100 + 1).toFixed(4));
  const spreadPct = parseFloat((Math.random() * 0.3 + 0.05).toFixed(4));
  const buyPrice = parseFloat((basePrice * (1 - spreadPct / 200)).toFixed(8));
  const sellPrice = parseFloat((basePrice * (1 + spreadPct / 200)).toFixed(8));
  const volume = parseFloat((Math.random() * 10 + 0.5).toFixed(4));
  const totalProfit = parseFloat((volume * spreadPct / 100).toFixed(6));
  const chain = CHAINS_LIST[Math.floor(Math.random() * CHAINS_LIST.length)];
  const feeToken = FEE_TOKENS[chain] ?? "MATIC";
  const fees = parseFloat((volume * 0.001 + Math.random() * 0.05).toFixed(6));
  const taskId = 100000 + id * 7 + Math.floor(Math.random() * 100);
  return {
    id, hash: randomHash(), amount, yieldAmt, yieldRate, token, fromProto: proto1, toProto: proto2,
    buyExchange: proto1, sellExchange: proto2,
    buyPrice, sellPrice, spread: spreadPct, volume, totalProfit, fees, feeToken,
    taskId, chain,
  };
}

function generateSignal(id: number) {
  const pair = SIGNAL_PAIRS[Math.floor(Math.random() * SIGNAL_PAIRS.length)];
  // XP는 채굴로만 획득 가능 - XP 쌍에서는 SELL 신호만 표시
  const type = pair.startsWith("XP") ? "SELL" : (Math.random() > 0.4 ? "BUY" : "SELL");
  const confidence = Math.floor(Math.random() * 20 + 80);
  const price = pair.startsWith("XP") ? (XP_BASE_PRICE + Math.random() * 0.005 - 0.001).toFixed(4)
    : pair.startsWith("BTC") ? (104200 + Math.random() * 200 - 100).toFixed(2)
    : pair.startsWith("ETH") ? (2519 + Math.random() * 20 - 10).toFixed(2)
    : pair.startsWith("XUSD") ? (1.0003 + Math.random() * 0.001 - 0.0005).toFixed(4)
    : (100 + Math.random() * 10).toFixed(2);
  const secsAgo = Math.floor(Math.random() * 120);
  return { id, pair, type, confidence, price, secsAgo };
}

interface Props {
  /** "trades" = 거래 흐름만, "signals" = 신호만, "both" = 탭 전환 (기본) */
  mode?: "trades" | "signals" | "both";
  /** 최대 높이 (px). 기본 400 */
  maxHeight?: number;
  /** 봇 이름 (봇 오버레이에서 사용 시 통계 표시용) */
  botName?: string;
  /** 봇 통계 (봇 오버레이에서 전달) */
  botStats?: {
    totalTrades: number;
    totalProfitRate: number; // 누적 수익률 %
    daysRunning: number;
  };
}

export default function CompactTradeMonitor({ mode = "both", maxHeight = 400, botName, botStats }: Props) {
  const [tab, setTab] = useState<"trades" | "signals">(mode === "signals" ? "signals" : "trades");
  const [trades, setTrades] = useState<TradeItem[]>(() => Array.from({ length: 20 }, (_, i) => generateTrade(i)));
  const [signals, setSignals] = useState(() => Array.from({ length: 6 }, (_, i) => generateSignal(i)));
  const [selectedTrade, setSelectedTrade] = useState<TradeDetailData | null>(null);
  const tradeIdRef = useRef(100);
  const sigIdRef = useRef(100);

  // ─── 필터 상태 ────────────────────────────────────────────────────────────
  const [filterToken, setFilterToken] = useState("ALL");
  const [filterChain, setFilterChain] = useState("ALL");
  const [showFilter, setShowFilter] = useState(false);

  // 필터 적용된 거래 목록
  const filteredTrades = useMemo(() => {
    return trades.filter(t => {
      const tokenMatch = filterToken === "ALL" || t.token === filterToken;
      const chainMatch = filterChain === "ALL" || t.chain === filterChain;
      return tokenMatch && chainMatch;
    });
  }, [trades, filterToken, filterChain]);

  const hasFilter = filterToken !== "ALL" || filterChain !== "ALL";

  // 실시간 업데이트
  useEffect(() => {
    const interval = setInterval(() => {
      tradeIdRef.current++;
      setTrades(prev => [generateTrade(tradeIdRef.current), ...prev.slice(0, 29)]);
    }, 3500);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      sigIdRef.current++;
      setSignals(prev => [generateSignal(sigIdRef.current), ...prev.slice(0, 9)]);
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  function openTradeDetail(trade: TradeItem) {
    const pair = trade.token + "/USDT";
    const type = trade.yieldAmt > 0 ? "BUY" : "SELL" as "BUY" | "SELL";
    const confidence = Math.floor(Math.random() * 15 + 82);
    const price = trade.token === "XP" ? XP_BASE_PRICE.toFixed(6)
      : trade.token === "XUSD" ? XUSD_BASE_PRICE.toFixed(4)
      : trade.token === "WBTC" ? "104200.00"
      : trade.token === "WETH" ? "2519.00"
      : (trade.amount / (Math.random() * 10 + 5)).toFixed(4);
    setSelectedTrade({
      id: trade.id, pair, type, confidence, price,
      secsAgo: Math.floor(Math.random() * 120),
      hash: trade.hash, amount: trade.amount, yieldAmt: trade.yieldAmt,
      yieldRate: trade.yieldRate, token: trade.token,
      fromProto: trade.fromProto, toProto: trade.toProto,
      buyExchange: trade.buyExchange, sellExchange: trade.sellExchange,
      buyPrice: trade.buyPrice, sellPrice: trade.sellPrice,
      spread: trade.spread, volume: trade.volume, totalProfit: trade.totalProfit,
      fees: trade.fees, feeToken: trade.feeToken, taskId: trade.taskId, chain: trade.chain,
    });
  }

  function openSignalDetail(sig: ReturnType<typeof generateSignal>) {
    setSelectedTrade({
      id: sig.id, pair: sig.pair, type: sig.type as "BUY" | "SELL",
      confidence: sig.confidence, price: sig.price, secsAgo: sig.secsAgo,
    });
  }

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
      {/* 봇 전용 통계 헤더 (botStats 있을 때만 표시) */}
      {botStats && (
        <div className="px-4 py-3 grid grid-cols-3 gap-3" style={{ borderBottom: `1px solid ${C.border}`, background: C.panel2 }}>
          <div className="text-center">
            <div className="text-lg font-black tabular-nums" style={{ color: C.text }}>
              {botStats.totalTrades.toLocaleString()}
            </div>
            <div className="text-[10px] mt-0.5" style={{ color: C.subtext }}>총 거래 수</div>
          </div>
          <div className="text-center" style={{ borderLeft: `1px solid ${C.border}`, borderRight: `1px solid ${C.border}` }}>
            <div className="text-lg font-black tabular-nums" style={{ color: C.green }}>
              +{botStats.totalProfitRate.toFixed(2)}%
            </div>
            <div className="text-[10px] mt-0.5" style={{ color: C.subtext }}>누적 수익률</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-black tabular-nums" style={{ color: C.cyan }}>
              {botStats.daysRunning}일
            </div>
            <div className="text-[10px] mt-0.5" style={{ color: C.subtext }}>운영 기간</div>
          </div>
        </div>
      )}

      {/* 탭 헤더 (mode === "both"일 때만 표시) */}
      {mode === "both" && (
        <div className="flex items-center gap-1 p-3 pb-0">
          <button
            onClick={() => setTab("trades")}
            className="flex-1 py-2 rounded-xl text-xs font-bold transition-all"
            style={{
              background: tab === "trades" ? C.panel2 : "transparent",
              color: tab === "trades" ? C.text : C.subtext,
              border: `1px solid ${tab === "trades" ? C.border : "transparent"}`,
            }}
          >
            AI 거래 흐름
          </button>
          <button
            onClick={() => setTab("signals")}
            className="flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1"
            style={{
              background: tab === "signals" ? C.panel2 : "transparent",
              color: tab === "signals" ? C.text : C.subtext,
              border: `1px solid ${tab === "signals" ? C.border : "transparent"}`,
            }}
          >
            <Radio className="w-3 h-3" />
            AI 신호
          </button>
        </div>
      )}

      {/* 거래 흐름 */}
      {(tab === "trades" || mode === "trades") && (
        <div className="overflow-y-auto" style={{ maxHeight }}>
          {/* 헤더 + 필터 버튼 */}
          <div className="px-4 py-3 flex items-center justify-between sticky top-0 z-10"
            style={{ background: C.panel, borderBottom: `1px solid ${C.border}` }}>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: C.primary }} />
              <span className="text-xs font-bold" style={{ color: C.primary }}>LIVE</span>
              <span className="text-xs" style={{ color: C.subtext }}>실시간 차익거래</span>
              {hasFilter && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                  style={{ background: `${C.accent}33`, color: C.accent }}>
                  필터 적용
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono" style={{ color: C.muted }}>{filteredTrades.length}건</span>
              <button
                onClick={() => setShowFilter(v => !v)}
                className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs transition-all"
                style={{
                  background: showFilter || hasFilter ? `${C.accent}22` : C.panel2,
                  color: showFilter || hasFilter ? C.accent : C.subtext,
                  border: `1px solid ${showFilter || hasFilter ? `${C.accent}44` : C.border}`,
                }}
              >
                <Filter className="w-3 h-3" />
                필터
              </button>
            </div>
          </div>

          {/* 필터 패널 */}
          {showFilter && (
            <div className="px-4 py-3 space-y-3" style={{ background: C.panel2, borderBottom: `1px solid ${C.border}` }}>
              {/* 토큰 필터 */}
              <div>
                <div className="text-[10px] font-bold mb-2 uppercase tracking-wider" style={{ color: C.subtext }}>토큰</div>
                <div className="flex flex-wrap gap-1.5">
                  {FILTER_TOKENS.map(tok => (
                    <button
                      key={tok}
                      onClick={() => setFilterToken(tok)}
                      className="px-2.5 py-1 rounded-lg text-xs font-bold transition-all"
                      style={{
                        background: filterToken === tok
                          ? (tok === "XP" ? `${C.gold}33` : tok === "XUSD" ? `${C.cyan}33` : `${C.primary}33`)
                          : C.panel,
                        color: filterToken === tok
                          ? (tok === "XP" ? C.gold : tok === "XUSD" ? C.cyan : C.primary)
                          : C.subtext,
                        border: `1px solid ${filterToken === tok
                          ? (tok === "XP" ? `${C.gold}66` : tok === "XUSD" ? `${C.cyan}66` : `${C.primary}66`)
                          : C.border}`,
                      }}
                    >
                      {tok}
                    </button>
                  ))}
                </div>
              </div>
              {/* 체인 필터 */}
              <div>
                <div className="text-[10px] font-bold mb-2 uppercase tracking-wider" style={{ color: C.subtext }}>체인</div>
                <div className="flex flex-wrap gap-1.5">
                  {FILTER_CHAINS.map(ch => {
                    const chainColor = CHAIN_COLORS[ch] ?? C.accent;
                    return (
                      <button
                        key={ch}
                        onClick={() => setFilterChain(ch)}
                        className="px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
                        style={{
                          background: filterChain === ch ? `${chainColor}33` : C.panel,
                          color: filterChain === ch ? chainColor : C.subtext,
                          border: `1px solid ${filterChain === ch ? `${chainColor}66` : C.border}`,
                        }}
                      >
                        {ch !== "ALL" && (
                          <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: chainColor }} />
                        )}
                        {ch === "ALL" ? "전체" : ch}
                      </button>
                    );
                  })}
                </div>
              </div>
              {/* 필터 초기화 */}
              {hasFilter && (
                <button
                  onClick={() => { setFilterToken("ALL"); setFilterChain("ALL"); }}
                  className="flex items-center gap-1 text-xs"
                  style={{ color: C.muted }}
                >
                  <X className="w-3 h-3" />
                  필터 초기화
                </button>
              )}
            </div>
          )}

          <div className="divide-y" style={{ borderColor: C.border }}>
            {filteredTrades.length === 0 ? (
              <div className="py-10 text-center" style={{ color: C.subtext }}>
                <Filter className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">조건에 맞는 거래가 없습니다</p>
                <button onClick={() => { setFilterToken("ALL"); setFilterChain("ALL"); }}
                  className="mt-2 text-xs underline" style={{ color: C.accent }}>
                  필터 초기화
                </button>
              </div>
            ) : (
              filteredTrades.map(trade => {
                const chainColor = CHAIN_COLORS[trade.chain] ?? C.accent;
                return (
                  <button
                    key={trade.id}
                    className="w-full px-4 py-3 flex items-center gap-3 text-left transition-colors"
                    style={{ background: "transparent" }}
                    onClick={() => openTradeDetail(trade)}
                    onMouseEnter={e => (e.currentTarget.style.background = `${C.panel2}`)}
                    onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                  >
                    <div className="w-0.5 h-8 rounded-full flex-shrink-0" style={{ background: C.primary }} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-0.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-xs font-bold flex-shrink-0"
                            style={{ color: trade.token === "XP" ? C.gold : trade.token === "XUSD" ? C.cyan : C.primary }}>
                            {trade.token}
                          </span>
                          <span className="font-mono text-xs truncate" style={{ color: C.text }}>{trade.hash}</span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          {/* 체인 배지 */}
                          <span className="text-[9px] font-bold px-1.5 py-0.5 rounded"
                            style={{ background: `${chainColor}22`, color: chainColor }}>
                            {trade.chain}
                          </span>
                          <span className="text-xs font-bold" style={{ color: C.green }}>
                            +{trade.yieldRate.toFixed(4)}%
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs truncate" style={{ color: C.subtext }}>
                          {trade.fromProto}→{trade.toProto}
                        </span>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="text-xs font-semibold" style={{ color: C.text }}>${trade.amount.toFixed(2)}</span>
                          <span className="text-xs font-semibold" style={{ color: C.green }}>+{trade.yieldAmt.toFixed(4)}</span>
                          <ChevronRight className="w-3 h-3" style={{ color: C.muted }} />
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* AI 신호 */}
      {(tab === "signals" || mode === "signals") && (
        <div className="overflow-y-auto" style={{ maxHeight }}>
          <div className="px-4 py-3 flex items-center justify-between sticky top-0 z-10"
            style={{ background: C.panel, borderBottom: `1px solid ${C.border}` }}>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: C.primary }} />
              <span className="text-xs font-bold" style={{ color: C.primary }}>LIVE</span>
              <span className="text-xs" style={{ color: C.subtext }}>AI 거래 신호</span>
            </div>
          </div>
          <div className="divide-y" style={{ borderColor: C.border }}>
            {signals.map(sig => (
              <button
                key={sig.id}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors"
                style={{ background: "transparent" }}
                onClick={() => openSignalDetail(sig)}
                onMouseEnter={e => (e.currentTarget.style.background = `${C.panel2}`)}
                onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
              >
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-xs font-black flex-shrink-0"
                    style={{ background: sig.type === "BUY" ? C.primaryGrad : `linear-gradient(135deg, ${C.red}, #b71c1c)` }}
                  >
                    {sig.type}
                  </div>
                  <div>
                    <div className="font-bold text-sm"
                      style={{ color: sig.pair.startsWith("XP") ? C.gold : sig.pair.startsWith("XUSD") ? C.cyan : C.text }}>
                      {sig.pair}
                    </div>
                    <div className="text-xs" style={{ color: C.subtext }}>
                      {sig.secsAgo < 60 ? `${sig.secsAgo}초 전` : `${Math.floor(sig.secsAgo / 60)}분 전`}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <div className="font-mono font-semibold text-sm" style={{ color: C.text }}>${sig.price}</div>
                    <div className="text-xs font-bold mt-0.5"
                      style={{ color: sig.confidence >= 90 ? C.green : C.gold }}>
                      신뢰도 {sig.confidence}%
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4" style={{ color: C.muted }} />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 상세 패널 */}
      <TradeDetailPanel
        trade={selectedTrade}
        onClose={() => setSelectedTrade(null)}
        onFilterToken={(token) => {
          const mapped = token === "ALL" ? "ALL" : FILTER_TOKENS.includes(token) ? token : "ALL";
          setFilterToken(mapped);
          setShowFilter(false);
          setSelectedTrade(null);
        }}
      />
    </div>
  );
}
