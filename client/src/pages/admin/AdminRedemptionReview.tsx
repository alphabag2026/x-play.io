import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { RefreshCw, CheckCircle, XCircle, ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/i18n";
import { useAdminDemo } from "@/hooks/useAdminDemo";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  approved: "bg-green-500/20 text-green-400 border-green-500/30",
  rejected: "bg-red-500/20 text-red-400 border-red-500/30",
};

export default function AdminRedemptionReview() {
  const { t } = useI18n();
  const { isDemo, demoGuard } = useAdminDemo();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string>("");
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.redemption.list.useQuery({ page, pageSize: 15, status: (status as any) || undefined });
  const reviewMutation = trpc.redemption.review.useMutation({
    onSuccess: () => { toast.success(t.common.success); utils.redemption.list.invalidate(); },
    onError: (e) => toast.error(e.message),
  });
  const totalPages = Math.ceil((data?.total ?? 0) / 15);
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <RefreshCw className="w-5 h-5 text-[oklch(0.65_0.22_25)]" />
          <div>
            <h1 className="text-xl font-display font-bold text-white">{t.redemption.title}</h1>
            <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">{t.common.total}: {data?.total ?? 0}</p>
          </div>
        </div>
        <Select value={status} onValueChange={v => { setStatus(v === "all" ? "" : v); setPage(1); }}>
          <SelectTrigger className="w-36 bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white text-sm">
            <SelectValue placeholder={t.common.all + " " + t.common.status} />
          </SelectTrigger>
          <SelectContent className="bg-[oklch(0.14_0.025_260)] border-[oklch(0.25_0.04_260)]">
            {["all", "pending", "approved", "rejected"].map(s => (
              <SelectItem key={s} value={s} className="text-white hover:bg-[oklch(0.18_0.03_260)]">
                {s === "all" ? t.common.all : s === "pending" ? t.common.pending : s === "approved" ? t.common.approved : t.common.rejected}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[oklch(0.22_0.035_260)]">
                {["#", t.orders.orderId, t.orders.userId, t.common.amount, t.common.status, t.redemption.reviewedAt, t.common.actions].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-[oklch(0.5_0.02_260)] uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-[oklch(0.18_0.03_260)]">
                  {Array.from({ length: 7 }).map((_, j) => <td key={j} className="px-4 py-3"><div className="h-4 bg-[oklch(0.18_0.03_260)] rounded animate-pulse w-16" /></td>)}
                </tr>
              )) : data?.data.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-[oklch(0.45_0.02_260)]">{t.redemption.noRedemptions}</td></tr>
              ) : data?.data.map(req => (
                <tr key={req.id} className="border-b border-[oklch(0.18_0.03_260)] hover:bg-[oklch(0.14_0.025_260)] transition-colors">
                  <td className="px-4 py-3 text-[oklch(0.5_0.02_260)] text-xs">#{req.id}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[oklch(0.65_0.22_25)]">{req.orderId.slice(0, 12)}...</td>
                  <td className="px-4 py-3 font-mono text-xs text-[oklch(0.7_0.02_260)]">{req.userUid}</td>
                  <td className="px-4 py-3 text-white text-xs font-medium">${parseFloat(req.requestAmount).toLocaleString()}</td>
                  <td className="px-4 py-3"><Badge className={`${statusColors[req.status] || ""} text-xs`}>{req.status}</Badge></td>
                  <td className="px-4 py-3 text-[oklch(0.5_0.02_260)] text-xs">{new Date(req.requestedAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    {req.status === "pending" && (
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-green-400 hover:bg-green-500/10" disabled={isDemo} onClick={() => { if (demoGuard()) return; reviewMutation.mutate({ id: req.id, status: "approved" }); }}>
                          <CheckCircle className="w-3.5 h-3.5" />
                        </Button>
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-red-400 hover:bg-red-500/10" disabled={isDemo} onClick={() => { if (demoGuard()) return; reviewMutation.mutate({ id: req.id, status: "rejected" }); }}>
                          <XCircle className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    )}
                  </td>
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
