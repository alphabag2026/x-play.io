import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Search, Pause, Play, ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/i18n";

export default function AdminUsers() {
  const { t } = useI18n();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const utils = trpc.useUtils();
  const { data, isLoading } = trpc.botUsers.list.useQuery({ page, pageSize: 15, receiveAddress: search || undefined });
  const pauseMutation = trpc.botUsers.pauseReward.useMutation({
    onSuccess: () => { toast.success(t.common.success); utils.botUsers.list.invalidate(); },
    onError: (e) => toast.error(e.message),
  });
  const pauseAllMutation = trpc.botUsers.pauseAllRewards.useMutation({
    onSuccess: () => { toast.success(t.common.success); utils.botUsers.list.invalidate(); },
    onError: (e) => toast.error(e.message),
  });
  const totalPages = Math.ceil((data?.total ?? 0) / 15);

  const headers = [
    "UID",
    t.users.walletAddress,
    t.users.referrer,
    t.common.level,
    t.common.pending,
    t.common.status,
    t.common.type,
    t.common.actions,
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-display font-bold text-white">{t.users.title}</h1>
          <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">{t.users.totalUsers}: {data?.total ?? 0}</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="border-orange-500/30 text-orange-400 hover:bg-orange-500/10 text-xs" onClick={() => pauseAllMutation.mutate({ paused: true })}>
            <Pause className="w-3 h-3 mr-1" /> {t.dashboard.pauseAllRewards}
          </Button>
          <Button size="sm" variant="outline" className="border-green-500/30 text-green-400 hover:bg-green-500/10 text-xs" onClick={() => pauseAllMutation.mutate({ paused: false })}>
            <Play className="w-3 h-3 mr-1" /> Resume All
          </Button>
        </div>
      </div>
      <div className="flex gap-2">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[oklch(0.45_0.02_260)]" />
          <Input
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && (setSearch(searchInput), setPage(1))}
            placeholder={t.users.searchPlaceholder}
            className="pl-9 bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white text-sm"
          />
        </div>
        <Button size="sm" onClick={() => { setSearch(searchInput); setPage(1); }} className="bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] text-white border-0">{t.common.search}</Button>
      </div>
      <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[oklch(0.22_0.035_260)]">
                {headers.map(h => (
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
                <tr><td colSpan={8} className="text-center py-12 text-[oklch(0.45_0.02_260)]">{t.users.noUsers}</td></tr>
              ) : data?.data.map(user => (
                <tr key={user.id} className="border-b border-[oklch(0.18_0.03_260)] hover:bg-[oklch(0.14_0.025_260)] transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-[oklch(0.65_0.22_25)]">{user.uid}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[oklch(0.7_0.02_260)]">{user.walletAddress.slice(0,8)}...{user.walletAddress.slice(-4)}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[oklch(0.6_0.02_260)]">{user.referrerUid || "—"}</td>
                  <td className="px-4 py-3"><Badge className="bg-[oklch(0.55_0.22_25/0.15)] text-[oklch(0.75_0.22_25)] border-[oklch(0.55_0.22_25/0.3)] text-xs">Lv.{user.level}</Badge></td>
                  <td className="px-4 py-3 text-white text-xs">{parseFloat(user.pendingAmount).toFixed(2)}</td>
                  <td className="px-4 py-3"><Badge className={user.isPausedReward ? "bg-red-500/20 text-red-400 border-red-500/30 text-xs" : "bg-green-500/20 text-green-400 border-green-500/30 text-xs"}>{user.isPausedReward ? t.common.inactive : t.common.active}</Badge></td>
                  <td className="px-4 py-3"><Badge className={user.userType === "internal" ? "bg-purple-500/20 text-purple-400 border-purple-500/30 text-xs" : "bg-[oklch(0.22_0.035_260)] text-[oklch(0.6_0.02_260)] text-xs"}>{user.userType}</Badge></td>
                  <td className="px-4 py-3">
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-[oklch(0.6_0.02_260)] hover:text-white" onClick={() => pauseMutation.mutate({ uid: user.uid, paused: !user.isPausedReward })}>
                      {user.isPausedReward ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                    </Button>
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
