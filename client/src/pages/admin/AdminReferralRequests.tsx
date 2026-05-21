import { useState } from "react";
import { trpc } from "@/lib/trpc";
import AdminLayout from "./AdminLayout";
import { toast } from "sonner";
import { Check, X, RefreshCw, Clock, ChevronDown } from "lucide-react";

type StatusFilter = "pending" | "approved" | "rejected" | "all";

export default function AdminReferralRequests() {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("pending");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [adminNote, setAdminNote] = useState("");
  const [actionType, setActionType] = useState<"approve" | "reject" | null>(null);

  const { data, isLoading, refetch } = trpc.adminReferral.listReferralChangeRequests.useQuery({
    status: statusFilter,
    limit: 50,
    offset: 0,
  });

  const approveMutation = trpc.adminReferral.approveReferralChange.useMutation({
    onSuccess: (res) => {
      toast.success(res.message);
      setSelectedId(null);
      setAdminNote("");
      setActionType(null);
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const rejectMutation = trpc.adminReferral.rejectReferralChange.useMutation({
    onSuccess: (res) => {
      toast.success(res.message);
      setSelectedId(null);
      setAdminNote("");
      setActionType(null);
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const handleAction = () => {
    if (!selectedId || !actionType) return;
    if (actionType === "approve") {
      approveMutation.mutate({ id: selectedId, adminNote: adminNote || undefined });
    } else {
      rejectMutation.mutate({ id: selectedId, adminNote: adminNote || undefined });
    }
  };

  const statusBadge = (status: string) => {
    if (status === "pending") return <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-yellow-500/20 text-yellow-400">검토중</span>;
    if (status === "approved") return <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-green-500/20 text-green-400">승인됨</span>;
    if (status === "rejected") return <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-red-500/20 text-red-400">거절됨</span>;
    return null;
  };

  return (
    <AdminLayout>
      <div className="p-6 max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-white">추천인 변경 요청</h1>
            <p className="text-sm text-gray-400 mt-1">사용자가 요청한 추천인 변경을 검토하고 승인/거절합니다.</p>
          </div>
          <button
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 text-white text-sm hover:bg-white/20"
            onClick={() => refetch()}
          >
            <RefreshCw className="w-4 h-4" /> 새로고침
          </button>
        </div>

        {/* 상태 필터 탭 */}
        <div className="flex gap-2 mb-4">
          {(["pending", "approved", "rejected", "all"] as StatusFilter[]).map((s) => (
            <button
              key={s}
              className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                statusFilter === s
                  ? "bg-blue-600 text-white"
                  : "bg-white/10 text-gray-300 hover:bg-white/20"
              }`}
              onClick={() => setStatusFilter(s)}
            >
              {s === "pending" ? "검토중" : s === "approved" ? "승인됨" : s === "rejected" ? "거절됨" : "전체"}
            </button>
          ))}
        </div>

        {/* 요청 목록 */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <RefreshCw className="w-6 h-6 animate-spin text-blue-400" />
          </div>
        ) : !data?.requests?.length ? (
          <div className="text-center py-12 text-gray-400">
            <Clock className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p>요청이 없습니다.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {data.requests.map((req) => (
              <div
                key={req.id}
                className="rounded-xl p-4 bg-white/5 border border-white/10 hover:bg-white/8 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      {statusBadge(req.status)}
                      <span className="text-xs text-gray-500">#{req.id}</span>
                      <span className="text-xs text-gray-500">
                        {new Date(req.createdAt).toLocaleString("ko-KR")}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                      <div>
                        <div className="text-xs text-gray-400 mb-0.5">요청자</div>
                        <div className="font-medium text-white">{req.requesterNickname ?? req.requesterUid}</div>
                        <div className="text-xs text-gray-500 font-mono">{req.requesterWallet?.slice(0,10)}...</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-400 mb-0.5">현재 추천인</div>
                        <div className="font-medium text-gray-300">{req.currentRefNickname ?? req.currentReferrerUid ?? "없음"}</div>
                      </div>
                      <div>
                        <div className="text-xs text-gray-400 mb-0.5">변경 요청 추천인</div>
                        <div className="font-medium text-blue-300">{req.newRefNickname ?? req.newReferrerUid}</div>
                        <div className="text-xs text-gray-500 font-mono">{req.newInviteCode}</div>
                      </div>
                    </div>
                    {req.reason && (
                      <div className="mt-2 text-xs text-gray-400 bg-white/5 rounded-lg px-3 py-2">
                        사유: {req.reason}
                      </div>
                    )}
                    {req.adminNote && (
                      <div className="mt-2 text-xs text-gray-300 bg-blue-500/10 rounded-lg px-3 py-2">
                        관리자 메모: {req.adminNote}
                      </div>
                    )}
                  </div>

                  {/* 승인/거절 버튼 (pending만) */}
                  {req.status === "pending" && (
                    <div className="flex gap-2 shrink-0">
                      <button
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-green-600/20 text-green-400 text-sm font-medium hover:bg-green-600/40 transition-colors"
                        onClick={() => { setSelectedId(req.id); setActionType("approve"); setAdminNote(""); }}
                      >
                        <Check className="w-4 h-4" /> 승인
                      </button>
                      <button
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600/20 text-red-400 text-sm font-medium hover:bg-red-600/40 transition-colors"
                        onClick={() => { setSelectedId(req.id); setActionType("reject"); setAdminNote(""); }}
                      >
                        <X className="w-4 h-4" /> 거절
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 확인 모달 */}
        {selectedId && actionType && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4"
            onClick={() => { setSelectedId(null); setActionType(null); }}>
            <div className="w-full max-w-sm rounded-2xl p-6 bg-gray-900 border border-white/20"
              onClick={e => e.stopPropagation()}>
              <h3 className="text-base font-bold text-white mb-2">
                {actionType === "approve" ? "✅ 추천인 변경 승인" : "❌ 추천인 변경 거절"}
              </h3>
              <p className="text-sm text-gray-400 mb-4">
                {actionType === "approve"
                  ? "승인 시 즉시 추천인이 변경됩니다."
                  : "거절 사유를 입력하면 사용자에게 표시됩니다."}
              </p>
              <textarea
                value={adminNote}
                onChange={e => setAdminNote(e.target.value)}
                placeholder="관리자 메모 (선택)"
                className="w-full px-3 py-2 rounded-xl text-sm bg-white/10 border border-white/20 text-white outline-none resize-none mb-4"
                rows={3}
                maxLength={500}
              />
              <div className="flex gap-3">
                <button
                  className="flex-1 py-2.5 rounded-xl bg-white/10 text-gray-300 text-sm font-medium hover:bg-white/20"
                  onClick={() => { setSelectedId(null); setActionType(null); }}
                >
                  취소
                </button>
                <button
                  className={`flex-1 py-2.5 rounded-xl text-white text-sm font-bold disabled:opacity-50 ${
                    actionType === "approve" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"
                  }`}
                  disabled={approveMutation.isPending || rejectMutation.isPending}
                  onClick={handleAction}
                >
                  {(approveMutation.isPending || rejectMutation.isPending)
                    ? <RefreshCw className="w-4 h-4 animate-spin mx-auto" />
                    : actionType === "approve" ? "승인 확정" : "거절 확정"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
