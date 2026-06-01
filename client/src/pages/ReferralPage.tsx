import { useState, useMemo } from "react";
import { trpc } from "@/lib/trpc";
import { useAccount } from "wagmi";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Users, Copy, Share2, Ticket, ChevronLeft, CheckCircle, Clock } from "lucide-react";
import { useLocation } from "wouter";

export default function ReferralPage() {
  const { address: walletAddress } = useAccount();
  const [, navigate] = useLocation();
  const [copied, setCopied] = useState(false);

  const walletInput = useMemo(() => ({ walletAddress: walletAddress ?? "" }), [walletAddress]);

  // 내 봇유저 정보 (inviteCode 포함)
  const { data: portfolio } = trpc.wallet.getPortfolio.useQuery(
    walletInput,
    { enabled: !!walletAddress }
  );

  // 내 스핀 티켓
  const { data: ticketData } = trpc.kyc.getMySpinTickets.useQuery(
    walletInput,
    { enabled: !!walletAddress }
  );

  const inviteCode = (portfolio as any)?.user?.inviteCode ?? "";
  const referralLink = inviteCode
    ? `${window.location.origin}/?ref=${inviteCode}`
    : "";

  const handleCopy = () => {
    if (!referralLink) return;
    navigator.clipboard.writeText(referralLink).then(() => {
      setCopied(true);
      toast.success("초대 링크가 복사되었습니다!");
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleShare = (channel: "telegram" | "kakao" | "twitter" | "whatsapp") => {
    if (!referralLink) {
      toast.error("먼저 지갑을 연결해주세요.");
      return;
    }
    const msg = encodeURIComponent(`🚀 XPlayBot에서 AI 자동 거래로 매일 수익을 받아보세요!\n\n50% USDT 자동 입금 + 50% XUSD 적립\n\n👇 지금 가입하기\n${referralLink}`);
    const urls: Record<string, string> = {
      telegram: `https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${msg}`,
      twitter: `https://twitter.com/intent/tweet?text=${msg}`,
      whatsapp: `https://wa.me/?text=${msg}`,
      kakao: referralLink,
    };
    if (channel === "kakao") {
      navigator.clipboard.writeText(referralLink);
      toast.success("링크가 복사되었습니다. 카카오톡에 붙여넣기 하세요.");
      return;
    }
    window.open(urls[channel], "_blank");
  };

  const available = ticketData?.available ?? 0;
  const usedHistory = ticketData?.history?.filter(t => t.source === "referral_join") ?? [];

  // 초대 통계 계산
  const totalInvited = usedHistory.length;
  const earnedTickets = usedHistory.length;

  return (
    <div className="min-h-screen bg-[#0a0a1a] text-white">
      {/* 헤더 */}
      <div className="bg-gradient-to-r from-purple-900/40 to-blue-900/40 border-b border-purple-900/30 px-4 py-5">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <button onClick={() => navigate("/")} className="text-gray-400 hover:text-white">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <Users className="w-6 h-6 text-purple-400" />
            <h1 className="text-xl font-bold">친구 초대</h1>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        {/* 초대 통계 */}
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: "초대한 친구", value: totalInvited, icon: "👥", color: "text-purple-400" },
            { label: "획득 티켓", value: earnedTickets, icon: "🎟️", color: "text-yellow-400" },
            { label: "남은 티켓", value: available, icon: "🎡", color: "text-green-400" },
          ].map((stat) => (
            <Card key={stat.label} className="bg-[#12122a] border-purple-900/30">
              <CardContent className="p-3 text-center">
                <p className="text-2xl mb-1">{stat.icon}</p>
                <p className={`text-xl font-bold ${stat.color}`}>{stat.value}</p>
                <p className="text-gray-400 text-xs">{stat.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* 초대 링크 */}
        <Card className="bg-[#12122a] border-purple-900/30">
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-base flex items-center gap-2">
              <Share2 className="w-4 h-4 text-purple-400" />
              내 초대 링크
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {walletAddress && inviteCode ? (
              <>
                {/* 링크 표시 */}
                <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                  <p className="text-gray-400 text-xs mb-1">초대 코드</p>
                  <p className="text-purple-400 font-mono font-bold text-lg">{inviteCode}</p>
                  <p className="text-gray-500 text-xs mt-1 break-all">{referralLink}</p>
                </div>

                {/* 복사 버튼 */}
                <Button
                  onClick={handleCopy}
                  className="w-full bg-purple-600 hover:bg-purple-700 font-semibold"
                >
                  {copied ? (
                    <><CheckCircle className="w-4 h-4 mr-2" />복사 완료!</>
                  ) : (
                    <><Copy className="w-4 h-4 mr-2" />링크 복사</>
                  )}
                </Button>

                {/* SNS 공유 */}
                <div>
                  <p className="text-gray-400 text-xs mb-2 text-center">SNS로 공유하기</p>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { channel: "telegram" as const, label: "텔레그램", emoji: "✈️", bg: "bg-blue-600/20 border-blue-500/30 hover:bg-blue-600/30" },
                      { channel: "kakao" as const, label: "카카오톡", emoji: "💬", bg: "bg-yellow-600/20 border-yellow-500/30 hover:bg-yellow-600/30" },
                      { channel: "twitter" as const, label: "트위터", emoji: "🐦", bg: "bg-sky-600/20 border-sky-500/30 hover:bg-sky-600/30" },
                      { channel: "whatsapp" as const, label: "WhatsApp", emoji: "📱", bg: "bg-green-600/20 border-green-500/30 hover:bg-green-600/30" },
                    ].map((s) => (
                      <button
                        key={s.channel}
                        onClick={() => handleShare(s.channel)}
                        className={`flex flex-col items-center gap-1 rounded-lg p-2 border text-center transition-colors ${s.bg}`}
                      >
                        <span className="text-xl">{s.emoji}</span>
                        <span className="text-gray-300 text-xs">{s.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center py-4">
                <p className="text-gray-400 text-sm">지갑을 연결하면 초대 링크가 생성됩니다.</p>
                <Button
                  variant="outline"
                  className="mt-3 border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
                  onClick={() => navigate("/")}
                >
                  메인으로 돌아가기
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 보상 안내 */}
        <Card className="bg-gradient-to-br from-purple-900/20 to-blue-900/10 border-purple-500/20">
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-base flex items-center gap-2">
              <Ticket className="w-4 h-4 text-yellow-400" />
              초대 보상 안내
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-start gap-3 bg-white/5 rounded-lg p-3">
              <span className="text-2xl">👥</span>
              <div>
                <p className="text-white text-sm font-semibold">친구 가입 완료 시</p>
                <p className="text-gray-400 text-xs">초대한 친구가 회원가입을 완료하면</p>
                <Badge className="mt-1 bg-yellow-400/10 text-yellow-400 border-yellow-400/30">돌림판 티켓 +1장</Badge>
              </div>
            </div>
            <div className="flex items-start gap-3 bg-white/5 rounded-lg p-3">
              <span className="text-2xl">🛡️</span>
              <div>
                <p className="text-white text-sm font-semibold">친구 KYC 인증 완료 시</p>
                <p className="text-gray-400 text-xs">초대한 친구가 KYC 인증까지 완료하면</p>
                <Badge className="mt-1 bg-purple-400/10 text-purple-400 border-purple-400/30">돌림판 티켓 +1장 추가</Badge>
              </div>
            </div>
            <p className="text-gray-500 text-xs text-center">※ 돌림판 티켓으로 XUSD, USDT, 채굴기 등 다양한 상품을 획득할 수 있습니다</p>
          </CardContent>
        </Card>

        {/* 초대 내역 */}
        {usedHistory.length > 0 && (
          <Card className="bg-[#12122a] border-purple-900/30">
            <CardHeader className="pb-3">
              <CardTitle className="text-white text-base">초대 내역</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {usedHistory.slice(0, 10).map((ticket) => (
                  <div key={ticket.id} className="flex items-center justify-between text-sm bg-white/5 rounded-lg px-3 py-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-green-400" />
                      <span className="text-gray-300 font-mono text-xs">
                        {ticket.sourceRef ? `${ticket.sourceRef.slice(0, 6)}...${ticket.sourceRef.slice(-4)}` : "친구"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge className="bg-yellow-400/10 text-yellow-400 border-yellow-400/30 text-xs">티켓 +1</Badge>
                      <span className="text-gray-500 text-xs">{new Date(ticket.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* 돌림판 바로가기 */}
        <Button
          className="w-full bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700 font-bold py-4"
          onClick={() => navigate("/spin")}
        >
          🎡 돌림판 게임 하러 가기 ({available}장 보유)
        </Button>
      </div>
    </div>
  );
}
