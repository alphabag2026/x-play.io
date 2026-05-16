import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import {
  Home, MessageSquare, ClipboardList, Radio, User, Menu, Wallet,
  ChevronRight, TrendingUp, TrendingDown, BarChart2, Shield, Zap, X,
  ArrowUpRight, ArrowDownRight, RefreshCw
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Area, AreaChart, CartesianGrid
} from "recharts";

// ─── XP 토큰 가격 데이터 생성 ─────────────────────────────────────────────────
const XP_BASE_PRICE = 0.0842;
const XUSD_BASE_PRICE = 1.0003;

function generateXPHistory(days: number, basePrice: number) {
  const now = Date.now();
  const data = [];
  let price = basePrice * 0.72;
  for (let i = days; i >= 0; i--) {
    const ts = now - i * 24 * 60 * 60 * 1000;
    price = price * (1 + (Math.random() * 0.06 - 0.025));
    if (price < basePrice * 0.5) price = basePrice * 0.5;
    data.push({
      time: new Date(ts).toLocaleDateString("ko-KR", { month: "short", day: "numeric" }),
      price: parseFloat(price.toFixed(6)),
    });
  }
  // 마지막은 현재 가격으로 고정
  data[data.length - 1].price = basePrice;
  return data;
}

// ─── 가격 데이터 ──────────────────────────────────────────────────────────────
const INITIAL_PRICES = [
  { symbol: "XP/USDT",   price: XP_BASE_PRICE,   change: +12.47 },
  { symbol: "XUSD/USDT", price: XUSD_BASE_PRICE,  change: +0.03  },
  { symbol: "BTC/USDT",  price: 104200.51,         change: -1.23  },
  { symbol: "ETH/USDT",  price: 2519.16,           change: -1.47  },
  { symbol: "BNB/USDT",  price: 653.96,            change: -3.15  },
  { symbol: "SOL/USDT",  price: 166.44,            change: -2.84  },
  { symbol: "XRP/USDT",  price: 2.38,              change: +1.22  },
  { symbol: "ADA/USDT",  price: 0.7812,            change: +0.65  },
  { symbol: "DOGE/USDT", price: 0.2341,            change: -1.88  },
  { symbol: "AVAX/USDT", price: 23.45,             change: +2.11  },
];

// ─── 거래 데이터 ─────────────────────────────────────────────────────────────
const TOKENS = ["WETH", "USDC", "CES", "IDL", "AIPF", "WBTC", "MATIC", "BNB", "LINK", "UNI", "XP"];
const PROTOCOLS = ["uniswap", "quickswap", "pancakeswap", "sushiswap", "curve"];

function randomHash() {
  const chars = "0123456789abcdef";
  let h = "0x";
  for (let i = 0; i < 64; i++) h += chars[Math.floor(Math.random() * 16)];
  return h.slice(0, 6) + "..." + h.slice(-6);
}

interface TradeItem {
  id: number; hash: string; amount: number; yieldAmt: number;
  yieldRate: number; token: string; fromProto: string; toProto: string;
}

function generateTrade(id: number): TradeItem {
  const token = TOKENS[Math.floor(Math.random() * TOKENS.length)];
  const proto1 = PROTOCOLS[Math.floor(Math.random() * PROTOCOLS.length)];
  let proto2 = PROTOCOLS[Math.floor(Math.random() * PROTOCOLS.length)];
  while (proto2 === proto1) proto2 = PROTOCOLS[Math.floor(Math.random() * PROTOCOLS.length)];
  const amount = parseFloat((Math.random() * 900 + 1).toFixed(4));
  const yieldAmt = parseFloat((Math.random() * 2).toFixed(6));
  const yieldRate = parseFloat((Math.random() * 2).toFixed(4));
  return { id, hash: randomHash(), amount, yieldAmt, yieldRate, token, fromProto: proto1, toProto: proto2 };
}

// ─── 거래 신호 ────────────────────────────────────────────────────────────────
const SIGNAL_PAIRS = ["XP/USDT", "BTC/USDT", "ETH/USDT", "BNB/USDT", "SOL/USDT", "XUSD/USDT"];
function generateSignal(id: number) {
  const pair = SIGNAL_PAIRS[Math.floor(Math.random() * SIGNAL_PAIRS.length)];
  const type = Math.random() > 0.4 ? "BUY" : "SELL";
  const confidence = Math.floor(Math.random() * 20 + 80);
  const price = pair.startsWith("XP") ? (XP_BASE_PRICE + Math.random() * 0.005 - 0.002).toFixed(6)
    : pair.startsWith("BTC") ? (104200 + Math.random() * 200 - 100).toFixed(2)
    : pair.startsWith("ETH") ? (2519 + Math.random() * 20 - 10).toFixed(2)
    : pair.startsWith("XUSD") ? (1.0003 + Math.random() * 0.001 - 0.0005).toFixed(4)
    : (100 + Math.random() * 10).toFixed(2);
  const secsAgo = Math.floor(Math.random() * 120);
  return { id, pair, type, confidence, price, secsAgo };
}

// ─── 하단 탭 ─────────────────────────────────────────────────────────────────
const TABS = [
  { id: "home",    label: "홈",      icon: Home },
  { id: "chat",    label: "채팅",    icon: MessageSquare },
  { id: "orders",  label: "주문",    icon: ClipboardList },
  { id: "signals", label: "거래신호", icon: Radio },
  { id: "profile", label: "내정보",  icon: User },
];

// ─── 커스텀 툴팁 ─────────────────────────────────────────────────────────────
function XPTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl px-3 py-2 text-xs shadow-lg" style={{ background: "#1a1a2e", border: "1px solid #00c851", color: "#fff" }}>
      <div style={{ color: "#9e9e9e" }}>{label}</div>
      <div className="font-bold" style={{ color: "#00c851" }}>${payload[0].value.toFixed(6)}</div>
    </div>
  );
}

// ─── 메인 컴포넌트 ────────────────────────────────────────────────────────────
export default function TradingMonitorSection() {
  const [activeTab, setActiveTab] = useState("home");
  const [prices, setPrices] = useState(INITIAL_PRICES);
  const [trades, setTrades] = useState<TradeItem[]>(() => Array.from({ length: 14 }, (_, i) => generateTrade(i)));
  const [signals, setSignals] = useState(() => Array.from({ length: 8 }, (_, i) => generateSignal(i)));
  const [filter, setFilter] = useState("전체");
  const [chartRange, setChartRange] = useState<7 | 30>(30);
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [tradeSide, setTradeSide] = useState<"buy" | "sell">("buy");
  const [tradeAmount, setTradeAmount] = useState("");
  const tradeIdRef = useRef(100);
  const signalIdRef = useRef(200);

  // XP 차트 데이터
  const xpChart7 = useMemo(() => generateXPHistory(7, XP_BASE_PRICE), []);
  const xpChart30 = useMemo(() => generateXPHistory(30, XP_BASE_PRICE), []);
  const chartData = chartRange === 7 ? xpChart7 : xpChart30;

  // XP/XUSD 현재 가격
  const xpPrice = prices.find(p => p.symbol === "XP/USDT");
  const xusdPrice = prices.find(p => p.symbol === "XUSD/USDT");

  // 가격 업데이트
  useEffect(() => {
    const interval = setInterval(() => {
      setPrices(prev => prev.map(p => ({
        ...p,
        price: parseFloat((p.price * (1 + (Math.random() * 0.002 - 0.001))).toFixed(
          p.symbol.startsWith("XP/") ? 6 : p.symbol.startsWith("XUSD") ? 4 : 2
        )),
        change: parseFloat((p.change + (Math.random() * 0.06 - 0.03)).toFixed(2)),
      })));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // 거래 추가
  const addTrade = useCallback(() => {
    tradeIdRef.current++;
    setTrades(prev => [generateTrade(tradeIdRef.current), ...prev.slice(0, 29)]);
  }, []);
  useEffect(() => {
    const t = setInterval(addTrade, Math.random() * 3000 + 2000);
    return () => clearInterval(t);
  }, [addTrade]);

  // 신호 업데이트
  useEffect(() => {
    const t = setInterval(() => {
      signalIdRef.current++;
      setSignals(prev => [generateSignal(signalIdRef.current), ...prev.slice(0, 14)]);
    }, 5000);
    return () => clearInterval(t);
  }, []);

  const filteredTrades = filter === "전체" ? trades : trades.filter(t => t.token === filter);

  // 거래 금액 계산
  const tradeTotal = tradeAmount && xpPrice
    ? (parseFloat(tradeAmount) * xpPrice.price).toFixed(4)
    : "0.0000";

  // KPI 데이터
  const totalXP = 251700000;
  const income24h = 0.0124;
  const alphaScore = "U25";
  const riskLevel = "LOW RISK";

  return (
    <div className="relative w-full" style={{ background: "#f5faf5", minHeight: "100vh", fontFamily: "'Inter', sans-serif" }}>

      {/* ── 상단 헤더 ── */}
      <div className="sticky top-0 z-40 flex items-center justify-between px-4 py-3 border-b" style={{ background: "#ffffff", borderColor: "#e8f5e9" }}>
        <div className="flex items-center gap-2">
          <img src="https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/xplay-logo_cd3b128c.png" alt="XPlay" className="w-7 h-7 object-contain" />
          <span className="font-bold text-lg" style={{ color: "#1a1a1a" }}>XPlay-AI</span>
        </div>
        <div className="flex items-center gap-2">
          {xpPrice && (
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold" style={{ background: "#e8f5e9", color: "#1a1a1a" }}>
              <span style={{ color: "#00c851" }}>XP</span>
              <span>${xpPrice.price.toFixed(6)}</span>
              <span style={{ color: xpPrice.change >= 0 ? "#00c851" : "#ff4444" }}>
                {xpPrice.change >= 0 ? "▲" : "▼"}{Math.abs(xpPrice.change).toFixed(2)}%
              </span>
            </div>
          )}
          <button className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold text-white" style={{ background: "linear-gradient(135deg, #00c851, #00a040)" }}>
            <Wallet className="w-4 h-4" />지갑 연결
          </button>
          <button className="p-2 rounded-full" style={{ color: "#1a1a1a" }}><Menu className="w-5 h-5" /></button>
        </div>
      </div>

      {/* ── LIVE 가격 티커 ── */}
      <div className="overflow-hidden py-2.5" style={{ background: "linear-gradient(135deg, #1a3a1a, #2d5a2d)" }}>
        <div className="flex items-center" style={{ animation: "marquee 30s linear infinite", width: "max-content" }}>
          {[0, 1].map(rep => (
            <div key={rep} className="flex items-center gap-4 px-4">
              <span className="px-2.5 py-0.5 rounded text-xs font-black text-white flex-shrink-0" style={{ background: "#00c851" }}>LIVE</span>
              {prices.map((p, i) => (
                <span key={i} className="flex items-center gap-2 text-sm flex-shrink-0">
                  <span className={`font-bold ${p.symbol.startsWith("XP/") || p.symbol.startsWith("XUSD") ? "text-yellow-300" : "text-white"}`}>{p.symbol}</span>
                  <span className={p.change >= 0 ? "text-[#00c851]" : "text-[#ff4444]"}>{p.change >= 0 ? "+" : ""}{p.change.toFixed(2)}%</span>
                  <span className="text-[#a0c8a0] font-mono">
                    {p.symbol.startsWith("XP/") ? `$${p.price.toFixed(6)}`
                      : p.symbol.startsWith("XUSD") ? `$${p.price.toFixed(4)}`
                      : p.price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span className="text-[#4a7a4a]">|</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ── 탭 콘텐츠 ── */}
      <div className="pb-20">

        {/* 홈 탭 */}
        {activeTab === "home" && (
          <div>
            {/* KPI 대시보드 카드 (다크 스타일) */}
            <div className="grid grid-cols-2 gap-2 p-3" style={{ background: "#0d1117" }}>
              {/* AUM = XP 총량 */}
              <div className="rounded-2xl p-3" style={{ background: "#161b22", border: "1px solid #21262d" }}>
                <div className="flex items-center gap-1.5 mb-2">
                  <BarChart2 className="w-3.5 h-3.5" style={{ color: "#8b949e" }} />
                  <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#8b949e" }}>XP (AUM)</span>
                </div>
                <div className="text-xl font-black text-white">{(totalXP / 1e6).toFixed(1)}M</div>
                <div className="text-xs mt-1 font-semibold" style={{ color: "#00c851" }}>
                  {xpPrice ? `$${(totalXP * xpPrice.price).toLocaleString("en-US", { maximumFractionDigits: 0 })}` : "—"}
                </div>
                <div className="text-xs mt-0.5" style={{ color: "#8b949e" }}>
                  {xpPrice && <span style={{ color: xpPrice.change >= 0 ? "#00c851" : "#ff4444" }}>
                    {xpPrice.change >= 0 ? "+" : ""}{xpPrice.change.toFixed(2)}% This month
                  </span>}
                </div>
              </div>

              {/* 24H INCOME */}
              <div className="rounded-2xl p-3" style={{ background: "#161b22", border: "1px solid #21262d" }}>
                <div className="flex items-center gap-1.5 mb-2">
                  <TrendingUp className="w-3.5 h-3.5" style={{ color: "#8b949e" }} />
                  <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#8b949e" }}>24H INCOME</span>
                </div>
                <div className="text-xl font-black" style={{ color: "#00c851" }}>+{income24h.toFixed(4)}%</div>
                <div className="text-xs mt-1" style={{ color: "#8b949e" }}>+{(income24h * 0.9).toFixed(4)}% vs yesterday</div>
              </div>

              {/* ALPHA */}
              <div className="rounded-2xl p-3" style={{ background: "#161b22", border: "1px solid #21262d" }}>
                <div className="flex items-center gap-1.5 mb-2">
                  <Zap className="w-3.5 h-3.5" style={{ color: "#f0a500" }} />
                  <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#8b949e" }}>ALPHA</span>
                </div>
                <div className="text-xl font-black text-white">{alphaScore}</div>
                <div className="text-xs mt-1" style={{ color: "#8b949e" }}>AI excess return</div>
              </div>

              {/* RISK LEVEL */}
              <div className="rounded-2xl p-3" style={{ background: "#161b22", border: "1px solid #21262d" }}>
                <div className="flex items-center gap-1.5 mb-2">
                  <Shield className="w-3.5 h-3.5" style={{ color: "#8b949e" }} />
                  <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "#8b949e" }}>RISK LEVEL</span>
                </div>
                <div className="text-xl font-black" style={{ color: "#00c851" }}>{riskLevel}</div>
                <div className="mt-2 h-1.5 rounded-full overflow-hidden" style={{ background: "#21262d" }}>
                  <div className="h-full rounded-full" style={{ width: "20%", background: "linear-gradient(90deg, #00c851, #00ff88)" }} />
                </div>
              </div>
            </div>

            {/* XP 토큰 가격 + 차트 */}
            <div className="mx-3 mt-3 rounded-2xl overflow-hidden" style={{ background: "#161b22", border: "1px solid #21262d" }}>
              {/* 헤더 */}
              <div className="flex items-center justify-between px-4 pt-4 pb-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-black text-white">XP Token</span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{ background: "#00c851", color: "#fff" }}>LIVE</span>
                  </div>
                  {xpPrice && (
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-2xl font-black text-white">${xpPrice.price.toFixed(6)}</span>
                      <span className={`flex items-center gap-0.5 text-sm font-bold px-2 py-0.5 rounded-full ${xpPrice.change >= 0 ? "bg-green-900/40 text-green-400" : "bg-red-900/40 text-red-400"}`}>
                        {xpPrice.change >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                        {Math.abs(xpPrice.change).toFixed(2)}%
                      </span>
                    </div>
                  )}
                  {xusdPrice && (
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs" style={{ color: "#8b949e" }}>XUSD:</span>
                      <span className="text-xs font-semibold text-yellow-300">${xusdPrice.price.toFixed(4)}</span>
                      <span className="text-xs" style={{ color: xusdPrice.change >= 0 ? "#00c851" : "#ff4444" }}>
                        {xusdPrice.change >= 0 ? "+" : ""}{xusdPrice.change.toFixed(2)}%
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2">
                  <div className="flex gap-1">
                    {([7, 30] as const).map(r => (
                      <button key={r} onClick={() => setChartRange(r)}
                        className="px-2.5 py-1 rounded-lg text-xs font-bold transition-all"
                        style={{ background: chartRange === r ? "#00c851" : "#21262d", color: chartRange === r ? "#fff" : "#8b949e" }}>
                        {r}D
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => { setShowTradeModal(true); setTradeSide("buy"); }}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-white"
                    style={{ background: "linear-gradient(135deg, #00c851, #00a040)" }}>
                    거래하기
                  </button>
                </div>
              </div>

              {/* 차트 (클릭 시 거래 모달) */}
              <div className="cursor-pointer px-1 pb-3" onClick={() => setShowTradeModal(true)}>
                <ResponsiveContainer width="100%" height={160}>
                  <AreaChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
                    <defs>
                      <linearGradient id="xpGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#00c851" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#00c851" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#21262d" />
                    <XAxis dataKey="time" tick={{ fill: "#8b949e", fontSize: 10 }} tickLine={false} axisLine={false}
                      interval={chartRange === 7 ? 1 : 6} />
                    <YAxis tick={{ fill: "#8b949e", fontSize: 10 }} tickLine={false} axisLine={false}
                      tickFormatter={v => `$${v.toFixed(4)}`} width={60} />
                    <Tooltip content={<XPTooltip />} />
                    <Area type="monotone" dataKey="price" stroke="#00c851" strokeWidth={2}
                      fill="url(#xpGrad)" dot={false} activeDot={{ r: 4, fill: "#00c851" }} />
                  </AreaChart>
                </ResponsiveContainer>
                <div className="text-center text-xs mt-1" style={{ color: "#8b949e" }}>
                  차트를 클릭하여 XP 거래하기 →
                </div>
              </div>
            </div>

            {/* AI 거래 흐름 */}
            <div className="flex items-center justify-between px-4 py-4">
              <div className="flex items-center gap-2">
                <div className="w-1 h-6 rounded-full" style={{ background: "#00c851" }} />
                <h2 className="text-xl font-bold" style={{ color: "#1a1a1a" }}>AI 거래 흐름</h2>
                <div className="flex items-center gap-1 ml-1">
                  <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "#00c851" }} />
                  <span className="text-xs font-bold" style={{ color: "#00c851" }}>LIVE</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {["전체", "XP", "WETH", "IDL"].map(f => (
                  <button key={f} onClick={() => setFilter(f)}
                    className="px-2.5 py-1 rounded-full text-xs font-medium transition-all"
                    style={{ background: filter === f ? "#00c851" : "transparent", color: filter === f ? "#fff" : "#00c851", border: `1px solid ${filter === f ? "#00c851" : "#c8e6c9"}` }}>
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="px-4 divide-y divide-[#e8f5e9]">
              {filteredTrades.map(trade => (
                <div key={trade.id} className="flex items-stretch py-3 gap-3 animate-fade-in">
                  <div className="w-0.5 rounded-full flex-shrink-0" style={{ background: "#00c851" }} />
                  <div className="flex-1 grid grid-cols-3 gap-2 text-sm">
                    <div>
                      <div className="text-xs mb-1" style={{ color: "#9e9e9e" }}>해시</div>
                      <div className="font-mono font-medium" style={{ color: "#1a1a1a" }}>{trade.hash}</div>
                      <div className="text-xs mt-1 font-bold" style={{ color: trade.token === "XP" ? "#f0a500" : "#00c851" }}>{trade.token}</div>
                    </div>
                    <div>
                      <div className="text-xs mb-1" style={{ color: "#9e9e9e" }}>금액</div>
                      <div className="font-semibold" style={{ color: "#1a1a1a" }}>${trade.amount.toFixed(4)}</div>
                      <div className="text-xs mt-1" style={{ color: "#757575" }}>{trade.fromProto}→{trade.toProto}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs mb-1" style={{ color: "#9e9e9e" }}>수익 / 수익률</div>
                      <div className="font-semibold" style={{ color: "#1a1a1a" }}>+{trade.yieldAmt.toFixed(6)}</div>
                      <div className="text-xs font-bold mt-1" style={{ color: "#00c851" }}>+{trade.yieldRate.toFixed(4)}%</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 채팅 탭 */}
        {activeTab === "chat" && (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
            <MessageSquare className="w-16 h-16 mb-4" style={{ color: "#c8e6c9" }} />
            <h3 className="text-xl font-bold mb-2" style={{ color: "#1a1a1a" }}>커뮤니티 채팅</h3>
            <p className="text-sm mb-6" style={{ color: "#757575" }}>XPlay 트레이더들과 실시간으로 소통하세요.</p>
            <button className="px-6 py-3 rounded-full text-white font-bold" style={{ background: "#00c851" }}>텔레그램으로 참여하기</button>
          </div>
        )}

        {/* 주문 탭 */}
        {activeTab === "orders" && (
          <div className="px-4 py-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1 h-6 rounded-full" style={{ background: "#00c851" }} />
              <h2 className="text-xl font-bold" style={{ color: "#1a1a1a" }}>내 주문</h2>
            </div>
            <div className="rounded-2xl p-8 text-center border" style={{ background: "#ffffff", borderColor: "#e8f5e9" }}>
              <ClipboardList className="w-12 h-12 mx-auto mb-3" style={{ color: "#c8e6c9" }} />
              <p className="font-medium mb-1" style={{ color: "#1a1a1a" }}>주문 내역이 없습니다</p>
              <p className="text-sm mb-4" style={{ color: "#9e9e9e" }}>지갑을 연결하고 봇을 구독하세요</p>
              <button className="px-6 py-2.5 rounded-full text-white text-sm font-bold" style={{ background: "#00c851" }}>봇 구독 시작하기</button>
            </div>
          </div>
        )}

        {/* 거래 신호 탭 */}
        {activeTab === "signals" && (
          <div className="px-4 py-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-1 h-6 rounded-full" style={{ background: "#00c851" }} />
                <h2 className="text-xl font-bold" style={{ color: "#1a1a1a" }}>AI 거래 신호</h2>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: "#00c851" }} />
                <span className="text-xs font-bold" style={{ color: "#00c851" }}>LIVE</span>
              </div>
            </div>
            <div className="space-y-3">
              {signals.map(sig => (
                <div key={sig.id} className="rounded-2xl p-4 border flex items-center justify-between" style={{ background: "#ffffff", borderColor: "#e8f5e9" }}>
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xs font-black"
                      style={{ background: sig.type === "BUY" ? "#00c851" : "#ff4444" }}>
                      {sig.type}
                    </div>
                    <div>
                      <div className="font-bold" style={{ color: sig.pair.startsWith("XP") ? "#f0a500" : "#1a1a1a" }}>{sig.pair}</div>
                      <div className="text-xs" style={{ color: "#9e9e9e" }}>
                        {sig.secsAgo < 60 ? `${sig.secsAgo}초 전` : `${Math.floor(sig.secsAgo / 60)}분 전`}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono font-semibold text-sm" style={{ color: "#1a1a1a" }}>${sig.price}</div>
                    <div className="text-xs font-bold mt-0.5" style={{ color: sig.confidence >= 90 ? "#00c851" : "#ff9800" }}>
                      신뢰도 {sig.confidence}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 내 정보 탭 */}
        {activeTab === "profile" && (
          <div className="px-4 py-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1 h-6 rounded-full" style={{ background: "#00c851" }} />
              <h2 className="text-xl font-bold" style={{ color: "#1a1a1a" }}>내 정보</h2>
            </div>
            <div className="rounded-2xl p-5 border mb-4" style={{ background: "#ffffff", borderColor: "#e8f5e9" }}>
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 rounded-full flex items-center justify-center text-white text-2xl font-bold"
                  style={{ background: "linear-gradient(135deg, #00c851, #00a040)" }}>X</div>
                <div>
                  <div className="font-bold text-lg" style={{ color: "#1a1a1a" }}>지갑 미연결</div>
                  <div className="text-sm" style={{ color: "#9e9e9e" }}>지갑을 연결해 주세요</div>
                </div>
              </div>
              <button className="w-full py-3 rounded-xl text-white font-bold"
                style={{ background: "linear-gradient(135deg, #00c851, #00a040)" }}>지갑 연결하기</button>
            </div>
            {[
              { label: "내 XP 잔액", desc: "XP 토큰 보유 현황" },
              { label: "내 구독", desc: "활성 봇 구독 관리" },
              { label: "수익 내역", desc: "일별 수익 확인" },
              { label: "추천 코드", desc: "친구 초대하고 보너스 받기" },
            ].map(item => (
              <div key={item.label} className="flex items-center justify-between p-4 rounded-2xl border mb-2"
                style={{ background: "#ffffff", borderColor: "#e8f5e9" }}>
                <div>
                  <div className="font-semibold" style={{ color: "#1a1a1a" }}>{item.label}</div>
                  <div className="text-xs" style={{ color: "#9e9e9e" }}>{item.desc}</div>
                </div>
                <ChevronRight className="w-4 h-4" style={{ color: "#c8e6c9" }} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── 하단 탭 ── */}
      <div className="fixed bottom-0 left-0 right-0 z-50 flex items-center border-t" style={{ background: "#ffffff", borderColor: "#e8f5e9" }}>
        {TABS.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className="flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-all relative">
              <Icon className="w-5 h-5" style={{ color: isActive ? "#00c851" : "#bdbdbd" }} />
              <span className="text-[10px] font-medium" style={{ color: isActive ? "#00c851" : "#bdbdbd" }}>{tab.label}</span>
              {isActive && <div className="absolute bottom-0 w-8 h-0.5 rounded-full" style={{ background: "#00c851" }} />}
            </button>
          );
        })}
      </div>

      {/* ── XP 거래 모달 ── */}
      {showTradeModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ background: "rgba(0,0,0,0.6)" }}
          onClick={e => { if (e.target === e.currentTarget) setShowTradeModal(false); }}>
          <div className="w-full max-w-lg rounded-t-3xl p-6 pb-8" style={{ background: "#161b22", border: "1px solid #21262d" }}>
            {/* 모달 헤더 */}
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-xl font-black text-white">XP 토큰 거래</h3>
                {xpPrice && (
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-sm font-mono text-white">${xpPrice.price.toFixed(6)}</span>
                    <span className="text-xs font-bold" style={{ color: xpPrice.change >= 0 ? "#00c851" : "#ff4444" }}>
                      {xpPrice.change >= 0 ? "▲" : "▼"}{Math.abs(xpPrice.change).toFixed(2)}%
                    </span>
                  </div>
                )}
              </div>
              <button onClick={() => setShowTradeModal(false)} className="p-2 rounded-full" style={{ background: "#21262d" }}>
                <X className="w-5 h-5 text-white" />
              </button>
            </div>

            {/* Buy / Sell 탭 */}
            <div className="flex rounded-xl overflow-hidden mb-5" style={{ background: "#21262d" }}>
              {(["buy", "sell"] as const).map(side => (
                <button key={side} onClick={() => setTradeSide(side)}
                  className="flex-1 py-2.5 text-sm font-bold transition-all"
                  style={{
                    background: tradeSide === side ? (side === "buy" ? "#00c851" : "#ff4444") : "transparent",
                    color: tradeSide === side ? "#fff" : "#8b949e"
                  }}>
                  {side === "buy" ? "매수 (Buy)" : "매도 (Sell)"}
                </button>
              ))}
            </div>

            {/* 수량 입력 */}
            <div className="rounded-xl p-4 mb-3" style={{ background: "#21262d" }}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs" style={{ color: "#8b949e" }}>XP 수량</span>
                <span className="text-xs" style={{ color: "#8b949e" }}>잔액: 0 XP</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={tradeAmount}
                  onChange={e => setTradeAmount(e.target.value)}
                  placeholder="0.00"
                  className="flex-1 bg-transparent text-xl font-bold text-white outline-none"
                  style={{ minWidth: 0 }}
                />
                <span className="text-sm font-bold px-2 py-1 rounded-lg" style={{ background: "#161b22", color: "#00c851" }}>XP</span>
              </div>
            </div>

            {/* 예상 금액 */}
            <div className="rounded-xl p-4 mb-5" style={{ background: "#21262d" }}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs" style={{ color: "#8b949e" }}>예상 {tradeSide === "buy" ? "지불" : "수령"} 금액</span>
                <span className="text-xs" style={{ color: "#8b949e" }}>USDT</span>
              </div>
              <div className="text-xl font-bold text-white">{tradeTotal}</div>
              <div className="flex items-center justify-between mt-2 text-xs" style={{ color: "#8b949e" }}>
                <span>수수료 (0.1%)</span>
                <span>{tradeAmount ? (parseFloat(tradeTotal) * 0.001).toFixed(6) : "0.000000"} USDT</span>
              </div>
            </div>

            {/* 빠른 수량 선택 */}
            <div className="flex gap-2 mb-5">
              {["25%", "50%", "75%", "100%"].map(pct => (
                <button key={pct} onClick={() => setTradeAmount((1000 * parseInt(pct) / 100).toString())}
                  className="flex-1 py-1.5 rounded-lg text-xs font-bold" style={{ background: "#21262d", color: "#8b949e" }}>
                  {pct}
                </button>
              ))}
            </div>

            {/* 거래 버튼 */}
            <button
              className="w-full py-4 rounded-2xl text-white font-black text-lg"
              style={{ background: tradeSide === "buy" ? "linear-gradient(135deg, #00c851, #00a040)" : "linear-gradient(135deg, #ff4444, #cc0000)" }}
              onClick={() => { alert(`${tradeSide === "buy" ? "매수" : "매도"} 주문이 제출되었습니다.\n수량: ${tradeAmount || 0} XP\n금액: $${tradeTotal} USDT`); setShowTradeModal(false); }}>
              {tradeSide === "buy" ? "XP 매수하기" : "XP 매도하기"}
            </button>

            <p className="text-center text-xs mt-3" style={{ color: "#8b949e" }}>
              지갑 연결 후 실제 거래가 가능합니다
            </p>
          </div>
        </div>
      )}

      {/* 애니메이션 */}
      <style>{`
        @keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: fadeIn 0.3s ease-out; }
      `}</style>
    </div>
  );
}
