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
import { DollarSign, Plus, CheckCheck, Trash2, Check, Search, Copy, ExternalLink, Send, RefreshCw } from "lucide-react";

const typeLabel: Record<string, string> = {
  xusd: "XUSD",
  usdt: "USDT",
  xp_mining: "XP 채굴",
};

const typeColors: Record<string, string> = {
  xusd: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  usdt: "bg-green-500/20 text-green-400 border-green-500/30",
  xp_mining: "bg-purple-500/20 text-purple-400 border-purple-500/30",
};

const statusColors: Record<string, string> = {
  pending: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  paid: "bg-green-500/20 text-green-400 border-green-500/30",
};

export default function AdminEarnings() {
  const [page, setPage] = useState(1);
  const [typeFilter, setTypeFilter] = useState<"all" | "xusd" | "usdt" | "xp_mining">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "paid">("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [selectedUserName, setSelectedUserName] = useState("");
  const [createType, setCreateType] = useState<"xusd" | "usdt" | "xp_mining">("usdt");
  const [createAmount, setCreateAmount] = useState("");
  const [createNote, setCreateNote] = useState("");

  // 지급 완료 다이얼로그
  const [payoutRow, setPayoutRow] = useState<any | null>(null);
  const [txHashInput, setTxHashInput] = useState("");

  const utils = trpc.useUtils();

  const { data, isLoading } = trpc.adminEarnings.list.useQuery({
    page,
    pageSize: 20,
    type: typeFilter,
    status: statusFilter,
  });

  const { data: userListData } = trpc.adminEarnings.userList.useQuery(
    { search: userSearch },
    { enabled: showCreateModal }
  );

  const createMutation = trpc.adminEarnings.create.useMutation({
    onSuccess: () => {
      toast.success("수익 내역이 등록되었습니다.");
      utils.adminEarnings.list.invalidate();
      setShowCreateModal(false);
      setCreateAmount("");
      setCreateNote("");
      setSelectedUserId(null);
      setSelectedUserName("");
    },
    onError: (e) => toast.error(e.message),
  });

  const approveMutation = trpc.adminEarnings.approve.useMutation({
    onSuccess: () => {
      toast.success("지급 완료 처리되었습니다.");
      utils.adminEarnings.list.invalidate();
      setPayoutRow(null);
      setTxHashInput("");
    },
    onError: (e) => toast.error(e.message),
  });

  const approveAllMutation = trpc.adminEarnings.approveAll.useMutation({
    onSuccess: () => {
      toast.success("일괄 승인 완료.");
      utils.adminEarnings.list.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteMutation = trpc.adminEarnings.delete.useMutation({
    onSuccess: () => {
      toast.success("삭제되었습니다.");
      utils.adminEarnings.list.invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const retryTransferMutation = trpc.adminEarnings.retryTransfer.useMutation({
    onSuccess: (result) => {
      toast.success(
        <div>
          <p>재전송 성공!</p>
          {result.explorerUrl && (
            <a href={result.explorerUrl} target="_blank" rel="noopener noreferrer" className="text-blue-400 underline text-xs">
              BscScan에서 확인
            </a>
          )}
        </div>
      );
      utils.adminEarnings.list.invalidate();
    },
    onError: (e) => toast.error(`재전송 실패: ${e.message}`),
  });

  const totalPages = Math.ceil((data?.total ?? 0) / 20);

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text).then(() => toast.success("복사되었습니다."));
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center">
            <DollarSign className="w-5 h-5 text-green-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">수익 내역 관리</h1>
            <p className="text-sm text-[oklch(0.5_0.02_260)]">사용자별 USDT/XUSD/XP 수익 입력 및 지급 처리</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => approveAllMutation.mutate({ type: typeFilter === "all" ? undefined : typeFilter })}
            disabled={approveAllMutation.isPending}
            className="border-green-500/30 text-green-400 hover:bg-green-500/10"
          >
            <CheckCheck className="w-4 h-4 mr-1" />
            일괄 승인
          </Button>
          <Button
            size="sm"
            onClick={() => setShowCreateModal(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Plus className="w-4 h-4 mr-1" />
            수익 입력
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-[oklch(0.12_0.025_260)] border border-[oklch(0.2_0.03_260)] rounded-xl p-4">
          <div className="text-sm text-[oklch(0.5_0.02_260)]">미승인 (Pending)</div>
          <div className="text-2xl font-bold text-yellow-400 mt-1">{data?.stats.pending ?? 0}</div>
        </div>
        <div className="bg-[oklch(0.12_0.025_260)] border border-[oklch(0.2_0.03_260)] rounded-xl p-4">
          <div className="text-sm text-[oklch(0.5_0.02_260)]">지급 완료 (Paid)</div>
          <div className="text-2xl font-bold text-green-400 mt-1">{data?.stats.paid ?? 0}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v as any); setPage(1); }}>
          <SelectTrigger className="w-36 bg-[oklch(0.12_0.025_260)] border-[oklch(0.2_0.03_260)] text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체 유형</SelectItem>
            <SelectItem value="xusd">XUSD</SelectItem>
            <SelectItem value="usdt">USDT</SelectItem>
            <SelectItem value="xp_mining">XP 채굴</SelectItem>
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v as any); setPage(1); }}>
          <SelectTrigger className="w-36 bg-[oklch(0.12_0.025_260)] border-[oklch(0.2_0.03_260)] text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체 상태</SelectItem>
            <SelectItem value="pending">미승인</SelectItem>
            <SelectItem value="paid">지급완료</SelectItem>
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
                <th className="px-4 py-3 text-left text-[oklch(0.5_0.02_260)] font-medium">사용자</th>
                <th className="px-4 py-3 text-left text-[oklch(0.5_0.02_260)] font-medium">유형</th>
                <th className="px-4 py-3 text-left text-[oklch(0.5_0.02_260)] font-medium">금액</th>
                <th className="px-4 py-3 text-left text-[oklch(0.5_0.02_260)] font-medium">수령 주소</th>
                <th className="px-4 py-3 text-left text-[oklch(0.5_0.02_260)] font-medium">상태</th>
                <th className="px-4 py-3 text-left text-[oklch(0.5_0.02_260)] font-medium">자동 전송</th>
                <th className="px-4 py-3 text-left text-[oklch(0.5_0.02_260)] font-medium">메모</th>
                <th className="px-4 py-3 text-left text-[oklch(0.5_0.02_260)] font-medium">등록일</th>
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
                  <tr key={r.id} className="border-b border-[oklch(0.18_0.03_260)] hover:bg-[oklch(0.14_0.025_260/0.5)] transition-colors">
                    <td className="px-4 py-3 text-[oklch(0.6_0.02_260)] font-mono text-xs">{r.id}</td>
                    <td className="px-4 py-3">
                      <div className="text-white font-mono text-xs">{r.userName ?? `ID:${r.userId}`}</div>
                      {r.userEmail && <div className="text-[oklch(0.5_0.02_260)] text-[10px]">{r.userEmail}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={`text-xs ${typeColors[r.rewardType] ?? ""}`}>
                        {typeLabel[r.rewardType] ?? r.rewardType}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-green-400 font-mono font-bold">
                      {parseFloat(r.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 8 })}
                    </td>
                    <td className="px-4 py-3">
                      {r.receiveAddress ? (
                        <div className="flex items-center gap-1">
                          <span className="text-[oklch(0.6_0.02_260)] font-mono text-xs">
                            {r.receiveAddress.slice(0, 6)}...{r.receiveAddress.slice(-4)}
                          </span>
                          <button onClick={() => copyToClipboard(r.receiveAddress)}
                            className="p-0.5 rounded hover:bg-[oklch(0.2_0.03_260)] transition-colors">
                            <Copy className="w-3 h-3 text-[oklch(0.5_0.02_260)]" />
                          </button>
                          <a href={`https://bscscan.com/address/${r.receiveAddress}`} target="_blank" rel="noopener noreferrer"
                            className="p-0.5 rounded hover:bg-[oklch(0.2_0.03_260)] transition-colors">
                            <ExternalLink className="w-3 h-3 text-blue-400" />
                          </a>
                        </div>
                      ) : (
                        <span className="text-[oklch(0.4_0.02_260)] text-xs">미등록</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={`text-xs ${statusColors[r.status] ?? ""}`}>
                        {r.status === "pending" ? "미승인" : "지급완료"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      {r.autoTransferStatus === 'sent' ? (
                        <div className="flex items-center gap-1">
                          <Badge className="text-xs bg-green-500/20 text-green-300 border-green-500/30">자동 전송</Badge>
                          {r.autoTxHash && (
                            <a href={`https://bscscan.com/tx/${r.autoTxHash}`} target="_blank" rel="noopener noreferrer"
                              className="p-0.5 rounded hover:bg-[oklch(0.2_0.03_260)] transition-colors" title={r.autoTxHash}>
                              <ExternalLink className="w-3 h-3 text-blue-400" />
                            </a>
                          )}
                        </div>
                      ) : r.autoTransferStatus === 'failed' ? (
                        <div className="flex items-center gap-1">
                          <Badge className="text-xs bg-red-500/20 text-red-300 border-red-500/30" title={r.transferError ?? ''}>전송 실패</Badge>
                          {r.rewardType === 'usdt' && (
                            <button
                              onClick={() => retryTransferMutation.mutate({ id: r.id })}
                              disabled={retryTransferMutation.isPending}
                              title="재전송 시도"
                              className="p-0.5 rounded hover:bg-yellow-500/20 transition-colors disabled:opacity-50"
                            >
                              <RefreshCw className={`w-3 h-3 text-yellow-400 ${retryTransferMutation.isPending ? 'animate-spin' : ''}`} />
                            </button>
                          )}
                        </div>
                      ) : r.autoTransferStatus === 'points_added' ? (
                        <Badge className="text-xs bg-purple-500/20 text-purple-300 border-purple-500/30">포인트 충전</Badge>
                      ) : (
                        <span className="text-[oklch(0.4_0.02_260)] text-xs">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[oklch(0.6_0.02_260)] text-xs max-w-[120px] truncate">{r.note ?? "-"}</td>
                    <td className="px-4 py-3 text-[oklch(0.6_0.02_260)] text-xs">
                      {new Date(r.createdAt).toLocaleDateString("ko-KR")}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        {r.status === "pending" && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => { setPayoutRow(r); setTxHashInput(""); }}
                            title="지급 완료 처리"
                            className="h-7 px-2 text-green-400 hover:bg-green-500/10"
                          >
                            <Send className="w-3 h-3" />
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            if (confirm("정말 삭제하시겠습니까?")) deleteMutation.mutate({ id: r.id });
                          }}
                          disabled={deleteMutation.isPending}
                          className="h-7 px-2 text-red-400 hover:bg-red-500/10"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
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
            <span className="text-sm text-[oklch(0.5_0.02_260)]">총 {data?.total ?? 0}건</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>이전</Button>
              <span className="text-sm text-white px-2 py-1">{page} / {totalPages}</span>
              <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>다음</Button>
            </div>
          </div>
        )}
      </div>

      {/* 지급 완료 처리 다이얼로그 */}
      <Dialog open={!!payoutRow} onOpenChange={(open) => { if (!open) { setPayoutRow(null); setTxHashInput(""); } }}>
        <DialogContent className="bg-[oklch(0.12_0.025_260)] border-[oklch(0.2_0.03_260)] text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <Send className="w-5 h-5 text-green-400" />
              USDT 지급 완료 처리
            </DialogTitle>
          </DialogHeader>
          {payoutRow && (
            <div className="space-y-4 py-2">
              {/* 지급 정보 요약 */}
              <div className="bg-[oklch(0.1_0.02_260)] rounded-xl p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-[oklch(0.5_0.02_260)]">사용자</span>
                  <span className="text-white font-medium">{payoutRow.userName ?? `ID:${payoutRow.userId}`}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[oklch(0.5_0.02_260)]">유형</span>
                  <Badge className={`text-xs ${typeColors[payoutRow.rewardType] ?? ""}`}>
                    {typeLabel[payoutRow.rewardType] ?? payoutRow.rewardType}
                  </Badge>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-[oklch(0.5_0.02_260)]">지급 금액</span>
                  <span className="text-green-400 font-bold font-mono">
                    {parseFloat(payoutRow.amount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 8 })} {typeLabel[payoutRow.rewardType]}
                  </span>
                </div>
              </div>

              {/* 수령 주소 */}
              <div>
                <label className="text-sm text-[oklch(0.6_0.02_260)] mb-1 block">수령 주소 (BSC BEP-20)</label>
                {payoutRow.receiveAddress ? (
                  <div className="flex items-center gap-2 bg-[oklch(0.1_0.02_260)] rounded-xl px-3 py-2.5 border border-[oklch(0.2_0.03_260)]">
                    <span className="text-white font-mono text-sm flex-1 break-all">{payoutRow.receiveAddress}</span>
                    <button onClick={() => copyToClipboard(payoutRow.receiveAddress)}
                      className="p-1 rounded hover:bg-[oklch(0.2_0.03_260)] transition-colors flex-shrink-0">
                      <Copy className="w-4 h-4 text-[oklch(0.5_0.02_260)]" />
                    </button>
                    <a href={`https://bscscan.com/address/${payoutRow.receiveAddress}`} target="_blank" rel="noopener noreferrer"
                      className="p-1 rounded hover:bg-[oklch(0.2_0.03_260)] transition-colors flex-shrink-0">
                      <ExternalLink className="w-4 h-4 text-blue-400" />
                    </a>
                  </div>
                ) : (
                  <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl px-3 py-2.5 text-sm text-yellow-400">
                    ⚠️ 사용자가 수령 주소를 등록하지 않았습니다. 직접 확인 후 지급하세요.
                  </div>
                )}
              </div>

              {/* TxHash 입력 */}
              <div>
                <label className="text-sm text-[oklch(0.6_0.02_260)] mb-1 block">
                  트랜잭션 해시 <span className="text-[oklch(0.4_0.02_260)]">(선택)</span>
                </label>
                <Input
                  placeholder="0x... (BSCScan 트랜잭션 해시)"
                  value={txHashInput}
                  onChange={(e) => setTxHashInput(e.target.value)}
                  className="bg-[oklch(0.1_0.02_260)] border-[oklch(0.2_0.03_260)] text-white font-mono text-sm"
                />
                <p className="text-xs text-[oklch(0.4_0.02_260)] mt-1">
                  USDT 전송 후 BSCScan에서 복사한 txHash를 입력하면 메모에 기록됩니다.
                </p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setPayoutRow(null); setTxHashInput(""); }}>취소</Button>
            <Button
              onClick={() => {
                if (!payoutRow) return;
                approveMutation.mutate({
                  id: payoutRow.id,
                  txHash: txHashInput.trim() || undefined,
                });
              }}
              disabled={approveMutation.isPending}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              <Check className="w-4 h-4 mr-1" />
              {approveMutation.isPending ? "처리 중..." : "지급 완료"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Modal */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="bg-[oklch(0.12_0.025_260)] border-[oklch(0.2_0.03_260)] text-white max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white">수익 직접 입력</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            {/* User Search */}
            <div>
              <label className="text-sm text-[oklch(0.6_0.02_260)] mb-1 block">사용자 선택</label>
              <div className="relative mb-2">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[oklch(0.5_0.02_260)]" />
                <Input
                  placeholder="이름으로 검색..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="pl-9 bg-[oklch(0.1_0.02_260)] border-[oklch(0.2_0.03_260)] text-white"
                />
              </div>
              {selectedUserId && (
                <div className="text-sm text-green-400 mb-2">선택됨: {selectedUserName} (ID: {selectedUserId})</div>
              )}
              {(userListData ?? []).length > 0 && (
                <div className="max-h-32 overflow-y-auto border border-[oklch(0.2_0.03_260)] rounded-lg">
                  {(userListData ?? []).map((u: any) => (
                    <button
                      key={u.id}
                      onClick={() => { setSelectedUserId(u.id); setSelectedUserName(u.name); setUserSearch(""); }}
                      className={`w-full text-left px-3 py-2 text-sm hover:bg-[oklch(0.16_0.03_260)] transition-colors ${selectedUserId === u.id ? "bg-blue-500/20 text-blue-400" : "text-white"}`}
                    >
                      {u.name} <span className="text-[oklch(0.5_0.02_260)]">({u.email ?? `ID:${u.id}`})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Type */}
            <div>
              <label className="text-sm text-[oklch(0.6_0.02_260)] mb-1 block">수익 유형</label>
              <Select value={createType} onValueChange={(v) => setCreateType(v as any)}>
                <SelectTrigger className="bg-[oklch(0.1_0.02_260)] border-[oklch(0.2_0.03_260)] text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="usdt">USDT (50% 수동 지급)</SelectItem>
                  <SelectItem value="xusd">XUSD (50% 자동 지급)</SelectItem>
                  <SelectItem value="xp_mining">XP 채굴 (스테이킹 보상)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Amount */}
            <div>
              <label className="text-sm text-[oklch(0.6_0.02_260)] mb-1 block">금액</label>
              <Input
                type="number"
                placeholder="0.00"
                value={createAmount}
                onChange={(e) => setCreateAmount(e.target.value)}
                className="bg-[oklch(0.1_0.02_260)] border-[oklch(0.2_0.03_260)] text-white"
              />
            </div>

            {/* Note */}
            <div>
              <label className="text-sm text-[oklch(0.6_0.02_260)] mb-1 block">메모 (선택)</label>
              <Input
                placeholder="지급 사유, 날짜 등..."
                value={createNote}
                onChange={(e) => setCreateNote(e.target.value)}
                className="bg-[oklch(0.1_0.02_260)] border-[oklch(0.2_0.03_260)] text-white"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateModal(false)}>취소</Button>
            <Button
              onClick={() => {
                if (!selectedUserId) { toast.error("사용자를 선택해주세요."); return; }
                if (!createAmount || parseFloat(createAmount) <= 0) { toast.error("금액을 입력해주세요."); return; }
                createMutation.mutate({
                  userId: selectedUserId,
                  rewardType: createType,
                  amount: createAmount,
                  note: createNote || undefined,
                });
              }}
              disabled={createMutation.isPending}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {createMutation.isPending ? "등록 중..." : "등록"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
