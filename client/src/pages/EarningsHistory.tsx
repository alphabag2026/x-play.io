import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation } from "wouter";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";
import {
  ArrowLeft, TrendingUp, DollarSign, Gift, Zap, Calendar, Loader2, Filter, BarChart3
} from "lucide-react";

const WALLET_TOKEN_KEY = "xplaybot_wallet_token";
function getStoredToken() {
  try { return localStorage.getItem(WALLET_TOKEN_KEY) || ""; } catch { return ""; }
}

const typeConfig: Record<string, { label: string; color: string; icon: typeof DollarSign }> = {
  daily: { label: "일일 수익", color: "text-[#a78bfa]", icon: TrendingUp },
  referral: { label: "추천 보너스", color: "text-cyan-400", icon: Gift },
  bonus: { label: "특별 보너스", color: "text-yellow-400", icon: Zap },
  manual: { label: "수동 지급", color: "text-purple-400", icon: DollarSign },
};

export default function EarningsHistory() {
  const [, navigate] = useLocation();
  const token = getStoredToken();
  const [filter, setFilter] = useState<string>("all");
  const [chartDays] = useState(30);

  const { data: earnings, isLoading } = trpc.wallet.getMyEarnings.useQuery(undefined, {
    enabled: !!token, retry: false,
  });
  const { data: breakdown } = trpc.wallet.getEarningsBreakdown.useQuery(undefined, {
    enabled: !!token, retry: false,
  });
  const chartInput = useMemo(() => ({ days: chartDays }), [chartDays]);
  const { data: trend } = trpc.wallet.getEarningsTrend.useQuery(chartInput, {
    enabled: !!token, retry: false,
  });

  const filteredHistory = useMemo(() => {
    if (!earnings?.history) return [];
    if (filter === "all") return earnings.history;
    return earnings.history.filter((e: any) => e.type === filter);
  }, [earnings, filter]);

  if (!token) { navigate("/"); return null; }

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      {/* Header */}
      <header className="border-b border-gray-800/60 px-4 sm:px-6 py-3 flex items-center gap-3 backdrop-blur-sm bg-[#0a0a0f]/80 sticky top-0 z-40">
        <button onClick={() => navigate("/dashboard")} className="text-gray-400 hover:text-white transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-[#a78bfa]" />
          <h1 className="font-bold text-lg">수익 기록</h1>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Card className="bg-[#111118] border-gray-800/50">
            <CardContent className="p-4 text-center">
              <p className="text-gray-500 text-xs mb-1">총 수익</p>
              <p className="text-xl font-bold text-[#a78bfa]">{parseFloat(earnings?.total || "0").toFixed(2)}<span className="text-xs text-gray-500 ml-1">USDT</span></p>
            </CardContent>
          </Card>
          {breakdown && (
            <>
              <Card className="bg-[#111118] border-gray-800/50">
                <CardContent className="p-4 text-center">
                  <p className="text-gray-500 text-xs mb-1">일일 수익</p>
                  <p className="text-lg font-bold text-[#a78bfa]">{parseFloat(breakdown.daily || "0").toFixed(2)}</p>
                </CardContent>
              </Card>
              <Card className="bg-[#111118] border-gray-800/50">
                <CardContent className="p-4 text-center">
                  <p className="text-gray-500 text-xs mb-1">추천 보너스</p>
                  <p className="text-lg font-bold text-cyan-400">{parseFloat(breakdown.referral || "0").toFixed(2)}</p>
                </CardContent>
              </Card>
              <Card className="bg-[#111118] border-gray-800/50">
                <CardContent className="p-4 text-center">
                  <p className="text-gray-500 text-xs mb-1">특별 보너스</p>
                  <p className="text-lg font-bold text-yellow-400">{parseFloat(breakdown.bonus || "0").toFixed(2)}</p>
                </CardContent>
              </Card>
            </>
          )}
        </div>

        {/* Earnings Trend Chart */}
        {trend && trend.trend && trend.trend.length > 0 && (
          <Card className="bg-[#111118] border-gray-800/50">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-4">
                <BarChart3 className="w-4 h-4 text-[#a78bfa]" />
                <h3 className="text-white text-sm font-medium">수익 추이 (최근 {chartDays}일)</h3>
              </div>
              <div className="h-[200px]">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trend.trend}>
                    <defs>
                      <linearGradient id="earnGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#34d399" stopOpacity={0.3} />
                        <stop offset="100%" stopColor="#34d399" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e1e2e" />
                    <XAxis dataKey="date" tick={{ fill: "#666", fontSize: 10 }} tickLine={false} />
                    <YAxis tick={{ fill: "#666", fontSize: 10 }} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{ background: "#1a1a2e", border: "1px solid #333", borderRadius: "8px", fontSize: "12px" }}
                      formatter={(value: number) => [`${value.toFixed(4)} USDT`, "수익"]}
                    />
                    <Area type="monotone" dataKey="amount" stroke="#34d399" fill="url(#earnGrad)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          <Filter className="w-4 h-4 text-gray-500 shrink-0" />
          {[
            { key: "all", label: "전체" },
            { key: "daily", label: "일일 수익" },
            { key: "referral", label: "추천 보너스" },
            { key: "bonus", label: "특별 보너스" },
            { key: "manual", label: "수동 지급" },
          ].map((f) => (
            <button key={f.key} onClick={() => setFilter(f.key)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                filter === f.key
                  ? "bg-purple-600/30 text-purple-300 border border-purple-700/50"
                  : "bg-[#111118] text-gray-400 border border-gray-800/50 hover:border-gray-700"
              }`}>
              {f.label}
            </button>
          ))}
        </div>

        {/* Earnings List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-[#a78bfa]" />
          </div>
        ) : filteredHistory.length === 0 ? (
          <div className="text-center py-20">
            <TrendingUp className="w-12 h-12 text-gray-700 mx-auto mb-3" />
            <p className="text-gray-500 text-sm">수익 기록이 없습니다</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filteredHistory.map((item: any, idx: number) => {
              const cfg = typeConfig[item.type] || typeConfig.daily;
              const TypeIcon = cfg.icon;
              return (
                <div key={idx} className="bg-[#111118] border border-gray-800/50 rounded-xl p-3 flex items-center justify-between hover:border-gray-700/60 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-[#0d0d18] flex items-center justify-center">
                      <TypeIcon className={`w-4 h-4 ${cfg.color}`} />
                    </div>
                    <div>
                      <p className="text-white text-sm font-medium">{cfg.label}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        {item.orderId && <span className="text-gray-500 text-[10px] font-mono">{item.orderId}</span>}
                        <span className="text-gray-600 text-[10px]">
                          <Calendar className="w-3 h-3 inline mr-0.5" />
                          {item.distributedAt ? new Date(item.distributedAt).toLocaleDateString() : new Date(item.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-bold text-sm ${cfg.color}`}>+{parseFloat(item.amount).toFixed(4)}</p>
                    <p className="text-gray-500 text-[10px]">USDT</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
