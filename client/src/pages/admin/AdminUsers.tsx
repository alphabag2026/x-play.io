import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Search, Pause, Play, ChevronLeft, ChevronRight, Eye, Tag, RotateCcw, TrendingUp, ShoppingCart, DollarSign } from "lucide-react";
import { useI18n } from "@/i18n";
import { useAdminDemo } from "@/hooks/useAdminDemo";

// ─── User Detail Modal ────────────────────────────────────────────────────────
function UserDetailModal({ uid, onClose }: { uid: string; onClose: () => void }) {
  const { data, isLoading } = trpc.botUsers.getDetail.useQuery({ uid });
  const utils = trpc.useUtils();

  const setLevelMutation = trpc.botUsers.setLevel.useMutation({
    onSuccess: () => { toast.success("등급 변경 완료"); utils.botUsers.getDetail.invalidate({ uid }); utils.botUsers.list.invalidate(); },
    onError: (e) => toast.error(e.message),
  });
  const setTagMutation = trpc.botUsers.setTag.useMutation({
    onSuccess: () => { toast.success("태그 변경 완료"); utils.botUsers.getDetail.invalidate({ uid }); utils.botUsers.list.invalidate(); },
    onError: (e) => toast.error(e.message),
  });
  const setReturnedMutation = trpc.botUsers.setIsReturned.useMutation({
    onSuccess: () => { toast.success("원금회수 상태 변경 완료"); utils.botUsers.getDetail.invalidate({ uid }); utils.botUsers.list.invalidate(); },
    onError: (e) => toast.error(e.message),
  });
  const setThresholdMutation = trpc.botUsers.setThreshold.useMutation({
    onSuccess: () => { toast.success("임계값 변경 완료"); utils.botUsers.getDetail.invalidate({ uid }); utils.botUsers.list.invalidate(); },
    onError: (e) => toast.error(e.message),
  });

  const [tagInput, setTagInput] = useState("");
  const [thresholdInput, setThresholdInput] = useState("");

  if (isLoading) {
    return (
      <Dialog open onOpenChange={onClose}>
        <DialogContent className="bg-[oklch(0.12_0.022_260)] border-[oklch(0.22_0.035_260)] text-white max-w-2xl">
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-2 border-[oklch(0.55_0.22_25)] border-t-transparent rounded-full animate-spin" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (!data) {
    return (
      <Dialog open onOpenChange={onClose}>
        <DialogContent className="bg-[oklch(0.12_0.022_260)] border-[oklch(0.22_0.035_260)] text-white max-w-2xl">
          <div className="text-center py-12 text-[oklch(0.5_0.02_260)]">사용자를 찾을 수 없습니다.</div>
        </DialogContent>
      </Dialog>
    );
  }

  const { user, orders, rewards, totalInvested, totalEarned } = data;

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="bg-[oklch(0.12_0.022_260)] border-[oklch(0.22_0.035_260)] text-white max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-white font-display">사용자 상세 — <span className="text-[oklch(0.65_0.22_25)] font-mono">{uid}</span></DialogTitle>
        </DialogHeader>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-3 mt-2">
          <div className="bg-[oklch(0.16_0.028_260)] rounded-xl p-4 border border-[oklch(0.22_0.035_260)]">
            <div className="flex items-center gap-2 mb-2">
              <ShoppingCart className="w-4 h-4 text-blue-400" />
              <span className="text-xs text-[oklch(0.5_0.02_260)]">총 투자금</span>
            </div>
            <div className="text-lg font-bold text-white">${parseFloat(totalInvested).toLocaleString()}</div>
          </div>
          <div className="bg-[oklch(0.16_0.028_260)] rounded-xl p-4 border border-[oklch(0.22_0.035_260)]">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-green-400" />
              <span className="text-xs text-[oklch(0.5_0.02_260)]">총 수익</span>
            </div>
            <div className="text-lg font-bold text-green-400">${parseFloat(totalEarned).toLocaleString()}</div>
          </div>
          <div className="bg-[oklch(0.16_0.028_260)] rounded-xl p-4 border border-[oklch(0.22_0.035_260)]">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="w-4 h-4 text-yellow-400" />
              <span className="text-xs text-[oklch(0.5_0.02_260)]">미지급 수익</span>
            </div>
            <div className="text-lg font-bold text-yellow-400">${parseFloat(user.pendingAmount).toLocaleString()}</div>
          </div>
        </div>

        {/* User Info */}
        <div className="bg-[oklch(0.16_0.028_260)] rounded-xl p-4 border border-[oklch(0.22_0.035_260)]">
          <h3 className="text-sm font-semibold text-white mb-3">기본 정보</h3>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div><span className="text-[oklch(0.5_0.02_260)]">지갑 주소:</span><br /><span className="font-mono text-[oklch(0.7_0.02_260)]">{user.walletAddress}</span></div>
            <div><span className="text-[oklch(0.5_0.02_260)]">수익 주소:</span><br /><span className="font-mono text-[oklch(0.7_0.02_260)]">{user.receiveAddress || "—"}</span></div>
            <div><span className="text-[oklch(0.5_0.02_260)]">추천인 UID:</span><br /><span className="font-mono text-[oklch(0.7_0.02_260)]">{user.referrerUid || "—"}</span></div>
            <div><span className="text-[oklch(0.5_0.02_260)]">국가:</span><br /><span className="text-white">{(user as any).country || "—"}</span></div>
            <div><span className="text-[oklch(0.5_0.02_260)]">가입일:</span><br /><span className="text-white">{new Date(user.createdAt).toLocaleDateString()}</span></div>
            <div><span className="text-[oklch(0.5_0.02_260)]">사용자 유형:</span><br /><Badge className={user.userType === "internal" ? "bg-purple-500/20 text-purple-400 border-purple-500/30 text-xs" : "bg-[oklch(0.22_0.035_260)] text-[oklch(0.6_0.02_260)] text-xs"}>{user.userType}</Badge></div>
          </div>
        </div>

        {/* Controls */}
        <div className="grid grid-cols-3 gap-3">
          {/* Level Control */}
          <div className="bg-[oklch(0.16_0.028_260)] rounded-xl p-4 border border-[oklch(0.22_0.035_260)]">
            <h3 className="text-xs font-semibold text-[oklch(0.5_0.02_260)] mb-2 uppercase tracking-wider">등급 변경</h3>
            <div className="flex items-center gap-2">
              <Badge className="bg-[oklch(0.55_0.22_25/0.15)] text-[oklch(0.75_0.22_25)] border-[oklch(0.55_0.22_25/0.3)] text-sm px-3 py-1">Lv.{user.level}</Badge>
              <Select onValueChange={(v) => setLevelMutation.mutate({ uid, level: parseInt(v) })}>
                <SelectTrigger className="h-8 text-xs bg-[oklch(0.18_0.03_260)] border-[oklch(0.25_0.04_260)] text-white flex-1">
                  <SelectValue placeholder="변경" />
                </SelectTrigger>
                <SelectContent className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)]">
                  {[0,1,2,3,4,5,6,7,8].map(l => (
                    <SelectItem key={l} value={l.toString()} className="text-white text-xs hover:bg-[oklch(0.22_0.035_260)]">Lv.{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Tag Control */}
          <div className="bg-[oklch(0.16_0.028_260)] rounded-xl p-4 border border-[oklch(0.22_0.035_260)]">
            <h3 className="text-xs font-semibold text-[oklch(0.5_0.02_260)] mb-2 uppercase tracking-wider">태그</h3>
            <div className="flex gap-1">
              <Input
                value={tagInput || user.tag || ""}
                onChange={e => setTagInput(e.target.value)}
                placeholder="태그 입력"
                className="h-8 text-xs bg-[oklch(0.18_0.03_260)] border-[oklch(0.25_0.04_260)] text-white"
              />
              <Button size="sm" className="h-8 px-2 bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] border-0"
                onClick={() => setTagMutation.mutate({ uid, tag: tagInput || user.tag || "" })}>
                <Tag className="w-3 h-3" />
              </Button>
            </div>
          </div>

          {/* Threshold Control */}
          <div className="bg-[oklch(0.16_0.028_260)] rounded-xl p-4 border border-[oklch(0.22_0.035_260)]">
            <h3 className="text-xs font-semibold text-[oklch(0.5_0.02_260)] mb-2 uppercase tracking-wider">발급 임계값</h3>
            <div className="flex gap-1">
              <Input
                value={thresholdInput || user.threshold || "5"}
                onChange={e => setThresholdInput(e.target.value)}
                placeholder="임계값 (USDT)"
                type="number"
                step="0.01"
                min="0"
                className="h-8 text-xs bg-[oklch(0.18_0.03_260)] border-[oklch(0.25_0.04_260)] text-white"
              />
              <Button size="sm" className="h-8 px-2 bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] border-0"
                onClick={() => setThresholdMutation.mutate({ uid, threshold: thresholdInput || user.threshold || "5" })}>
                <DollarSign className="w-3 h-3" />
              </Button>
            </div>
            <p className="text-[10px] text-[oklch(0.45_0.02_260)] mt-1">현재: {user.threshold || "5"} USDT 이상 시 발급</p>
          </div>
        </div>

        {/* Second Row Controls */}
        <div className="grid grid-cols-2 gap-3">
          {/* Principal Return */}
          <div className="bg-[oklch(0.16_0.028_260)] rounded-xl p-4 border border-[oklch(0.22_0.035_260)]">
            <h3 className="text-xs font-semibold text-[oklch(0.5_0.02_260)] mb-2 uppercase tracking-wider">원금회수</h3>
            <div className="flex items-center gap-2">
              <Badge className={user.isReturned ? "bg-green-500/20 text-green-400 border-green-500/30 text-xs" : "bg-[oklch(0.22_0.035_260)] text-[oklch(0.6_0.02_260)] text-xs"}>
                {user.isReturned ? "회수됨" : "미회수"}
              </Badge>
              <Button size="sm" variant="outline"
                className={`h-8 px-2 text-xs ${user.isReturned ? "border-red-500/30 text-red-400 hover:bg-red-500/10" : "border-green-500/30 text-green-400 hover:bg-green-500/10"}`}
                onClick={() => setReturnedMutation.mutate({ uid, isReturned: !user.isReturned })}>
                <RotateCcw className="w-3 h-3 mr-1" />
                {user.isReturned ? "취소" : "회수 처리"}
              </Button>
            </div>
          </div>

          {/* Pause Reward */}
          <div className="bg-[oklch(0.16_0.028_260)] rounded-xl p-4 border border-[oklch(0.22_0.035_260)]">
            <h3 className="text-xs font-semibold text-[oklch(0.5_0.02_260)] mb-2 uppercase tracking-wider">발급 일시중지</h3>
            <div className="flex items-center gap-2">
              <Badge className={user.isPausedReward ? "bg-red-500/20 text-red-400 border-red-500/30 text-xs" : "bg-green-500/20 text-green-400 border-green-500/30 text-xs"}>
                {user.isPausedReward ? "중지됨" : "활성"}
              </Badge>
              <Button size="sm" variant="outline"
                className={`h-8 px-2 text-xs ${user.isPausedReward ? "border-green-500/30 text-green-400 hover:bg-green-500/10" : "border-red-500/30 text-red-400 hover:bg-red-500/10"}`}
                onClick={() => toast.info("발급 일시중지 토글 기능 준비 중")}>
                {user.isPausedReward ? <Play className="w-3 h-3 mr-1" /> : <Pause className="w-3 h-3 mr-1" />}
                {user.isPausedReward ? "재개" : "중지"}
              </Button>
            </div>
          </div>
        </div>

        {/* Recent Orders */}
        <div className="bg-[oklch(0.16_0.028_260)] rounded-xl p-4 border border-[oklch(0.22_0.035_260)]">
          <h3 className="text-sm font-semibold text-white mb-3">최근 주문 ({orders.length}건)</h3>
          {orders.length === 0 ? (
            <p className="text-xs text-[oklch(0.45_0.02_260)] text-center py-4">주문 내역 없음</p>
          ) : (
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {orders.map(order => (
                <div key={order.id} className="flex items-center justify-between text-xs py-1.5 border-b border-[oklch(0.22_0.035_260)] last:border-0">
                  <span className="font-mono text-[oklch(0.6_0.02_260)]">{order.orderId}</span>
                  <span className="text-white font-medium">${parseFloat(order.amount).toLocaleString()}</span>
                  <Badge className={order.status === "active" ? "bg-green-500/20 text-green-400 border-green-500/30 text-xs" : "bg-[oklch(0.22_0.035_260)] text-[oklch(0.6_0.02_260)] text-xs"}>{order.status}</Badge>
                  <span className="text-[oklch(0.45_0.02_260)]">{new Date(order.createdAt).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Rewards */}
        <div className="bg-[oklch(0.16_0.028_260)] rounded-xl p-4 border border-[oklch(0.22_0.035_260)]">
          <h3 className="text-sm font-semibold text-white mb-3">최근 수익 배분 ({rewards.length}건)</h3>
          {rewards.length === 0 ? (
            <p className="text-xs text-[oklch(0.45_0.02_260)] text-center py-4">수익 배분 내역 없음</p>
          ) : (
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {rewards.map(reward => (
                <div key={reward.id} className="flex items-center justify-between text-xs py-1.5 border-b border-[oklch(0.22_0.035_260)] last:border-0">
                  <span className="text-[oklch(0.6_0.02_260)]">{reward.type}</span>
                  <span className="text-green-400 font-medium">+${parseFloat(reward.amount).toFixed(4)}</span>
                  <Badge className={reward.status === "distributed" ? "bg-green-500/20 text-green-400 border-green-500/30 text-xs" : "bg-yellow-500/20 text-yellow-400 border-yellow-500/30 text-xs"}>{reward.status}</Badge>
                  <span className="text-[oklch(0.45_0.02_260)]">{new Date(reward.createdAt).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function AdminUsers() {
  const { t } = useI18n();
  const { isDemo, demoGuard } = useAdminDemo();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [filterLevel, setFilterLevel] = useState<string>("all");
  const [filterTag, setFilterTag] = useState("");
  const [filterReturned, setFilterReturned] = useState<string>("all");
  const utils = trpc.useUtils();

  const { data, isLoading } = trpc.botUsers.list.useQuery({
    page,
    pageSize: 15,
    receiveAddress: search || undefined,
    level: filterLevel !== "all" ? parseInt(filterLevel) : undefined,
    tag: filterTag || undefined,
    isReturned: filterReturned !== "all" ? filterReturned === "true" : undefined,
  });

  const pauseMutation = trpc.botUsers.pauseReward.useMutation({
    onSuccess: () => { toast.success(t.common.success); utils.botUsers.list.invalidate(); },
    onError: (e) => toast.error(e.message),
  });
  const pauseAllMutation = trpc.botUsers.pauseAllRewards.useMutation({
    onSuccess: () => { toast.success(t.common.success); utils.botUsers.list.invalidate(); },
    onError: (e) => toast.error(e.message),
  });

  const totalPages = Math.ceil((data?.total ?? 0) / 15);

  const headers = ["UID", t.users.walletAddress, t.users.referrer, "등급", "태그", "원금회수", "미지급", "상태", "유형", "액션"];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-display font-bold text-white">{t.users.title}</h1>
          <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">{t.users.totalUsers}: {data?.total ?? 0}</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="border-orange-500/30 text-orange-400 hover:bg-orange-500/10 text-xs" disabled={isDemo} onClick={() => { if (demoGuard()) return; pauseAllMutation.mutate({ paused: true }); }}>
            <Pause className="w-3 h-3 mr-1" /> {t.dashboard.pauseAllRewards}
          </Button>
          <Button size="sm" variant="outline" className="border-green-500/30 text-green-400 hover:bg-green-500/10 text-xs" disabled={isDemo} onClick={() => { if (demoGuard()) return; pauseAllMutation.mutate({ paused: false }); }}>
            <Play className="w-3 h-3 mr-1" /> Resume All
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[160px] max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[oklch(0.45_0.02_260)]" />
          <Input
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            onKeyDown={e => e.key === "Enter" && (setSearch(searchInput), setPage(1))}
            placeholder={t.users.searchPlaceholder}
            className="pl-9 bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white text-sm h-9"
          />
        </div>
        <Input
          value={filterTag}
          onChange={e => { setFilterTag(e.target.value); setPage(1); }}
          placeholder="태그 필터"
          className="w-28 bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white text-sm h-9"
        />
        <Select value={filterLevel} onValueChange={v => { setFilterLevel(v); setPage(1); }}>
          <SelectTrigger className="w-28 h-9 text-xs bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white">
            <SelectValue placeholder="등급" />
          </SelectTrigger>
          <SelectContent className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)]">
            <SelectItem value="all" className="text-white text-xs">전체 등급</SelectItem>
            {[0,1,2,3,4,5,6,7,8].map(l => (
              <SelectItem key={l} value={l.toString()} className="text-white text-xs">Lv.{l}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterReturned} onValueChange={v => { setFilterReturned(v); setPage(1); }}>
          <SelectTrigger className="w-28 h-9 text-xs bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white">
            <SelectValue placeholder="원금회수" />
          </SelectTrigger>
          <SelectContent className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)]">
            <SelectItem value="all" className="text-white text-xs">전체</SelectItem>
            <SelectItem value="true" className="text-white text-xs">회수됨</SelectItem>
            <SelectItem value="false" className="text-white text-xs">미회수</SelectItem>
          </SelectContent>
        </Select>
        <Button size="sm" onClick={() => { setSearch(searchInput); setPage(1); }} className="bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] text-white border-0 h-9">{t.common.search}</Button>
      </div>

      {/* Table */}
      <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[oklch(0.22_0.035_260)]">
                {headers.map(h => (
                  <th key={h} className="px-3 py-3 text-left text-xs font-semibold text-[oklch(0.5_0.02_260)] uppercase tracking-wider whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-[oklch(0.18_0.03_260)]">
                  {Array.from({ length: 10 }).map((_, j) => <td key={j} className="px-3 py-3"><div className="h-4 bg-[oklch(0.18_0.03_260)] rounded animate-pulse w-12" /></td>)}
                </tr>
              )) : data?.data.length === 0 ? (
                <tr><td colSpan={10} className="text-center py-12 text-[oklch(0.45_0.02_260)]">{t.users.noUsers}</td></tr>
              ) : data?.data.map(user => (
                <tr key={user.id} className="border-b border-[oklch(0.18_0.03_260)] hover:bg-[oklch(0.14_0.025_260)] transition-colors cursor-pointer" onClick={() => setSelectedUid(user.uid)}>
                  <td className="px-3 py-3 font-mono text-xs text-[oklch(0.65_0.22_25)]">{user.uid}</td>
                  <td className="px-3 py-3 font-mono text-xs text-[oklch(0.7_0.02_260)]">{user.walletAddress.slice(0,6)}...{user.walletAddress.slice(-4)}</td>
                  <td className="px-3 py-3 font-mono text-xs text-[oklch(0.6_0.02_260)]">{user.referrerUid || "—"}</td>
                  <td className="px-3 py-3">
                    <Badge className="bg-[oklch(0.55_0.22_25/0.15)] text-[oklch(0.75_0.22_25)] border-[oklch(0.55_0.22_25/0.3)] text-xs">Lv.{user.level}</Badge>
                  </td>
                  <td className="px-3 py-3">
                    {user.tag ? <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 text-xs">{user.tag}</Badge> : <span className="text-[oklch(0.4_0.02_260)] text-xs">—</span>}
                  </td>
                  <td className="px-3 py-3">
                    <Badge className={user.isReturned ? "bg-green-500/20 text-green-400 border-green-500/30 text-xs" : "bg-[oklch(0.22_0.035_260)] text-[oklch(0.5_0.02_260)] text-xs"}>
                      {user.isReturned ? "회수" : "미회수"}
                    </Badge>
                  </td>
                  <td className="px-3 py-3 text-white text-xs">{parseFloat(user.pendingAmount).toFixed(2)}</td>
                  <td className="px-3 py-3">
                    <Badge className={user.isPausedReward ? "bg-red-500/20 text-red-400 border-red-500/30 text-xs" : "bg-green-500/20 text-green-400 border-green-500/30 text-xs"}>
                      {user.isPausedReward ? t.common.inactive : t.common.active}
                    </Badge>
                  </td>
                  <td className="px-3 py-3">
                    <Badge className={user.userType === "internal" ? "bg-purple-500/20 text-purple-400 border-purple-500/30 text-xs" : "bg-[oklch(0.22_0.035_260)] text-[oklch(0.6_0.02_260)] text-xs"}>
                      {user.userType}
                    </Badge>
                  </td>
                  <td className="px-3 py-3" onClick={e => e.stopPropagation()}>
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-[oklch(0.6_0.02_260)] hover:text-white" onClick={() => setSelectedUid(user.uid)}>
                        <Eye className="w-3 h-3" />
                      </Button>
                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-[oklch(0.6_0.02_260)] hover:text-white" disabled={isDemo} onClick={() => { if (demoGuard()) return; pauseMutation.mutate({ uid: user.uid, paused: !user.isPausedReward }); }}>
                        {user.isPausedReward ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
                      </Button>
                    </div>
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

      {/* User Detail Modal */}
      {selectedUid && <UserDetailModal uid={selectedUid} onClose={() => setSelectedUid(null)} />}
    </div>
  );
}
