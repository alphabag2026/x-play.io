import { useState } from "react";
import { useAccount } from "wagmi";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import {
  Star, ArrowUpRight, ArrowDownRight, Trash2, Filter,
  TrendingUp, TrendingDown, Clock, ChevronLeft, Search
} from "lucide-react";
import { useLocation } from "wouter";
import TradeDetailPanel, { type TradeDetailData } from "@/components/TradeDetailPanel";

const C = {
  bg:        "#0a0b14",
  panel:     "#111320",
  panel2:    "#161926",
  border:    "#252a3d",
  muted:     "#4a5068",
  text:      "#e8eaf6",
  subtext:   "#8b90a8",
  primary:   "#e84040",
  accent:    "#7c4dff",
  gold:      "#ffc107",
  green:     "#4caf50",
  red:       "#f44336",
};

export default function SignalHistory() {
  const [, navigate] = useLocation();
  const { address, isConnected } = useAccount();
  const [filter, setFilter] = useState<"all" | "BUY" | "SELL">("all");
  const [search, setSearch] = useState("");
  const [selectedTrade, setSelectedTrade] = useState<TradeDetailData | null>(null);

  const { data: favorites = [], isLoading, refetch } = trpc.signalFavorites.list.useQuery(
    { walletAddress: address ?? "" },
    { enabled: !!address }
  );

  const utils = trpc.useUtils();
  const removeFav = trpc.signalFavorites.remove.useMutation({
    onSuccess: () => {
      toast.success("즐겨찾기에서 제거되었습니다");
      utils.signalFavorites.list.invalidate();
    },
  });

  const filtered = favorites.filter(f => {
    if (filter !== "all" && f.type !== filter) return false;
    if (search && !f.pair.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  function openDetail(fav: typeof favorites[0]) {
    setSelectedTrade({
      id: fav.id,
      pair: fav.pair,
      type: fav.type as "BUY" | "SELL",
      price: fav.price,
      confidence: fav.confidence,
      secsAgo: Math.floor((Date.now() - new Date(fav.createdAt).getTime()) / 1000),
    });
  }

  function formatDate(d: Date | string) {
    return new Date(d).toLocaleString("ko-KR", {
      month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"
    });
  }

  return (
    <div className="min-h-screen" style={{ background: C.bg, color: C.text }}>
      {/* 헤더 */}
      <div
        className="sticky top-0 z-10 px-4 py-3 flex items-center gap-3"
        style={{ background: C.panel, borderBottom: `1px solid ${C.border}` }}
      >
        <button
          onClick={() => navigate("/")}
          className="w-8 h-8 rounded-full flex items-center justify-center"
          style={{ background: C.panel2, color: C.subtext }}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <Star className="w-4 h-4" style={{ color: C.gold }} fill={C.gold} />
            <span className="font-bold text-base" style={{ color: C.text }}>신호 즐겨찾기</span>
          </div>
          <p className="text-xs mt-0.5" style={{ color: C.subtext }}>
            저장된 AI 거래 신호 목록
          </p>
        </div>
        <span
          className="text-xs px-2 py-1 rounded-full font-bold"
          style={{ background: `${C.gold}22`, color: C.gold, border: `1px solid ${C.gold}44` }}
        >
          {favorites.length}개
        </span>
      </div>

      {/* 검색 + 필터 */}
      <div className="px-4 py-3 space-y-2">
        {/* 검색 */}
        <div
          className="flex items-center gap-2 px-3 py-2 rounded-xl"
          style={{ background: C.panel2, border: `1px solid ${C.border}` }}
        >
          <Search className="w-4 h-4 flex-shrink-0" style={{ color: C.muted }} />
          <input
            type="text"
            placeholder="페어 검색 (BTC, ETH...)"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 bg-transparent text-sm outline-none"
            style={{ color: C.text }}
          />
        </div>
        {/* 필터 버튼 */}
        <div className="flex gap-2">
          {(["all", "BUY", "SELL"] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className="flex-1 py-2 rounded-xl text-xs font-bold transition-all"
              style={{
                background: filter === f
                  ? f === "BUY" ? `${C.primary}22` : f === "SELL" ? `${C.red}22` : `${C.accent}22`
                  : C.panel2,
                color: filter === f
                  ? f === "BUY" ? C.primary : f === "SELL" ? C.red : C.accent
                  : C.subtext,
                border: `1px solid ${filter === f
                  ? f === "BUY" ? `${C.primary}55` : f === "SELL" ? `${C.red}55` : `${C.accent}55`
                  : C.border}`,
              }}
            >
              {f === "all" ? "전체" : f === "BUY" ? "매수 ↑" : "매도 ↓"}
            </button>
          ))}
        </div>
      </div>

      {/* 목록 */}
      <div className="px-4 pb-8 space-y-3">
        {!isConnected ? (
          <div className="text-center py-16">
            <Star className="w-12 h-12 mx-auto mb-3" style={{ color: C.muted }} />
            <p className="font-semibold" style={{ color: C.subtext }}>지갑을 연결해 주세요</p>
            <p className="text-sm mt-1" style={{ color: C.muted }}>즐겨찾기는 지갑 주소로 저장됩니다</p>
          </div>
        ) : isLoading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => (
              <div key={i} className="h-20 rounded-2xl animate-pulse" style={{ background: C.panel2 }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <Star className="w-12 h-12 mx-auto mb-3" style={{ color: C.muted }} />
            <p className="font-semibold" style={{ color: C.subtext }}>
              {search || filter !== "all" ? "검색 결과가 없습니다" : "즐겨찾기가 없습니다"}
            </p>
            <p className="text-sm mt-1" style={{ color: C.muted }}>
              신호 상세 패널에서 ★ 버튼을 눌러 저장하세요
            </p>
          </div>
        ) : (
          filtered.map(fav => {
            const isBuy = fav.type === "BUY";
            return (
              <div
                key={fav.id}
                className="rounded-2xl p-4 cursor-pointer transition-all active:scale-[0.98]"
                style={{
                  background: C.panel,
                  border: `1px solid ${C.border}`,
                }}
                onClick={() => openDetail(fav)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    {/* 방향 아이콘 */}
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{
                        background: isBuy ? `${C.primary}22` : `${C.red}22`,
                        border: `1px solid ${isBuy ? `${C.primary}44` : `${C.red}44`}`,
                      }}
                    >
                      {isBuy
                        ? <ArrowUpRight className="w-5 h-5" style={{ color: C.primary }} />
                        : <ArrowDownRight className="w-5 h-5" style={{ color: C.red }} />
                      }
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-black text-base" style={{ color: C.text }}>{fav.pair}</span>
                        <span
                          className="text-xs font-bold px-2 py-0.5 rounded-full"
                          style={{
                            background: isBuy ? `${C.primary}22` : `${C.red}22`,
                            color: isBuy ? C.primary : C.red,
                          }}
                        >
                          {isBuy ? "매수" : "매도"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs" style={{ color: C.subtext }}>${fav.price}</span>
                        <span style={{ color: C.border }}>•</span>
                        <span className="text-xs font-semibold" style={{ color: C.gold }}>
                          신뢰도 {fav.confidence}%
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        if (!address) return;
                        removeFav.mutate({ walletAddress: address, pair: fav.pair, type: fav.type as "BUY" | "SELL" });
                      }}
                      className="w-7 h-7 rounded-full flex items-center justify-center transition-all active:scale-90"
                      style={{ background: `${C.red}22`, color: C.red }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <div className="flex items-center gap-1" style={{ color: C.muted }}>
                      <Clock className="w-3 h-3" />
                      <span className="text-xs">{formatDate(fav.createdAt)}</span>
                    </div>
                  </div>
                </div>
                {/* 신뢰도 바 */}
                <div className="mt-3">
                  <div className="h-1.5 rounded-full overflow-hidden" style={{ background: C.border }}>
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${fav.confidence}%`,
                        background: fav.confidence >= 90
                          ? `linear-gradient(90deg, ${C.green}, ${C.gold})`
                          : fav.confidence >= 85
                          ? `linear-gradient(90deg, ${C.gold}, ${C.primary})`
                          : `linear-gradient(90deg, ${C.primary}, ${C.red})`,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 상세 패널 */}
      <TradeDetailPanel trade={selectedTrade} onClose={() => setSelectedTrade(null)} />
    </div>
  );
}
