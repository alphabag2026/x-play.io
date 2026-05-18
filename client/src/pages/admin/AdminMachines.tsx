import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Cpu, Search, PowerOff, Power, AlertTriangle, ExternalLink } from "lucide-react";

export default function AdminMachines() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");

  // 비활성화 확인 다이얼로그
  const [confirmRow, setConfirmRow] = useState<any | null>(null);
  const [confirmAction, setConfirmAction] = useState<"active" | "inactive">("inactive");
  const [reason, setReason] = useState("");

  const utils = trpc.useUtils();

  const { data, isLoading } = trpc.adminMining.list.useQuery({
    page,
    pageSize: 20,
    status: statusFilter,
    search: search || undefined,
  });

  const setStatusMutation = trpc.adminMining.setStatus.useMutation({
    onSuccess: (res) => {
      const label = res.status === "inactive" ? "비활성화" : "재활성화";
      toast.success(`채굴기가 ${label} 처리되었습니다.`);
      utils.adminMining.list.invalidate();
      setConfirmRow(null);
      setReason("");
    },
    onError: (e) => toast.error(e.message),
  });

  const setStatusByWalletMutation = trpc.adminMining.setStatusByWallet.useMutation({
    onSuccess: (res) => {
      const label = res.status === "inactive" ? "비활성화" : "재활성화";
      toast.success(`해당 지갑의 모든 채굴기가 ${label} 처리되었습니다.`);
      utils.adminMining.list.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const totalPages = Math.ceil((data?.total ?? 0) / 20);

  function handleSearch() {
    setSearch(searchInput);
    setPage(1);
  }

  function openConfirm(row: any, action: "active" | "inactive") {
    setConfirmRow(row);
    setConfirmAction(action);
    setReason("");
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
            <Cpu className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">채굴기 관리</h1>
            <p className="text-sm text-[oklch(0.5_0.02_260)]">사용자 채굴기 현황 및 비활성화 처리</p>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-[oklch(0.12_0.025_260)] border border-[oklch(0.2_0.03_260)] rounded-xl p-4">
          <div className="text-sm text-[oklch(0.5_0.02_260)]">활성 채굴기</div>
          <div className="text-2xl font-bold text-green-400 mt-1">{data?.stats.active ?? 0}</div>
        </div>
        <div className="bg-[oklch(0.12_0.025_260)] border border-[oklch(0.2_0.03_260)] rounded-xl p-4">
          <div className="text-sm text-[oklch(0.5_0.02_260)]">비활성 채굴기</div>
          <div className="text-2xl font-bold text-red-400 mt-1">{data?.stats.inactive ?? 0}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="flex gap-2 flex-1 min-w-[200px]">
          <Input
            placeholder="지갑 주소 검색..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="bg-[oklch(0.12_0.025_260)] border-[oklch(0.2_0.03_260)] text-white"
          />
          <Button size="sm" variant="outline" onClick={handleSearch} className="border-[oklch(0.2_0.03_260)]">
            <Search className="w-4 h-4" />
          </Button>
        </div>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v as any); setPage(1); }}>
          <SelectTrigger className="w-36 bg-[oklch(0.12_0.025_260)] border-[oklch(0.2_0.03_260)] text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체 상태</SelectItem>
            <SelectItem value="active">활성</SelectItem>
            <SelectItem value="inactive">비활성</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="bg-[oklch(0.12_0.025_260)] border border-[oklch(0.2_0.03_260)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[oklch(0.18_0.03_260)] bg-[oklch(0.1_0.02_260)]">
                <th className="px-4 py-3 text-left text-[oklch(0.5_0.02_260)] font-medium">ID</th>
                <th className="px-4 py-3 text-left text-[oklch(0.5_0.02_260)] font-medium">지갑 주소</th>
                <th className="px-4 py-3 text-left text-[oklch(0.5_0.02_260)] font-medium">유형</th>
                <th className="px-4 py-3 text-left text-[oklch(0.5_0.02_260)] font-medium">투입 XUSD</th>
                <th className="px-4 py-3 text-left text-[oklch(0.5_0.02_260)] font-medium">투입 USDT</th>
                <th className="px-4 py-3 text-left text-[oklch(0.5_0.02_260)] font-medium">일일 채굴률</th>
                <th className="px-4 py-3 text-left text-[oklch(0.5_0.02_260)] font-medium">누적 XP</th>
                <th className="px-4 py-3 text-left text-[oklch(0.5_0.02_260)] font-medium">상태</th>
                <th className="px-4 py-3 text-left text-[oklch(0.5_0.02_260)] font-medium">구매일</th>
                <th className="px-4 py-3 text-left text-[oklch(0.5_0.02_260)] font-medium">작업</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={10} className="px-4 py-8 text-center text-[oklch(0.5_0.02_260)]">로딩 중...</td></tr>
              ) : (data?.rows ?? []).length === 0 ? (
                <tr><td colSpan={10} className="px-4 py-8 text-center text-[oklch(0.5_0.02_260)]">데이터 없음</td></tr>
              ) : (
                (data?.rows ?? []).map((r: any) => (
                  <tr key={r.id} className={`border-b border-[oklch(0.18_0.03_260)] transition-colors ${r.status === "inactive" ? "opacity-60 bg-red-500/5" : "hover:bg-[oklch(0.14_0.025_260/0.5)]"}`}>
                    <td className="px-4 py-3 text-[oklch(0.6_0.02_260)] font-mono text-xs">{r.id}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <span className="text-white font-mono text-xs">
                          {r.userWallet.length > 16
                            ? `${r.userWallet.slice(0, 8)}...${r.userWallet.slice(-6)}`
                            : r.userWallet}
                        </span>
                        {r.userWallet.startsWith("0x") && !r.userWallet.includes("...") && (
                          <a
                            href={`https://bscscan.com/address/${r.userWallet}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-0.5 rounded hover:bg-[oklch(0.2_0.03_260)] transition-colors"
                          >
                            <ExternalLink className="w-3 h-3 text-blue-400" />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={r.machineType === "solo"
                        ? "bg-blue-500/20 text-blue-400 border-blue-500/30 text-xs"
                        : "bg-purple-500/20 text-purple-400 border-purple-500/30 text-xs"}>
                        {r.machineType === "solo" ? "단독" : "합성"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-blue-400 font-mono text-xs">
                      {parseFloat(r.xusdAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 text-green-400 font-mono text-xs">
                      {parseFloat(r.usdtAmount) > 0
                        ? parseFloat(r.usdtAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                        : "-"}
                    </td>
                    <td className="px-4 py-3 text-yellow-400 font-mono text-xs">
                      {(parseFloat(r.dailyRate) * 100).toFixed(2)}%/일
                    </td>
                    <td className="px-4 py-3 text-purple-400 font-mono text-xs">
                      {parseFloat(r.totalXpMined).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={r.status === "active"
                        ? "bg-green-500/20 text-green-400 border-green-500/30 text-xs"
                        : "bg-red-500/20 text-red-400 border-red-500/30 text-xs"}>
                        {r.status === "active" ? "활성" : "비활성"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-[oklch(0.6_0.02_260)] text-xs">
                      {new Date(r.purchasedAt).toLocaleDateString("ko-KR")}
                    </td>
                    <td className="px-4 py-3">
                      {r.status === "active" ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openConfirm(r, "inactive")}
                          title="비활성화"
                          className="h-7 px-2 text-red-400 hover:bg-red-500/10"
                        >
                          <PowerOff className="w-3 h-3 mr-1" />
                          <span className="text-xs">비활성화</span>
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openConfirm(r, "active")}
                          title="재활성화"
                          className="h-7 px-2 text-green-400 hover:bg-green-500/10"
                        >
                          <Power className="w-3 h-3 mr-1" />
                          <span className="text-xs">재활성화</span>
                        </Button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-[oklch(0.18_0.03_260)]">
            <span className="text-sm text-[oklch(0.5_0.02_260)]">총 {data?.total ?? 0}개</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>이전</Button>
              <span className="text-sm text-white px-2 py-1">{page} / {totalPages}</span>
              <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>다음</Button>
            </div>
          </div>
        )}
      </div>

      {/* 비활성화/재활성화 확인 다이얼로그 */}
      <Dialog open={!!confirmRow} onOpenChange={(open) => { if (!open) { setConfirmRow(null); setReason(""); } }}>
        <DialogContent className="bg-[oklch(0.12_0.025_260)] border-[oklch(0.2_0.03_260)] text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              {confirmAction === "inactive" ? (
                <><PowerOff className="w-5 h-5 text-red-400" /> 채굴기 비활성화</>
              ) : (
                <><Power className="w-5 h-5 text-green-400" /> 채굴기 재활성화</>
              )}
            </DialogTitle>
          </DialogHeader>
          {confirmRow && (
            <div className="space-y-4 py-2">
              {/* 채굴기 정보 요약 */}
              <div className="bg-[oklch(0.1_0.02_260)] rounded-xl p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-[oklch(0.5_0.02_260)]">채굴기 ID</span>
                  <span className="text-white font-mono">#{confirmRow.id}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[oklch(0.5_0.02_260)]">지갑 주소</span>
                  <span className="text-white font-mono text-xs">
                    {confirmRow.userWallet.length > 20
                      ? `${confirmRow.userWallet.slice(0, 10)}...${confirmRow.userWallet.slice(-8)}`
                      : confirmRow.userWallet}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[oklch(0.5_0.02_260)]">유형</span>
                  <Badge className={confirmRow.machineType === "solo"
                    ? "bg-blue-500/20 text-blue-400 border-blue-500/30 text-xs"
                    : "bg-purple-500/20 text-purple-400 border-purple-500/30 text-xs"}>
                    {confirmRow.machineType === "solo" ? "단독 채굴기" : "합성 채굴기"}
                  </Badge>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[oklch(0.5_0.02_260)]">일일 채굴률</span>
                  <span className="text-yellow-400 font-mono">{(parseFloat(confirmRow.dailyRate) * 100).toFixed(2)}%/일</span>
                </div>
              </div>

              {/* 비활성화 경고 */}
              {confirmAction === "inactive" && (
                <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-xl px-3 py-2.5">
                  <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-300">
                    비활성화하면 해당 채굴기의 XP 채굴이 즉시 중단됩니다. 일일 크론잡에서 제외됩니다.
                  </p>
                </div>
              )}

              {/* 사유 입력 (비활성화 시) */}
              {confirmAction === "inactive" && (
                <div>
                  <label className="text-sm text-[oklch(0.6_0.02_260)] mb-1 block">
                    비활성화 사유 <span className="text-[oklch(0.4_0.02_260)]">(선택)</span>
                  </label>
                  <Input
                    placeholder="사용자 요청, 이상 감지, 정책 위반 등..."
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="bg-[oklch(0.1_0.02_260)] border-[oklch(0.2_0.03_260)] text-white"
                  />
                </div>
              )}

              {/* 일괄 처리 버튼 */}
              <div className="border-t border-[oklch(0.18_0.03_260)] pt-3">
                <p className="text-xs text-[oklch(0.5_0.02_260)] mb-2">동일 지갑의 모든 채굴기를 일괄 처리:</p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setStatusByWalletMutation.mutate({
                      userWallet: confirmRow.userWallet,
                      status: confirmAction,
                    });
                    setConfirmRow(null);
                  }}
                  disabled={setStatusByWalletMutation.isPending}
                  className={`text-xs ${confirmAction === "inactive"
                    ? "border-red-500/30 text-red-400 hover:bg-red-500/10"
                    : "border-green-500/30 text-green-400 hover:bg-green-500/10"}`}
                >
                  {confirmAction === "inactive" ? <PowerOff className="w-3 h-3 mr-1" /> : <Power className="w-3 h-3 mr-1" />}
                  이 지갑의 모든 채굴기 {confirmAction === "inactive" ? "비활성화" : "재활성화"}
                </Button>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setConfirmRow(null); setReason(""); }}>취소</Button>
            <Button
              onClick={() => {
                if (!confirmRow) return;
                setStatusMutation.mutate({
                  id: confirmRow.id,
                  status: confirmAction,
                  reason: reason.trim() || undefined,
                });
              }}
              disabled={setStatusMutation.isPending}
              className={confirmAction === "inactive"
                ? "bg-red-600 hover:bg-red-700 text-white"
                : "bg-green-600 hover:bg-green-700 text-white"}
            >
              {setStatusMutation.isPending ? "처리 중..." : (confirmAction === "inactive" ? "비활성화" : "재활성화")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
