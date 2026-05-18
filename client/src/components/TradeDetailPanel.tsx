import { useState, useRef, useEffect } from "react";
import {
  X, TrendingUp, TrendingDown, MessageCircle, Send, ChevronRight,
  Target, ShieldAlert, ArrowUpRight, ArrowDownRight, Cpu, Zap,
  BarChart2, Clock, Activity
} from "lucide-react";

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
  const pairBase = pair.split("/")[0];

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

// ─── AI 응답 생성 ────────────────────────────────────────────────────────────
function generateAiReply(question: string, pair: string, type: "BUY" | "SELL"): string {
  const q = question.toLowerCase();
  if (q.includes("리스크") || q.includes("위험")) {
    return `${pair} 거래 리스크 분석:\n\n• **변동성 리스크**: 현재 시장 변동성이 ${Math.random() > 0.5 ? "높은" : "보통"} 수준입니다.\n• **청산 리스크**: 손절가 이탈 시 즉시 청산 권장합니다.\n• **시장 리스크**: 전체 시장 하락 시 연동 가능성이 있습니다.\n\n항상 전체 자산의 2% 이내로 리스크를 관리하세요.`;
  }
  if (q.includes("목표") || q.includes("tp") || q.includes("익절")) {
    return `익절 전략 제안:\n\n1. **1차 목표**: 진입가 대비 0.3% 수익 시 50% 물량 청산\n2. **2차 목표**: 진입가 대비 0.5% 수익 시 나머지 청산\n\n시장 모멘텀이 강할 경우 트레일링 스탑을 활용하면 더 높은 수익을 노릴 수 있습니다.`;
  }
  if (q.includes("진입") || q.includes("언제") || q.includes("타이밍")) {
    return `최적 진입 타이밍:\n\n• **현재 추천**: 제시된 진입 구간 내에서 분할 진입\n• **확인 지표**: 1분봉 캔들 패턴 확인 후 진입\n• **볼륨 확인**: 거래량이 평균 대비 120% 이상일 때 진입 강도 높음\n\n급격한 가격 변동 시 진입을 미루고 안정화 후 재진입을 권장합니다.`;
  }
  if (q.includes("손절") || q.includes("sl") || q.includes("스탑")) {
    return `손절 전략:\n\n• **기본 손절**: 제시된 손절가 엄수\n• **이동 손절**: 수익 0.2% 달성 시 손절을 진입가로 이동\n• **시간 손절**: 15분 내 방향성 없을 경우 포지션 청산 고려\n\n감정적 판단보다 시스템적 손절이 장기적으로 유리합니다.`;
  }
  const replies = [
    `${pair} ${type === "BUY" ? "매수" : "매도"} 신호 분석 결과, 현재 시장 구조는 ${type === "BUY" ? "상승" : "하락"} 방향으로의 움직임이 예상됩니다. 추가적인 확인 지표로는 RSI, MACD, 볼린저 밴드를 참고하시기 바랍니다.`,
    `현재 ${pair}의 온체인 데이터를 분석한 결과, 대형 지갑의 ${type === "BUY" ? "매수" : "매도"} 압력이 감지되고 있습니다. 신호의 신뢰도를 높이는 요소입니다.`,
    `시장 전반적인 분위기는 ${Math.random() > 0.5 ? "강세" : "약세"}로 기울어져 있으며, ${pair}는 이와 ${Math.random() > 0.5 ? "동조화" : "역행"} 움직임을 보이고 있습니다. 포지션 크기를 적절히 조절하세요.`,
  ];
  return replies[Math.floor(Math.random() * replies.length)];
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
}

interface TradeDetailPanelProps {
  trade: TradeDetailData | null;
  onClose: () => void;
}

interface ChatMessage {
  role: "ai" | "user";
  text: string;
}

// ─── 메인 컴포넌트 ────────────────────────────────────────────────────────────
export default function TradeDetailPanel({ trade, onClose }: TradeDetailPanelProps) {
  const [chatInput, setChatInput] = useState("");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [activeSection, setActiveSection] = useState<"signal" | "chat">("signal");
  const chatEndRef = useRef<HTMLDivElement>(null);

  // trade가 바뀔 때 AI 초기 메시지 설정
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
  const pairBase = trade.pair.split("/")[0];
  const category = "CRYPTO";
  const entryType = "ENTER";
  const riskLevel = trade.confidence >= 90 ? "LOW" : trade.confidence >= 85 ? "MEDIUM" : "HIGH";
  const riskColor = riskLevel === "LOW" ? C.green : riskLevel === "MEDIUM" ? C.gold : C.red;

  function sendMessage() {
    const text = chatInput.trim();
    if (!text) return;
    setChatMessages(prev => [...prev, { role: "user", text }]);
    setChatInput("");
    setIsTyping(true);
    setTimeout(() => {
      setIsTyping(false);
      setChatMessages(prev => [...prev, {
        role: "ai",
        text: generateAiReply(text, trade?.pair ?? "", trade?.type ?? "BUY"),
      }]);
    }, 1200 + Math.random() * 800);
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
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center transition-colors"
            style={{ background: C.panel2, color: C.subtext }}
          >
            <X className="w-4 h-4" />
          </button>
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
                {/* 진입 */}
                <div className="px-4 py-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: C.subtext }} />
                    <span className="text-sm font-medium" style={{ color: C.subtext }}>진입</span>
                  </div>
                  <span className="font-mono font-bold text-sm" style={{ color: C.text }}>
                    {levels.entryLow} — {levels.entryHigh}
                  </span>
                </div>
                {/* 익절 */}
                <div className="px-4 py-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" style={{ color: C.green }} />
                    <span className="text-sm font-medium" style={{ color: C.subtext }}>익절</span>
                  </div>
                  <span className="font-mono font-bold text-base" style={{ color: C.green }}>
                    {levels.tp}
                  </span>
                </div>
                {/* 손절 */}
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
            {/* 메시지 목록 */}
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
