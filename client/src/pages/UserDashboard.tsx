import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useAccount, useSignMessage, useDisconnect } from "wagmi";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import NotificationPreferencesPanel from "@/components/NotificationPreferencesPanel";
import CompactTradeMonitor from "@/components/CompactTradeMonitor";
import { DynamicSheetBackground } from "@/components/DynamicBackground";
import { useLocation } from "wouter";
import { useRealtime } from "@/hooks/useRealtime";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Line, ComposedChart,
  PieChart, Pie, Cell
} from "recharts";
import {
  Copy, Share2, Users, Gift, Bot, TrendingUp, Wallet, History,
  ChevronRight, ChevronDown, ChevronUp, ArrowLeft, Zap, Cpu, Flame, CheckCircle, X,
  DollarSign, BarChart3, UserPlus, Shield, Settings, Clock, GitBranch, Download, Bell, PieChart as PieChartIcon
} from "lucide-react";

const WALLET_TOKEN_KEY = "xplaybot_wallet_token";
const DEMO_TOKEN = "DEMO_MODE";

function isDemoMode(): boolean {
  try {
    const hash = window.location.hash || "";
    // Match /#/demo path or any hash containing demo=true
    return hash === "#/demo" || hash.startsWith("#/demo?") || hash.startsWith("#/demo/") || hash.includes("demo=true") || hash.includes("demo=1");
  } catch { return false; }
}

function getStoredToken() {
  try {
    if (isDemoMode()) {
      // Must set localStorage immediately so main.tsx getWalletToken() picks it up for tRPC headers
      localStorage.setItem(WALLET_TOKEN_KEY, DEMO_TOKEN);
      return DEMO_TOKEN;
    }
    return localStorage.getItem(WALLET_TOKEN_KEY) || "";
  } catch { return ""; }
}
function setStoredToken(token: string) {
  try { localStorage.setItem(WALLET_TOKEN_KEY, token); } catch {}
}
function clearStoredToken() {
  try { localStorage.removeItem(WALLET_TOKEN_KEY); } catch {}
}

type PanelType = "bot-subscribe" | "community" | "team-revenue" | "my-earnings" | "order-history" | "wallet-settings" | "refund" | "level-progress" | null;

export default function UserDashboard() {
  const { address, isConnected } = useAccount();
  const { signMessageAsync } = useSignMessage();
  const { disconnect } = useDisconnect();
  const [, navigate] = useLocation();
  const demoMode = isDemoMode();

  const [walletToken, setWalletToken] = useState(() => demoMode ? DEMO_TOKEN : getStoredToken());
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [activePanel, setActivePanel] = useState<PanelType>(null);
  const [selectedProduct, setSelectedProduct] = useState<number | null>(null);
  const [subscribeAmount, setSubscribeAmount] = useState("");
  const [nickname, setNickname] = useState("");
  const [editingNickname, setEditingNickname] = useState(false);
  const [receiveAddr, setReceiveAddr] = useState("");
  const [editingAddr, setEditingAddr] = useState(false);
  const [paymentStep, setPaymentStep] = useState<"select" | "payment" | "txhash" | "done">("select");
  const [pendingOrderId, setPendingOrderId] = useState("");
  const [txHashInput, setTxHashInput] = useState("");
  const [chartDays, setChartDays] = useState(30);
  const [tradingTerminalBot, setTradingTerminalBot] = useState<string | null>(null);

  const getNonce = trpc.wallet.getNonce.useMutation();
  const verifySignature = trpc.wallet.verifySignature.useMutation();
  const updateNickname = trpc.wallet.updateNickname.useMutation();
  const updateReceiveAddress = trpc.wallet.updateReceiveAddress.useMutation();
  const subscribe = trpc.wallet.subscribe.useMutation();
  const submitPayment = trpc.wallet.submitPayment.useMutation();
  const { data: paymentInfo } = trpc.wallet.getPaymentInfo.useQuery();

  const { data: profile, refetch: refetchProfile } = trpc.wallet.getProfile.useQuery(undefined, {
    enabled: !!walletToken, retry: false,
  });
  const { data: products } = trpc.wallet.getBotProducts.useQuery();
  const { data: subscriptions, refetch: refetchSubs } = trpc.wallet.getMySubscriptions.useQuery(undefined, {
    enabled: !!walletToken, retry: false,
  });
  const { data: earnings, refetch: refetchEarnings } = trpc.wallet.getMyEarnings.useQuery(undefined, {
    enabled: !!walletToken, retry: false,
  });
  const { data: community } = trpc.wallet.getMyCommunity.useQuery(undefined, {
    enabled: !!walletToken && (activePanel === "community" || activePanel === "team-revenue"),
    retry: false,
  });
  const { data: earningsBreakdown } = trpc.wallet.getEarningsBreakdown.useQuery(undefined, {
    enabled: !!walletToken && activePanel === "my-earnings",
    retry: false,
  });
  const chartDaysInput = useMemo(() => ({ days: chartDays }), [chartDays]);
  const { data: earningsTrend } = trpc.wallet.getEarningsTrend.useQuery(chartDaysInput, {
    enabled: !!walletToken && activePanel === "my-earnings",
    retry: false,
  });
  // 실시간 수익 알림
  useRealtime({
    userUid: profile?.uid,
    onRewardDistributed: (reward) => {
      toast.success(`💰 수익 발급! +$${parseFloat(reward.amount).toFixed(4)} (${reward.type})`, {
        duration: 8000,
        description: `주문: ${reward.orderId}`,
      });
      refetchEarnings();
      refetchProfile();
    },
  });

  // 포트폴리오 데이터
  const portfolioInput = useMemo(() => ({ walletAddress: demoMode ? "0xdemo" : (address || "") }), [address, demoMode]);
  const { data: portfolioData } = trpc.wallet.getPortfolio.useQuery(portfolioInput, {
    enabled: !!walletToken && (demoMode || !!address),
    retry: false,
  });
  // 알림 데이터
  const notifInput = useMemo(() => ({ walletAddress: demoMode ? "0xdemo" : (address || "") }), [address, demoMode]);
  const { data: notifData, refetch: refetchNotifs } = trpc.wallet.getNotifications.useQuery(notifInput, {
    enabled: !!walletToken && (demoMode || !!address),
    retry: false,
    refetchInterval: 60000,
  });
  const markRead = trpc.wallet.markNotificationsRead.useMutation();
  const [showNotifPanel, setShowNotifPanel] = useState(false);

  // 자동 갱신 토글
  const toggleAutoRenew = trpc.wallet.toggleAutoRenew.useMutation({
    onSuccess: (data) => {
      toast.success(data.autoRenew ? "자동 갱신 활성화" : "자동 갱신 비활성화");
      refetchProfile();
    },
  });
  // 레벨 한도 조회
  const { data: levelLimit } = trpc.wallet.getMyLevelLimit.useQuery(undefined, {
    enabled: !!walletToken,
    retry: false,
  });
  // 레벨 승급 진행률
  const { data: levelProgress } = trpc.wallet.getLevelProgress.useQuery(undefined, {
    enabled: !!walletToken && activePanel === "level-progress",
    retry: false,
  });
  // 환급 신청
  const requestRefund = trpc.wallet.requestRefund.useMutation({
    onSuccess: () => {
      toast.success("환급 신청이 접수되었습니다.");
      refetchRefunds();
    },
    onError: (err) => toast.error(err.message),
  });
  const { data: myRefunds, refetch: refetchRefunds } = trpc.wallet.getMyRefunds.useQuery(undefined, {
    enabled: !!walletToken && activePanel === "refund",
    retry: false,
  });
  const [refundReason, setRefundReason] = useState("");

  const { data: communityTree } = trpc.wallet.getCommunityTree.useQuery(undefined, {
    enabled: !!walletToken && activePanel === "community",
    retry: false,
  });
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const toggleNode = (uid: string) => {
    setExpandedNodes(prev => {
      const next = new Set(prev);
      if (next.has(uid)) next.delete(uid); else next.add(uid);
      return next;
    });
  };

  useEffect(() => {
    if (!demoMode && isConnected && address && !walletToken) handleAuthenticate();
  }, [isConnected, address, demoMode]);

  useEffect(() => {
    if (!demoMode && !isConnected) navigate("/");
  }, [isConnected, demoMode]);

  // Demo mode: set token in localStorage so tRPC headers pick it up
  useEffect(() => {
    if (demoMode) {
      localStorage.setItem(WALLET_TOKEN_KEY, DEMO_TOKEN);
      setWalletToken(DEMO_TOKEN);
    }
  }, [demoMode]);

  async function handleAuthenticate() {
    if (!address) return;
    setIsAuthenticating(true);
    try {
      const { nonce } = await getNonce.mutateAsync({ address });
      const message = `XPlay Authentication\nAddress: ${address}\nNonce: ${nonce}\nTimestamp: ${Date.now()}`;
      const signature = await signMessageAsync({ message });
      const result = await verifySignature.mutateAsync({ address, signature });
      setStoredToken(result.sessionToken);
      setWalletToken(result.sessionToken);
      setNickname(result.user.nickname || "");
      toast.success(`로그인 성공 - UID: ${result.user.uid}`);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("User rejected") || msg.includes("user rejected") || msg.includes("User denied")) {
        toast.warning("서명이 취소되었습니다. 지갑에서 서명을 승인해주세요.");
      } else if (msg.includes("does not support") || msg.includes("not supported")) {
        toast.error("이 지갑은 메시지 서명을 지원하지 않습니다. 다른 지갑을 사용해주세요.");
      } else if (msg.includes("timeout") || msg.includes("Timeout")) {
        toast.error("서명 요청이 시간 초과되었습니다. 다시 시도해주세요.");
      } else {
        toast.error(`인증 실패: ${msg.slice(0, 100) || "알 수 없는 오류가 발생했습니다."}`);
      }
      // 인증 실패 시 연결 해제하지 않음 - 재시도 가능하도록
    } finally {
      setIsAuthenticating(false);
    }
  }

  function handleLogout() {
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
    } catch { toast.error("저장 실패"); }
  }

  async function handleSaveAddress() {
    if (!receiveAddr.trim()) return;
    try {
      await updateReceiveAddress.mutateAsync({ address: receiveAddr.trim() });
      await refetchProfile();
      setEditingAddr(false);
      toast.success("수익 주소 저장 완료");
    } catch { toast.error("저장 실패"); }
  }

  async function handleSubscribe() {
    if (!selectedProduct || !subscribeAmount) return;
    try {
      const result = await subscribe.mutateAsync({ productId: selectedProduct, amount: subscribeAmount });
      setPendingOrderId(result.orderId);
      setPaymentStep("payment");
      toast.success("주문 생성 완료! 입금을 진행해 주세요.");
    } catch (err: unknown) {
      toast.error(`주문 실패: ${err instanceof Error ? err.message : "주문 실패"}`);
    }
  }

  async function handleSubmitTxHash() {
    if (!pendingOrderId || !txHashInput.trim()) return;
    try {
      await submitPayment.mutateAsync({ orderId: pendingOrderId, txHash: txHashInput.trim() });
      setPaymentStep("done");
      toast.success("결제 정보가 제출되었습니다. 관리자 확인 후 봇이 활성화됩니다.");
      await refetchSubs();
    } catch (err: unknown) {
      toast.error(`제출 실패: ${err instanceof Error ? err.message : "제출 실패"}`);
    }
  }

  function resetPaymentFlow() {
    setPaymentStep("select");
    setSelectedProduct(null);
    setSubscribeAmount("");
    setPendingOrderId("");
    setTxHashInput("");
  }

  const shortAddr = demoMode ? "0xDemo...Mode" : (address ? `${address.slice(0, 6)}...${address.slice(-4)}` : "");

  const activeSubs = useMemo(() => subscriptions?.filter(s => s.status === "active") ?? [], [subscriptions]);
  const totalInvested = useMemo(() => activeSubs.reduce((a, s) => a + parseFloat(s.amount), 0), [activeSubs]);
  const totalEarned = useMemo(() => parseFloat(earnings?.total || "0"), [earnings]);

  const menuCards = [
    { id: "bot-subscribe" as PanelType, icon: Bot, label: "봇 구독", desc: "AI 트레이딩 봇 상품 구독", color: "#a78bfa", count: activeSubs.length },
    { id: "community" as PanelType, icon: Users, label: "커뮤니티", desc: "내 추천 네트워크 관리", color: "#7dd3fc", count: community?.summary.totalMembers },
    { id: "team-revenue" as PanelType, icon: BarChart3, label: "산하 매출", desc: "팀 거래량 및 실적 현황", color: "#34d399", count: null },
    { id: "my-earnings" as PanelType, icon: TrendingUp, label: "나의 수익", desc: "수익 내역 상세 분석", color: "#fbbf24", count: null, route: "/earnings" },
    { id: "order-history" as PanelType, icon: History, label: "주문 기록", desc: "전체 주문 및 거래 내역", color: "#fb923c", count: subscriptions?.length, route: "/orders" },
    { id: "refund" as PanelType, icon: DollarSign, label: "환급 신청", desc: "만료 주문 원금 환급 신청", color: "#f97316", count: null },
    { id: "level-progress" as PanelType, icon: Zap, label: "레벨 승급", desc: "승급 조건 및 진행률 확인", color: "#eab308", count: null },
    { id: "wallet-settings" as PanelType, icon: Settings, label: "지갑 설정", desc: "수익 주소 및 프로필 관리", color: "#f472b6", count: null, route: "/revenue-address" },
  ];

  // ─── Auth screens ──────────────────────────────────────────────────────────
  if (!demoMode && !isConnected) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <p className="text-gray-400">지갑을 연결해 주세요.</p>
      </div>
    );
  }
  if (!demoMode && !walletToken) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <Card className="bg-[#111118] border-gray-800 w-80">
          <CardContent className="pt-6 space-y-4">
            <div className="text-center">
              <Shield className="w-12 h-12 text-red-500 mx-auto mb-3" />
              <h2 className="text-white font-bold text-lg">서명 인증 필요</h2>
              <p className="text-gray-400 text-sm mt-2">지갑 서명으로 신원을 확인합니다.<br/>가스비가 발생하지 않습니다.</p>
            </div>
            <Button className="w-full bg-red-600 hover:bg-red-700 text-white" onClick={handleAuthenticate} disabled={isAuthenticating}>
              {isAuthenticating ? "서명 요청 중..." : "서명으로 로그인"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ─── Main Dashboard ────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      {/* Header */}
      <header className="border-b border-gray-800/60 px-4 sm:px-6 py-3 flex items-center justify-between backdrop-blur-sm bg-[#0a0a0f]/80 sticky top-0 z-40">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate("/")}>
          <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center text-sm font-bold">X</div>
          <span className="font-bold text-lg hidden sm:block">XPlayBot</span>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <Badge variant="outline" className="border-purple-500/50 text-purple-400 text-xs px-2 py-0.5">
            {shortAddr}
          </Badge>
          <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white text-xs" onClick={handleLogout}>
            로그아웃
          </Button>
        </div>
      </header>

      {/* Animated background particles + floating elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div className="absolute top-20 left-10 w-64 h-64 bg-purple-600/5 rounded-full animate-glow-pulse" />
        <div className="absolute top-60 right-20 w-48 h-48 bg-cyan-500/5 rounded-full animate-glow-pulse" style={{ animationDelay: '1.5s' }} />
        <div className="absolute bottom-40 left-1/3 w-56 h-56 bg-red-500/5 rounded-full animate-glow-pulse" style={{ animationDelay: '3s' }} />
        {/* Floating data streams */}
        {[...Array(6)].map((_, i) => (
          <div key={i} className="absolute w-px bg-gradient-to-b from-transparent via-cyan-500/20 to-transparent animate-data-stream"
            style={{ left: `${15 + i * 15}%`, height: '120px', animationDelay: `${i * 0.8}s`, animationDuration: `${3 + i * 0.5}s` }} />
        ))}
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6 relative z-10">
        {/* Hero Banner with background image */}
        <div className="relative rounded-2xl overflow-hidden" style={{ minHeight: '160px' }}>
          <img src="https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/dashboard-hero-bg-ab5vZZeiJ9M23EQeLWCYsx.webp" alt="" className="absolute inset-0 w-full h-full object-cover opacity-40" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0f]/90 via-[#0a0a0f]/60 to-transparent" />
          <div className="relative flex items-center justify-between p-5 sm:p-6">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
                <span className="text-purple-400 text-xs font-medium tracking-wider" style={{ fontFamily: "'Orbitron', sans-serif" }}>SYSTEM ACTIVE</span>
              </div>
              <h2 className="text-white text-xl sm:text-2xl font-bold mb-1" style={{ fontFamily: "'Orbitron', sans-serif" }}>X Play'Bot</h2>
              <p className="text-gray-400 text-xs sm:text-sm">AI Automated Arbitrage Trading Platform</p>
              <div className="flex items-center gap-3 mt-3">
                <div className="flex items-center gap-1.5 bg-purple-900/30 border border-purple-800/30 rounded-full px-3 py-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
                  <span className="text-purple-400 text-[10px] font-medium">봇 가동중</span>
                </div>
                <div className="flex items-center gap-1.5 bg-cyan-900/30 border border-cyan-800/30 rounded-full px-3 py-1">
                  <span className="text-cyan-400 text-[10px] font-medium">BSC Network</span>
                </div>
              </div>
            </div>
            <div className="hidden sm:block relative w-28 h-28 shrink-0">
              <img src="https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/bot-avatar-ai-MXkHVaFMARSaSxZ4tS7yEG.webp" alt="AI Bot" className="w-full h-full object-contain animate-float drop-shadow-2xl" />
              <div className="absolute inset-0 bg-cyan-400/10 rounded-full animate-pulse" style={{ filter: 'blur(20px)' }} />
            </div>
          </div>
        </div>
        {/* Stats Row */}
        <div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "총 수익", value: `${totalEarned.toFixed(2)}`, unit: "USDT", icon: TrendingUp, color: "#34d399" },
              { label: "활성 구독", value: `${activeSubs.length}`, unit: "개", icon: Bot, color: "#a78bfa" },
              { label: "총 투자금", value: `${totalInvested.toFixed(0)}`, unit: "USDT", icon: DollarSign, color: "#7dd3fc" },
              { label: "팀 멤버", value: `${community?.summary.totalMembers ?? 0}`, unit: "명", icon: Users, color: "#fbbf24" },
            ].map((stat) => (
              <div key={stat.label} className="bg-[#111118] border border-gray-800/50 rounded-xl p-4 hover:border-gray-700/60 transition-colors">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${stat.color}15` }}>
                    <stat.icon className="w-3.5 h-3.5" style={{ color: stat.color }} />
                  </div>
                  <span className="text-gray-500 text-xs">{stat.label}</span>
                </div>
                <p className="text-xl font-bold text-white">{stat.value} <span className="text-xs text-gray-500 font-normal">{stat.unit}</span></p>
              </div>
            ))}
          </div>
        </div>

        {/* Portfolio Donut Chart + Notifications */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Portfolio Pie Chart */}
          <div className="lg:col-span-2 bg-[#111118] border border-gray-800/50 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <PieChartIcon className="w-4 h-4 text-[#a78bfa]" />
                <h3 className="text-white text-sm font-medium">포트폴리오</h3>
              </div>
              <span className="text-gray-500 text-xs">총 투자: {portfolioData?.totalInvested?.toFixed(0) || "0"} USDT</span>
            </div>
            {portfolioData?.portfolio && portfolioData.portfolio.length > 0 ? (
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="w-[180px] h-[180px] shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={portfolioData.portfolio}
                        dataKey="amount"
                        nameKey="productName"
                        cx="50%" cy="50%"
                        innerRadius={50} outerRadius={80}
                        paddingAngle={3}
                        strokeWidth={0}
                      >
                        {portfolioData.portfolio.map((_, i) => (
                          <Cell key={i} fill={["#a78bfa", "#34d399", "#fbbf24", "#f472b6", "#7dd3fc", "#fb923c"][i % 6]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ background: "#1a1a2e", border: "1px solid #333", borderRadius: "8px", fontSize: "12px" }}
                        formatter={(value: number) => [`${value.toFixed(0)} USDT`, ""]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex-1 space-y-2 w-full">
                  {portfolioData.portfolio.map((item, i) => (
                    <div key={item.productId} className="flex items-center justify-between bg-[#0d0d18] rounded-lg px-3 py-2">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ background: ["#a78bfa", "#34d399", "#fbbf24", "#f472b6", "#7dd3fc", "#fb923c"][i % 6] }} />
                        <span className="text-white text-xs">{item.productName}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-white text-xs font-medium">{item.amount.toFixed(0)} USDT</span>
                        <span className="text-gray-500 text-[10px] ml-2">{item.percentage}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-10 text-gray-500 text-sm">
                <PieChartIcon className="w-8 h-8 mx-auto mb-2 opacity-30" />
                활성 구독이 없습니다
              </div>
            )}
          </div>

          {/* Notifications Panel */}
          <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="relative">
                  <Bell className="w-4 h-4 text-[#fbbf24]" />
                  {(notifData?.unreadCount ?? 0) > 0 && (
                    <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-red-500 rounded-full text-[8px] text-white flex items-center justify-center font-bold">
                      {notifData!.unreadCount > 9 ? "9+" : notifData!.unreadCount}
                    </span>
                  )}
                </div>
                <h3 className="text-white text-sm font-medium">알림</h3>
              </div>
              {(notifData?.unreadCount ?? 0) > 0 && (
                <Button size="sm" variant="ghost" className="text-[10px] text-gray-500 h-6 px-2" onClick={async () => {
                  if (!address) return;
                  await markRead.mutateAsync({ walletAddress: address });
                  refetchNotifs();
                }}>
                  모두 읽음
                </Button>
              )}
            </div>
            <div className="space-y-2 max-h-[260px] overflow-y-auto">
              {notifData?.notifications && notifData.notifications.length > 0 ? (
                notifData.notifications.slice(0, 10).map(n => (
                  <div key={n.id} className={`rounded-lg px-3 py-2.5 border transition-colors ${
                    n.isRead ? "bg-[#0d0d18] border-gray-800/30" : "bg-[#1a0a3e]/30 border-[#7c5cbf]/20"
                  }`}>
                    <div className="flex items-start justify-between">
                      <p className="text-white text-xs font-medium">{n.title}</p>
                      {!n.isRead && <span className="w-2 h-2 rounded-full bg-[#fbbf24] shrink-0 mt-1" />}
                    </div>
                    <p className="text-gray-400 text-[10px] mt-1 line-clamp-2">{n.message}</p>
                    <p className="text-gray-600 text-[9px] mt-1">{new Date(n.createdAt).toLocaleDateString()}</p>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 text-gray-500 text-sm">
                  <Bell className="w-6 h-6 mx-auto mb-2 opacity-30" />
                  알림이 없습니다
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Referral Banner */}
        <div className="bg-gradient-to-r from-[#1a0a3e] to-[#0d1a3e] border border-[#7c5cbf]/30 rounded-2xl p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#7c5cbf]/20 border border-[#7c5cbf]/30 flex items-center justify-center shrink-0">
                <Gift className="w-5 h-5 text-[#a78bfa]" />
              </div>
              <div>
                <h3 className="text-white font-bold text-sm">친구 초대하고 보너스 받기</h3>
                <p className="text-[#9080c0] text-xs mt-0.5">친구가 봇을 구독하면 수익의 5%를 추천 보너스로 받습니다</p>
              </div>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Button size="sm" onClick={() => {
                const url = `${window.location.origin}/#/?ref=${profile?.inviteCode}`;
                navigator.clipboard.writeText(url).then(() => toast.success("초대 링크 복사!"));
              }} className="bg-gradient-to-r from-[#7c5cbf] to-[#4f8ef7] text-white border-0 text-xs">
                <Copy className="w-3.5 h-3.5 mr-1" />링크 복사
              </Button>
              <Button size="sm" variant="outline" onClick={() => {
                const url = `${window.location.origin}/#/?ref=${profile?.inviteCode}`;
                const text = `XPlay AI 봇으로 수익을 창출하세요!\n초대 링크: ${url}`;
                if (navigator.share) navigator.share({ title: "XPlay 초대", text, url });
                else window.open(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`, "_blank");
              }} className="border-[#3a2a6e] text-[#b8a8e8] hover:bg-[#7c5cbf]/10 text-xs">
                <Share2 className="w-3.5 h-3.5 mr-1" />공유
              </Button>
            </div>
          </div>
        </div>

        {/* Menu Cards Grid */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-white">내 활동</h2>
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              <span className="text-gray-500 text-[10px]">실시간 업데이트</span>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {menuCards.map((item, idx) => (
              <button
                key={item.id}
                onClick={() => (item as any).route ? navigate((item as any).route) : setActivePanel(item.id)}
                className="group relative bg-[#111118] border border-gray-800/50 rounded-xl p-4 text-left hover:border-gray-600/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg overflow-hidden"
                style={{ animationDelay: `${idx * 0.05}s` }}
              >
                {/* Hover glow */}
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500" style={{ background: `radial-gradient(circle at 50% 0%, ${item.color}08 0%, transparent 70%)` }} />
                <div className="relative">
                  <div className="flex items-start justify-between mb-3">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110" style={{ background: `${item.color}12`, border: `1px solid ${item.color}25` }}>
                      <item.icon className="w-5 h-5" style={{ color: item.color }} />
                    </div>
                    {item.count !== null && item.count !== undefined && (
                      <Badge className="text-[10px] px-1.5 py-0 bg-gray-800 text-gray-400 border-gray-700">{item.count}</Badge>
                    )}
                  </div>
                  <h3 className="text-white font-semibold text-sm mb-0.5">{item.label}</h3>
                  <p className="text-gray-500 text-[11px] leading-relaxed">{item.desc}</p>
                </div>
                <ChevronRight className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-700 group-hover:text-gray-400 group-hover:translate-x-0.5 transition-all" />
              </button>
            ))}
          </div>
        </div>

        {/* Inline Trading Terminal - visible to all users */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-white">트레이딩 모니터</h2>
              <div className="flex items-center gap-1 bg-purple-900/30 border border-purple-800/30 rounded-full px-2 py-0.5">
                <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                <span className="text-green-400 text-[9px] font-medium">LIVE</span>
              </div>
            </div>
            <span className="text-gray-600 text-[10px]">실시간 차익거래 모니터링</span>
          </div>
          <CompactTradeMonitor mode="both" maxHeight={360} />
        </div>

        {/* Quick Active Subscriptions */}
        {activeSubs.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">운영 중인 봇</h2>
                <div className="flex items-center gap-1 bg-purple-900/30 border border-purple-800/30 rounded-full px-2 py-0.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
                  <span className="text-purple-400 text-[9px] font-medium">LIVE</span>
                </div>
              </div>
              <button onClick={() => setActivePanel("order-history")} className="text-xs text-gray-500 hover:text-gray-300 flex items-center gap-1">
                전체 보기 <ChevronRight className="w-3 h-3" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {activeSubs.slice(0, 3).map((sub, idx) => (
                <button key={sub.id} onClick={() => setTradingTerminalBot(sub.productNameKo || sub.productName || "Bot")} className="group relative bg-gradient-to-br from-[#111118] to-[#0d0d18] border border-gray-800/50 rounded-xl p-4 text-left hover:border-purple-500/40 transition-all duration-300 overflow-hidden hover:-translate-y-1 hover:shadow-xl hover:shadow-purple-500/5">
                  {/* Background chart image */}
                  <div className="absolute inset-0 opacity-[0.04] group-hover:opacity-[0.08] transition-opacity">
                    <img src="https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/trading-chart-bg-dgrYG9uAqSzgNMBBDQzQRS.webp" alt="" className="w-full h-full object-cover" />
                  </div>
                  {/* Shimmer effect */}
                  <div className="absolute inset-0 animate-shimmer pointer-events-none" />
                  {/* Glow dot */}
                  <div className="absolute top-3 right-3 flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                  </div>
                  <div className="relative">
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600/20 to-cyan-600/20 border border-purple-500/20 flex items-center justify-center">
                        <Bot className="w-5 h-5 text-purple-400" />
                      </div>
                      <div>
                        <span className="text-white font-medium text-sm block">{sub.productNameKo || sub.productName || "봇"}</span>
                        <span className="text-gray-600 text-[10px]">{parseFloat(sub.amount).toFixed(0)} USDT</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-center bg-[#08061280] rounded-lg p-2">
                      <div>
                        <div className="text-green-400 font-bold text-sm">+{sub.dailyRoi}%</div>
                        <div className="text-[9px] text-gray-600">일일 ROI</div>
                      </div>
                      <div>
                        <div className="text-yellow-400 font-bold text-sm">{parseFloat(sub.totalEarned || "0").toFixed(2)}</div>
                        <div className="text-[9px] text-gray-600">누적 수익</div>
                      </div>
                    </div>
                    <div className="mt-3 text-center">
                      <span className="text-[10px] text-purple-400/60 group-hover:text-purple-400 transition-colors">탭하여 트레이딩 터미널 열기</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ─── Slide Panels ─────────────────────────────────────────────────────── */}

      {/* Bot Subscribe Panel */}
      <Sheet open={activePanel === "bot-subscribe"} onOpenChange={(open) => { if (!open) { setActivePanel(null); resetPaymentFlow(); } }}>
        <SheetContent side="right" className="w-full sm:w-[540px] sm:max-w-[540px] bg-[#0d0d18] border-gray-800 p-0 overflow-y-auto relative">
          <DynamicSheetBackground />
          <div className="sticky top-0 z-10 bg-[#0d0d18]/95 backdrop-blur-sm border-b border-gray-800/60 px-5 py-4">
            <SheetHeader>
              <SheetTitle className="text-white flex items-center gap-2">
                {paymentStep !== "select" && (
                  <button onClick={() => paymentStep === "payment" ? setPaymentStep("select") : paymentStep === "txhash" ? setPaymentStep("payment") : resetPaymentFlow()}
                    className="mr-1 text-gray-400 hover:text-white"><ArrowLeft className="w-4 h-4" /></button>
                )}
                <Bot className="w-5 h-5 text-[#a78bfa]" />
                {paymentStep === "select" ? "봇 구독" : paymentStep === "payment" ? "USDT 입금" : paymentStep === "txhash" ? "결제 확인" : "제출 완료"}
              </SheetTitle>
            </SheetHeader>
            {/* Step indicator */}
            <div className="flex items-center gap-1 mt-3">
              {["select", "payment", "txhash", "done"].map((step, i) => (
                <div key={step} className={`h-1 flex-1 rounded-full transition-colors ${
                  ["select", "payment", "txhash", "done"].indexOf(paymentStep) >= i ? "bg-[#a78bfa]" : "bg-gray-800"
                }`} />
              ))}
            </div>
          </div>
          <div className="px-5 py-4 space-y-4">

            {/* Step 1: Select product & amount */}
            {paymentStep === "select" && (
              <>
                {!products || products.length === 0 ? (
                  <div className="text-center py-12 text-gray-500 text-sm">등록된 봇 제품이 없습니다.</div>
                ) : (
                  products.map(product => {
                    const isSelected = selectedProduct === product.id;
                    const accentColor = product.name?.includes("Sprint") ? "#a78bfa" : product.name?.includes("Velocity") ? "#7dd3fc" : "#fb923c";
                    return (
                      <div key={product.id} className={`border rounded-xl overflow-hidden transition-all ${isSelected ? "border-white/30 bg-[#151520]" : "border-gray-800/50 bg-[#111118]"}`}>
                        <div className="p-4 cursor-pointer" onClick={() => setSelectedProduct(isSelected ? null : product.id)}>
                          <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${accentColor}15`, border: `1px solid ${accentColor}30` }}>
                                {product.name?.includes("Sprint") ? <Zap className="w-5 h-5" style={{ color: accentColor }} /> :
                                 product.name?.includes("Velocity") ? <Cpu className="w-5 h-5" style={{ color: accentColor }} /> :
                                 <Flame className="w-5 h-5" style={{ color: accentColor }} />}
                              </div>
                              <div>
                                <h3 className="text-white font-semibold text-sm">{product.nameKo || product.name}</h3>
                                <p className="text-gray-500 text-xs">{product.name}</p>
                              </div>
                            </div>
                            <ChevronRight className={`w-4 h-4 text-gray-500 transition-transform ${isSelected ? "rotate-90" : ""}`} />
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-center">
                            <div className="bg-[#08061280] rounded-lg p-2">
                              <div className="text-sm font-bold" style={{ color: accentColor }}>{product.dailyRoi}%</div>
                              <div className="text-[10px] text-gray-600">일일 ROI</div>
                            </div>
                            <div className="bg-[#08061280] rounded-lg p-2">
                              <div className="text-sm font-bold text-white">{product.cycleDays}일</div>
                              <div className="text-[10px] text-gray-600">사이클</div>
                            </div>
                            <div className="bg-[#08061280] rounded-lg p-2">
                              <div className="text-sm font-bold text-green-400">{product.totalRoi}%</div>
                              <div className="text-[10px] text-gray-600">총 ROI</div>
                            </div>
                          </div>
                        </div>
                        {isSelected && (
                          <div className="px-4 pb-4 pt-2 border-t border-gray-800/40 space-y-3">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-gray-500">투자 범위</span>
                              <span className="text-white">{parseFloat(product.minAmount).toFixed(0)} ~ {parseFloat(product.maxAmount).toFixed(0)} USDT</span>
                            </div>
                            <div>
                              <label className="text-xs text-gray-400 mb-1 block">투자 금액 (USDT)</label>
                              <Input type="number" value={subscribeAmount} onChange={e => setSubscribeAmount(e.target.value)}
                                placeholder={`${parseFloat(product.minAmount).toFixed(0)} ~ ${parseFloat(product.maxAmount).toFixed(0)}`}
                                className="bg-[#08061280] border-gray-700 text-white h-10" />
                            </div>
                            <Button className="w-full bg-gradient-to-r from-[#7c5cbf] to-[#4f8ef7] text-white border-0 font-semibold"
                              onClick={handleSubscribe} disabled={subscribe.isPending}>
                              {subscribe.isPending ? "주문 생성 중..." : "다음: 입금 안내"}
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </>
            )}

            {/* Step 2: Payment - Show deposit address */}
            {paymentStep === "payment" && (
              <div className="space-y-4">
                <div className="bg-gradient-to-br from-[#1a1a0a] to-[#111118] border border-yellow-800/30 rounded-xl p-5 text-center">
                  <Wallet className="w-10 h-10 text-yellow-400 mx-auto mb-3" />
                  <p className="text-white font-bold text-lg mb-1">{subscribeAmount} USDT</p>
                  <p className="text-gray-400 text-xs">아래 주소로 정확한 금액을 전송해 주세요</p>
                </div>

                <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="w-4 h-4 text-green-400" />
                    <span className="text-white text-sm font-medium">입금 주소 ({paymentInfo?.network || "TRC-20"})</span>
                  </div>
                  {paymentInfo?.depositAddress && (
                    <div className="flex justify-center my-4">
                      <div className="bg-white p-3 rounded-xl">
                        <QRCodeSVG
                          value={paymentInfo.depositAddress}
                          size={160}
                          level="H"
                          includeMargin={false}
                          bgColor="#ffffff"
                          fgColor="#000000"
                        />
                      </div>
                    </div>
                  )}
                  <div className="bg-[#08061280] rounded-lg px-3 py-3 mb-3">
                    <p className="text-yellow-400 font-mono text-xs break-all select-all">
                      {paymentInfo?.depositAddress || "입금 주소가 설정되지 않았습니다. 관리자에게 문의하세요."}
                    </p>
                  </div>
                  <Button size="sm" className="w-full bg-gray-800 hover:bg-gray-700 text-white text-xs" onClick={() => {
                    if (paymentInfo?.depositAddress) {
                      navigator.clipboard.writeText(paymentInfo.depositAddress);
                      toast.success("주소 복사 완료!");
                    }
                  }}>
                    <Copy className="w-3.5 h-3.5 mr-1" />주소 복사
                  </Button>
                </div>

                {paymentInfo?.notice && (
                  <div className="bg-[#111118] border border-orange-800/30 rounded-xl p-4">
                    <p className="text-orange-300 text-xs leading-relaxed">⚠️ {paymentInfo.notice}</p>
                  </div>
                )}

                <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-500">주문 번호</span>
                    <span className="text-white font-mono">{pendingOrderId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">전송 금액</span>
                    <span className="text-yellow-400 font-bold">{subscribeAmount} USDT</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">네트워크</span>
                    <span className="text-white">{paymentInfo?.network || "TRC-20"}</span>
                  </div>
                </div>

                <Button className="w-full bg-gradient-to-r from-[#7c5cbf] to-[#4f8ef7] text-white border-0 font-semibold h-11"
                  onClick={() => setPaymentStep("txhash")}>
                  전송 완료, 트랜잭션 해시 입력 →
                </Button>
              </div>
            )}

            {/* Step 3: Enter txHash */}
            {paymentStep === "txhash" && (
              <div className="space-y-4">
                <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-5 text-center">
                  <CheckCircle className="w-10 h-10 text-purple-400 mx-auto mb-3" />
                  <h3 className="text-white font-bold text-sm mb-1">트랜잭션 해시 입력</h3>
                  <p className="text-gray-400 text-xs">전송 후 받은 트랜잭션 해시(TxID)를 입력해 주세요</p>
                </div>

                <div>
                  <label className="text-xs text-gray-400 mb-2 block">트랜잭션 해시 (TxHash / TxID)</label>
                  <Input value={txHashInput} onChange={e => setTxHashInput(e.target.value)}
                    placeholder="0x... 또는 트랜잭션 해시 붙여넣기"
                    className="bg-[#08061280] border-gray-700 text-white h-11 font-mono text-xs" />
                </div>

                <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-500">주문 번호</span>
                    <span className="text-white font-mono">{pendingOrderId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">금액</span>
                    <span className="text-yellow-400 font-bold">{subscribeAmount} USDT</span>
                  </div>
                </div>

                <Button className="w-full bg-gradient-to-r from-[#e84040] to-[#c02020] text-white border-0 font-semibold h-11"
                  onClick={handleSubmitTxHash} disabled={submitPayment.isPending || !txHashInput.trim()}>
                  {submitPayment.isPending ? "제출 중..." : "결제 확인 제출"}
                </Button>

                <p className="text-gray-600 text-[10px] text-center">제출 후 관리자가 확인하면 봇이 자동 활성화됩니다</p>
              </div>
            )}

            {/* Step 4: Done */}
            {paymentStep === "done" && (
              <div className="space-y-4 text-center py-8">
                <div className="w-16 h-16 bg-purple-900/30 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle className="w-8 h-8 text-purple-400" />
                </div>
                <h3 className="text-white font-bold text-lg">결제 정보 제출 완료!</h3>
                <p className="text-gray-400 text-sm">관리자가 트랜잭션을 확인한 후<br/>봇이 자동으로 활성화됩니다.</p>
                <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-4 space-y-2 text-xs text-left">
                  <div className="flex justify-between">
                    <span className="text-gray-500">주문 번호</span>
                    <span className="text-white font-mono">{pendingOrderId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">TxHash</span>
                    <span className="text-green-400 font-mono text-[10px] truncate max-w-[200px]">{txHashInput}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">상태</span>
                    <Badge className="bg-yellow-900/40 text-yellow-400 text-[10px] border border-yellow-800/30">관리자 확인 대기</Badge>
                  </div>
                </div>
                <Button className="w-full bg-gray-800 hover:bg-gray-700 text-white" onClick={resetPaymentFlow}>
                  다른 봇 구독하기
                </Button>
              </div>
            )}

          </div>
        </SheetContent>
      </Sheet>

      {/* Community Panel */}
      <Sheet open={activePanel === "community"} onOpenChange={(open) => !open && setActivePanel(null)}>
        <SheetContent side="right" className="w-full sm:w-[540px] sm:max-w-[540px] bg-[#0d0d18] border-gray-800 p-0 overflow-y-auto relative">
          <DynamicSheetBackground />
          <div className="sticky top-0 z-10 bg-[#0d0d18]/95 backdrop-blur-sm border-b border-gray-800/60 px-5 py-4">
            <SheetHeader>
              <SheetTitle className="text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-[#7dd3fc]" />커뮤니티
              </SheetTitle>
            </SheetHeader>
          </div>
          <div className="px-5 py-4 space-y-4">
            {/* Summary */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: "총 멤버", value: community?.summary.totalMembers ?? 0, color: "#7dd3fc" },
                { label: "활성 멤버", value: community?.summary.activeMembers ?? 0, color: "#34d399" },
              ].map(s => (
                <div key={s.label} className="bg-[#111118] border border-gray-800/50 rounded-xl p-4 text-center">
                  <div className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</div>
                  <div className="text-xs text-gray-500 mt-1">{s.label}</div>
                </div>
              ))}
            </div>
            {/* Invite */}
            <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <UserPlus className="w-4 h-4 text-[#a78bfa]" />
                <span className="text-white text-sm font-medium">초대 링크</span>
              </div>
              <div className="bg-[#08061280] rounded-lg px-3 py-2 mb-2">
                <p className="text-yellow-400 font-mono text-xs truncate">{window.location.origin}/#/?ref={profile?.inviteCode}</p>
              </div>
              <Button size="sm" className="w-full bg-gradient-to-r from-[#7c5cbf] to-[#4f8ef7] text-white border-0 text-xs" onClick={() => {
                navigator.clipboard.writeText(`${window.location.origin}/#/?ref=${profile?.inviteCode}`);
                toast.success("초대 링크 복사!");
              }}>
                <Copy className="w-3.5 h-3.5 mr-1" />링크 복사
              </Button>
            </div>
            {/* Tree View */}
            <div>
              <h3 className="text-white text-sm font-medium mb-3 flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-[#a78bfa]" />내 추천 네트워크 트리
              </h3>
              {communityTree?.summary && (
                <div className="grid grid-cols-3 gap-2 mb-4">
                  <div className="bg-[#111118] border border-gray-800/50 rounded-lg p-2 text-center">
                    <div className="text-lg font-bold text-[#7dd3fc]">{communityTree.summary.totalLevel1}</div>
                    <div className="text-[10px] text-gray-500">1단계</div>
                  </div>
                  <div className="bg-[#111118] border border-gray-800/50 rounded-lg p-2 text-center">
                    <div className="text-lg font-bold text-[#a78bfa]">{communityTree.summary.totalLevel2}</div>
                    <div className="text-[10px] text-gray-500">2단계</div>
                  </div>
                  <div className="bg-[#111118] border border-gray-800/50 rounded-lg p-2 text-center">
                    <div className="text-lg font-bold text-[#34d399]">{communityTree.summary.totalTeam}</div>
                    <div className="text-[10px] text-gray-500">전체</div>
                  </div>
                </div>
              )}
              {!communityTree?.tree?.length ? (
                <div className="text-center py-8 text-gray-500 text-sm">아직 추천 멤버가 없습니다.</div>
              ) : (
                <div className="space-y-1">
                  {communityTree.tree.map(member => (
                    <div key={member.uid}>
                      {/* Level 1 Node */}
                      <div
                        className="bg-[#111118] border border-gray-800/40 rounded-xl p-3 cursor-pointer hover:border-[#7dd3fc]/40 transition-colors"
                        onClick={() => member.children.length > 0 && toggleNode(member.uid)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {member.children.length > 0 ? (
                              expandedNodes.has(member.uid) ? <ChevronDown className="w-4 h-4 text-[#7dd3fc]" /> : <ChevronRight className="w-4 h-4 text-gray-500" />
                            ) : <div className="w-4" />}
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center text-xs font-bold text-white">
                              {member.nickname ? member.nickname[0].toUpperCase() : "?"}
                            </div>
                            <div>
                              <p className="text-white text-sm font-medium">{member.nickname || member.uid}</p>
                              <p className="text-gray-600 text-[10px] font-mono">{member.walletAddress}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="text-white text-xs font-medium">{parseFloat(member.totalVolume || "0").toFixed(0)} USDT</p>
                            <p className="text-gray-500 text-[10px]">Lv.{member.level} · 산하 {member.subCount}명</p>
                          </div>
                        </div>
                      </div>
                      {/* Level 2 Children */}
                      {expandedNodes.has(member.uid) && member.children.length > 0 && (
                        <div className="ml-6 border-l-2 border-[#7dd3fc]/20 pl-3 mt-1 space-y-1">
                          {member.children.map(child => (
                            <div key={child.uid} className="bg-[#0a0a14] border border-gray-800/30 rounded-lg p-2.5 flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-[10px] font-bold text-white">
                                  {child.nickname ? child.nickname[0].toUpperCase() : "?"}
                                </div>
                                <div>
                                  <p className="text-gray-300 text-xs">{child.nickname || child.uid}</p>
                                  <p className="text-gray-700 text-[9px] font-mono">{child.walletAddress}</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-gray-300 text-[11px]">{parseFloat(child.totalVolume || "0").toFixed(0)} USDT</p>
                                <p className="text-gray-600 text-[9px]">Lv.{child.level}{child.subCount > 0 ? ` · +${child.subCount}` : ""}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Team Revenue Panel */}
      <Sheet open={activePanel === "team-revenue"} onOpenChange={(open) => !open && setActivePanel(null)}>
        <SheetContent side="right" className="w-full sm:w-[540px] sm:max-w-[540px] bg-[#0d0d18] border-gray-800 p-0 overflow-y-auto relative">
          <DynamicSheetBackground />
          <div className="sticky top-0 z-10 bg-[#0d0d18]/95 backdrop-blur-sm border-b border-gray-800/60 px-5 py-4">
            <SheetHeader>
              <SheetTitle className="text-white flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-[#34d399]" />산하 매출
              </SheetTitle>
            </SheetHeader>
          </div>
          <div className="px-5 py-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-[#34d399]">${community?.summary.totalTeamVolume ?? "0"}</div>
                <div className="text-xs text-gray-500 mt-1">팀 총 거래량</div>
              </div>
              <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-[#fbbf24]">${parseFloat(community?.summary.referralEarnings ?? "0").toFixed(2)}</div>
                <div className="text-xs text-gray-500 mt-1">추천 수익</div>
              </div>
            </div>
            {/* Revenue by member */}
            <div>
              <h3 className="text-white text-sm font-medium mb-3">멤버별 매출</h3>
              {!community?.members.length ? (
                <div className="text-center py-8 text-gray-500 text-sm">산하 멤버가 없습니다.</div>
              ) : (
                <div className="space-y-2">
                  {community.members.sort((a, b) => parseFloat(b.totalVolume || "0") - parseFloat(a.totalVolume || "0")).map((m, i) => (
                    <div key={m.uid} className="bg-[#111118] border border-gray-800/40 rounded-xl p-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-6 h-6 rounded-full bg-gray-800 flex items-center justify-center text-[10px] font-bold text-gray-400">
                            {i + 1}
                          </div>
                          <div>
                            <p className="text-white text-sm">{m.nickname || m.uid}</p>
                            <p className="text-gray-600 text-[10px]">Lv.{m.level} · 산하 {m.subReferrals}명</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-[#34d399] font-bold text-sm">${parseFloat(m.totalVolume || "0").toFixed(0)}</p>
                          <p className="text-gray-600 text-[10px]">거래량</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* My Earnings Panel */}
      <Sheet open={activePanel === "my-earnings"} onOpenChange={(open) => !open && setActivePanel(null)}>
        <SheetContent side="right" className="w-full sm:w-[540px] sm:max-w-[540px] bg-[#0d0d18] border-gray-800 p-0 overflow-y-auto relative">
          <DynamicSheetBackground />
          <div className="sticky top-0 z-10 bg-[#0d0d18]/95 backdrop-blur-sm border-b border-gray-800/60 px-5 py-4">
            <SheetHeader>
              <SheetTitle className="text-white flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-[#fbbf24]" />나의 수익
              </SheetTitle>
            </SheetHeader>
          </div>
          <div className="px-5 py-4 space-y-4">
            {/* Total */}
            <div className="bg-gradient-to-br from-[#1a1a0a] to-[#111118] border border-yellow-800/30 rounded-xl p-5 text-center">
              <p className="text-gray-400 text-xs mb-1">총 누적 수익</p>
              <p className="text-3xl font-bold text-[#fbbf24]">{earningsBreakdown?.total ?? "0"} <span className="text-sm text-gray-500">USDT</span></p>
            </div>
            {/* Breakdown */}
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: "일일 수익", value: earningsBreakdown?.daily ?? "0", color: "#34d399" },
                { label: "추천 수익", value: earningsBreakdown?.referral ?? "0", color: "#a78bfa" },
                { label: "보너스", value: earningsBreakdown?.bonus ?? "0", color: "#fb923c" },
              ].map(item => (
                <div key={item.label} className="bg-[#111118] border border-gray-800/50 rounded-xl p-3 text-center">
                  <div className="text-lg font-bold" style={{ color: item.color }}>{parseFloat(item.value).toFixed(2)}</div>
                  <div className="text-[10px] text-gray-500 mt-0.5">{item.label}</div>
                </div>
              ))}
            </div>
            {/* Earnings Trend Chart */}
            <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-white text-sm font-medium">수익 추이</h3>
                <div className="flex items-center gap-2">
                  <div className="flex gap-1">
                    {[7, 30, 90].map(d => (
                      <button key={d} onClick={() => setChartDays(d)}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-medium transition-all ${
                          chartDays === d ? "bg-[#fbbf24]/20 text-[#fbbf24] border border-[#fbbf24]/30" : "text-gray-500 hover:text-gray-300"
                        }`}>
                        {d}일
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => {
                      if (!earningsTrend?.trend) return;
                      const header = "Date,Daily (USDT),Referral (USDT),Bonus (USDT),Total (USDT),Cumulative (USDT)";
                      const rows = earningsTrend.trend.map(r => `${r.date},${r.daily},${r.referral},${r.bonus},${r.total},${r.cumulative}`);
                      const csvContent = "\uFEFF" + [header, ...rows].join("\n");
                      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement("a");
                      a.href = url;
                      a.download = `xplaybot-earnings-${chartDays}d.csv`;
                      a.click();
                      URL.revokeObjectURL(url);
                      toast.success("CSV 다운로드 완료");
                    }}
                    disabled={!earningsTrend?.trend || earningsTrend.trend.length === 0}
                    className="p-1.5 rounded-lg text-gray-500 hover:text-[#fbbf24] hover:bg-[#fbbf24]/10 transition-all disabled:opacity-30"
                    title="CSV 다운로드"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="h-[200px] w-full">
                {earningsTrend?.trend && earningsTrend.trend.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={earningsTrend.trend} margin={{ top: 5, right: 30, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorDaily" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#34d399" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorReferral" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#a78bfa" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#a78bfa" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorBonus" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#fb923c" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#fb923c" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1f1f30" />
                      <XAxis dataKey="date" tick={{ fontSize: 9, fill: "#555" }} tickFormatter={(v: string) => v.slice(5)} />
                      <YAxis yAxisId="left" tick={{ fontSize: 9, fill: "#555" }} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 9, fill: "#f472b6" }} />
                      <Tooltip
                        contentStyle={{ background: "#1a1a2e", border: "1px solid #333", borderRadius: "8px", fontSize: "11px" }}
                        labelStyle={{ color: "#aaa" }}
                        itemStyle={{ padding: "2px 0" }}
                      />
                      <Area yAxisId="left" type="monotone" dataKey="daily" name="일일 수익" stroke="#34d399" fill="url(#colorDaily)" strokeWidth={2} />
                      <Area yAxisId="left" type="monotone" dataKey="referral" name="추천 수익" stroke="#a78bfa" fill="url(#colorReferral)" strokeWidth={2} />
                      <Area yAxisId="left" type="monotone" dataKey="bonus" name="보너스" stroke="#fb923c" fill="url(#colorBonus)" strokeWidth={2} />
                      <Line yAxisId="right" type="monotone" dataKey="cumulative" name="누적 수익" stroke="#f472b6" strokeWidth={2} dot={false} strokeDasharray="5 3" />
                    </ComposedChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full text-gray-600 text-sm">
                    수익 데이터가 없습니다
                  </div>
                )}
              </div>
              {/* Chart legend */}
              <div className="flex justify-center gap-4 mt-2">
                {[
                  { label: "일일", color: "#34d399" },
                  { label: "추천", color: "#a78bfa" },
                  { label: "보너스", color: "#fb923c" },
                ].map(item => (
                  <div key={item.label} className="flex items-center gap-1">
                    <div className="w-2 h-2 rounded-full" style={{ background: item.color }} />
                    <span className="text-[10px] text-gray-500">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent */}
            <div>
              <h3 className="text-white text-sm font-medium mb-3">최근 수익 내역</h3>
              {!earningsBreakdown?.recent.length ? (
                <div className="text-center py-8 text-gray-500 text-sm">수익 내역이 없습니다.</div>
              ) : (
                <div className="space-y-2">
                  {earningsBreakdown.recent.map(item => (
                    <div key={item.id} className="bg-[#111118] border border-gray-800/40 rounded-xl p-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                          item.type === "daily" ? "bg-green-900/30" : item.type === "referral" ? "bg-purple-900/30" : "bg-orange-900/30"
                        }`}>
                          {item.type === "daily" ? <Clock className="w-4 h-4 text-green-400" /> :
                           item.type === "referral" ? <Users className="w-4 h-4 text-purple-400" /> :
                           <Gift className="w-4 h-4 text-orange-400" />}
                        </div>
                        <div>
                          <p className="text-white text-sm">{item.type === "daily" ? "일일 수익" : item.type === "referral" ? "추천 수익" : "보너스"}</p>
                          <p className="text-gray-600 text-[10px]">{new Date(item.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                      <p className="text-green-400 font-bold text-sm">+{parseFloat(item.amount).toFixed(4)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Order History Panel */}
      <Sheet open={activePanel === "order-history"} onOpenChange={(open) => !open && setActivePanel(null)}>
        <SheetContent side="right" className="w-full sm:w-[540px] sm:max-w-[540px] bg-[#0d0d18] border-gray-800 p-0 overflow-y-auto relative">
          <DynamicSheetBackground />
          <div className="sticky top-0 z-10 bg-[#0d0d18]/95 backdrop-blur-sm border-b border-gray-800/60 px-5 py-4">
            <SheetHeader>
              <SheetTitle className="text-white flex items-center gap-2">
                <History className="w-5 h-5 text-[#fb923c]" />주문 기록
              </SheetTitle>
            </SheetHeader>
          </div>
          <div className="px-5 py-4 space-y-3">
            {!subscriptions?.length ? (
              <div className="text-center py-12 text-gray-500 text-sm">주문 내역이 없습니다.</div>
            ) : (
              subscriptions.map(sub => (
                <div key={sub.id} className="bg-[#111118] border border-gray-800/40 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="text-white font-medium text-sm">{sub.productNameKo || sub.productName || "봇 구독"}</p>
                      <p className="text-gray-600 text-[10px] font-mono">{sub.orderId}</p>
                    </div>
                    <Badge className={
                      sub.status === "active" ? "bg-purple-900/40 text-purple-400 border border-purple-800/30" :
                      sub.status === "completed" ? "bg-gray-800 text-gray-400" :
                      "bg-yellow-900/40 text-yellow-400 border border-yellow-800/30"
                    }>
                      {sub.status === "active" ? "운영중" : sub.status === "completed" ? "완료" : sub.status}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center bg-[#08061280] rounded-lg p-2">
                    <div>
                      <div className="text-white font-bold text-sm">{parseFloat(sub.amount).toFixed(0)}</div>
                      <div className="text-[10px] text-gray-600">USDT</div>
                    </div>
                    <div>
                      <div className="text-green-400 font-bold text-sm">+{sub.dailyRoi}%</div>
                      <div className="text-[10px] text-gray-600">일일</div>
                    </div>
                    <div>
                      <div className="text-yellow-400 font-bold text-sm">{parseFloat(sub.totalEarned || "0").toFixed(2)}</div>
                      <div className="text-[10px] text-gray-600">수익</div>
                    </div>
                  </div>
                  {sub.expiresAt && (
                    <p className="text-gray-600 text-[10px] mt-2">만료: {new Date(sub.expiresAt).toLocaleDateString()}</p>
                  )}
                  {sub.status === "completed" && (
                    <Button size="sm" variant="outline" className="mt-2 w-full border-orange-800/40 text-orange-400 hover:bg-orange-900/20 text-xs h-7"
                      onClick={() => {
                        if (confirm(`주문 ${sub.orderId}의 원금(₮${parseFloat(sub.amount).toFixed(2)}) 환급을 신청하시겠습니까?`)) {
                          requestRefund.mutate({ orderId: sub.orderId, reason: "만료 후 원금 환급 신청" });
                        }
                      }}
                      disabled={requestRefund.isPending}
                    >
                      <DollarSign className="w-3 h-3 mr-1" />환급 신청
                    </Button>
                  )}
                </div>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Wallet Settings Panel */}
      <Sheet open={activePanel === "wallet-settings"} onOpenChange={(open) => !open && setActivePanel(null)}>
        <SheetContent side="right" className="w-full sm:w-[540px] sm:max-w-[540px] bg-[#0d0d18] border-gray-800 p-0 overflow-y-auto relative">
          <DynamicSheetBackground />
          <div className="sticky top-0 z-10 bg-[#0d0d18]/95 backdrop-blur-sm border-b border-gray-800/60 px-5 py-4">
            <SheetHeader>
              <SheetTitle className="text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-[#f472b6]" />지갑 설정
              </SheetTitle>
            </SheetHeader>
          </div>
          <div className="px-5 py-4 space-y-5">
            {/* Nickname */}
            <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-4">
              <h3 className="text-white text-sm font-medium mb-3">닉네임</h3>
              <div className="flex gap-2">
                <Input value={nickname || profile?.nickname || ""} onChange={e => { setNickname(e.target.value); setEditingNickname(true); }}
                  placeholder="닉네임 입력" className="bg-[#08061280] border-gray-700 text-white h-9 text-sm" />
                <Button size="sm" className="bg-red-600 hover:bg-red-700 h-9 px-4 shrink-0" onClick={handleSaveNickname}
                  disabled={updateNickname.isPending}>저장</Button>
              </div>
            </div>
            {/* Receive Address */}
            <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-4">
              <h3 className="text-white text-sm font-medium mb-1">수익 수령 주소</h3>
              <p className="text-gray-500 text-xs mb-3">수익이 발급될 지갑 주소를 설정합니다 (TRC-20 USDT)</p>
              {profile?.receiveAddress && !editingAddr ? (
                <div className="flex items-center justify-between bg-[#08061280] rounded-lg px-3 py-2">
                  <span className="text-white font-mono text-xs truncate">{profile.receiveAddress}</span>
                  <button onClick={() => { setReceiveAddr(profile.receiveAddress || ""); setEditingAddr(true); }}
                    className="text-gray-500 hover:text-white text-xs ml-2 shrink-0">변경</button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input value={receiveAddr} onChange={e => setReceiveAddr(e.target.value)}
                    placeholder="TRC-20 USDT 주소 입력" className="bg-[#08061280] border-gray-700 text-white h-9 text-sm font-mono" />
                  <Button size="sm" className="bg-red-600 hover:bg-red-700 h-9 px-4 shrink-0" onClick={handleSaveAddress}
                    disabled={updateReceiveAddress.isPending}>저장</Button>
                </div>
              )}
            </div>
            {/* Auto Renew Toggle */}
            <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-white text-sm font-medium">구독 자동 갱신</h3>
                  <p className="text-gray-500 text-xs mt-1">만료 시 잔여 수익으로 자동 재구독</p>
                </div>
                <button
                  onClick={() => toggleAutoRenew.mutate({ enabled: !(profile as any)?.autoRenew })}
                  disabled={toggleAutoRenew.isPending}
                  className={`relative w-12 h-6 rounded-full transition-colors ${
                    (profile as any)?.autoRenew ? "bg-green-600" : "bg-gray-700"
                  }`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                    (profile as any)?.autoRenew ? "translate-x-6" : "translate-x-0"
                  }`} />
                </button>
              </div>
            </div>

            {/* Notification Preferences */}
            <NotificationPreferencesPanel walletToken={walletToken} />

            {/* Level Limit Info */}
            {levelLimit && (
              <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-4">
                <h3 className="text-white text-sm font-medium mb-3 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-yellow-400" />
                  레벨 {levelLimit.level} 구독 한도
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">최대 투자 한도</span>
                    <span className="text-yellow-300 font-mono">₮{(levelLimit.maxInvestment || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">최대 구독 수</span>
                    <span className="text-yellow-300">{levelLimit.maxSubscriptions}개</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">현재 투자액</span>
                    <span className="text-white font-mono">₮{(levelLimit.currentInvested || 0).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">현재 구독 수</span>
                    <span className="text-white">{levelLimit.currentSubscriptions}개</span>
                  </div>
                  {/* 진행률 바 */}
                  <div className="mt-2 pt-2 border-t border-gray-800/50">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-500">투자 사용률</span>
                      <span className="text-gray-400">{levelLimit.maxInvestment > 0 ? Math.round((levelLimit.currentInvested / levelLimit.maxInvestment) * 100) : 0}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full transition-all" style={{ width: `${levelLimit.maxInvestment > 0 ? Math.min((levelLimit.currentInvested / levelLimit.maxInvestment) * 100, 100) : 0}%` }} />
                    </div>
                  </div>
                  {levelLimit.description && (
                    <p className="text-gray-500 text-xs mt-2">{levelLimit.description}</p>
                  )}
                </div>
              </div>
            )}

            {/* XUSD 포인트 잔액 */}
            {(profile as any)?.xusdPoints !== undefined && (
              <div className="bg-gradient-to-r from-[#0d0d2a] to-[#0a0a1f] border border-blue-800/40 rounded-xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-white text-sm font-medium flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center text-xs">X</span>
                    XUSD 포인트
                  </h3>
                  <Badge className="bg-blue-900/40 text-blue-300 border-blue-700/30 text-xs">XUSD 구독 전용</Badge>
                </div>
                <div className="text-center py-3">
                  <div className="text-3xl font-bold text-blue-400">{parseFloat((profile as any).xusdPoints || "0").toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                  <div className="text-xs text-gray-500 mt-1">XUSD Points</div>
                </div>
                <div className="bg-[#08061280] rounded-lg p-3 mt-2">
                  <p className="text-gray-500 text-xs text-center">포인트는 XUSD 구독 구매 시 자동 차감됩니다.<br />매일 ROI 배상 시 XUSD 봇 수익은 포인트로 적립됩니다.</p>
                </div>
              </div>
            )}

            {/* KYC 인증 상태 */}
            <div className="bg-gradient-to-r from-purple-900/20 to-blue-900/10 border border-purple-500/20 rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-white text-sm font-medium flex items-center gap-2">
                  <Shield className="w-4 h-4 text-purple-400" />
                  KYC 인증
                </h3>
                {(profile as any)?.kycStatus === "approved" ? (
                  <Badge className="bg-green-400/10 text-green-400 border-green-400/30 text-xs">✓ 인증 완료</Badge>
                ) : (profile as any)?.kycStatus === "pending" ? (
                  <Badge className="bg-yellow-400/10 text-yellow-400 border-yellow-400/30 text-xs">⏳ 심사 중</Badge>
                ) : (
                  <Badge className="bg-gray-400/10 text-gray-400 border-gray-400/30 text-xs">미인증</Badge>
                )}
              </div>
              {(profile as any)?.kycStatus === "approved" ? (
                <div className="flex items-center gap-2 bg-green-400/5 rounded-lg p-3">
                  <CheckCircle className="w-4 h-4 text-green-400 shrink-0" />
                  <p className="text-green-300 text-xs">KYC 인증이 완료되었습니다. 돌림판 추가 혜택이 적용됩니다.</p>
                </div>
              ) : (profile as any)?.kycStatus === "pending" ? (
                <div className="flex items-center gap-2 bg-yellow-400/5 rounded-lg p-3">
                  <Clock className="w-4 h-4 text-yellow-400 shrink-0" />
                  <p className="text-yellow-300 text-xs">KYC 심사가 진행 중입니다. 1-2 영업일 내 완료됩니다.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="bg-white/5 rounded-lg p-3">
                    <p className="text-gray-400 text-xs mb-2">KYC 인증 시 특별 혜택:</p>
                    <ul className="text-gray-300 text-xs space-y-1">
                      <li>🎡 돌림판 추가 티켓 지급</li>
                      <li>🎁 더 좋은 상품 당첨 확률 증가</li>
                      <li>📜 여권 등록 시 10U XP 채굴기 보너스</li>
                    </ul>
                  </div>
                  <Button size="sm" className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white border-0 text-xs"
                    onClick={() => { window.location.hash = "/kyc"; }}>
                    <Shield className="w-3.5 h-3.5 mr-1" />KYC 인증하기
                  </Button>
                </div>
              )}
            </div>

            {/* Wallet Info */}
            <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-4">
              <h3 className="text-white text-sm font-medium mb-3">연결된 지갑</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">주소</span>
                  <span className="text-white font-mono text-xs">{address}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">UID</span>
                  <span className="text-white font-mono text-xs">{profile?.uid}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">레벨</span>
                  <Badge className="bg-red-900/40 text-red-300 text-xs">Lv.{profile?.level ?? 0}</Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">가입일</span>
                  <span className="text-gray-300 text-xs">{profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString() : "-"}</span>
                </div>
              </div>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Refund Panel */}
      <Sheet open={activePanel === "refund"} onOpenChange={(open) => !open && setActivePanel(null)}>
        <SheetContent side="right" className="w-full sm:w-[540px] sm:max-w-[540px] bg-[#0d0d18] border-gray-800 p-0 overflow-y-auto relative">
          <DynamicSheetBackground />
          <div className="sticky top-0 z-10 bg-[#0d0d18]/95 backdrop-blur-sm border-b border-gray-800/60 px-5 py-4">
            <SheetHeader>
              <SheetTitle className="text-white flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-orange-400" />환급 신청
              </SheetTitle>
            </SheetHeader>
          </div>
          <div className="px-5 py-4 space-y-4">
            {/* 환급 가능한 주문 */}
            <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-4">
              <h3 className="text-white text-sm font-medium mb-3">환급 가능한 주문</h3>
              <p className="text-gray-500 text-xs mb-3">만료(완료)된 주문만 환급 신청할 수 있습니다.</p>
              {subscriptions?.filter(s => s.status === "completed").length === 0 ? (
                <div className="text-center py-8 text-gray-600 text-sm">환급 가능한 주문이 없습니다.</div>
              ) : (
                subscriptions?.filter(s => s.status === "completed").map(sub => (
                  <div key={sub.id} className="bg-[#08061280] rounded-lg p-3 mb-2">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-white text-sm font-medium">{sub.productNameKo || sub.productName || "봇 구독"}</span>
                      <span className="text-orange-400 font-mono text-sm">₮{parseFloat(sub.amount).toFixed(2)}</span>
                    </div>
                    <p className="text-gray-600 text-[10px] font-mono mb-2">{sub.orderId}</p>
                    <Button size="sm" className="w-full bg-orange-600 hover:bg-orange-700 text-xs h-7"
                      onClick={() => {
                        if (confirm(`주문 ${sub.orderId}의 원금(₮${parseFloat(sub.amount).toFixed(2)}) 환급을 신청하시겠습니까?`)) {
                          requestRefund.mutate({ orderId: sub.orderId, reason: refundReason || "만료 후 원금 환급" });
                        }
                      }}
                      disabled={requestRefund.isPending}
                    >
                      <DollarSign className="w-3 h-3 mr-1" />환급 신청
                    </Button>
                  </div>
                ))
              )}
            </div>

            {/* 환급 신청 내역 */}
            <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-4">
              <h3 className="text-white text-sm font-medium mb-3">환급 신청 내역</h3>
              {!myRefunds?.length ? (
                <div className="text-center py-6 text-gray-600 text-sm">환급 신청 내역이 없습니다.</div>
              ) : (
                myRefunds.map(r => (
                  <div key={r.id} className="bg-[#08061280] rounded-lg p-3 mb-2">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-white text-xs font-mono">{r.orderId}</span>
                      <Badge className={
                        r.status === "pending" ? "bg-yellow-900/40 text-yellow-400 border border-yellow-800/30" :
                        r.status === "approved" ? "bg-purple-900/40 text-purple-400 border border-purple-800/30" :
                        "bg-red-900/40 text-red-400 border border-red-800/30"
                      }>
                        {r.status === "pending" ? "대기중" : r.status === "approved" ? "승인" : "거절"}
                      </Badge>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">금액</span>
                      <span className="text-orange-400 font-mono">₮{parseFloat(r.amount).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">신청일</span>
                      <span className="text-gray-400">{new Date(r.requestedAt).toLocaleDateString()}</span>
                    </div>
                    {r.txHash && (
                      <div className="flex justify-between text-xs mt-1">
                        <span className="text-gray-500">TxHash</span>
                        <span className="text-blue-400 font-mono text-[10px] truncate max-w-[200px]">{r.txHash}</span>
                      </div>
                    )}
                    {(r as any).reviewNote && (
                      <p className="text-gray-500 text-xs mt-1">리뷰: {(r as any).reviewNote}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Level Progress Panel */}
      <Sheet open={activePanel === "level-progress"} onOpenChange={(open) => !open && setActivePanel(null)}>
        <SheetContent side="right" className="w-full sm:w-[540px] sm:max-w-[540px] bg-[#0d0d18] border-gray-800 p-0 overflow-y-auto relative">
          <DynamicSheetBackground />
          <div className="sticky top-0 z-10 bg-[#0d0d18]/95 backdrop-blur-sm border-b border-gray-800/60 px-5 py-4">
            <SheetHeader>
              <SheetTitle className="text-white flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-400" />레벨 승급 진행률
              </SheetTitle>
            </SheetHeader>
          </div>
          <div className="px-5 py-4 space-y-4">
            {/* 현재 레벨 */}
            <div className="bg-gradient-to-r from-yellow-900/30 to-orange-900/30 border border-yellow-800/30 rounded-xl p-5 text-center">
              <div className="text-4xl font-bold text-yellow-400 mb-1">Lv.{levelProgress?.currentLevel ?? 0}</div>
              {levelProgress?.isMaxLevel ? (
                <p className="text-yellow-300 text-sm">최고 레벨 도달!</p>
              ) : (
                <p className="text-gray-400 text-sm">다음 레벨: <span className="text-yellow-300">Lv.{levelProgress?.nextLevel}</span></p>
              )}
            </div>

            {/* 승급 조건 진행률 */}
            {!levelProgress?.isMaxLevel && levelProgress && (
              <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-4 space-y-4">
                <h3 className="text-white text-sm font-medium">승급 조건</h3>
                {/* 추천인 수 */}
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-400 flex items-center gap-1"><UserPlus className="w-3.5 h-3.5" />직접 추천인</span>
                    <span className="text-white">{levelProgress.referrals.current} / {levelProgress.referrals.required}명</span>
                  </div>
                  <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full transition-all" style={{ width: `${levelProgress.referrals.progress}%` }} />
                  </div>
                  <p className="text-right text-xs text-gray-500 mt-0.5">{levelProgress.referrals.progress.toFixed(1)}%</p>
                </div>
                {/* 팀 매출 */}
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-400 flex items-center gap-1"><BarChart3 className="w-3.5 h-3.5" />팀 매출</span>
                    <span className="text-white">₮{levelProgress.teamSales.current.toLocaleString()} / ₮{levelProgress.teamSales.required.toLocaleString()}</span>
                  </div>
                  <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-[#7c4dff] to-[#5c35cc] rounded-full transition-all" style={{ width: `${levelProgress.teamSales.progress}%` }} />
                  </div>
                  <p className="text-right text-xs text-gray-500 mt-0.5">{levelProgress.teamSales.progress.toFixed(1)}%</p>
                </div>
              </div>
            )}

            {/* 전체 레벨 기준표 */}
            {levelProgress?.allCriteria && (
              <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-4">
                <h3 className="text-white text-sm font-medium mb-3">레벨별 승급 기준</h3>
                <div className="space-y-2">
                  {Object.entries(levelProgress.allCriteria).map(([lvl, criteria]) => {
                    const c = criteria as { minReferrals: number; minTeamSales: number };
                    const isCurrentTarget = Number(lvl) === levelProgress.nextLevel;
                    const isPassed = Number(lvl) <= (levelProgress.currentLevel);
                    return (
                      <div key={lvl} className={`flex items-center justify-between text-xs p-2 rounded-lg ${
                        isCurrentTarget ? "bg-yellow-900/20 border border-yellow-800/30" :
                        isPassed ? "bg-green-900/10 border border-green-800/20" :
                        "bg-[#08061280]"
                      }`}>
                        <div className="flex items-center gap-2">
                          {isPassed ? <CheckCircle className="w-3.5 h-3.5 text-green-400" /> : <span className="w-3.5 h-3.5 rounded-full border border-gray-600" />}
                          <span className={isPassed ? "text-green-400" : isCurrentTarget ? "text-yellow-400" : "text-gray-400"}>Lv.{lvl}</span>
                        </div>
                        <div className="text-gray-500">
                          추천 {c.minReferrals}명 · 매출 ₮{c.minTeamSales.toLocaleString()}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* Bot Trading Terminal Overlay - CompactTradeMonitor 기반 */}
      {tradingTerminalBot && (() => {
        // 해당 봇의 구독 정보에서 통계 계산
        const botSub = activeSubs.find(s => (s.productNameKo || s.productName) === tradingTerminalBot);
        const startDate = botSub?.startedAt ? new Date(botSub.startedAt) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const daysRunning = Math.max(1, Math.floor((Date.now() - startDate.getTime()) / (1000 * 60 * 60 * 24)));
        const totalTrades = daysRunning * 72; // 일 72건 평균
        const totalProfitRate = parseFloat(botSub?.totalEarned ?? "0") > 0
          ? (parseFloat(botSub!.totalEarned!) / parseFloat(botSub!.amount) * 100)
          : daysRunning * parseFloat(botSub?.dailyRoi ?? "0.5");
        const botStats = { totalTrades, totalProfitRate, daysRunning };
        return (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center"
            style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}
            onClick={(e) => { if (e.target === e.currentTarget) setTradingTerminalBot(null); }}
          >
            <div
              className="w-full max-w-md rounded-t-3xl overflow-hidden flex flex-col"
              style={{
                background: "#0a0b14",
                border: "1px solid #252a3d",
                borderBottom: "none",
                maxHeight: "85vh",
                animation: "slideUp 0.3s ease-out",
              }}
            >
              {/* 핸들 */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 rounded-full" style={{ background: "#252a3d" }} />
              </div>
              {/* 헤더 */}
              <div className="px-5 py-3 flex items-center justify-between" style={{ borderBottom: "1px solid #252a3d" }}>
                <div>
                  <div className="text-lg font-black" style={{ color: "#e8eaf6" }}>{tradingTerminalBot}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: "#7c4dff" }} />
                    <span className="text-xs font-bold" style={{ color: "#7c4dff" }}>LIVE 실시간 차익거래</span>
                  </div>
                </div>
                <button
                  onClick={() => setTradingTerminalBot(null)}
                  className="w-8 h-8 rounded-full flex items-center justify-center"
                  style={{ background: "#161926", color: "#8b90a8" }}
                >
                  ✕
                </button>
              </div>
              {/* 콘텐츠 */}
              <div className="flex-1 overflow-hidden p-3">
                <CompactTradeMonitor mode="both" maxHeight={480} botName={tradingTerminalBot} botStats={botStats} />
              </div>
            </div>
          <style>{`
            @keyframes slideUp {
              from { transform: translateY(100%); opacity: 0; }
              to { transform: translateY(0); opacity: 1; }
            }
          `}</style>
        </div>
        );
      })()}
    </div>
  );
}
