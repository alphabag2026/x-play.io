import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation } from "wouter";
import { ArrowLeft, History, Bot, Clock, DollarSign, CheckCircle, XCircle, Loader2, ExternalLink, Filter } from "lucide-react";

const WALLET_TOKEN_KEY = "xplaybot_wallet_token";

function getStoredToken() {
  try { return localStorage.getItem(WALLET_TOKEN_KEY) || ""; } catch { return ""; }
}

const statusConfig: Record<string, { label: string; color: string; icon: typeof CheckCircle }> = {
  active: { label: "활성", color: "text-purple-400 bg-purple-900/30 border-purple-800/40", icon: CheckCircle },
  pending: { label: "대기", color: "text-yellow-400 bg-yellow-900/30 border-yellow-800/40", icon: Clock },
  completed: { label: "완료", color: "text-blue-400 bg-blue-900/30 border-blue-800/40", icon: CheckCircle },
  cancelled: { label: "취소", color: "text-red-400 bg-red-900/30 border-red-800/40", icon: XCircle },
  redeemed: { label: "환급", color: "text-purple-400 bg-purple-900/30 border-purple-800/40", icon: DollarSign },
};

export default function OrderHistory() {
  const [, navigate] = useLocation();
  const token = getStoredToken();
  const [filter, setFilter] = useState<string>("all");

  const { data: subscriptions, isLoading } = trpc.wallet.getMySubscriptions.useQuery(undefined, {
    enabled: !!token,
    retry: false,
  });

  const filtered = useMemo(() => {
    if (!subscriptions) return [];
    if (filter === "all") return subscriptions;
    return subscriptions.filter((s: any) => s.status === filter);
  }, [subscriptions, filter]);

  if (!token) {
    navigate("/");
    return null;
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      {/* Header */}
      <header className="border-b border-gray-800/60 px-4 sm:px-6 py-3 flex items-center gap-3 backdrop-blur-sm bg-[#0a0a0f]/80 sticky top-0 z-40">
        <button onClick={() => navigate("/dashboard")} className="text-gray-400 hover:text-white transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-orange-400" />
          <h1 className="font-bold text-lg">주문 기록</h1>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-4">
        {/* Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          <Filter className="w-4 h-4 text-gray-500 shrink-0" />
          {[
            { key: "all", label: "전체" },
            { key: "active", label: "활성" },
            { key: "pending", label: "대기" },
            { key: "completed", label: "완료" },
            { key: "redeemed", label: "환급" },
          ].map((f) => (
            <button key={f.key} onClick={() => setFilter(f.key)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                filter === f.key
                  ? "bg-orange-600/30 text-orange-300 border border-orange-700/50"
                  : "bg-[#111118] text-gray-400 border border-gray-800/50 hover:border-gray-700"
              }`}>
              {f.label}
            </button>
          ))}
        </div>

        {/* Summary */}
        <div className="grid grid-cols-3 gap-3">
          <Card className="bg-[#111118] border-gray-800/50">
            <CardContent className="p-4 text-center">
              <p className="text-gray-500 text-xs mb-1">총 주문</p>
              <p className="text-xl font-bold text-white">{subscriptions?.length ?? 0}</p>
            </CardContent>
          </Card>
          <Card className="bg-[#111118] border-gray-800/50">
            <CardContent className="p-4 text-center">
              <p className="text-gray-500 text-xs mb-1">활성 주문</p>
              <p className="text-xl font-bold text-purple-400">{subscriptions?.filter((s: any) => s.status === "active").length ?? 0}</p>
            </CardContent>
          </Card>
          <Card className="bg-[#111118] border-gray-800/50">
            <CardContent className="p-4 text-center">
              <p className="text-gray-500 text-xs mb-1">총 투자금</p>
              <p className="text-xl font-bold text-cyan-400">
                {subscriptions?.reduce((a: number, s: any) => a + parseFloat(s.amount || "0"), 0).toFixed(0) ?? "0"}
                <span className="text-xs text-gray-500 ml-1">USDT</span>
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Order List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-orange-400" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20">
            <History className="w-12 h-12 text-gray-700 mx-auto mb-3" />
            <p className="text-gray-500 text-sm">주문 기록이 없습니다</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((order: any) => {
              const cfg = statusConfig[order.status] || statusConfig.pending;
              const StatusIcon = cfg.icon;
              return (
                <Card key={order.orderId} className="bg-[#111118] border-gray-800/50 hover:border-gray-700/60 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <Bot className="w-4 h-4 text-purple-400" />
                        <span className="text-white font-medium text-sm">{order.productName || "Bot"}</span>
                      </div>
                      <Badge className={`text-[10px] border ${cfg.color}`}>
                        <StatusIcon className="w-3 h-3 mr-1" />
                        {cfg.label}
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="text-gray-500">주문번호</span>
                        <p className="text-gray-300 font-mono text-[11px] mt-0.5">{order.orderId}</p>
                      </div>
                      <div>
                        <span className="text-gray-500">투자금</span>
                        <p className="text-white font-medium mt-0.5">{parseFloat(order.amount).toFixed(2)} USDT</p>
                      </div>
                      <div>
                        <span className="text-gray-500">일일 ROI</span>
                        <p className="text-[#a78bfa] mt-0.5">{order.dailyRoi ? `${order.dailyRoi}%` : "-"}</p>
                      </div>
                      <div>
                        <span className="text-gray-500">총 수익</span>
                        <p className="text-cyan-400 mt-0.5">{parseFloat(order.totalEarned || "0").toFixed(4)} USDT</p>
                      </div>
                      <div>
                        <span className="text-gray-500">시작일</span>
                        <p className="text-gray-300 mt-0.5">{order.startedAt ? new Date(order.startedAt).toLocaleDateString() : "-"}</p>
                      </div>
                      <div>
                        <span className="text-gray-500">만료일</span>
                        <p className="text-gray-300 mt-0.5">{order.expiresAt ? new Date(order.expiresAt).toLocaleDateString() : "-"}</p>
                      </div>
                    </div>
                    {order.txHash && (
                      <div className="mt-3 pt-2 border-t border-gray-800/40 flex items-center gap-2">
                        <span className="text-gray-500 text-xs">Tx:</span>
                        <a href={`https://bscscan.com/tx/${order.txHash}`} target="_blank" rel="noopener noreferrer"
                          className="text-yellow-400 text-xs font-mono hover:underline flex items-center gap-1">
                          {order.txHash.slice(0, 10)}...{order.txHash.slice(-6)}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
