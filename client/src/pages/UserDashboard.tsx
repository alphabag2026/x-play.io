import { useState, useEffect } from "react";
import { useAccount, useSignMessage, useDisconnect } from "wagmi";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { useLocation } from "wouter";
import { Copy, Share2, Users, Gift } from "lucide-react";

const WALLET_TOKEN_KEY = "xplaybot_wallet_token";

function getStoredToken() {
  try { return localStorage.getItem(WALLET_TOKEN_KEY) || ""; } catch { return ""; }
}
function setStoredToken(token: string) {
  try { localStorage.setItem(WALLET_TOKEN_KEY, token); } catch {}
}
function clearStoredToken() {
  try { localStorage.removeItem(WALLET_TOKEN_KEY); } catch {}
}

export default function UserDashboard() {
  const { address, isConnected } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const { disconnect } = useDisconnect();
  const [, navigate] = useLocation();

  const [walletToken, setWalletToken] = useState(getStoredToken);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [showSubscribeModal, setShowSubscribeModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<number | null>(null);
  const [subscribeAmount, setSubscribeAmount] = useState("");
  const [nickname, setNickname] = useState("");
  const [editingNickname, setEditingNickname] = useState(false);

  const getNonce = trpc.wallet.getNonce.useMutation();
  const verifySignature = trpc.wallet.verifySignature.useMutation();
  const updateNickname = trpc.wallet.updateNickname.useMutation();
  const subscribe = trpc.wallet.subscribe.useMutation();

  const { data: profile, refetch: refetchProfile } = trpc.wallet.getProfile.useQuery(undefined, {
    enabled: !!walletToken,
    retry: false,
  });
  const { data: products } = trpc.wallet.getBotProducts.useQuery();
  const { data: subscriptions, refetch: refetchSubs } = trpc.wallet.getMySubscriptions.useQuery(undefined, {
    enabled: !!walletToken,
    retry: false,
  });
  const { data: earnings, refetch: refetchEarnings } = trpc.wallet.getMyEarnings.useQuery(undefined, {
    enabled: !!walletToken,
    retry: false,
  });

  // Auto-authenticate when wallet connects
  useEffect(() => {
    if (isConnected && address && !walletToken) {
      handleAuthenticate();
    }
  }, [isConnected, address]);

  // Redirect to home if not connected
  useEffect(() => {
    if (!isConnected) {
      navigate("/");
    }
  }, [isConnected]);

  async function handleAuthenticate() {
    if (!address) return;
    setIsAuthenticating(true);
    try {
      const { nonce } = await getNonce.mutateAsync({ address });
      const message = `XPlayBot Authentication\nAddress: ${address}\nNonce: ${nonce}\nTimestamp: ${Date.now()}`;
      const signature = await signMessageAsync({ message });
      const result = await verifySignature.mutateAsync({ address, signature });
      setStoredToken(result.sessionToken);
      setWalletToken(result.sessionToken);
      setNickname(result.user.nickname || "");
      toast.success(`✅ 로그인 성공 - 환영합니다! UID: ${result.user.uid}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Authentication failed";
      toast.error(`인증 실패: ${msg}`);
    } finally {
      setIsAuthenticating(false);
    }
  }

  async function handleLogout() {
    clearStoredToken();
    setWalletToken("");
    disconnect();
    navigate("/");
  }

  async function handleSaveNickname() {
    if (!nickname.trim()) return;
    try {
      await updateNickname.mutateAsync({ nickname: nickname.trim() });
      await refetchProfile();
      setEditingNickname(false);
      toast.success("닉네임 저장 완료");
    } catch {
      toast.error("저장 실패");
    }
  }

  async function handleSubscribe() {
    if (!selectedProduct || !subscribeAmount) return;
    try {
      const result = await subscribe.mutateAsync({
        productId: selectedProduct,
        amount: subscribeAmount,
      });
      toast.success(`🤖 구독 활성화 - 주문 ID: ${result.orderId}`);
      setShowSubscribeModal(false);
      setSubscribeAmount("");
      setSelectedProduct(null);
      await refetchSubs();
      await refetchProfile();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "구독 실패";
      toast.error(`구독 실패: ${msg}`);
    }
  }

  const shortAddr = address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "";

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <p className="text-gray-400">지갑을 연결해 주세요.</p>
      </div>
    );
  }

  if (!walletToken) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <Card className="bg-[#111118] border-gray-800 w-80">
          <CardHeader>
            <CardTitle className="text-white text-center">서명 인증 필요</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-gray-400 text-sm text-center">
              지갑 서명으로 신원을 확인합니다.<br />가스비가 발생하지 않습니다.
            </p>
            <Button
              className="w-full bg-red-600 hover:bg-red-700 text-white"
              onClick={handleAuthenticate}
              disabled={isAuthenticating}
            >
              {isAuthenticating ? "서명 요청 중..." : "서명으로 로그인"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center text-sm font-bold">X</div>
          <span className="font-bold text-lg">XPlayBot</span>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant="outline" className="border-green-500 text-green-400 text-xs">
            🟢 {shortAddr}
          </Badge>
          <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white" onClick={handleLogout}>
            로그아웃
          </Button>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        {/* Profile Card */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-[#111118] border-gray-800 md:col-span-1">
            <CardHeader>
              <CardTitle className="text-white text-sm font-medium text-gray-400">내 프로필</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-center">
                <div className="w-16 h-16 bg-gradient-to-br from-red-600 to-orange-500 rounded-full flex items-center justify-center text-2xl mx-auto mb-3">
                  {profile?.nickname ? profile.nickname[0].toUpperCase() : "?"}
                </div>
                {editingNickname ? (
                  <div className="flex gap-2">
                    <Input
                      value={nickname}
                      onChange={e => setNickname(e.target.value)}
                      placeholder="닉네임 입력"
                      className="bg-gray-900 border-gray-700 text-white text-sm h-8"
                    />
                    <Button size="sm" className="bg-red-600 hover:bg-red-700 h-8 px-3" onClick={handleSaveNickname}>저장</Button>
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-white font-medium">{profile?.nickname || "닉네임 없음"}</span>
                    <button onClick={() => setEditingNickname(true)} className="text-gray-500 hover:text-gray-300 text-xs">✏️</button>
                  </div>
                )}
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">UID</span>
                  <span className="text-gray-300 font-mono">{profile?.uid}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">레벨</span>
                  <Badge className="bg-red-900/50 text-red-300 text-xs">Lv.{profile?.level ?? 0}</Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">초대코드</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-yellow-400 font-mono text-xs">{profile?.inviteCode}</span>
                    <button
                      onClick={() => {
                        const inviteUrl = `${window.location.origin}/#/?ref=${profile?.inviteCode}`;
                        navigator.clipboard.writeText(inviteUrl).then(() => toast.success("초대 링크 복사 완료!"));
                      }}
                      className="text-gray-500 hover:text-yellow-400 transition-colors p-0.5 rounded"
                      title="초대 링크 복사"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Stats */}
          <div className="md:col-span-2 grid grid-cols-2 gap-4">
            <Card className="bg-[#111118] border-gray-800">
              <CardContent className="pt-6">
                <p className="text-gray-400 text-sm mb-1">총 수익</p>
                <p className="text-2xl font-bold text-green-400">
                  {parseFloat(earnings?.total || "0").toFixed(4)} <span className="text-sm text-gray-500">USDT</span>
                </p>
              </CardContent>
            </Card>
            <Card className="bg-[#111118] border-gray-800">
              <CardContent className="pt-6">
                <p className="text-gray-400 text-sm mb-1">활성 구독</p>
                <p className="text-2xl font-bold text-blue-400">
                  {subscriptions?.filter(s => s.status === "active").length ?? 0} <span className="text-sm text-gray-500">개</span>
                </p>
              </CardContent>
            </Card>
            <Card className="bg-[#111118] border-gray-800">
              <CardContent className="pt-6">
                <p className="text-gray-400 text-sm mb-1">총 투자금</p>
                <p className="text-2xl font-bold text-white">
                  {subscriptions?.filter(s => s.status === "active").reduce((acc, s) => acc + parseFloat(s.amount), 0).toFixed(2) ?? "0.00"} <span className="text-sm text-gray-500">USDT</span>
                </p>
              </CardContent>
            </Card>
            <Card className="bg-[#111118] border-gray-800">
              <CardContent className="pt-6">
                <p className="text-gray-400 text-sm mb-1">일일 수익률</p>
                <p className="text-2xl font-bold text-yellow-400">
                  {subscriptions?.filter(s => s.status === "active")[0]?.dailyRoi ?? "0"}% <span className="text-sm text-gray-500">/일</span>
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Referral Section */}
        <Card className="bg-gradient-to-br from-[#1a0a3e] to-[#0d1228] border-[#7c5cbf]/40">
          <CardContent className="py-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#7c5cbf]/20 border border-[#7c5cbf]/40 flex items-center justify-center">
                  <Gift className="w-6 h-6 text-[#a78bfa]" />
                </div>
                <div>
                  <h3 className="text-white font-bold text-base">친구 초대하고 보너스 받기</h3>
                  <p className="text-[#9080c0] text-sm mt-0.5">친구가 봇을 구독하면 수익의 5%를 추천 보너스로 받습니다</p>
                </div>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="flex-1 sm:w-64 bg-[#08061280] border border-[#2a1f4e] rounded-lg px-3 py-2">
                  <p className="text-[#6050a0] text-xs mb-0.5">내 초대 링크</p>
                  <p className="text-yellow-400 font-mono text-xs truncate">
                    {window.location.origin}/#/?ref={profile?.inviteCode}
                  </p>
                </div>
                <Button
                  size="sm"
                  onClick={() => {
                    const inviteUrl = `${window.location.origin}/#/?ref=${profile?.inviteCode}`;
                    navigator.clipboard.writeText(inviteUrl).then(() => toast.success("✅ 초대 링크가 복사되었습니다!"));
                  }}
                  className="bg-gradient-to-r from-[#7c5cbf] to-[#4f8ef7] text-white border-0 shrink-0"
                >
                  <Copy className="w-4 h-4 mr-1.5" />복사
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const inviteUrl = `${window.location.origin}/#/?ref=${profile?.inviteCode}`;
                    const text = `XPlay AI 봇으로 수익을 창출하세요! 🤖\n내 초대 링크: ${inviteUrl}`;
                    if (navigator.share) {
                      navigator.share({ title: 'XPlay 초대', text, url: inviteUrl });
                    } else {
                      window.open(`https://t.me/share/url?url=${encodeURIComponent(inviteUrl)}&text=${encodeURIComponent(text)}`, '_blank');
                    }
                  }}
                  className="border-[#3a2a6e] text-[#b8a8e8] hover:bg-[#7c5cbf]/10 shrink-0"
                >
                  <Share2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Bot Products */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-white">봇 제품 구독</h2>
          </div>
          {!products || products.length === 0 ? (
            <Card className="bg-[#111118] border-gray-800">
              <CardContent className="py-12 text-center text-gray-500">
                등록된 봇 제품이 없습니다. 관리자에게 문의하세요.
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {products.map(product => (
                <Card key={product.id} className="bg-[#111118] border-gray-800 hover:border-red-800 transition-colors">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-white text-base">{product.nameKo || product.name}</CardTitle>
                      <Badge className="bg-green-900/50 text-green-400 text-xs">활성</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-500">일일 ROI</span>
                        <span className="text-green-400 font-bold">{product.dailyRoi}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">총 ROI</span>
                        <span className="text-yellow-400 font-bold">{product.totalRoi}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">사이클</span>
                        <span className="text-white">{product.cycleDays}일</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">투자 범위</span>
                        <span className="text-white text-xs">{parseFloat(product.minAmount).toFixed(0)}~{parseFloat(product.maxAmount).toFixed(0)} USDT</span>
                      </div>
                    </div>
                    <Button
                      className="w-full bg-red-600 hover:bg-red-700 text-white text-sm"
                      onClick={() => { setSelectedProduct(product.id); setShowSubscribeModal(true); }}
                    >
                      구독 신청
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* My Subscriptions */}
        <div>
          <h2 className="text-lg font-bold text-white mb-4">내 구독 목록</h2>
          {!subscriptions || subscriptions.length === 0 ? (
            <Card className="bg-[#111118] border-gray-800">
              <CardContent className="py-8 text-center text-gray-500 text-sm">
                아직 구독 내역이 없습니다.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {subscriptions.map(sub => (
                <Card key={sub.id} className="bg-[#111118] border-gray-800">
                  <CardContent className="py-4">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div>
                        <p className="text-white font-medium text-sm">{sub.productNameKo || sub.productName || "봇 구독"}</p>
                        <p className="text-gray-500 text-xs font-mono">{sub.orderId}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-white font-bold">{parseFloat(sub.amount).toFixed(2)} USDT</p>
                        <p className="text-green-400 text-xs">+{sub.dailyRoi}%/일</p>
                      </div>
                      <div className="text-right">
                        <p className="text-gray-400 text-xs">수익</p>
                        <p className="text-yellow-400 font-bold">{parseFloat(sub.totalEarned || "0").toFixed(4)} USDT</p>
                      </div>
                      <Badge className={
                        sub.status === "active" ? "bg-green-900/50 text-green-400" :
                        sub.status === "completed" ? "bg-gray-700 text-gray-400" :
                        "bg-yellow-900/50 text-yellow-400"
                      }>
                        {sub.status === "active" ? "운영중" : sub.status === "completed" ? "완료" : sub.status}
                      </Badge>
                    </div>
                    {sub.expiresAt && (
                      <p className="text-gray-600 text-xs mt-2">
                        만료: {new Date(sub.expiresAt).toLocaleDateString()}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Earnings History */}
        {earnings && earnings.history.length > 0 && (
          <div>
            <h2 className="text-lg font-bold text-white mb-4">수익 내역</h2>
            <Card className="bg-[#111118] border-gray-800">
              <CardContent className="pt-4">
                <div className="space-y-2">
                  {earnings.history.slice(0, 20).map(item => (
                    <div key={item.id} className="flex items-center justify-between py-2 border-b border-gray-800 last:border-0">
                      <div>
                        <p className="text-white text-sm">{item.type === "daily" ? "일일 수익" : item.type === "referral" ? "추천 수익" : "보너스"}</p>
                        <p className="text-gray-500 text-xs">{new Date(item.createdAt).toLocaleDateString()}</p>
                      </div>
                      <p className="text-green-400 font-bold">+{parseFloat(item.amount).toFixed(4)} USDT</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Subscribe Modal */}
      <Dialog open={showSubscribeModal} onOpenChange={setShowSubscribeModal}>
        <DialogContent className="bg-[#111118] border-gray-800 text-white">
          <DialogHeader>
            <DialogTitle>봇 구독 신청</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {selectedProduct && products && (() => {
              const p = products.find(x => x.id === selectedProduct);
              if (!p) return null;
              return (
                <div className="bg-gray-900 rounded-lg p-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">제품</span>
                    <span className="text-white">{p.nameKo || p.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">일일 ROI</span>
                    <span className="text-green-400">{p.dailyRoi}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">투자 범위</span>
                    <span className="text-white">{parseFloat(p.minAmount).toFixed(0)} ~ {parseFloat(p.maxAmount).toFixed(0)} USDT</span>
                  </div>
                </div>
              );
            })()}
            <div>
              <label className="text-sm text-gray-400 mb-1 block">투자 금액 (USDT)</label>
              <Input
                type="number"
                value={subscribeAmount}
                onChange={e => setSubscribeAmount(e.target.value)}
                placeholder="투자 금액 입력"
                className="bg-gray-900 border-gray-700 text-white"
              />
            </div>
            <Button
              className="w-full bg-red-600 hover:bg-red-700 text-white"
              onClick={handleSubscribe}
              disabled={subscribe.isPending}
            >
              {subscribe.isPending ? "처리 중..." : "구독 확인"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
