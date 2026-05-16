import { useState, useEffect, useCallback, useRef } from "react";
import { Home, MessageSquare, ClipboardList, Radio, User, Menu, Wallet, ChevronRight } from "lucide-react";

// ─── 가격 데이터 ──────────────────────────────────────────────────────────────
const INITIAL_PRICES = [
  { symbol: "BTC/USDT", price: 104200.51, change: -1.23 },
  { symbol: "ETH/USDT", price: 2519.16, change: -1.47 },
  { symbol: "BNB/USDT", price: 653.96, change: -3.15 },
  { symbol: "SOL/USDT", price: 166.44, change: -2.84 },
  { symbol: "XRP/USDT", price: 2.38, change: +1.22 },
  { symbol: "ADA/USDT", price: 0.7812, change: +0.65 },
  { symbol: "DOGE/USDT", price: 0.2341, change: -1.88 },
  { symbol: "AVAX/USDT", price: 23.45, change: +2.11 },
];

// ─── 거래 데이터 생성 ─────────────────────────────────────────────────────────
const TOKENS = ["WETH", "USDC", "CES", "IDL", "AIPF", "WBTC", "MATIC", "BNB", "LINK", "UNI"];
const PROTOCOLS = ["uniswap", "quickswap", "pancakeswap", "sushiswap", "curve"];

function randomHash(): string {
  const chars = "0123456789abcdef";
  let h = "0x";
  for (let i = 0; i < 64; i++) h += chars[Math.floor(Math.random() * 16)];
  return h.slice(0, 6) + "..." + h.slice(-6);
}

interface TradeItem {
  id: number;
  hash: string;
  amount: number;
  yieldAmt: number;
  yieldRate: number;
  token: string;
  fromProto: string;
  toProto: string;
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

// ─── 하단 탭 정의 ─────────────────────────────────────────────────────────────
const TABS = [
  { id: "home", label: "홈", icon: Home },
  { id: "chat", label: "채팅", icon: MessageSquare },
  { id: "orders", label: "주문", icon: ClipboardList },
  { id: "signals", label: "거래 신호", icon: Radio },
  { id: "profile", label: "내 정보", icon: User },
];

// ─── 거래 신호 데이터 ─────────────────────────────────────────────────────────
const SIGNAL_PAIRS = ["BTC/USDT", "ETH/USDT", "BNB/USDT", "SOL/USDT", "XRP/USDT"];
const SIGNAL_TYPES = ["BUY", "SELL"] as const;

function generateSignal(id: number) {
  const pair = SIGNAL_PAIRS[Math.floor(Math.random() * SIGNAL_PAIRS.length)];
  const type = SIGNAL_TYPES[Math.floor(Math.random() * 2)];
  const confidence = Math.floor(Math.random() * 20 + 80);
  const price = pair.startsWith("BTC") ? 104200 + Math.random() * 200 - 100
    : pair.startsWith("ETH") ? 2519 + Math.random() * 20 - 10
    : pair.startsWith("BNB") ? 654 + Math.random() * 5 - 2.5
    : pair.startsWith("SOL") ? 166 + Math.random() * 3 - 1.5
    : 2.38 + Math.random() * 0.05 - 0.025;
  const secsAgo = Math.floor(Math.random() * 120);
  return { id, pair, type, confidence, price: price.toFixed(2), secsAgo };
}

// ─── 메인 컴포넌트 ────────────────────────────────────────────────────────────
export default function TradingMonitorSection() {
  const [activeTab, setActiveTab] = useState("home");
  const [prices, setPrices] = useState(INITIAL_PRICES);
  const [trades, setTrades] = useState<TradeItem[]>(() =>
    Array.from({ length: 12 }, (_, i) => generateTrade(i))
  );
  const [signals, setSignals] = useState(() =>
    Array.from({ length: 8 }, (_, i) => generateSignal(i))
  );
  const [filter, setFilter] = useState("전체");
  const tradeIdRef = useRef(100);
  const signalIdRef = useRef(200);

  // 가격 실시간 업데이트
  useEffect(() => {
    const interval = setInterval(() => {
      setPrices((prev) =>
        prev.map((p) => ({
          ...p,
          price: parseFloat((p.price * (1 + (Math.random() * 0.002 - 0.001))).toFixed(2)),
          change: parseFloat((p.change + (Math.random() * 0.06 - 0.03)).toFixed(2)),
        }))
      );
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // 거래 실시간 추가
  const addTrade = useCallback(() => {
    tradeIdRef.current++;
    setTrades((prev) => [generateTrade(tradeIdRef.current), ...prev.slice(0, 29)]);
  }, []);

  useEffect(() => {
    const interval = setInterval(addTrade, Math.random() * 3000 + 2000);
    return () => clearInterval(interval);
  }, [addTrade]);

  // 신호 실시간 업데이트
  useEffect(() => {
    const interval = setInterval(() => {
      signalIdRef.current++;
      setSignals((prev) => [generateSignal(signalIdRef.current), ...prev.slice(0, 14)]);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const filteredTrades = filter === "전체" ? trades : trades.filter((t) => t.token === filter);

  return (
    <div
      className="relative w-full"
      style={{ background: "#f5faf5", minHeight: "100vh", fontFamily: "'Inter', sans-serif" }}
    >
      {/* ── 상단 헤더 ── */}
      <div
        className="sticky top-0 z-40 flex items-center justify-between px-4 py-3 border-b"
        style={{ background: "#ffffff", borderColor: "#e8f5e9" }}
      >
        <div className="flex items-center gap-2">
          <img
            src="https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/xplay-logo_cd3b128c.png"
            alt="XPlay"
            className="w-7 h-7 object-contain"
          />
          <span className="font-bold text-lg" style={{ color: "#1a1a1a" }}>XPlay-AI</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-bold text-white"
            style={{ background: "linear-gradient(135deg, #00c851, #00a040)" }}
          >
            <Wallet className="w-4 h-4" />
            지갑 연결
          </button>
          <button className="p-2 rounded-full" style={{ color: "#1a1a1a" }}>
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* ── 공지 배너 ── */}
      <div
        className="overflow-hidden py-2.5"
        style={{ background: "linear-gradient(135deg, #1a3a1a, #2d5a2d)" }}
      >
        <div className="flex items-center gap-0" style={{ animation: "marquee 25s linear infinite", width: "max-content" }}>
          {[0, 1].map((rep) => (
            <div key={rep} className="flex items-center gap-4 px-4">
              <span
                className="px-2.5 py-0.5 rounded text-xs font-black text-white flex-shrink-0"
                style={{ background: "#00c851" }}
              >
                LIVE
              </span>
              {prices.map((p, i) => (
                <span key={i} className="flex items-center gap-2 text-sm flex-shrink-0">
                  <span className="font-semibold text-white">{p.symbol}</span>
                  <span className={p.change >= 0 ? "text-[#00c851]" : "text-[#ff4444]"}>
                    {p.change >= 0 ? "+" : ""}{p.change.toFixed(2)}%
                  </span>
                  <span className="text-[#a0c8a0] font-mono">
                    {p.price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
            {/* AI 거래 흐름 헤더 */}
            <div className="flex items-center justify-between px-4 py-4">
              <div className="flex items-center gap-2">
                <div className="w-1 h-6 rounded-full" style={{ background: "#00c851" }} />
                <h2 className="text-xl font-bold" style={{ color: "#1a1a1a" }}>AI 거래 흐름</h2>
                <div className="flex items-center gap-1 ml-1">
                  <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "#00c851" }} />
                  <span className="text-xs font-bold" style={{ color: "#00c851" }}>LIVE</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {["전체", "WETH", "IDL", "AIPF"].map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className="px-3 py-1 rounded-full text-xs font-medium transition-all"
                    style={{
                      background: filter === f ? "#00c851" : "transparent",
                      color: filter === f ? "#ffffff" : "#00c851",
                      border: `1px solid ${filter === f ? "#00c851" : "#c8e6c9"}`,
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* 거래 카드 목록 */}
            <div className="px-4 space-y-0 divide-y divide-[#e8f5e9]">
              {filteredTrades.map((trade) => (
                <div
                  key={trade.id}
                  className="flex items-stretch py-3 gap-3 animate-fade-in"
                >
                  {/* 왼쪽 초록 세로선 */}
                  <div className="w-0.5 rounded-full flex-shrink-0" style={{ background: "#00c851" }} />

                  {/* 콘텐츠 */}
                  <div className="flex-1 grid grid-cols-3 gap-2 text-sm">
                    {/* 해시 */}
                    <div>
                      <div className="text-xs mb-1" style={{ color: "#9e9e9e" }}>해시</div>
                      <div className="font-mono font-medium" style={{ color: "#1a1a1a" }}>{trade.hash}</div>
                      <div className="text-xs mt-1" style={{ color: "#00c851" }}>{trade.token}</div>
                    </div>

                    {/* 금액 */}
                    <div>
                      <div className="text-xs mb-1" style={{ color: "#9e9e9e" }}>금액</div>
                      <div className="font-semibold" style={{ color: "#1a1a1a" }}>
                        ${trade.amount.toFixed(4)}
                      </div>
                      <div className="text-xs mt-1" style={{ color: "#757575" }}>
                        {trade.fromProto}→{trade.toProto}
                      </div>
                    </div>

                    {/* 수익 / 수익률 */}
                    <div className="text-right">
                      <div className="text-xs mb-1" style={{ color: "#9e9e9e" }}>수익 / 수익률</div>
                      <div className="font-semibold" style={{ color: "#1a1a1a" }}>
                        +{trade.yieldAmt.toFixed(6)}
                      </div>
                      <div className="text-xs font-bold mt-1" style={{ color: "#00c851" }}>
                        +{trade.yieldRate.toFixed(4)}%
                      </div>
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
            <p className="text-sm mb-6" style={{ color: "#757575" }}>
              XPlay 트레이더들과 실시간으로 소통하세요.
            </p>
            <button
              className="px-6 py-3 rounded-full text-white font-bold"
              style={{ background: "#00c851" }}
            >
              텔레그램으로 참여하기
            </button>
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
              <button
                className="px-6 py-2.5 rounded-full text-white text-sm font-bold"
                style={{ background: "#00c851" }}
              >
                봇 구독 시작하기
              </button>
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
              {signals.map((sig) => (
                <div
                  key={sig.id}
                  className="rounded-2xl p-4 border flex items-center justify-between"
                  style={{ background: "#ffffff", borderColor: "#e8f5e9" }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xs font-black"
                      style={{ background: sig.type === "BUY" ? "#00c851" : "#ff4444" }}
                    >
                      {sig.type}
                    </div>
                    <div>
                      <div className="font-bold" style={{ color: "#1a1a1a" }}>{sig.pair}</div>
                      <div className="text-xs" style={{ color: "#9e9e9e" }}>
                        {sig.secsAgo < 60 ? `${sig.secsAgo}초 전` : `${Math.floor(sig.secsAgo / 60)}분 전`}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono font-semibold text-sm" style={{ color: "#1a1a1a" }}>
                      ${sig.price}
                    </div>
                    <div
                      className="text-xs font-bold mt-0.5"
                      style={{ color: sig.confidence >= 90 ? "#00c851" : "#ff9800" }}
                    >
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
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center text-white text-2xl font-bold"
                  style={{ background: "linear-gradient(135deg, #00c851, #00a040)" }}
                >
                  X
                </div>
                <div>
                  <div className="font-bold text-lg" style={{ color: "#1a1a1a" }}>지갑 미연결</div>
                  <div className="text-sm" style={{ color: "#9e9e9e" }}>지갑을 연결해 주세요</div>
                </div>
              </div>
              <button
                className="w-full py-3 rounded-xl text-white font-bold"
                style={{ background: "linear-gradient(135deg, #00c851, #00a040)" }}
              >
                지갑 연결하기
              </button>
            </div>
            {[
              { label: "내 구독", desc: "활성 봇 구독 관리" },
              { label: "수익 내역", desc: "일별 수익 확인" },
              { label: "추천 코드", desc: "친구 초대하고 보너스 받기" },
              { label: "보안 설정", desc: "2FA 및 보안 관리" },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between p-4 rounded-2xl border mb-2"
                style={{ background: "#ffffff", borderColor: "#e8f5e9" }}
              >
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

      {/* ── 하단 탭 네비게이션 ── */}
      <div
        className="fixed bottom-0 left-0 right-0 z-50 flex items-center border-t"
        style={{ background: "#ffffff", borderColor: "#e8f5e9" }}
      >
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-all"
            >
              <Icon
                className="w-5 h-5"
                style={{ color: isActive ? "#00c851" : "#bdbdbd" }}
              />
              <span
                className="text-[10px] font-medium"
                style={{ color: isActive ? "#00c851" : "#bdbdbd" }}
              >
                {tab.label}
              </span>
              {isActive && (
                <div
                  className="absolute bottom-0 w-8 h-0.5 rounded-full"
                  style={{ background: "#00c851" }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* 마퀴 + 페이드인 애니메이션 */}
      <style>{`
        @keyframes marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in {
          animation: fadeIn 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}
