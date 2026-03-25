import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, ChevronLeft, ChevronRight, ArrowLeftRight } from "lucide-react";
import { useI18n } from "@/i18n";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  active: "bg-green-500/20 text-green-400 border-green-500/30",
  completed: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  cancelled: "bg-red-500/20 text-red-400 border-red-500/30",
  redeemed: "bg-purple-500/20 text-purple-400 border-purple-500/30",
};

export default function AdminExchangeOrders() {
  const { t } = useI18n();
  const [page, setPage] = useState(1);
  const [uidInput, setUidInput] = useState("");
  const [uid, setUid] = useState("");
  const [status, setStatus] = useState<string>("");
  const { data, isLoading } = trpc.exchangeOrders.list.useQuery({ page, pageSize: 15, userUid: uid || undefined, status: (status as any) || undefined });
  const totalPages = Math.ceil((data?.total ?? 0) / 15);
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <ArrowLeftRight className="w-5 h-5 text-[oklch(0.65_0.22_25)]" />
        <div>
          <h1 className="text-xl font-display font-bold text-white">{t.orders.exchangeTitle}</h1>
          <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">{t.common.total}: {data?.total ?? 0}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[oklch(0.45_0.02_260)]" />
          <Input value={uidInput} onChange={e => setUidInput(e.target.value)} onKeyDown={e => e.key === "Enter" && (setUid(uidInput), setPage(1))} placeholder={t.orders.searchPlaceholder} className="pl-9 bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white text-sm w-48" />
        </div>
        <Select value={status} onValueChange={v => { setStatus(v === "all" ? "" : v); setPage(1); }}>
          <SelectTrigger className="w-36 bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white text-sm">
            <SelectValue placeholder={t.common.all + " " + t.common.status} />
          </SelectTrigger>
          <SelectContent className="bg-[oklch(0.14_0.025_260)] border-[oklch(0.25_0.04_260)]">
            {["all", "pending", "active", "completed", "cancelled", "redeemed"].map(s => (
              <SelectItem key={s} value={s} className="text-white hover:bg-[oklch(0.18_0.03_260)]">{s === "all" ? t.common.all : s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button size="sm" onClick={() => { setUid(uidInput); setPage(1); }} className="bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] text-white border-0">{t.common.search}</Button>
      </div>
      <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[oklch(0.22_0.035_260)]">
                {[t.orders.orderId, t.orders.userId, t.common.amount, t.common.network, t.common.status, "Daily ROI", "Total Earned", t.common.date].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-[oklch(0.5_0.02_260)] uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-[oklch(0.18_0.03_260)]">
                  {Array.from({ length: 8 }).map((_, j) => <td key={j} className="px-4 py-3"><div className="h-4 bg-[oklch(0.18_0.03_260)] rounded animate-pulse w-16" /></td>)}
                </tr>
              )) : data?.data.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-12 text-[oklch(0.45_0.02_260)]">{t.orders.noOrders}</td></tr>
              ) : data?.data.map(order => (
                <tr key={order.id} className="border-b border-[oklch(0.18_0.03_260)] hover:bg-[oklch(0.14_0.025_260)] transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-[oklch(0.65_0.22_25)]">{order.orderId.slice(0, 12)}...</td>
                  <td className="px-4 py-3 font-mono text-xs text-[oklch(0.7_0.02_260)]">{order.userUid}</td>
                  <td className="px-4 py-3 text-white text-xs font-medium">${parseFloat(order.amount).toLocaleString()}</td>
                  <td className="px-4 py-3 text-[oklch(0.6_0.02_260)] text-xs">{order.currency}</td>
                  <td className="px-4 py-3"><Badge className={`${statusColors[order.status] || ""} text-xs`}>{order.status}</Badge></td>
                  <td className="px-4 py-3 text-green-400 text-xs">{order.dailyRoi ? `${order.dailyRoi}%` : "—"}</td>
                  <td className="px-4 py-3 text-[oklch(0.7_0.02_260)] text-xs">${parseFloat(order.totalEarned || "0").toFixed(2)}</td>
                  <td className="px-4 py-3 text-[oklch(0.5_0.02_260)] text-xs">{new Date(order.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-[oklch(0.22_0.035_260)]">
            <span className="text-xs text-[oklch(0.5_0.02_260)]">{t.common.page} {page} {t.common.of} {totalPages}</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="h-7 px-2 border-[oklch(0.25_0.04_260)] text-[oklch(0.6_0.02_260)]"><ChevronLeft className="w-3 h-3" /></Button>
              <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="h-7 px-2 border-[oklch(0.25_0.04_260)] text-[oklch(0.6_0.02_260)]"><ChevronRight className="w-3 h-3" /></Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
