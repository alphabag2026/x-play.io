import { useState, useEffect, useRef, useCallback } from "react";
import { TrendingUp, TrendingDown, Activity, Shield, Zap, BarChart3 } from "lucide-react";

// ─── 가격 티커 데이터 ─────────────────────────────────────────────────────────
const INITIAL_PRICES = [
  { symbol: "BTC/USDT", price: 104200, change: -1.14 },
  { symbol: "ETH/USDT", price: 2519.16, change: -1.47 },
  { symbol: "BNB/USDT", price: 653.96, change: -3.15 },
  { symbol: "SOL/USDT", price: 166.44, change: -2.84 },
  { symbol: "XRP/USDT", price: 2.38, change: +1.22 },
  { symbol: "ADA/USDT", price: 0.7812, change: +0.65 },
  { symbol: "DOGE/USDT", price: 0.2341, change: -1.88 },
  { symbol: "AVAX/USDT", price: 23.45, change: +2.11 },
];

// ─── 거래 피드 데이터 생성 ────────────────────────────────────────────────────
const TOKENS = ["WETH", "USDC", "CES", "IDL", "AIPF", "WBTC", "MATIC", "BNB", "LINK"];
const PROTOCOLS = ["uniswap", "quickswap", "pancakeswap", "sushiswap", "curve"];

function randomHash(): string {
  const chars = "0123456789abcdef";
  let h = "0x";
  for (let i = 0; i < 40; i++) h += chars[Math.floor(Math.random() * 16)];
  return h.slice(0, 10) + "..." + h.slice(-6);
}

function generateTrade() {
  const token = TOKENS[Math.floor(Math.random() * TOKENS.length)];
  const proto = PROTOCOLS[Math.floor(Math.random() * PROTOCOLS.length)];
  const amount = (Math.random() * 900 + 5).toFixed(4);
  const yield_ = (Math.random() * 3).toFixed(6);
  const rate = (Math.random() * 3).toFixed(4);
  return {
    id: Date.now() + Math.random(),
    hash: randomHash(),
    amount: `$${parseFloat(amount).toFixed(4)}`,
    yieldAmt: `+${yield_}`,
    token,
    protocol: `${proto}→${proto}`,
    rate: `+${rate}%`,
    isPositive: true,
  };
}

// ─── 멀티체인 자산 데이터 ─────────────────────────────────────────────────────
const CHAIN_DATA = [
  { name: "BSC", amount: "53,645,619.35", color: "#f0b90b", pct: 50.7 },
  { name: "ETH", amount: "45,393,788.09", color: "#627eea", pct: 42.9 },
  { name: "Polygon", amount: "421,529.04", color: "#8247e5", pct: 0.4 },
  { name: "TRX", amount: "1,850,195.69", color: "#ef0027", pct: 1.7 },
  { name: "Solana", amount: "4,532,572.77", color: "#9945ff", pct: 4.3 },
];

// ─── 수익 곡선 데이터 생성 ────────────────────────────────────────────────────
function generateYieldCurve() {
  const points: number[] = [];
  let val = 0;
  for (let i = 0; i < 30; i++) {
    val += Math.random() * 0.8 - 0.1;
    if (val < 0) val = 0;
    points.push(parseFloat(val.toFixed(2)));
  }
  return points;
}

// ─── SVG 수익 곡선 차트 ───────────────────────────────────────────────────────
function YieldCurveChart({ data }: { data: number[] }) {
  const w = 280, h = 80;
  const max = Math.max(...data, 1);
  const pts = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w;
    const y = h - (v / max) * (h - 8);
    return `${x},${y}`;
  });
  const pathD = `M ${pts.join(" L ")}`;
  const areaD = `M 0,${h} L ${pts.join(" L ")} L ${w},${h} Z`;

  return (
    <svg width="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="w-full">
      <defs>
        <linearGradient id="yieldGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#22c55e" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#22c55e" stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={areaD} fill="url(#yieldGrad)" />
      <path d={pathD} fill="none" stroke="#22c55e" strokeWidth="1.5" />
    </svg>
  );
}

// ─── 도넛 파이 차트 ───────────────────────────────────────────────────────────
function DonutChart({ data }: { data: typeof CHAIN_DATA }) {
  const size = 120, cx = 60, cy = 60, r = 44, innerR = 28;
  let cumAngle = -Math.PI / 2;
  const slices = data.map((d) => {
    const angle = (d.pct / 100) * 2 * Math.PI;
    const x1 = cx + r * Math.cos(cumAngle);
    const y1 = cy + r * Math.sin(cumAngle);
    cumAngle += angle;
    const x2 = cx + r * Math.cos(cumAngle);
    const y2 = cy + r * Math.sin(cumAngle);
    const ix1 = cx + innerR * Math.cos(cumAngle - angle);
    const iy1 = cy + innerR * Math.sin(cumAngle - angle);
    const ix2 = cx + innerR * Math.cos(cumAngle);
    const iy2 = cy + innerR * Math.sin(cumAngle);
    const large = angle > Math.PI ? 1 : 0;
    const path = `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} L ${ix2} ${iy2} A ${innerR} ${innerR} 0 ${large} 0 ${ix1} ${iy1} Z`;
    return { path, color: d.color, name: d.name };
  });

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {slices.map((s, i) => (
        <path key={i} d={s.path} fill={s.color} opacity="0.9" />
      ))}
      <circle cx={cx} cy={cy} r={innerR - 2} fill="#0a0618" />
      <text x={cx} y={cy - 4} textAnchor="middle" fill="#ffffff" fontSize="9" fontWeight="bold">MULTI</text>
      <text x={cx} y={cy + 7} textAnchor="middle" fill="#6b7280" fontSize="7">CHAIN</text>
    </svg>
  );
}

// ─── 메인 트레이딩 모니터 섹션 ────────────────────────────────────────────────
export default function TradingMonitorSection() {
  // 가격 티커
  const [prices, setPrices] = useState(INITIAL_PRICES);
  const tickerRef = useRef<HTMLDivElement>(null);

  // KPI 카운터 (실시간 증가)
  const [aum, setAum] = useState(251000);
  const [income24h, setIncome24h] = useState(0.0);
  const [alpha, setAlpha] = useState(0);

  // AI Trade Flow
  const [trades, setTrades] = useState(() => Array.from({ length: 8 }, generateTrade));
  const [filter, setFilter] = useState<"All" | "ETH" | "BSC" | "Polygon">("All");

  // Yield Curve
  const [yieldData] = useState(generateYieldCurve);
  const [cumReturn] = useState((Math.random() * 12 + 2).toFixed(2));
  const [dailyIncome] = useState((Math.random() * 0.8 + 0.1).toFixed(2));
  const [avgReturn] = useState((Math.random() * 0.5 + 0.1).toFixed(2));
  const [monthlyRate] = useState((Math.random() * 8 + 2).toFixed(2));

  // 가격 실시간 업데이트
  useEffect(() => {
    const interval = setInterval(() => {
      setPrices((prev) =>
        prev.map((p) => ({
          ...p,
          price: parseFloat((p.price * (1 + (Math.random() * 0.002 - 0.001))).toFixed(2)),
          change: parseFloat((p.change + (Math.random() * 0.1 - 0.05)).toFixed(2)),
        }))
      );
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // KPI 실시간 증가
  useEffect(() => {
    const interval = setInterval(() => {
      setAum((v) => v + Math.floor(Math.random() * 50));
      setIncome24h((v) => parseFloat((v + Math.random() * 0.001).toFixed(4)));
      setAlpha((v) => v + Math.floor(Math.random() * 3));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // 거래 피드 실시간 추가
  const addTrade = useCallback(() => {
    setTrades((prev) => [generateTrade(), ...prev.slice(0, 19)]);
  }, []);

  useEffect(() => {
    const interval = setInterval(addTrade, Math.random() * 3000 + 2000);
    return () => clearInterval(interval);
  }, [addTrade]);

  const filteredTrades = filter === "All" ? trades : trades.filter((_, i) => i % 3 === 0);

  return (
    <section className="relative py-0 overflow-hidden" style={{ background: "#080612" }}>
      {/* ── 가격 티커 바 ── */}
      <div className="border-y border-[#1a1230] overflow-hidden" style={{ background: "#0a0618" }}>
        <div className="flex items-center gap-0 py-2 animate-marquee whitespace-nowrap" style={{ animation: "marquee 30s linear infinite" }}>
          {[...prices, ...prices].map((p, i) => (
            <span key={i} className="inline-flex items-center gap-2 px-5 text-sm border-r border-[#1a1230]">
              <span className="font-semibold text-white">{p.symbol}</span>
              <span className={p.change >= 0 ? "text-green-400" : "text-red-400"}>
                {p.change >= 0 ? "+" : ""}{p.change.toFixed(2)}%
              </span>
              <span className="text-[#6b7280]">|</span>
              <span className="text-[#d1d5db] font-mono">
                {p.price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </span>
          ))}
        </div>
      </div>

      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl py-8 space-y-6">

        {/* ── KPI Dashboard ── */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1.5 h-4 rounded-full bg-green-400" />
            <h2 className="text-sm font-bold text-white uppercase tracking-widest">KPI Dashboard</h2>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {/* AUM */}
            <div className="rounded-2xl p-4 border" style={{ background: "linear-gradient(135deg, #0f0a20, #0a0618)", borderColor: "#1e1640" }}>
              <div className="flex items-center gap-2 mb-2">
                <BarChart3 className="w-4 h-4 text-[#a78bfa]" />
                <span className="text-xs text-[#6b7280] uppercase tracking-wider">AUM</span>
              </div>
              <div className="text-2xl font-bold text-white">
                $<span className="tabular-nums">{aum >= 1000000 ? (aum / 1000000).toFixed(1) + "M" : (aum / 1000).toFixed(1) + "K"}</span>
              </div>
              <div className="text-xs text-green-400 mt-1">+0.01% This month</div>
            </div>

            {/* 24H Income */}
            <div className="rounded-2xl p-4 border" style={{ background: "linear-gradient(135deg, #0f0a20, #0a0618)", borderColor: "#1e1640" }}>
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-4 h-4 text-green-400" />
                <span className="text-xs text-[#6b7280] uppercase tracking-wider">24H INCOME</span>
              </div>
              <div className="text-2xl font-bold text-green-400">
                +<span className="tabular-nums">{income24h.toFixed(4)}</span>%
              </div>
              <div className="text-xs text-[#6b7280] mt-1">+{(income24h * 0.9).toFixed(4)}% vs yesterday</div>
            </div>

            {/* ALPHA */}
            <div className="rounded-2xl p-4 border" style={{ background: "linear-gradient(135deg, #0f0a20, #0a0618)", borderColor: "#1e1640" }}>
              <div className="flex items-center gap-2 mb-2">
                <Zap className="w-4 h-4 text-[#f59e0b]" />
                <span className="text-xs text-[#6b7280] uppercase tracking-wider">ALPHA</span>
              </div>
              <div className="text-2xl font-bold text-white">
                U<span className="tabular-nums">{alpha}</span>
              </div>
              <div className="text-xs text-[#6b7280] mt-1">AI excess return</div>
            </div>

            {/* Risk Level */}
            <div className="rounded-2xl p-4 border" style={{ background: "linear-gradient(135deg, #0f0a20, #0a0618)", borderColor: "#1e1640" }}>
              <div className="flex items-center gap-2 mb-2">
                <Shield className="w-4 h-4 text-[#34d399]" />
                <span className="text-xs text-[#6b7280] uppercase tracking-wider">RISK LEVEL</span>
              </div>
              <div className="text-2xl font-bold text-[#34d399]">LOW RISK</div>
              <div className="flex items-center gap-1 mt-1">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-1.5 flex-1 rounded-full" style={{ background: i <= 1 ? "#34d399" : "#1e1640" }} />
                ))}
              </div>
            </div>
          </div>

          {/* Ongoing Banner */}
          <div className="mt-3 rounded-xl px-4 py-3 flex items-center gap-3 border" style={{ background: "#0f0a20", borderColor: "#2a1f4e" }}>
            <span className="px-2 py-0.5 rounded text-xs font-bold text-white" style={{ background: "#7c5cbf" }}>ONGOING</span>
            <div>
              <span className="text-sm font-semibold text-white">XPlay Bot Presale</span>
              <span className="text-sm text-[#9080c0] ml-2">Subscribe 100 USDT and get 1000 USDT wealth account.</span>
            </div>
          </div>
        </div>

        {/* ── AI Trade Flow ── */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#a78bfa]" />
              <h2 className="text-sm font-bold text-white uppercase tracking-widest">AI Trade Flow</h2>
              <div className="flex items-center gap-1 ml-2">
                <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                <span className="text-xs text-green-400 font-medium">LIVE</span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {(["All", "ETH", "BSC", "Polygon"] as const).map((f) => (
                <button key={f} onClick={() => setFilter(f)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-all ${filter === f ? "text-white" : "text-[#6b7280] hover:text-white"}`}
                  style={{ background: filter === f ? "#2a1f4e" : "transparent" }}>
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* 거래 피드 - 스크롤 컨테이너 */}
          <div className="rounded-2xl border overflow-hidden" style={{ background: "#0a0618", borderColor: "#1e1640" }}>
            {/* 헤더 */}
            <div className="grid grid-cols-3 gap-2 px-4 py-2 border-b text-xs font-medium text-[#4b5563] uppercase tracking-wider" style={{ borderColor: "#1e1640" }}>
              <span>Hash</span>
              <span className="text-right">Amount</span>
              <span className="text-right">Yield / Rate</span>
            </div>

            {/* 거래 목록 */}
            <div className="max-h-[320px] overflow-y-auto divide-y divide-[#1e1640]">
              {filteredTrades.map((trade) => (
                <div key={trade.id} className="grid grid-cols-3 gap-2 px-4 py-2.5 hover:bg-[#0f0a20] transition-colors text-xs">
                  <div>
                    <div className="font-mono text-[#9ca3af]">{trade.hash}</div>
                    <div className="text-[#4b5563] mt-0.5">{trade.token} · {trade.protocol}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-white font-medium">{trade.amount}</div>
                    <div className="text-green-400 mt-0.5">{trade.yieldAmt}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-[#9ca3af]">{trade.token}</div>
                    <div className="text-green-400 font-medium mt-0.5">{trade.rate}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Dashboard (Liquidity Pool + Multi-chain + Yield Curve) ── */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-1.5 h-4 rounded-full bg-[#a78bfa]" />
            <h2 className="text-sm font-bold text-white uppercase tracking-widest">Dashboard</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Liquidity Pool */}
            <div className="rounded-2xl p-5 border" style={{ background: "#0f0a20", borderColor: "#1e1640" }}>
              <div className="text-xs text-[#6b7280] uppercase tracking-wider mb-4 font-medium">LIQUIDITY POOL</div>
              <div className="space-y-3">
                <div>
                  <div className="text-xs text-[#4b5563] mb-1">Platform Total Assets</div>
                  <div className="text-xl font-bold text-white tabular-nums">{(250978 + alpha * 10).toLocaleString()}</div>
                </div>
                <div>
                  <div className="text-xs text-[#4b5563] mb-1">Total Liquidity</div>
                  <div className="text-lg font-bold text-[#a78bfa] tabular-nums">105,843,704.94</div>
                </div>
                <div>
                  <div className="text-xs text-[#4b5563] mb-1">Active Users</div>
                  <div className="text-lg font-bold text-green-400 tabular-nums">{(1091 + Math.floor(alpha / 10)).toLocaleString()}</div>
                </div>
              </div>
            </div>

            {/* Multi-chain Asset Pie */}
            <div className="rounded-2xl p-5 border" style={{ background: "#0f0a20", borderColor: "#1e1640" }}>
              <div className="text-xs text-[#6b7280] uppercase tracking-wider mb-4 font-medium">MULTI-CHAIN ASSET PIE</div>
              <div className="flex items-center gap-4">
                <DonutChart data={CHAIN_DATA} />
                <div className="flex-1 space-y-1.5">
                  {CHAIN_DATA.map((c) => (
                    <div key={c.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: c.color }} />
                        <span className="text-[#9ca3af]">{c.name}</span>
                      </div>
                      <span className="text-white font-medium tabular-nums text-[10px]">{c.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Yield Curve */}
            <div className="rounded-2xl p-5 border" style={{ background: "#0f0a20", borderColor: "#1e1640" }}>
              <div className="text-xs text-[#6b7280] uppercase tracking-wider mb-3 font-medium">YIELD CURVE</div>
              <div className="grid grid-cols-2 gap-2 mb-3">
                {[
                  { label: "Cumulative Return", value: `${cumReturn}%`, color: "text-green-400" },
                  { label: "Daily Income", value: `${dailyIncome}%`, color: "text-[#a78bfa]" },
                  { label: "Average Return", value: `${avgReturn}%`, color: "text-[#7dd3fc]" },
                  { label: "Monthly Rate", value: `${monthlyRate}%`, color: "text-[#f59e0b]" },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg p-2" style={{ background: "#0a0618" }}>
                    <div className="text-[9px] text-[#4b5563] mb-0.5">{item.label}</div>
                    <div className={`text-sm font-bold ${item.color}`}>{item.value}</div>
                  </div>
                ))}
              </div>
              <YieldCurveChart data={yieldData} />
            </div>
          </div>
        </div>
      </div>

      {/* 마퀴 애니메이션 스타일 */}
      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-marquee {
          animation: marquee 40s linear infinite;
          width: max-content;
        }
        .animate-marquee:hover {
          animation-play-state: paused;
        }
      `}</style>
    </section>
  );
}
