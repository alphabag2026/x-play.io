import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { DollarSign, CheckCircle, XCircle, ChevronLeft, ChevronRight, RefreshCw, Wallet, Zap, AlertTriangle } from "lucide-react";
import { useAdminDemo } from "@/hooks/useAdminDemo";

const statusColors: Record<string, string> = {
  pending: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  approved: "bg-green-500/20 text-green-400 border-green-500/30",
  rejected: "bg-red-500/20 text-red-400 border-red-500/30",
};

export default function AdminRefundReview() {
  const { isDemo, demoGuard } = useAdminDemo();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<string>("");
  const [reviewDialog, setReviewDialog] = useState<{ id: number; action: "approved" | "rejected" } | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [txHash, setTxHash] = useState("");
  const [autoTransfer, setAutoTransfer] = useState(false);
  const utils = trpc.useUtils();

  const { data, isLoading } = trpc.refund.list.useQuery({
    page, pageSize: 15, status: (status as any) || undefined,
  });

  const { data: transferConfig } = trpc.refund.getTransferConfig.useQuery();
  const { data: payoutBalance } = trpc.refund.getPayoutBalance.useQuery(undefined, {
    enabled: !!transferConfig?.configured,
  });

  const reviewMutation = trpc.refund.review.useMutation({
    onSuccess: (result) => {
      if (result.transferError) {
        toast.warning(`환급 승인됨 (자동 송금 실패: ${result.transferError})`);
      } else if (result.txHash) {
        toast.success(`환급 승인 + 자동 송금 완료! TxHash: ${result.txHash.slice(0, 16)}...`);
      } else {
        toast.success("환급 심사 완료");
      }
      utils.refund.list.invalidate();
      utils.refund.getPayoutBalance.invalidate();
      setReviewDialog(null);
      setReviewNote("");
      setTxHash("");
      setAutoTransfer(false);
    },
    onError: (e) => toast.error(e.message),
  });

  const totalPages = Math.ceil((data?.total ?? 0) / 15);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <DollarSign className="w-5 h-5 text-orange-400" />
          <div>
            <h1 className="text-xl font-display font-bold text-white">환급 심사</h1>
            <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">총 {data?.total ?? 0}건</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => utils.refund.list.invalidate()}
            className="h-8 border-[oklch(0.25_0.04_260)] text-[oklch(0.6_0.02_260)]">
            <RefreshCw className="w-3.5 h-3.5 mr-1" />새로고침
          </Button>
          <Select value={status} onValueChange={v => { setStatus(v === "all" ? "" : v); setPage(1); }}>
            <SelectTrigger className="w-32 bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white text-sm h-8">
              <SelectValue placeholder="전체 상태" />
            </SelectTrigger>
            <SelectContent className="bg-[oklch(0.14_0.025_260)] border-[oklch(0.25_0.04_260)]">
              {["all", "pending", "approved", "rejected"].map(s => (
                <SelectItem key={s} value={s} className="text-white hover:bg-[oklch(0.18_0.03_260)]">
                  {s === "all" ? "전체" : s === "pending" ? "대기중" : s === "approved" ? "승인" : "거절"}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Payout Wallet Status */}
      {transferConfig?.configured && payoutBalance?.balance && (
        <div className="bg-gradient-to-r from-[oklch(0.14_0.04_280)] to-[oklch(0.14_0.04_200)] border border-[oklch(0.25_0.05_260)] rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple-500/20 to-blue-500/20 flex items-center justify-center">
              <Wallet className="w-5 h-5 text-purple-400" />
            </div>
            <div className="flex-1">
              <p className="text-xs text-[oklch(0.5_0.02_260)]">페이아웃 지갑</p>
              <p className="text-sm font-mono text-[oklch(0.6_0.02_260)]">{payoutBalance.balance.address.slice(0, 10)}...{payoutBalance.balance.address.slice(-6)}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[oklch(0.5_0.02_260)]">USDT 잔액</p>
              <p className="text-lg font-bold text-green-400">₮{parseFloat(payoutBalance.balance.usdtBalance).toLocaleString(undefined, { maximumFractionDigits: 2 })}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[oklch(0.5_0.02_260)]">BNB (가스)</p>
              <p className="text-sm font-medium text-orange-400">{parseFloat(payoutBalance.balance.bnbBalance).toFixed(4)}</p>
            </div>
          </div>
        </div>
      )}

      {!transferConfig?.configured && (
        <div className="bg-[oklch(0.14_0.03_50)] border border-[oklch(0.25_0.05_50)] rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0" />
          <div>
            <p className="text-sm text-yellow-300 font-medium">자동 송금 미설정</p>
            <p className="text-xs text-[oklch(0.5_0.02_50)]">Security 페이지에서 Payout Private Key를 AES-256 암호화하여 등록하면 환급 승인 시 자동으로 USDT가 전송됩니다.</p>
          </div>
        </div>
      )}

      <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[oklch(0.22_0.035_260)]">
                {["#", "주문ID", "사용자", "금액", "사유", "상태", "TxHash", "신청일", "심사"].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-[oklch(0.5_0.02_260)] uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-[oklch(0.18_0.03_260)]">
                  {Array.from({ length: 9 }).map((_, j) => <td key={j} className="px-4 py-3"><div className="h-4 bg-[oklch(0.18_0.03_260)] rounded animate-pulse w-16" /></td>)}
                </tr>
              )) : data?.data.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-12 text-[oklch(0.45_0.02_260)]">환급 신청 내역이 없습니다.</td></tr>
              ) : data?.data.map(req => (
                <tr key={req.id} className="border-b border-[oklch(0.18_0.03_260)] hover:bg-[oklch(0.14_0.025_260)] transition-colors">
                  <td className="px-4 py-3 text-[oklch(0.5_0.02_260)] text-xs">#{req.id}</td>
                  <td className="px-4 py-3 font-mono text-xs text-orange-400">{req.orderId.slice(0, 12)}...</td>
                  <td className="px-4 py-3 font-mono text-xs text-[oklch(0.7_0.02_260)]">{req.walletAddress?.slice(0, 8)}...</td>
                  <td className="px-4 py-3 text-white text-xs font-medium">₮{parseFloat(req.amount).toLocaleString()}</td>
                  <td className="px-4 py-3 text-[oklch(0.5_0.02_260)] text-xs max-w-[120px] truncate">{req.reason || "-"}</td>
                  <td className="px-4 py-3"><Badge className={`${statusColors[req.status] || ""} text-xs`}>
                    {req.status === "pending" ? "대기중" : req.status === "approved" ? "승인" : "거절"}
                  </Badge></td>
                  <td className="px-4 py-3">
                    {req.txHash ? (
                      <a href={`https://bscscan.com/tx/${req.txHash}`} target="_blank" rel="noopener noreferrer"
                        className="font-mono text-xs text-blue-400 hover:text-blue-300 underline">
                        {req.txHash.slice(0, 10)}...
                      </a>
                    ) : <span className="text-[oklch(0.4_0.02_260)] text-xs">-</span>}
                  </td>
                  <td className="px-4 py-3 text-[oklch(0.5_0.02_260)] text-xs">{new Date(req.requestedAt).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    {req.status === "pending" && (
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-green-400 hover:bg-green-500/10"
                          disabled={isDemo} onClick={() => { if (demoGuard()) return; setReviewDialog({ id: req.id, action: "approved" }); setTxHash(""); setReviewNote(""); setAutoTransfer(!!transferConfig?.configured); }}>
                          <CheckCircle className="w-3.5 h-3.5" />
                        </Button>
                        <Button size="sm" variant="ghost" className="h-7 px-2 text-red-400 hover:bg-red-500/10"
                          disabled={isDemo} onClick={() => { if (demoGuard()) return; setReviewDialog({ id: req.id, action: "rejected" }); setTxHash(""); setReviewNote(""); setAutoTransfer(false); }}>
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
            <span className="text-xs text-[oklch(0.5_0.02_260)]">페이지 {page} / {totalPages}</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(p => p - 1)}
                className="h-7 px-2 border-[oklch(0.25_0.04_260)] text-[oklch(0.6_0.02_260)]"><ChevronLeft className="w-3 h-3" /></Button>
              <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}
                className="h-7 px-2 border-[oklch(0.25_0.04_260)] text-[oklch(0.6_0.02_260)]"><ChevronRight className="w-3 h-3" /></Button>
            </div>
          </div>
        )}
      </div>

      {/* Review Dialog */}
      <Dialog open={!!reviewDialog} onOpenChange={(open) => !open && setReviewDialog(null)}>
        <DialogContent className="bg-[oklch(0.14_0.025_260)] border-[oklch(0.25_0.04_260)] text-white">
          <DialogHeader>
            <DialogTitle className="text-white">
              {reviewDialog?.action === "approved" ? "환급 승인" : "환급 거절"}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {reviewDialog?.action === "approved" && transferConfig?.configured && (
              <div className="bg-gradient-to-r from-[oklch(0.16_0.04_280)] to-[oklch(0.16_0.04_200)] border border-[oklch(0.25_0.05_260)] rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-yellow-400" />
                    <div>
                      <p className="text-sm font-medium text-white">자동 USDT 송금</p>
                      <p className="text-xs text-[oklch(0.5_0.02_260)]">승인 즉시 사용자 지갑으로 자동 전송</p>
                    </div>
                  </div>
                  <Switch checked={autoTransfer} onCheckedChange={setAutoTransfer} />
                </div>
                {autoTransfer && (
                  <div className="mt-2 pt-2 border-t border-[oklch(0.22_0.035_260)]">
                    <p className="text-xs text-green-400">BSC (BNB Smart Chain) 네트워크를 통해 USDT가 자동 전송됩니다.</p>
                  </div>
                )}
              </div>
            )}

            {reviewDialog?.action === "approved" && !autoTransfer && (
              <div>
                <label className="text-sm text-gray-400 mb-1 block">TxHash (수동 송금 시)</label>
                <Input value={txHash} onChange={e => setTxHash(e.target.value)}
                  placeholder="수동 송금 트랜잭션 해시" className="bg-[oklch(0.12_0.02_260)] border-[oklch(0.25_0.04_260)] text-white" />
              </div>
            )}
            <div>
              <label className="text-sm text-gray-400 mb-1 block">심사 메모 (선택)</label>
              <Input value={reviewNote} onChange={e => setReviewNote(e.target.value)}
                placeholder="심사 메모 입력" className="bg-[oklch(0.12_0.02_260)] border-[oklch(0.25_0.04_260)] text-white" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReviewDialog(null)}
              className="border-[oklch(0.25_0.04_260)] text-gray-400">취소</Button>
            <Button
              className={reviewDialog?.action === "approved" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"}
              onClick={() => {
                if (reviewDialog) {
                  reviewMutation.mutate({
                    id: reviewDialog.id,
                    status: reviewDialog.action,
                    note: reviewNote || undefined,
                    txHash: autoTransfer ? undefined : (txHash || undefined),
                    autoTransfer,
                  });
                }
              }}
              disabled={reviewMutation.isPending}
            >
              {reviewMutation.isPending ? "처리중..." : reviewDialog?.action === "approved"
                ? (autoTransfer ? "승인 + 자동 송금" : "승인 확정")
                : "거절 확정"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
