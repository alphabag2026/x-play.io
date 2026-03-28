import { useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle, XCircle, Clock, ExternalLink, Copy,
  AlertTriangle, Search, RefreshCw, ChevronDown, ChevronUp,
  DollarSign, Wallet, ShieldCheck
} from "lucide-react";
import { getAdminSession, isAdminDemo } from "./AdminLayout";
import { useI18n } from "@/i18n";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAdminDemo } from "@/hooks/useAdminDemo";

const API_BASE = "/api/trpc";

async function adminFetch(path: string, input?: any) {
  const session = getAdminSession();
  if (!session) throw new Error("Not authenticated");
  const url = input
    ? `${API_BASE}/${path}?input=${encodeURIComponent(JSON.stringify(input))}`
    : `${API_BASE}/${path}`;
  const res = await fetch(url, {
    headers: { "x-admin-token": session.token },
  });
  const json = await res.json();
  if (json.error) throw new Error(json.error.message || "API Error");
  const data = json.result?.data;
  // tRPC with SuperJSON wraps response in {json: ..., meta: ...}
  if (data && typeof data === 'object' && 'json' in data) {
    return data.json;
  }
  return data;
}

async function adminMutate(path: string, input: any) {
  const session = getAdminSession();
  if (!session) throw new Error("Not authenticated");
  const res = await fetch(`${API_BASE}/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-admin-token": session.token,
    },
    body: JSON.stringify(input),
  });
  const json = await res.json();
  if (json.error) throw new Error(json.error.message || "API Error");
  const data = json.result?.data;
  // tRPC with SuperJSON wraps response in {json: ..., meta: ...}
  if (data && typeof data === 'object' && 'json' in data) {
    return data.json;
  }
  return data;
}

function formatDate(d: string | Date) {
  return new Date(d).toLocaleString("ko-KR", {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit",
  });
}

function shortenAddress(addr: string) {
  if (!addr || addr.length < 14) return addr;
  return `${addr.slice(0, 8)}...${addr.slice(-6)}`;
}

function copyToClipboard(text: string) {
  navigator.clipboard.writeText(text);
  toast.success("클립보드에 복사됨");
}

type PaymentOrder = {
  id: number;
  orderId: string;
  userUid: string;
  amount: string;
  currency: string;
  txHash: string | null;
  status: string;
  createdAt: string;
  productName: string | null;
  productNameKo: string | null;
  cycleDays: number | null;
  dailyRoi: string | null;
  nickname: string | null;
  walletAddress: string | null;
};

export default function AdminPaymentApproval() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { isDemo, demoGuard } = useAdminDemo();
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectModal, setShowRejectModal] = useState<string | null>(null);
  const [depositAddress, setDepositAddress] = useState("");
  const [depositNetwork, setDepositNetwork] = useState("");
  const [paymentNotice, setPaymentNotice] = useState("");
  const [showSettings, setShowSettings] = useState(false);

  const { data: payments, isLoading, refetch } = useQuery({
    queryKey: ["admin", "pendingPayments"],
    queryFn: () => adminFetch("admin.getPendingPayments"),
    refetchInterval: 15000,
  });

  const approveMutation = useMutation({
    mutationFn: (orderId: string) => adminMutate("admin.approvePayment", { orderId }),
    onSuccess: () => {
      toast.success("결제가 승인되었습니다. 봇이 활성화됩니다.");
      queryClient.invalidateQueries({ queryKey: ["admin", "pendingPayments"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ orderId, reason }: { orderId: string; reason?: string }) =>
      adminMutate("admin.rejectPayment", { orderId, reason }),
    onSuccess: () => {
      toast.success("결제가 거절되었습니다.");
      setShowRejectModal(null);
      setRejectReason("");
      queryClient.invalidateQueries({ queryKey: ["admin", "pendingPayments"] });
    },
    onError: (err: any) => toast.error(err.message),
  });

  const settingsMutation = useMutation({
    mutationFn: (data: { depositAddress?: string; network?: string; notice?: string }) =>
      adminMutate("admin.updatePaymentSettings", data),
    onSuccess: () => {
      toast.success("입금 설정이 업데이트되었습니다.");
      setShowSettings(false);
    },
    onError: (err: any) => toast.error(err.message),
  });

  const filteredPayments = (payments as PaymentOrder[] || []).filter((p) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      p.orderId.toLowerCase().includes(q) ||
      p.userUid.toLowerCase().includes(q) ||
      (p.nickname && p.nickname.toLowerCase().includes(q)) ||
      (p.txHash && p.txHash.toLowerCase().includes(q)) ||
      (p.walletAddress && p.walletAddress.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">{t.nav.paymentApproval}</h1>
          <p className="text-sm text-[oklch(0.55_0.02_260)] mt-1">
            대기 중인 결제를 검토하고 승인/거절합니다
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowSettings(!showSettings)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[oklch(0.15_0.02_260)] border border-[oklch(0.25_0.03_260)] text-[oklch(0.7_0.02_260)] hover:text-white hover:border-[oklch(0.35_0.03_260)] transition-colors text-sm"
          >
            <Wallet className="w-4 h-4" />
            입금 설정
          </button>
          <button
            onClick={() => refetch()}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[oklch(0.15_0.02_260)] border border-[oklch(0.25_0.03_260)] text-[oklch(0.7_0.02_260)] hover:text-white hover:border-[oklch(0.35_0.03_260)] transition-colors text-sm"
          >
            <RefreshCw className="w-4 h-4" />
            {t.common.refresh}
          </button>
        </div>
      </div>

      {/* Deposit Settings Panel */}
      {showSettings && (
        <div className="bg-[oklch(0.12_0.02_260)] border border-[oklch(0.22_0.03_260)] rounded-xl p-6">
          <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[oklch(0.65_0.22_25)]" />
            입금 설정 관리
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-[oklch(0.55_0.02_260)] mb-1 block">입금 주소 (USDT)</label>
              <input
                value={depositAddress}
                onChange={(e) => setDepositAddress(e.target.value)}
                placeholder="0x..."
                className="w-full px-3 py-2 rounded-lg bg-[oklch(0.08_0.015_260)] border border-[oklch(0.2_0.03_260)] text-white text-sm focus:border-[oklch(0.55_0.22_25)] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-[oklch(0.55_0.02_260)] mb-1 block">네트워크</label>
              <input
                value={depositNetwork}
                onChange={(e) => setDepositNetwork(e.target.value)}
                placeholder="Polygon (MATIC)"
                className="w-full px-3 py-2 rounded-lg bg-[oklch(0.08_0.015_260)] border border-[oklch(0.2_0.03_260)] text-white text-sm focus:border-[oklch(0.55_0.22_25)] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs text-[oklch(0.55_0.02_260)] mb-1 block">결제 안내 메시지</label>
              <input
                value={paymentNotice}
                onChange={(e) => setPaymentNotice(e.target.value)}
                placeholder="정확한 금액을 전송해 주세요"
                className="w-full px-3 py-2 rounded-lg bg-[oklch(0.08_0.015_260)] border border-[oklch(0.2_0.03_260)] text-white text-sm focus:border-[oklch(0.55_0.22_25)] focus:outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end mt-4">
            <button
              onClick={() => {
                if (demoGuard()) return;
                settingsMutation.mutate({
                  depositAddress: depositAddress || undefined,
                  network: depositNetwork || undefined,
                  notice: paymentNotice || undefined,
                });
              }}
              disabled={settingsMutation.isPending || isDemo}
              className="px-6 py-2 rounded-lg bg-gradient-to-r from-red-600 to-red-700 text-white text-sm font-medium hover:from-red-500 hover:to-red-600 disabled:opacity-50 transition-all"
            >
              {settingsMutation.isPending ? "저장 중..." : "설정 저장"}
            </button>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[oklch(0.12_0.02_260)] border border-[oklch(0.22_0.03_260)] rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center">
              <Clock className="w-5 h-5 text-yellow-500" />
            </div>
            <div>
              <p className="text-xs text-[oklch(0.55_0.02_260)]">대기 중</p>
              <p className="text-2xl font-bold text-white">{filteredPayments.length}</p>
            </div>
          </div>
        </div>
        <div className="bg-[oklch(0.12_0.02_260)] border border-[oklch(0.22_0.03_260)] rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-green-500" />
            </div>
            <div>
              <p className="text-xs text-[oklch(0.55_0.02_260)]">총 대기 금액</p>
              <p className="text-2xl font-bold text-white">
                {filteredPayments.reduce((sum, p) => sum + parseFloat(p.amount || "0"), 0).toLocaleString()} USDT
              </p>
            </div>
          </div>
        </div>
        <div className="bg-[oklch(0.12_0.02_260)] border border-[oklch(0.22_0.03_260)] rounded-xl p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="text-xs text-[oklch(0.55_0.02_260)]">TX 미제출</p>
              <p className="text-2xl font-bold text-white">
                {filteredPayments.filter(p => !p.txHash).length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[oklch(0.45_0.02_260)]" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="주문 ID, 사용자 UID, 닉네임, TX Hash 검색..."
          className="w-full pl-10 pr-4 py-3 rounded-xl bg-[oklch(0.12_0.02_260)] border border-[oklch(0.22_0.03_260)] text-white text-sm focus:border-[oklch(0.55_0.22_25)] focus:outline-none placeholder:text-[oklch(0.4_0.02_260)]"
        />
      </div>

      {/* Payment List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-[oklch(0.55_0.22_25)] border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredPayments.length === 0 ? (
        <div className="text-center py-20">
          <CheckCircle className="w-16 h-16 text-green-500/30 mx-auto mb-4" />
          <p className="text-[oklch(0.55_0.02_260)] text-lg">대기 중인 결제가 없습니다</p>
          <p className="text-[oklch(0.4_0.02_260)] text-sm mt-1">모든 결제가 처리되었습니다</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPayments.map((payment: PaymentOrder) => {
            const isExpanded = expandedId === payment.orderId;
            const hasTx = !!payment.txHash;
            return (
              <div
                key={payment.orderId}
                className="bg-[oklch(0.12_0.02_260)] border border-[oklch(0.22_0.03_260)] rounded-xl overflow-hidden hover:border-[oklch(0.3_0.03_260)] transition-colors"
              >
                {/* Main Row */}
                <div
                  className="flex flex-col sm:flex-row items-start sm:items-center gap-3 p-4 cursor-pointer"
                  onClick={() => setExpandedId(isExpanded ? null : payment.orderId)}
                >
                  {/* Status indicator */}
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 mt-1.5 sm:mt-0 ${hasTx ? "bg-yellow-500 animate-pulse" : "bg-orange-500"}`} />

                  {/* User info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-white font-medium text-sm">{payment.nickname || payment.userUid}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-[oklch(0.18_0.02_260)] text-[oklch(0.6_0.02_260)]">
                        {payment.productNameKo || payment.productName || "Unknown"}
                      </span>
                      {hasTx && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-500/10 text-yellow-500 border border-yellow-500/20">
                          TX 제출됨
                        </span>
                      )}
                      {!hasTx && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-orange-500/10 text-orange-500 border border-orange-500/20">
                          TX 미제출
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[oklch(0.45_0.02_260)] mt-1">
                      주문: {payment.orderId} · {formatDate(payment.createdAt)}
                    </div>
                  </div>

                  {/* Amount */}
                  <div className="text-right">
                    <div className="text-lg font-bold text-white">
                      {parseFloat(payment.amount).toLocaleString()} <span className="text-xs text-[oklch(0.55_0.02_260)]">{payment.currency}</span>
                    </div>
                    {payment.dailyRoi && (
                      <div className="text-xs text-green-400">
                        일일 ROI: {payment.dailyRoi}%
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (demoGuard()) return;
                        if (confirm(`${payment.orderId} 결제를 승인하시겠습니까?\n금액: ${payment.amount} ${payment.currency}`)) {
                          approveMutation.mutate(payment.orderId);
                        }
                      }}
                      disabled={approveMutation.isPending || isDemo}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-600/20 text-green-400 hover:bg-green-600/30 border border-green-600/30 text-xs font-medium transition-colors disabled:opacity-50"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      승인
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (demoGuard()) return;
                        setShowRejectModal(payment.orderId);
                      }}
                      disabled={isDemo}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600/20 text-red-400 hover:bg-red-600/30 border border-red-600/30 text-xs font-medium transition-colors ${isDemo ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      거절
                    </button>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-[oklch(0.45_0.02_260)]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[oklch(0.45_0.02_260)]" />
                    )}
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-0 border-t border-[oklch(0.18_0.02_260)]">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                      <div>
                        <p className="text-xs text-[oklch(0.45_0.02_260)] mb-1">사용자 UID</p>
                        <div className="flex items-center gap-2">
                          <p className="text-sm text-white font-mono">{payment.userUid}</p>
                          <button onClick={() => copyToClipboard(payment.userUid)} className="text-[oklch(0.45_0.02_260)] hover:text-white">
                            <Copy className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-[oklch(0.45_0.02_260)] mb-1">지갑 주소</p>
                        <div className="flex items-center gap-2">
                          <p className="text-sm text-white font-mono">{shortenAddress(payment.walletAddress || "")}</p>
                          {payment.walletAddress && (
                            <button onClick={() => copyToClipboard(payment.walletAddress!)} className="text-[oklch(0.45_0.02_260)] hover:text-white">
                              <Copy className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs text-[oklch(0.45_0.02_260)] mb-1">봇 상품</p>
                        <p className="text-sm text-white">{payment.productNameKo || payment.productName} ({payment.cycleDays}일 사이클)</p>
                      </div>
                      <div>
                        <p className="text-xs text-[oklch(0.45_0.02_260)] mb-1">트랜잭션 해시</p>
                        {payment.txHash ? (
                          <div className="flex items-center gap-2">
                            <p className="text-sm text-white font-mono">{shortenAddress(payment.txHash)}</p>
                            <button onClick={() => copyToClipboard(payment.txHash!)} className="text-[oklch(0.45_0.02_260)] hover:text-white">
                              <Copy className="w-3 h-3" />
                            </button>
                            <a
                              href={`https://polygonscan.com/tx/${payment.txHash}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[oklch(0.55_0.22_25)] hover:text-[oklch(0.65_0.22_25)]"
                            >
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>
                        ) : (
                          <p className="text-sm text-orange-400">아직 제출되지 않음</p>
                        )}
                      </div>
                      <div>
                        <p className="text-xs text-[oklch(0.45_0.02_260)] mb-1">주문 생성일</p>
                        <p className="text-sm text-white">{formatDate(payment.createdAt)}</p>
                      </div>
                      <div>
                        <p className="text-xs text-[oklch(0.45_0.02_260)] mb-1">일일 ROI</p>
                        <p className="text-sm text-green-400">{payment.dailyRoi || "N/A"}%</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setShowRejectModal(null)}>
          <div className="bg-[oklch(0.12_0.02_260)] border border-[oklch(0.25_0.03_260)] rounded-xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-white mb-2">결제 거절</h3>
            <p className="text-sm text-[oklch(0.55_0.02_260)] mb-4">
              주문 <span className="text-white font-mono">{showRejectModal}</span>의 결제를 거절합니다.
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="거절 사유를 입력하세요 (선택사항)"
              rows={3}
              className="w-full px-3 py-2 rounded-lg bg-[oklch(0.08_0.015_260)] border border-[oklch(0.2_0.03_260)] text-white text-sm focus:border-[oklch(0.55_0.22_25)] focus:outline-none resize-none placeholder:text-[oklch(0.4_0.02_260)]"
            />
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => { setShowRejectModal(null); setRejectReason(""); }}
                className="px-4 py-2 rounded-lg bg-[oklch(0.18_0.02_260)] text-[oklch(0.7_0.02_260)] text-sm hover:bg-[oklch(0.22_0.02_260)] transition-colors"
              >
                {t.common.cancel}
              </button>
              <button
                onClick={() => rejectMutation.mutate({ orderId: showRejectModal, reason: rejectReason || undefined })}
                disabled={rejectMutation.isPending}
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-sm font-medium hover:bg-red-500 disabled:opacity-50 transition-colors"
              >
                {rejectMutation.isPending ? "처리 중..." : "거절 확인"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
