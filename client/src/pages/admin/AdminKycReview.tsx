import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Shield, CheckCircle, XCircle, Clock, Eye, Ticket, ChevronLeft } from "lucide-react";
import { useLocation } from "wouter";


const STATUS_MAP = {
  pending:  { label: "심사 중",   color: "bg-yellow-400/10 text-yellow-400 border-yellow-400/30" },
  approved: { label: "승인됨",   color: "bg-green-400/10 text-green-400 border-green-400/30"   },
  rejected: { label: "거절됨",   color: "bg-red-400/10 text-red-400 border-red-400/30"         },
};

export default function AdminKycReview() {
  const [, navigate] = useLocation();
  const adminToken = localStorage.getItem("admin_token") || "";
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");
  const [page, setPage] = useState(1);
  const [selectedKyc, setSelectedKyc] = useState<any | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [grantWallet, setGrantWallet] = useState("");
  const [grantCount, setGrantCount] = useState(1);

  const { data, refetch } = trpc.adminKyc.listKyc.useQuery(
    { status: statusFilter, page, pageSize: 20 },
    { headers: { "x-admin-token": adminToken ?? "" } } as any
  );

  const approveMutation = trpc.adminKyc.approveKyc.useMutation({
    onSuccess: (res) => {
      toast.success(res.message);
      setSelectedKyc(null);
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const rejectMutation = trpc.adminKyc.rejectKyc.useMutation({
    onSuccess: (res) => {
      toast.success(res.message);
      setSelectedKyc(null);
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const grantTicketMutation = trpc.adminKyc.grantSpinTicket.useMutation({
    onSuccess: (res) => {
      toast.success(res.message);
      setGrantWallet("");
    },
    onError: (err) => toast.error(err.message),
  });

  const handleApprove = () => {
    if (!selectedKyc) return;
    approveMutation.mutate({ walletAddress: selectedKyc.walletAddress, reviewNote: reviewNote || undefined });
  };

  const handleReject = () => {
    if (!selectedKyc || !reviewNote) { toast.error("거절 사유를 입력해주세요."); return; }
    rejectMutation.mutate({ walletAddress: selectedKyc.walletAddress, reviewNote });
  };

  return (
    <div className="min-h-screen bg-[#0a0a1a] text-white">
      {/* 헤더 */}
      <div className="bg-[#12122a] border-b border-purple-900/30 px-4 py-4">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <button onClick={() => navigate("/admin")} className="text-gray-400 hover:text-white">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <Shield className="w-5 h-5 text-purple-400" />
          <h1 className="text-lg font-bold">KYC 심사</h1>
          <Badge className="bg-yellow-400/10 text-yellow-400 border-yellow-400/30 ml-auto">
            대기 중: {data?.items?.filter(i => i.status === "pending").length ?? 0}건
          </Badge>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        {/* 필터 탭 */}
        <div className="flex gap-2">
          {(["all", "pending", "approved", "rejected"] as const).map((s) => (
            <button
              key={s}
              onClick={() => { setStatusFilter(s); setPage(1); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                statusFilter === s
                  ? "bg-purple-600 text-white"
                  : "bg-white/5 text-gray-400 hover:bg-white/10"
              }`}
            >
              {s === "all" ? "전체" : STATUS_MAP[s].label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* KYC 목록 */}
          <div className="space-y-3">
            {data?.items?.length === 0 && (
              <div className="text-center text-gray-500 py-8">해당 상태의 KYC 신청이 없습니다.</div>
            )}
            {data?.items?.map((kyc) => (
              <Card
                key={kyc.walletAddress}
                className={`bg-[#12122a] border cursor-pointer transition-colors ${
                  selectedKyc?.walletAddress === kyc.walletAddress
                    ? "border-purple-500/60"
                    : "border-purple-900/30 hover:border-purple-500/30"
                }`}
                onClick={() => { setSelectedKyc(kyc); setReviewNote(""); }}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-white font-semibold">{kyc.fullName}</p>
                      <p className="text-gray-400 text-xs font-mono mt-0.5">
                        {kyc.walletAddress.slice(0, 8)}...{kyc.walletAddress.slice(-6)}
                      </p>
                      <p className="text-gray-500 text-xs mt-1">{kyc.phoneNumber}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge className={`text-xs ${STATUS_MAP[kyc.status].color}`}>
                        {STATUS_MAP[kyc.status].label}
                      </Badge>
                      {kyc.passportUrl && (
                        <Badge className="bg-amber-400/10 text-amber-400 border-amber-400/30 text-xs">여권 첨부</Badge>
                      )}
                    </div>
                  </div>
                  <p className="text-gray-500 text-xs mt-2">
                    신청: {new Date(kyc.submittedAt).toLocaleDateString()}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* 상세 심사 패널 */}
          <div>
            {selectedKyc ? (
              <Card className="bg-[#12122a] border-purple-900/30 sticky top-4">
                <CardHeader className="pb-3">
                  <CardTitle className="text-white text-base flex items-center gap-2">
                    <Eye className="w-4 h-4 text-purple-400" />
                    KYC 상세 심사
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* 기본 정보 */}
                  <div className="space-y-2">
                    {[
                      { label: "이름", value: selectedKyc.fullName },
                      { label: "전화번호", value: selectedKyc.phoneNumber },
                      { label: "카카오 ID", value: selectedKyc.kakaoId || "-" },
                      { label: "텔레그램 ID", value: selectedKyc.telegramId || "-" },
                      { label: "지갑 주소", value: selectedKyc.walletAddress },
                    ].map((item) => (
                      <div key={item.label} className="flex justify-between text-sm bg-white/5 rounded px-3 py-2">
                        <span className="text-gray-400">{item.label}</span>
                        <span className="text-white font-mono text-xs">{item.value}</span>
                      </div>
                    ))}
                  </div>

                  {/* 여권 이미지 */}
                  {selectedKyc.passportUrl && (
                    <div>
                      <p className="text-gray-400 text-xs mb-2">여권 이미지</p>
                      <a href={selectedKyc.passportUrl} target="_blank" rel="noopener noreferrer">
                        <img
                          src={selectedKyc.passportUrl}
                          alt="여권"
                          className="w-full max-h-48 object-contain rounded-lg border border-white/10 hover:opacity-80 transition-opacity"
                        />
                      </a>
                      <p className="text-gray-500 text-xs mt-1 text-center">클릭하여 원본 보기</p>
                    </div>
                  )}

                  {/* 심사 메모 */}
                  <div>
                    <p className="text-gray-400 text-xs mb-1">심사 메모 (거절 시 필수)</p>
                    <Input
                      value={reviewNote}
                      onChange={e => setReviewNote(e.target.value)}
                      placeholder="심사 결과 메모..."
                      className="bg-white/5 border-white/10 text-white text-sm"
                    />
                  </div>

                  {/* 승인/거절 버튼 */}
                  {selectedKyc.status !== "approved" && (
                    <div className="flex gap-2">
                      <Button
                        onClick={handleApprove}
                        disabled={approveMutation.isPending}
                        className="flex-1 bg-green-600 hover:bg-green-700 text-sm"
                      >
                        <CheckCircle className="w-4 h-4 mr-1" />
                        {approveMutation.isPending ? "처리 중..." : "승인"}
                      </Button>
                      <Button
                        onClick={handleReject}
                        disabled={rejectMutation.isPending}
                        variant="outline"
                        className="flex-1 border-red-500/30 text-red-400 hover:bg-red-500/10 text-sm"
                      >
                        <XCircle className="w-4 h-4 mr-1" />
                        {rejectMutation.isPending ? "처리 중..." : "거절"}
                      </Button>
                    </div>
                  )}

                  {selectedKyc.status === "approved" && (
                    <div className="flex items-center gap-2 bg-green-400/10 rounded-lg p-3">
                      <CheckCircle className="w-4 h-4 text-green-400" />
                      <span className="text-green-400 text-sm">이미 승인된 KYC입니다.</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Card className="bg-[#12122a] border-purple-900/30">
                <CardContent className="p-8 text-center">
                  <Shield className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                  <p className="text-gray-500 text-sm">왼쪽 목록에서 KYC 신청을 선택하세요.</p>
                </CardContent>
              </Card>
            )}

            {/* 수동 티켓 지급 */}
            <Card className="bg-[#12122a] border-purple-900/30 mt-4">
              <CardHeader className="pb-3">
                <CardTitle className="text-white text-sm flex items-center gap-2">
                  <Ticket className="w-4 h-4 text-yellow-400" />
                  수동 티켓 지급
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  value={grantWallet}
                  onChange={e => setGrantWallet(e.target.value)}
                  placeholder="지갑 주소 (0x...)"
                  className="bg-white/5 border-white/10 text-white text-sm"
                />
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min={1}
                    max={10}
                    value={grantCount}
                    onChange={e => setGrantCount(parseInt(e.target.value) || 1)}
                    className="bg-white/5 border-white/10 text-white text-sm w-20"
                  />
                  <Button
                    onClick={() => grantTicketMutation.mutate({ walletAddress: grantWallet, count: grantCount })}
                    disabled={!grantWallet || grantTicketMutation.isPending}
                    className="flex-1 bg-yellow-600 hover:bg-yellow-700 text-sm"
                  >
                    {grantTicketMutation.isPending ? "지급 중..." : `티켓 ${grantCount}장 지급`}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
