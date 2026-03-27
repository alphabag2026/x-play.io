import { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { ArrowLeft, Wallet, CheckCircle, AlertTriangle, Copy, ExternalLink, Shield, Loader2 } from "lucide-react";

const WALLET_TOKEN_KEY = "xplaybot_wallet_token";
function getStoredToken() {
  try { return localStorage.getItem(WALLET_TOKEN_KEY) || ""; } catch { return ""; }
}

export default function RevenueAddress() {
  const [, navigate] = useLocation();
  const token = getStoredToken();
  const [newAddress, setNewAddress] = useState("");
  const [isEditing, setIsEditing] = useState(false);

  const { data: profile, isLoading, refetch } = trpc.wallet.getProfile.useQuery(undefined, {
    enabled: !!token, retry: false,
  });

  const updateAddress = trpc.wallet.updateReceiveAddress.useMutation({
    onSuccess: () => {
      toast.success("수익 주소가 업데이트되었습니다.");
      setIsEditing(false);
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  useEffect(() => {
    if (profile?.receiveAddress) setNewAddress(profile.receiveAddress);
  }, [profile?.receiveAddress]);

  if (!token) { navigate("/"); return null; }

  const currentAddr = profile?.receiveAddress;
  const isValidAddress = /^0x[a-fA-F0-9]{40}$/.test(newAddress);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      {/* Header */}
      <header className="border-b border-gray-800/60 px-4 sm:px-6 py-3 flex items-center gap-3 backdrop-blur-sm bg-[#0a0a0f]/80 sticky top-0 z-40">
        <button onClick={() => navigate("/dashboard")} className="text-gray-400 hover:text-white transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <Wallet className="w-5 h-5 text-pink-400" />
          <h1 className="font-bold text-lg">수익 주소 설정</h1>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Info Banner */}
        <Card className="bg-gradient-to-r from-pink-900/20 to-purple-900/20 border-pink-800/30">
          <CardContent className="p-4 flex items-start gap-3">
            <Shield className="w-5 h-5 text-pink-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-white text-sm font-medium">수익 수신 주소</p>
              <p className="text-gray-400 text-xs mt-1">
                봇 수익이 자동으로 전송되는 지갑 주소입니다. BSC(BNB Smart Chain) 네트워크의 USDT 수신이 가능한 주소를 입력해 주세요.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Current Address */}
        <Card className="bg-[#111118] border-gray-800/50">
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-white text-sm font-medium">현재 수익 주소</h3>
              {currentAddr ? (
                <Badge className="bg-green-900/30 text-green-400 border border-green-800/40 text-[10px]">
                  <CheckCircle className="w-3 h-3 mr-1" /> 설정됨
                </Badge>
              ) : (
                <Badge className="bg-yellow-900/30 text-yellow-400 border border-yellow-800/40 text-[10px]">
                  <AlertTriangle className="w-3 h-3 mr-1" /> 미설정
                </Badge>
              )}
            </div>

            {currentAddr ? (
              <div className="bg-[#0d0d18] rounded-lg p-3 flex items-center justify-between">
                <span className="text-gray-300 font-mono text-sm break-all">{currentAddr}</span>
                <div className="flex items-center gap-2 shrink-0 ml-2">
                  <button onClick={() => { navigator.clipboard.writeText(currentAddr); toast.success("주소 복사됨"); }}
                    className="text-gray-500 hover:text-white transition-colors">
                    <Copy className="w-4 h-4" />
                  </button>
                  <a href={`https://bscscan.com/address/${currentAddr}`} target="_blank" rel="noopener noreferrer"
                    className="text-gray-500 hover:text-yellow-400 transition-colors">
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="bg-[#0d0d18] rounded-lg p-4 text-center">
                <AlertTriangle className="w-8 h-8 text-yellow-500 mx-auto mb-2" />
                <p className="text-gray-400 text-sm">수익 주소가 설정되지 않았습니다.</p>
                <p className="text-gray-500 text-xs mt-1">수익을 받으려면 주소를 설정해 주세요.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Edit Address */}
        <Card className="bg-[#111118] border-gray-800/50">
          <CardContent className="p-5 space-y-4">
            <h3 className="text-white text-sm font-medium">{currentAddr ? "주소 변경" : "주소 설정"}</h3>
            <div className="space-y-3">
              <Input
                value={newAddress}
                onChange={(e) => setNewAddress(e.target.value)}
                placeholder="0x... (BSC 네트워크 USDT 주소)"
                className="bg-[#0d0d18] border-gray-800 text-white font-mono text-sm"
              />
              {newAddress && !isValidAddress && (
                <p className="text-red-400 text-xs flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> 올바른 이더리움/BSC 주소 형식이 아닙니다 (0x + 40자 hex)
                </p>
              )}
              {newAddress && isValidAddress && (
                <p className="text-green-400 text-xs flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" /> 유효한 주소 형식입니다
                </p>
              )}
              <Button
                onClick={() => updateAddress.mutate({ address: newAddress })}
                disabled={!isValidAddress || updateAddress.isPending || newAddress === currentAddr}
                className="w-full bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-700 hover:to-purple-700 text-white"
              >
                {updateAddress.isPending ? (
                  <><Loader2 className="w-4 h-4 animate-spin mr-2" /> 저장 중...</>
                ) : (
                  <><Wallet className="w-4 h-4 mr-2" /> {currentAddr ? "주소 변경" : "주소 설정"}</>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Network Info */}
        <Card className="bg-[#111118] border-gray-800/50">
          <CardContent className="p-5">
            <h3 className="text-white text-sm font-medium mb-3">네트워크 정보</h3>
            <div className="space-y-2">
              {[
                { label: "네트워크", value: "BNB Smart Chain (BSC)" },
                { label: "토큰", value: "USDT (BEP-20)" },
                { label: "최소 분배 금액", value: "5 USDT" },
                { label: "분배 주기", value: "매일 자동" },
              ].map((info) => (
                <div key={info.label} className="flex items-center justify-between py-1.5 border-b border-gray-800/30 last:border-0">
                  <span className="text-gray-500 text-xs">{info.label}</span>
                  <span className="text-gray-300 text-xs font-medium">{info.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
