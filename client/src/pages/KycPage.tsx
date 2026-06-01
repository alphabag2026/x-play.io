import { useState, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { useAccount } from "wagmi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Shield, CheckCircle, Clock, XCircle, Upload, Gift, Star, ChevronRight } from "lucide-react";
import { useLocation } from "wouter";

export default function KycPage() {
  const { address: walletAddress } = useAccount();
  const [, navigate] = useLocation();

  const [form, setForm] = useState({
    fullName: "",
    phoneNumber: "",
    kakaoId: "",
    telegramId: "",
  });
  const [passportFile, setPassportFile] = useState<File | null>(null);
  const [passportPreview, setPassportPreview] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: kycData, refetch } = trpc.kyc.getMyKyc.useQuery(
    { walletAddress: walletAddress ?? "" },
    { enabled: !!walletAddress }
  );

  const submitKyc = trpc.kyc.submitKyc.useMutation({
    onSuccess: () => {
      toast.success("KYC 신청 완료 - 심사 후 결과를 알려드립니다. 승인 시 돌림판 티켓이 지급됩니다.");
      refetch();
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("5MB 이하 이미지만 업로드 가능합니다.");
      return;
    }
    setPassportFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setPassportPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletAddress) {
      toast.error("먼저 지갑을 연결해주세요.");
      return;
    }
    if (!form.fullName || !form.phoneNumber) {
      toast.error("이름과 전화번호는 필수입니다.");
      return;
    }
    setIsSubmitting(true);
    try {
      let passportBase64: string | undefined;
      let passportMimeType: string | undefined;
      if (passportFile) {
        passportBase64 = passportPreview ?? undefined;
        passportMimeType = passportFile.type;
      }
      await submitKyc.mutateAsync({
        walletAddress,
        fullName: form.fullName,
        phoneNumber: form.phoneNumber,
        kakaoId: form.kakaoId || undefined,
        telegramId: form.telegramId || undefined,
        passportBase64,
        passportMimeType,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const statusConfig = {
    pending:  { label: "심사 중",    icon: Clock,        color: "text-yellow-400", bg: "bg-yellow-400/10 border-yellow-400/30" },
    approved: { label: "인증 완료",  icon: CheckCircle,  color: "text-green-400",  bg: "bg-green-400/10 border-green-400/30"  },
    rejected: { label: "거절됨",     icon: XCircle,      color: "text-red-400",    bg: "bg-red-400/10 border-red-400/30"      },
  };

  if (!walletAddress) {
    return (
      <div className="min-h-screen bg-[#0a0a1a] flex items-center justify-center p-4">
        <Card className="bg-[#12122a] border-purple-900/30 max-w-sm w-full text-center p-8">
          <Shield className="w-12 h-12 text-purple-400 mx-auto mb-4" />
          <h2 className="text-white text-xl font-bold mb-2">지갑 연결 필요</h2>
          <p className="text-gray-400 text-sm mb-4">KYC 인증을 위해 먼저 지갑을 연결해주세요.</p>
          <Button onClick={() => navigate("/")} className="bg-purple-600 hover:bg-purple-700">메인으로 돌아가기</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a1a] text-white">
      {/* 헤더 */}
      <div className="bg-gradient-to-r from-purple-900/40 to-blue-900/40 border-b border-purple-900/30 px-4 py-6">
        <div className="max-w-2xl mx-auto">
          <button onClick={() => navigate("/")} className="text-gray-400 hover:text-white text-sm mb-3 flex items-center gap-1">
            ← 메인으로
          </button>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-purple-600/20 border border-purple-500/30 flex items-center justify-center">
              <Shield className="w-6 h-6 text-purple-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">KYC 인증</h1>
              <p className="text-gray-400 text-sm">신원 인증으로 특별 혜택을 받으세요</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* 혜택 안내 */}
        <Card className="bg-gradient-to-br from-purple-900/30 to-blue-900/20 border-purple-500/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-white flex items-center gap-2 text-lg">
              <Gift className="w-5 h-5 text-yellow-400" />
              KYC 인증 혜택
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                <div className="flex items-center gap-2 mb-1">
                  <Star className="w-4 h-4 text-yellow-400" />
                  <span className="text-white text-sm font-semibold">기본 KYC 완료</span>
                </div>
                <p className="text-gray-300 text-xs">돌림판 티켓 <span className="text-yellow-400 font-bold">+2장</span> 지급</p>
                <p className="text-gray-400 text-xs mt-1">이름, 전화번호, SNS ID 등록</p>
              </div>
              <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                <div className="flex items-center gap-2 mb-1">
                  <Star className="w-4 h-4 text-amber-400" />
                  <span className="text-white text-sm font-semibold">여권 추가 등록</span>
                </div>
                <p className="text-gray-300 text-xs">XP 채굴기 보너스 <span className="text-amber-400 font-bold">10U</span></p>
                <p className="text-gray-400 text-xs mt-1">+ 돌림판 티켓 <span className="text-yellow-400 font-bold">+1장</span> 추가</p>
              </div>
            </div>
            <p className="text-gray-400 text-xs text-center">※ KYC는 선택 사항입니다. 인증 없이도 모든 서비스 이용 가능</p>
          </CardContent>
        </Card>

        {/* 현재 상태 표시 */}
        {kycData && (
          <Card className={`border ${statusConfig[kycData.status].bg}`}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                {(() => {
                  const Icon = statusConfig[kycData.status].icon;
                  return <Icon className={`w-6 h-6 ${statusConfig[kycData.status].color}`} />;
                })()}
                <div>
                  <p className={`font-semibold ${statusConfig[kycData.status].color}`}>
                    {statusConfig[kycData.status].label}
                  </p>
                  {kycData.reviewNote && (
                    <p className="text-gray-400 text-sm mt-1">{kycData.reviewNote}</p>
                  )}
                  {kycData.status === "approved" && (
                    <p className="text-gray-300 text-sm mt-1">
                      돌림판 티켓이 지급되었습니다.
                      {kycData.passportBonusGranted && " 여권 보너스 채굴기도 지급 완료!"}
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* KYC 폼 (승인된 경우 숨김) */}
        {(!kycData || kycData.status === "rejected") && (
          <Card className="bg-[#12122a] border-purple-900/30">
            <CardHeader>
              <CardTitle className="text-white text-lg">
                {kycData?.status === "rejected" ? "KYC 재신청" : "KYC 신청"}
              </CardTitle>
              <CardDescription className="text-gray-400">
                필수 항목을 입력하고 제출하세요. 여권은 선택 사항이지만 추가 보너스를 받을 수 있습니다.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* 필수 항목 */}
                <div>
                  <p className="text-purple-400 text-xs font-semibold uppercase tracking-wider mb-3">필수 항목</p>
                  <div className="space-y-4">
                    <div>
                      <Label className="text-gray-300 text-sm">이름 (실명) *</Label>
                      <Input
                        value={form.fullName}
                        onChange={e => setForm(f => ({ ...f, fullName: e.target.value }))}
                        placeholder="홍길동"
                        className="bg-white/5 border-white/10 text-white mt-1"
                        required
                      />
                    </div>
                    <div>
                      <Label className="text-gray-300 text-sm">전화번호 *</Label>
                      <Input
                        value={form.phoneNumber}
                        onChange={e => setForm(f => ({ ...f, phoneNumber: e.target.value }))}
                        placeholder="+82 10-1234-5678"
                        className="bg-white/5 border-white/10 text-white mt-1"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* 선택 항목 */}
                <div>
                  <p className="text-blue-400 text-xs font-semibold uppercase tracking-wider mb-3">선택 항목 (SNS ID)</p>
                  <div className="space-y-4">
                    <div>
                      <Label className="text-gray-300 text-sm">카카오 ID</Label>
                      <Input
                        value={form.kakaoId}
                        onChange={e => setForm(f => ({ ...f, kakaoId: e.target.value }))}
                        placeholder="kakao_id"
                        className="bg-white/5 border-white/10 text-white mt-1"
                      />
                    </div>
                    <div>
                      <Label className="text-gray-300 text-sm">텔레그램 ID</Label>
                      <Input
                        value={form.telegramId}
                        onChange={e => setForm(f => ({ ...f, telegramId: e.target.value }))}
                        placeholder="@telegram_id"
                        className="bg-white/5 border-white/10 text-white mt-1"
                      />
                    </div>
                  </div>
                </div>

                {/* 여권 업로드 (선택) */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-amber-400 text-xs font-semibold uppercase tracking-wider">여권 업로드 (선택)</p>
                    <Badge className="bg-amber-400/10 text-amber-400 border-amber-400/30 text-xs">+10U 채굴기 보너스</Badge>
                  </div>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-white/10 rounded-lg p-6 text-center cursor-pointer hover:border-amber-400/40 transition-colors"
                  >
                    {passportPreview ? (
                      <div>
                        <img src={passportPreview} alt="여권 미리보기" className="max-h-32 mx-auto rounded object-contain mb-2" />
                        <p className="text-gray-400 text-xs">{passportFile?.name}</p>
                      </div>
                    ) : (
                      <div>
                        <Upload className="w-8 h-8 text-gray-500 mx-auto mb-2" />
                        <p className="text-gray-400 text-sm">여권 사진 업로드</p>
                        <p className="text-gray-500 text-xs mt-1">JPG, PNG (최대 5MB)</p>
                      </div>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleFileChange}
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3"
                >
                  {isSubmitting ? "제출 중..." : "KYC 신청 제출"}
                  {!isSubmitting && <ChevronRight className="w-4 h-4 ml-1" />}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* 심사 중 상태 */}
        {kycData?.status === "pending" && (
          <Card className="bg-[#12122a] border-purple-900/30">
            <CardContent className="p-6 text-center">
              <Clock className="w-10 h-10 text-yellow-400 mx-auto mb-3" />
              <p className="text-white font-semibold mb-1">심사가 진행 중입니다</p>
              <p className="text-gray-400 text-sm">보통 1~3 영업일 내에 결과를 알려드립니다.</p>
              <Button
                variant="outline"
                className="mt-4 border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
                onClick={() => navigate("/spin")}
              >
                돌림판 게임 하러 가기
              </Button>
            </CardContent>
          </Card>
        )}

        {/* 승인 완료 상태 */}
        {kycData?.status === "approved" && (
          <Card className="bg-[#12122a] border-green-500/30">
            <CardContent className="p-6 text-center">
              <CheckCircle className="w-10 h-10 text-green-400 mx-auto mb-3" />
              <p className="text-white font-semibold mb-1">KYC 인증이 완료되었습니다!</p>
              <p className="text-gray-400 text-sm mb-4">돌림판 티켓이 지급되었습니다. 지금 바로 돌려보세요!</p>
              <Button
                className="bg-purple-600 hover:bg-purple-700"
                onClick={() => navigate("/spin")}
              >
                🎡 돌림판 게임 하러 가기
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
