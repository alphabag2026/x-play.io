import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, ChevronLeft, ChevronRight, ArrowLeftRight, TrendingUp, TrendingDown, DollarSign, Activity } from "lucide-react";

const sideColors: Record<string, string> = {
  buy: "bg-green-500/20 text-green-400 border-green-500/30",
  sell: "bg-red-500/20 text-red-400 border-red-500/30",
};

const statusColors: Record<string, string> = {
  pending: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  filled: "bg-green-500/20 text-green-400 border-green-500/30",
  cancelled: "bg-gray-500/20 text-gray-400 border-gray-500/30",
};

export default function AdminOtcOrders() {
  const [page, setPage] = useState(1);
  const [walletInput, setWalletInput] = useState("");
  const [wallet, setWallet] = useState("");
  const [side, setSide] = useState<string>("");
  const [status, setStatus] = useState<string>("");

  const { data, isLoading } = (trpc as any).admin.getOtcOrders.useQuery({
    page,
    pageSize: 15,
    walletAddress: wallet || undefined,
    side: (side as any) || undefined,
    status: (status as any) || undefined,
  });

  const totalPages = Math.ceil((data?.total ?? 0) / 15);

  return (
    <div className="space-y-5">
      {/* 헤더 */}
      <div className="flex items-center gap-3">
        <ArrowLeftRight className="w-5 h-5 text-[oklch(0.65_0.22_25)]" />
        <div>
          <h1 className="text-xl font-display font-bold text-white">OTC 주문 관리</h1>
          <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">전체: {data?.total ?? 0}건</p>
        </div>
      </div>

      {/* 통계 카드 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "미체결 주문", value: data?.stats?.pending ?? 0, icon: <Activity className="w-4 h-4" />, color: "text-yellow-400" },
          { label: "체결 완료", value: data?.stats?.filled ?? 0, icon: <TrendingUp className="w-4 h-4" />, color: "text-green-400" },
          { label: "총 매수 거래량", value: `$${parseFloat(data?.stats?.totalBuyUsdt ?? "0").toLocaleString()}`, icon: <TrendingUp className="w-4 h-4" />, color: "text-blue-400" },
          { label: "총 매도 수수료", value: `$${parseFloat(data?.stats?.totalSellFee ?? "0").toFixed(2)}`, icon: <DollarSign className="w-4 h-4" />, color: "text-purple-400" },
        ].map((stat) => (
          <div key={stat.label} className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-4">
            <div className={`flex items-center gap-2 mb-1 ${stat.color}`}>
              {stat.icon}
              <span className="text-xs text-[oklch(0.5_0.02_260)]">{stat.label}</span>
            </div>
            <div className="text-lg font-bold text-white">{stat.value}</div>
          </div>
        ))}
      </div>

      {/* 필터 */}
      <div className="flex flex-wrap gap-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[oklch(0.45_0.02_260)]" />
          <Input
            value={walletInput}
            onChange={e => setWalletInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && (setWallet(walletInput), setPage(1))}
            placeholder="지갑 주소 검색..."
            className="pl-9 bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white text-sm w-52"
          />
        </div>
        <Select value={side} onValueChange={v => { setSide(v === "all" ? "" : v); setPage(1); }}>
          <SelectTrigger className="w-28 bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white text-sm">
            <SelectValue placeholder="매수/매도" />
          </SelectTrigger>
          <SelectContent className="bg-[oklch(0.14_0.025_260)] border-[oklch(0.25_0.04_260)]">
            {["all", "buy", "sell"].map(s => (
              <SelectItem key={s} value={s} className="text-white hover:bg-[oklch(0.18_0.03_260)]">
                {s === "all" ? "전체" : s === "buy" ? "매수" : "매도"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={v => { setStatus(v === "all" ? "" : v); setPage(1); }}>
          <SelectTrigger className="w-28 bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white text-sm">
            <SelectValue placeholder="상태" />
          </SelectTrigger>
          <SelectContent className="bg-[oklch(0.14_0.025_260)] border-[oklch(0.25_0.04_260)]">
            {["all", "pending", "filled", "cancelled"].map(s => (
              <SelectItem key={s} value={s} className="text-white hover:bg-[oklch(0.18_0.03_260)]">
                {s === "all" ? "전체" : s === "pending" ? "미체결" : s === "filled" ? "체결완료" : "취소됨"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button size="sm" onClick={() => { setWallet(walletInput); setPage(1); }} className="bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] text-white border-0">
          검색
        </Button>
      </div>

      {/* 테이블 */}
      <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[oklch(0.22_0.035_260)]">
                {["주문 ID", "지갑 주소", "구분", "XP 수량", "주문가", "총 USDT", "수수료", "상태", "체결일", "등록일"].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-[oklch(0.5_0.02_260)] uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={10} className="px-4 py-8 text-center text-[oklch(0.5_0.02_260)]">로딩 중...</td></tr>
              ) : (data?.orders ?? []).length === 0 ? (
                <tr><td colSpan={10} className="px-4 py-8 text-center text-[oklch(0.5_0.02_260)]">데이터 없음</td></tr>
              ) : (
                (data?.orders ?? []).map((o: any) => (
                  <tr key={o.id} className="border-b border-[oklch(0.18_0.03_260)] hover:bg-[oklch(0.14_0.025_260/0.5)] transition-colors">
                    <td className="px-4 py-3 text-[oklch(0.6_0.02_260)] font-mono text-xs">{o.orderId}</td>
                    <td className="px-4 py-3 text-white font-mono text-xs">{o.userWallet.slice(0, 8)}...{o.userWallet.slice(-6)}</td>
                    <td className="px-4 py-3">
                      <Badge className={`text-xs ${sideColors[o.side] ?? ""}`}>
                        {o.side === "buy" ? "매수" : "매도"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-white font-mono">{parseFloat(o.xpAmount).toLocaleString()} XP</td>
                    <td className="px-4 py-3 text-white font-mono">${parseFloat(o.pricePerXp).toFixed(4)}</td>
                    <td className="px-4 py-3 text-green-400 font-mono">${parseFloat(o.totalUsdt).toFixed(2)}</td>
                    <td className="px-4 py-3 text-red-400 font-mono">${parseFloat(o.feeAmount).toFixed(4)}</td>
                    <td className="px-4 py-3">
                      <Badge className={`text-xs ${statusColors[o.status] ?? ""}`}>
                        {o.status === "pending" ? "미체결" : o.status === "filled" ? "체결완료" : "취소됨"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-[oklch(0.5_0.02_260)] text-xs">
                      {o.filledAt ? new Date(o.filledAt).toLocaleDateString("ko-KR") : "-"}
                    </td>
                    <td className="px-4 py-3 text-[oklch(0.5_0.02_260)] text-xs">
                      {new Date(o.createdAt).toLocaleDateString("ko-KR")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 페이지네이션 */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-xs text-[oklch(0.5_0.02_260)]">{page} / {totalPages} 페이지</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white">
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button size="sm" variant="outline" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white">
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
