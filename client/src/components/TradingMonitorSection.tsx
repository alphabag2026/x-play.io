import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import TradeDetailPanel, { type TradeDetailData } from "./TradeDetailPanel";
import {
  Home, MessageSquare, ClipboardList, Radio, User, Wallet,
  ChevronRight, TrendingUp, Shield, Zap, X,
  ArrowUpRight, ArrowDownRight, Gift, Users, BarChart3,
  Download, RefreshCw, Star, Info, Copy, Check
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Area, AreaChart, CartesianGrid,
  BarChart, Bar, Cell
} from "recharts";

// ─── XPlay 다크 테마 색상 팔레트 ─────────────────────────────────────────────
const C = {
  bg:        "#0a0b14",        // oklch(0.08 0.015 260) 딥 다크
  panel:     "#111320",        // oklch(0.12 0.022 260) 패널
  panel2:    "#161926",        // 약간 밝은 패널
  border:    "#252a3d",        // oklch(0.22 0.035 260)
  muted:     "#4a5068",        // 뮤트 텍스트
  text:      "#e8eaf6",        // 밝은 텍스트
  subtext:   "#8b90a8",        // 서브 텍스트
  primary:   "#e84040",        // XPlay primary (레드/오렌지)
  primaryGrad: "linear-gradient(135deg, #e84040, #c02020)",
  accent:    "#7c4dff",        // 보라 악센트
  accentGrad: "linear-gradient(135deg, #7c4dff, #5c35cc)",
  cyan:      "#00bcd4",        // 청록
  cyanGrad:  "linear-gradient(135deg, #00bcd4, #0097a7)",
  gold:      "#ffc107",        // 골드
  red:       "#f44336",        // 매도 레드
  green:     "#4caf50",        // 수익 그린 (수치에만 사용)
};

// ─── XP 토큰 가격 데이터 ──────────────────────────────────────────────────────
const XP_BASE_PRICE = 1.0000;
const XUSD_BASE_PRICE = 1.0003;
function generateXPHistory(days: number, basePrice: number) {
  const now = Date.now();
  const totalDays = 90; // 90일치 데이터 생성 (더 긴 상승 히스토리)
  // 자연스러운 S자 상승 곡선: 초기 저가 → 느린 상승 → 가속 → 현재가 안정
  // 구간별 가격 앵커 포인트 설정
  const anchors = [
    { day: 0,   price: 0.0001 },   // 90일 전: 상장 초기
    { day: 12,  price: 0.0006 },   // 78일 전: 초기 관심
    { day: 25,  price: 0.004  },   // 65일 전: 첫 상승
    { day: 38,  price: 0.018  },   // 52일 전: 가속 시작
    { day: 50,  price: 0.08   },   // 40일 전: 본격 상승
    { day: 62,  price: 0.28   },   // 28일 전: 급등
    { day: 72,  price: 0.58   },   // 18일 전: 고점 접근
    { day: 80,  price: 0.79   },   // 10일 전: 조정
    { day: 86,  price: 0.91   },   // 4일 전: 재상승
    { day: 90,  price: basePrice },// 현재: $1.00
  ];
  const allData = [];
  for (let i = 0; i <= totalDays; i++) {
    const ts = now - (totalDays - i) * 24 * 60 * 60 * 1000;
    // 앵커 포인트 사이 선형 보간
    let segPrice = basePrice;
    for (let a = 0; a < anchors.length - 1; a++) {
      if (i >= anchors[a].day && i <= anchors[a + 1].day) {
        const t = (i - anchors[a].day) / (anchors[a + 1].day - anchors[a].day);
        segPrice = anchors[a].price + t * (anchors[a + 1].price - anchors[a].price);
        break;
      }
    }
    // 가격대별 노이즈 비율 (저가일수록 노이즈 크게)
    const noiseRatio = segPrice < 0.01 ? 0.10 : segPrice < 0.1 ? 0.06 : segPrice < 0.5 ? 0.03 : 0.015;
    const noise = 1 + (Math.random() * noiseRatio * 2 - noiseRatio);
    const finalPrice = Math.max(0.0001, segPrice * noise);
    allData.push({
      time: new Date(ts).toLocaleDateString("ko-KR", { month: "short", day: "numeric" }),
      price: parseFloat(finalPrice.toFixed(6)),
    });
  }
  // 마지막 포인트는 정확히 현재가로 고정
  allData[allData.length - 1].price = basePrice;
  // 7일이면 마지막 7일치, 30일이면 마지막 30일치 반환
  const data = days === 7 ? allData.slice(-8) : allData.slice(-31);
  return data;
}

// ─── 가격 데이터 ──────────────────────────────────────────────────────────────
const INITIAL_PRICES = [
  { symbol: "XP/USDT",   price: XP_BASE_PRICE,   change: +8.32 },
  { symbol: "XUSD/USDT", price: XUSD_BASE_PRICE,  change: +0.03  },
  { symbol: "BTC/USDT",  price: 104200.51,         change: -1.23  },
  { symbol: "ETH/USDT",  price: 2519.16,           change: -1.47  },
  { symbol: "BNB/USDT",  price: 653.96,            change: -3.15  },
  { symbol: "SOL/USDT",  price: 166.44,            change: -2.84  },
  { symbol: "XRP/USDT",  price: 2.38,              change: +1.22  },
  { symbol: "ADA/USDT",  price: 0.7812,            change: +0.65  },
  { symbol: "DOGE/USDT", price: 0.2341,            change: -1.88  },
  { symbol: "AVAX/USDT", price: 23.45,             change: +2.11  },
];

// ─── 거래 데이터 ─────────────────────────────────────────────────────────────
const TOKENS = ["WETH", "USDC", "XP", "IDL", "XUSD", "WBTC", "MATIC", "BNB", "LINK", "UNI"];
const PROTOCOLS = ["uniswap", "quickswap", "pancakeswap", "sushiswap", "curve"];

function randomHash() {
  const chars = "0123456789abcdef";
  let h = "0x";
  for (let i = 0; i < 64; i++) h += chars[Math.floor(Math.random() * 16)];
  return h.slice(0, 6) + "..." + h.slice(-6);
}

// BSC 체인 위주로 설정 (USDT는 BSC BEP-20 기준)
const CHAINS_LIST = ["BSC", "BSC", "BSC", "ETHEREUM", "ARBITRUM"];
const FEE_TOKENS: Record<string, string> = { POLYGON: "MATIC", BSC: "BNB", ETHEREUM: "ETH", ARBITRUM: "ETH", OPTIMISM: "ETH" };

interface TradeItem {
  id: number; hash: string; amount: number; yieldAmt: number;
  yieldRate: number; token: string; fromProto: string; toProto: string;
  // 경로/실행정보/정보 필드
  buyExchange: string; sellExchange: string;
  buyPrice: number; sellPrice: number; spread: number;
  volume: number; totalProfit: number; fees: number; feeToken: string;
  taskId: number; chain: string;
}

function generateTrade(id: number): TradeItem {
  const token = TOKENS[Math.floor(Math.random() * TOKENS.length)];
  const proto1 = PROTOCOLS[Math.floor(Math.random() * PROTOCOLS.length)];
  let proto2 = PROTOCOLS[Math.floor(Math.random() * PROTOCOLS.length)];
  while (proto2 === proto1) proto2 = PROTOCOLS[Math.floor(Math.random() * PROTOCOLS.length)];
  const amount = parseFloat((Math.random() * 900 + 1).toFixed(4));
  const yieldAmt = parseFloat((Math.random() * 2).toFixed(6));
  const yieldRate = parseFloat((Math.random() * 2).toFixed(4));
  // 실행 정보 생성
  const basePrice = token === "XP" ? XP_BASE_PRICE
    : token === "XUSD" ? XUSD_BASE_PRICE
    : token === "WBTC" ? 104200
    : token === "WETH" ? 2519
    : parseFloat((Math.random() * 100 + 1).toFixed(4));
  const spreadPct = parseFloat((Math.random() * 0.3 + 0.05).toFixed(4));
  const buyPrice = parseFloat((basePrice * (1 - spreadPct / 200)).toFixed(8));
  const sellPrice = parseFloat((basePrice * (1 + spreadPct / 200)).toFixed(8));
  const volume = parseFloat((Math.random() * 10 + 0.5).toFixed(4));
  const totalProfit = parseFloat((volume * spreadPct / 100).toFixed(6));
  const chain = CHAINS_LIST[Math.floor(Math.random() * CHAINS_LIST.length)];
  const feeToken = FEE_TOKENS[chain] ?? "MATIC";
  const fees = parseFloat((volume * 0.001 + Math.random() * 0.05).toFixed(6));
  const taskId = 100000 + id * 7 + Math.floor(Math.random() * 100);
  return {
    id, hash: randomHash(), amount, yieldAmt, yieldRate, token, fromProto: proto1, toProto: proto2,
    buyExchange: proto1, sellExchange: proto2,
    buyPrice, sellPrice, spread: spreadPct, volume, totalProfit, fees, feeToken,
    taskId, chain,
  };
}

// ─── 거래 신호 ────────────────────────────────────────────────────────────────
const SIGNAL_PAIRS = ["XP/USDT", "BTC/USDT", "ETH/USDT", "BNB/USDT", "SOL/USDT", "XUSD/USDT"];
function generateSignal(id: number) {
  const pair = SIGNAL_PAIRS[Math.floor(Math.random() * SIGNAL_PAIRS.length)];
  // XP는 채굴로만 획득 가능 - XP 쌍에서는 SELL 신호만 표시
  const type = pair.startsWith("XP") ? "SELL" : (Math.random() > 0.4 ? "BUY" : "SELL");
  const confidence = Math.floor(Math.random() * 20 + 80);
  const price = pair.startsWith("XP") ? (XP_BASE_PRICE + Math.random() * 0.005 - 0.002).toFixed(6)
    : pair.startsWith("BTC") ? (104200 + Math.random() * 200 - 100).toFixed(2)
    : pair.startsWith("ETH") ? (2519 + Math.random() * 20 - 10).toFixed(2)
    : pair.startsWith("XUSD") ? (1.0003 + Math.random() * 0.001 - 0.0005).toFixed(4)
    : (100 + Math.random() * 10).toFixed(2);
  const secsAgo = Math.floor(Math.random() * 120);
  return { id, pair, type, confidence, price, secsAgo };
}

// ─── 하단 탭 ─────────────────────────────────────────────────────────────────
const TABS = [
  { id: "home",    label: "홈",      icon: Home },
  { id: "chat",    label: "채팅",    icon: MessageSquare },
  { id: "orders",  label: "주문",    icon: ClipboardList },
  { id: "signals", label: "거래신호", icon: Radio },
  { id: "profile", label: "내정보",  icon: User },
];

// ─── 커스텀 툴팁 ─────────────────────────────────────────────────────────────
function XPTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  const price = payload[0].value;
  const volume = (price * (Math.random() * 500000 + 100000)).toFixed(0);
  return (
    <div className="rounded-xl px-3 py-2.5 text-xs shadow-xl" style={{ background: C.panel2, border: `1px solid ${C.primary}66`, color: C.text, minWidth: 140 }}>
      <div className="mb-1.5 font-semibold" style={{ color: C.subtext }}>{label}</div>
      <div className="flex items-center justify-between gap-4 mb-1">
        <span style={{ color: C.subtext }}>가격</span>
        <span className="font-bold" style={{ color: C.primary }}>${price.toFixed(6)}</span>
      </div>
      <div className="flex items-center justify-between gap-4">
        <span style={{ color: C.subtext }}>거래량</span>
        <span className="font-semibold" style={{ color: C.text }}>${parseInt(volume).toLocaleString()}</span>
      </div>
    </div>
  );
}

// ─── 메인 컴포넌트 ────────────────────────────────────────────────────────────
interface TradingMonitorSectionProps {
  activeTab?: string;
  onTabChange?: (tab: string) => void;
}

export default function TradingMonitorSection({ activeTab: externalTab, onTabChange }: TradingMonitorSectionProps = {}) {
  const [internalTab, setInternalTab] = useState("home");
  const activeTab = externalTab !== undefined ? externalTab : internalTab;
  const setActiveTab = (tab: string) => {
    setInternalTab(tab);
    if (onTabChange) onTabChange(tab);
    // 탭 전환 시 스크롤 위치 유지 (이전 탭이 home이면 맨 위로)
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };
  const [prices, setPrices] = useState(INITIAL_PRICES);
  const [trades, setTrades] = useState<TradeItem[]>(() => Array.from({ length: 14 }, (_, i) => generateTrade(i)));
  const [signals, setSignals] = useState(() => Array.from({ length: 8 }, (_, i) => generateSignal(i)));
  const [filter, setFilter] = useState("전체");
  const [chartRange, setChartRange] = useState<7 | 30>(30);
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [tradeSide, setTradeSide] = useState<"buy" | "sell">("buy");
  const [tradeAmount, setTradeAmount] = useState("");
  const [tradePrice, setTradePrice] = useState(""); // 사용자 직접 입력 지정가
  const [copiedAddr, setCopiedAddr] = useState(false); // 복사 완료 상태
  const [showExchangeModal, setShowExchangeModal] = useState(false);
  const [exchangeAmount, setExchangeAmount] = useState("");
  const { isConnected, address } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const walletConnected = isConnected;
  const [profileTab, setProfileTab] = useState<"direct" | "indirect">("direct");
  const [inviteCode, setInviteCode] = useState("");
  const [debouncedInviteCode, setDebouncedInviteCode] = useState("");
  const [showInvitePanel, setShowInvitePanel] = useState(false);
  const [copiedInviteCode, setCopiedInviteCode] = useState(false);
  const [copiedInviteLink, setCopiedInviteLink] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [showReferralStats, setShowReferralStats] = useState(false);
  const [pendingRefCode, setPendingRefCode] = useState<string | null>(null);
  const [showChangeReferralModal, setShowChangeReferralModal] = useState(false);
  const [changeReferralCode, setChangeReferralCode] = useState("");
  const [changeReferralReason, setChangeReferralReason] = useState("");
  const [showXusdInfo, setShowXusdInfo] = useState(false);
  // 스테이킹 현황 (로컬 상태 시뮬레이션)
  const [stakedXusd, setStakedXusd] = useState(0);
  const [stakedComboXusd, setStakedComboXusd] = useState(0);
  const [stakedComboUsdt, setStakedComboUsdt] = useState(0);
  const [minedXp, setMinedXp] = useState(0);
  // 스테이킹 모달
  const [showStakingModal, setShowStakingModal] = useState(false);
  const [stakingMode, setStakingMode] = useState<"solo" | "combo">("solo");
  const [stakingAmount, setStakingAmount] = useState("");
  const [stakingComboUsdt, setStakingComboUsdt] = useState("");
  // OTC 호가창 모달
  const [showOtcModal, setShowOtcModal] = useState(false);
  const [otcOrders] = useState(() => {
    const orders: { id: number; side: "buy" | "sell"; price: number; amount: number; total: number }[] = [];
    for (let i = 0; i < 8; i++) {
      orders.push({ id: i, side: "buy", price: parseFloat((1 - i * 0.0012).toFixed(4)), amount: parseFloat((Math.random() * 5000 + 500).toFixed(0)), total: 0 });
    }
    for (let i = 0; i < 8; i++) {
      orders.push({ id: 100 + i, side: "sell", price: parseFloat((1 + (i + 1) * 0.0012).toFixed(4)), amount: parseFloat((Math.random() * 5000 + 500).toFixed(0)), total: 0 });
    }
    return orders.map(o => ({ ...o, total: parseFloat((o.price * o.amount).toFixed(2)) }));
  });
  // 수익 내역 모달
  const [showEarningsModal, setShowEarningsModal] = useState(false);
  const [earningsTab, setEarningsTab] = useState<"daily_xusd" | "daily_usdt" | "staking_xp">("daily_xusd");
  // USDT 수령 주소
  const [usdtReceiveAddr, setUsdtReceiveAddr] = useState("");
  const [usdtAddrInput, setUsdtAddrInput] = useState("");
  const [editingUsdtAddr, setEditingUsdtAddr] = useState(false);
  // 내 미체결 주문
  type MyOrder = { id: number; side: "buy" | "sell"; price: number; amount: number; total: number; fee: number; createdAt: string; };
  const [myOrders, setMyOrders] = useState<MyOrder[]>([]);
  const [showMyOrders, setShowMyOrders] = useState(false);
  // 주문 취소 확인 팝업
  const [cancelConfirmOrder, setCancelConfirmOrder] = useState<MyOrder | null>(null);
  // 수령 주소 설정 모달
  const [showAddrModal, setShowAddrModal] = useState(false);
  // AI 거래 상세 패널
  const [selectedTrade, setSelectedTrade] = useState<TradeDetailData | null>(null);
  const tradeIdRef = useRef(100);
  const signalIdRef = useRef(200);
  // ─── tRPC API 훅 ─────────────────────────────────────────────────────────
  // 채굴기 현황 조회
  const { data: machineData, refetch: refetchMachines } = trpc.mining.getMyMachines.useQuery(
    { walletAddress: address ?? "" },
    { enabled: !!address }
  );
  // 채굴기 구매 mutation
  const purchaseMachineMutation = trpc.mining.purchaseMachine.useMutation({
    onSuccess: () => {
      refetchMachines();
      setShowStakingModal(false);
      setStakingAmount("");
      setStakingComboUsdt("");
      toast.success("채굴기 구매 완료", { description: "채굴기가 성공적으로 등록되었습니다." });
    },
    onError: (e) => toast.error("오류", { description: e.message }),
  });
  // OTC 주문 조회
  const { data: otcOrdersData, refetch: refetchOtcOrders } = trpc.otc.getMyOrders.useQuery(
    { walletAddress: address ?? "", status: "pending" },
    { enabled: !!address }
  );
  // OTC 주문 등록 mutation
  const placeOtcOrderMutation = trpc.otc.placeOrder.useMutation({
    onSuccess: (result) => {
      refetchOtcOrders();
      if (result.status === "filled") {
        // 완전 체결
        toast.success("주문 완전 체결!", {
          description: `${result.filledAmount?.toFixed(4)} XP 전량 체결되었습니다.`,
          duration: 5000,
        });
      } else if (result.status === "partial") {
        // 부분 체결
        toast.success("주문 부분 체결", {
          description: `${result.filledAmount?.toFixed(4)} XP 체결, ${result.remainingAmount?.toFixed(4)} XP 미체결 대기 중`,
          duration: 6000,
        });
      } else {
        // 미체결 (pending)
        toast.success("주문 등록 완료", { description: "미체결 주문에 추가되었습니다." });
      }
    },
    onError: (e) => toast.error("오류", { description: e.message }),
  });
  // OTC 주문 취소 mutation
  const cancelOtcOrderMutation = trpc.otc.cancelOrder.useMutation({
    onSuccess: () => {
      refetchOtcOrders();
      setCancelConfirmOrder(null);
      toast.success("주문 취소 완료");
    },
    onError: (e) => toast.error("오류", { description: e.message }),
  });
  // 수익 내역 조회
  const { data: earningsData } = trpc.earnings.getEarnings.useQuery(
    { walletAddress: address ?? "", type: earningsTab === "daily_xusd" ? "xusd" : earningsTab === "daily_usdt" ? "usdt" : "xp" },
    { enabled: !!address && showEarningsModal }
  );
  // 초대코드 시스템
  const { data: inviteInfo, refetch: refetchInviteInfo } = trpc.wallet.getMyInviteInfo.useQuery(
    undefined,
    { enabled: !!address }
  );
  const { data: referralStats } = trpc.wallet.getMyReferralStats.useQuery(
    undefined,
    { enabled: !!address && showReferralStats }
  );
  const connectReferralMutation = trpc.wallet.connectReferral.useMutation({
    onSuccess: (data) => {
      toast.success(data.message || "추천인 연결 완료!");
      setInviteCode("");
      setPendingRefCode(null);
      refetchInviteInfo();
    },
    onError: (err) => toast.error(err.message),
  });
  const { data: referralChangeStatus, refetch: refetchChangeStatus } = trpc.wallet.getMyReferralChangeStatus.useQuery(
    undefined,
    { enabled: !!address }
  );
  const requestReferralChangeMutation = trpc.wallet.requestReferralChange.useMutation({
    onSuccess: (data) => {
      toast.success(data.message || "추천인 변경 요청 완료!");
      setShowChangeReferralModal(false);
      setChangeReferralCode("");
      setChangeReferralReason("");
      refetchChangeStatus();
    },
    onError: (err) => toast.error(err.message),
  });
  const trackInviteClickMutation = trpc.wallet.trackInviteClick.useMutation();

  // 초대 코드 입력 debounce (500ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedInviteCode(inviteCode.trim().toUpperCase());
    }, 500);
    return () => clearTimeout(timer);
  }, [inviteCode]);

  // 실시간 유효성 검사 쿼리
  const { data: validateResult, isFetching: isValidating } = trpc.wallet.validateInviteCode.useQuery(
    { inviteCode: debouncedInviteCode, walletAddress: address ?? undefined },
    {
      enabled: debouncedInviteCode.length >= 4,
      retry: false,
      staleTime: 10000,
    }
  );

  // URL ref= 파라미터 자동 처리
  useEffect(() => {
    // 1) 쿼리스트링 ?ref= 우선 확인 (SNS 공유 시 해시 잘림 대응)
    const searchParams = new URLSearchParams(window.location.search);
    const queryRef = searchParams.get("ref")?.toUpperCase();
    // 2) 해시 #/?ref= 확인
    const hash = window.location.hash; // e.g. "#/?ref=ABC1234"
    const hashMatch = hash.match(/[?&]ref=([A-Z0-9a-z]{4,10})/);
    const hashRef = hashMatch ? hashMatch[1].toUpperCase() : null;
    // 3) 쿼리스트링 우선, 없으면 해시
    const refCode = queryRef || hashRef;
    if (refCode && /^[A-Z0-9]{4,10}$/.test(refCode)) {
      // localStorage에 저장 (지갑 연결 전에도 유지)
      localStorage.setItem("pendingRefCode", refCode);
      setPendingRefCode(refCode);
      setInviteCode(refCode);
      // 쿼리스트링에서 왔다면 해시로 정규화 (URL 정리)
      if (queryRef && !hashRef) {
        const newUrl = `${window.location.pathname}#/?ref=${refCode}`;
        window.history.replaceState(null, "", newUrl);
      }
    } else {
      // localStorage에서 복원
      const saved = localStorage.getItem("pendingRefCode");
      if (saved) {
        setPendingRefCode(saved);
        setInviteCode(saved);
      }
    }
  }, []);

  // 지갑 연결 후 자동 추천인 연결 (추천인 없을 때만)
  useEffect(() => {
    if (address && pendingRefCode && inviteInfo && !inviteInfo.referrerUid) {
      // 지갑 연결 완료 + 추천인 없음 + 대기중 코드 있음 → 자동 연결 시도
      connectReferralMutation.mutate({ inviteCode: pendingRefCode });
      localStorage.removeItem("pendingRefCode");
    }
  }, [address, inviteInfo]); // eslint-disable-line react-hooks/exhaustive-deps

  // 수령 주소 조회
  const { data: receiveAddrData, refetch: refetchReceiveAddr } = trpc.receiveAddress.get.useQuery(
    { walletAddress: address ?? "" },
    { enabled: !!address }
  );
  // 수령 주소 저장 mutation
  const saveReceiveAddrMutation = trpc.receiveAddress.save.useMutation({
    onSuccess: () => {
      refetchReceiveAddr();
      setEditingUsdtAddr(false);
      toast.success("수령 주소 등록 완료");
    },
    onError: (e) => toast.error("오류", { description: e.message }),
  });
  // 수령 주소 삭제 mutation
  const removeReceiveAddrMutation = trpc.receiveAddress.remove.useMutation({
    onSuccess: () => {
      refetchReceiveAddr();
      toast.success("수령 주소 삭제 완료");
    },
    onError: (e) => toast.error("오류", { description: e.message }),
  });

  // DB에서 불러온 수령 주소를 로컬 상태에 동기화
  useEffect(() => {
    if (receiveAddrData?.receiveAddress) {
      setUsdtReceiveAddr(receiveAddrData.receiveAddress);
    } else {
      setUsdtReceiveAddr("");
    }
  }, [receiveAddrData]);

  const xpChart7 = useMemo(() => generateXPHistory(7, XP_BASE_PRICE), []);
  const xpChart30 = useMemo(() => generateXPHistory(30, XP_BASE_PRICE), []);
  const chartData = chartRange === 7 ? xpChart7 : xpChart30;

  const xpPrice = prices.find(p => p.symbol === "XP/USDT");
  const xusdPrice = prices.find(p => p.symbol === "XUSD/USDT");

  useEffect(() => {
    const interval = setInterval(() => {
      setPrices(prev => prev.map(p => ({
        ...p,
        price: parseFloat((p.price * (1 + (Math.random() * 0.002 - 0.001))).toFixed(
          p.symbol.startsWith("XP/") ? 6 : p.symbol.startsWith("XUSD") ? 4 : 2
        )),
        change: parseFloat((p.change + (Math.random() * 0.06 - 0.03)).toFixed(2)),
      })));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const addTrade = useCallback(() => {
    const scrollY = window.scrollY;
    tradeIdRef.current++;
    setTrades(prev => [generateTrade(tradeIdRef.current), ...prev.slice(0, 29)]);
    // 스크롤 위치 복원 (requestAnimationFrame으로 DOM 업데이트 후 실행)
    requestAnimationFrame(() => {
      window.scrollTo({ top: scrollY, behavior: "instant" as ScrollBehavior });
    });
  }, []);
  useEffect(() => {
    const t = setInterval(addTrade, Math.random() * 3000 + 2000);
    return () => clearInterval(t);
  }, [addTrade]);
  useEffect(() => {
    const t = setInterval(() => {
      const scrollY = window.scrollY;
      signalIdRef.current++;
      setSignals(prev => [generateSignal(signalIdRef.current), ...prev.slice(0, 14)]);
      requestAnimationFrame(() => {
        window.scrollTo({ top: scrollY, behavior: "instant" as ScrollBehavior });
      });
    }, 5000);
    return () => clearInterval(t);
  }, []);

  const filteredTrades = filter === "전체" ? trades : trades.filter(t => t.token === filter);
  // OTC 수수료: 매수 1.5%, 매도 20%
  const OTC_BUY_FEE = 0.015;
  const OTC_SELL_FEE = 0.20;
  const tradeRawTotal = tradeAmount && xpPrice
    ? parseFloat(tradeAmount) * xpPrice.price : 0;
  const tradeFeeRate = tradeSide === "buy" ? OTC_BUY_FEE : OTC_SELL_FEE;
  const tradeFeeAmt = tradeRawTotal * tradeFeeRate;
  const tradeTotal = tradeRawTotal > 0
    ? (tradeSide === "buy" ? tradeRawTotal + tradeFeeAmt : tradeRawTotal - tradeFeeAmt).toFixed(4)
    : "0.0000";
  const income24h = 0.0124;
  const alphaScore = "U25";
  const exchangeTotal = exchangeAmount ? (parseFloat(exchangeAmount) * 0.998).toFixed(4) : "0.0000";
  const exchangeFee = exchangeAmount ? (parseFloat(exchangeAmount) * 0.002).toFixed(4) : "0";

  return (
    <>
    <div className="relative w-full pt-16" style={{ background: C.bg, minHeight: "100vh", fontFamily: "'Inter', sans-serif" }}>

      {/* ── LIVE 가격 티커 ── */}
      <div className="overflow-hidden py-2.5" style={{ background: `linear-gradient(135deg, ${C.panel2}, #1a1030)` }}>
        <div className="flex items-center" style={{ animation: "marquee 30s linear infinite", width: "max-content" }}>
          {[0, 1].map(rep => (
            <div key={rep} className="flex items-center gap-4 px-4">
              <span className="px-2.5 py-0.5 rounded text-xs font-black text-white flex-shrink-0"
                style={{ background: C.primary }}>LIVE</span>
              {prices.map((p, i) => (
                <span key={i} className="flex items-center gap-2 text-sm flex-shrink-0">
                  <span className={`font-bold ${p.symbol.startsWith("XP/") || p.symbol.startsWith("XUSD") ? "" : ""}`}
                    style={{ color: p.symbol.startsWith("XP/") ? C.gold : p.symbol.startsWith("XUSD") ? C.cyan : C.text }}>
                    {p.symbol}
                  </span>
                  <span style={{ color: p.change >= 0 ? C.green : C.red }}>
                    {p.change >= 0 ? "+" : ""}{p.change.toFixed(2)}%
                  </span>
                  <span className="font-mono" style={{ color: C.subtext }}>
                    {p.symbol.startsWith("XP/") ? `$${p.price.toFixed(6)}`
                      : p.symbol.startsWith("XUSD") ? `$${p.price.toFixed(4)}`
                      : p.price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span style={{ color: C.border }}>|</span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ── 탭 콘텐츠 ── */}
      <div className="pb-20">

        {/* 홈 탭 */}
        {activeTab === "home" && (
          <div>
            {/* KPI 대시보드 카드 */}
            <div className="grid grid-cols-3 gap-2 p-3" style={{ background: C.bg }}>
              {/* 24H INCOME */}
              <div className="rounded-2xl p-3" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
                <div className="flex items-center gap-1 mb-2">
                  <TrendingUp className="w-3 h-3" style={{ color: C.subtext }} />
                  <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: C.subtext }}>24H INCOME</span>
                </div>
                <div className="text-base font-black" style={{ color: C.green }}>+{income24h.toFixed(4)}%</div>
                <div className="text-[10px] mt-1" style={{ color: C.muted }}>+{(income24h * 0.9).toFixed(4)}% vs yesterday</div>
              </div>

              {/* ALPHA */}
              <div className="rounded-2xl p-3" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
                <div className="flex items-center gap-1 mb-2">
                  <Zap className="w-3 h-3" style={{ color: C.gold }} />
                  <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: C.subtext }}>ALPHA</span>
                </div>
                <div className="text-base font-black" style={{ color: C.text }}>{alphaScore}</div>
                <div className="text-[10px] mt-1" style={{ color: C.muted }}>AI excess return</div>
              </div>

              {/* RISK LEVEL */}
              <div className="rounded-2xl p-3" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
                <div className="flex items-center gap-1 mb-2">
                  <Shield className="w-3 h-3" style={{ color: C.subtext }} />
                  <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: C.subtext }}>RISK LEVEL</span>
                </div>
                <div className="text-base font-black" style={{ color: C.primary }}>LOW</div>
                <div className="mt-1.5 h-1 rounded-full overflow-hidden" style={{ background: C.border }}>
                  <div className="h-full rounded-full" style={{ width: "20%", background: C.primaryGrad }} />
                </div>
              </div>
            </div>

            {/* XP 토큰 가격 + 차트 */}
            <div className="mx-3 mt-3 rounded-2xl overflow-hidden" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
              <div className="flex items-center justify-between px-4 pt-4 pb-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-black" style={{ color: C.text }}>XP Token</span>
                    <span className="px-2 py-0.5 rounded-full text-xs font-bold text-white" style={{ background: C.primary }}>LIVE</span>
                  </div>
                  {xpPrice && (
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-2xl font-black" style={{ color: C.text }}>${xpPrice.price.toFixed(6)}</span>
                      <span className={`flex items-center gap-0.5 text-sm font-bold px-2 py-0.5 rounded-full`}
                        style={{
                          background: xpPrice.change >= 0 ? `${C.green}22` : `${C.red}22`,
                          color: xpPrice.change >= 0 ? C.green : C.red
                        }}>
                        {xpPrice.change >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                        {Math.abs(xpPrice.change).toFixed(2)}%
                      </span>
                    </div>
                  )}
                  {xusdPrice && (
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs" style={{ color: C.subtext }}>XUSD:</span>
                      <span className="text-xs font-semibold" style={{ color: C.cyan }}>${xusdPrice.price.toFixed(4)}</span>
                      <span className="text-xs" style={{ color: xusdPrice.change >= 0 ? C.green : C.red }}>
                        {xusdPrice.change >= 0 ? "+" : ""}{xusdPrice.change.toFixed(2)}%
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2">
                  <div className="flex gap-1">
                    {([7, 30] as const).map(r => (
                      <button key={r} onClick={() => setChartRange(r)}
                        className="px-2.5 py-1 rounded-lg text-xs font-bold transition-all"
                        style={{
                          background: chartRange === r ? C.primary : C.panel2,
                          color: chartRange === r ? "#fff" : C.subtext
                        }}>
                        {r}D
                      </button>
                    ))}
                  </div>
                  <button onClick={() => { setShowTradeModal(true); setTradeSide("sell"); }}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold text-white"
                    style={{ background: `linear-gradient(135deg, ${C.red}, #b71c1c)` }}>
                    매도하기
                  </button>
                </div>
              </div>

              <div className="cursor-pointer px-1 pb-3" onClick={() => setShowTradeModal(true)}>
                <ResponsiveContainer width="100%" height={160}>
                  <AreaChart data={chartData} margin={{ top: 5, right: 5, bottom: 0, left: 0 }}>
                    <defs>
                      <linearGradient id="xpGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={C.primary} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={C.primary} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke={C.border} />
                    <XAxis dataKey="time" tick={{ fill: C.subtext, fontSize: 10 }} tickLine={false} axisLine={false}
                      interval={chartRange === 7 ? 1 : 6} />
                    <YAxis tick={{ fill: C.subtext, fontSize: 10 }} tickLine={false} axisLine={false}
                      tickFormatter={v => `$${v.toFixed(4)}`} width={60} />
                    <Tooltip content={<XPTooltip />} />
                    <Area type="monotone" dataKey="price" stroke={C.primary} strokeWidth={2}
                      fill="url(#xpGrad)" dot={false} activeDot={{ r: 4, fill: C.primary }} />
                  </AreaChart>
                </ResponsiveContainer>
                <div className="text-center text-xs mt-1" style={{ color: C.muted }}>
                  차트를 클릭하여 XP 거래하기 →
                </div>
              </div>
            </div>

            {/* AI 거래 흐름 */}
            <div className="flex items-center justify-between px-4 py-4">
              <div className="flex items-center gap-2">
                <div className="w-1 h-6 rounded-full" style={{ background: C.primary }} />
                <h2 className="text-xl font-bold" style={{ color: C.text }}>AI 거래 흐름</h2>
                <div className="flex items-center gap-1 ml-1">
                  <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: C.primary }} />
                  <span className="text-xs font-bold" style={{ color: C.primary }}>LIVE</span>
                </div>
              </div>
              <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide" style={{ maxWidth: 220 }}>
                {["전체", "XP", "XUSD", "WETH", "WBTC", "BNB", "IDL", "USDC"].map(f => (
                  <button key={f} onClick={() => setFilter(f)}
                    className="px-2 py-1 rounded-full text-xs font-medium transition-all flex-shrink-0"
                    style={{
                      background: filter === f ? C.primary : "transparent",
                      color: filter === f ? "#fff" : C.primary,
                      border: `1px solid ${filter === f ? C.primary : C.border}`
                    }}>
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="px-4 divide-y" style={{ borderColor: C.border }}>
              {filteredTrades.map(trade => (
                <div
                  key={trade.id}
                  className="flex items-stretch py-3 gap-3 animate-fade-in cursor-pointer transition-all active:scale-[0.98]"
                  style={{ borderRadius: 12 }}
                  onClick={() => {
                    // 거래 흐름 아이템 클릭 시 AI 신호 형식으로 변환
                    const pair = trade.token + "/USDT";
                    const type = trade.yieldAmt > 0 ? "BUY" : "SELL" as "BUY" | "SELL";
                    const confidence = Math.floor(Math.random() * 15 + 82);
                    const price = trade.token === "XP" ? XP_BASE_PRICE.toFixed(6)
                      : trade.token === "XUSD" ? XUSD_BASE_PRICE.toFixed(4)
                      : trade.token === "WBTC" ? "104200.00"
                      : trade.token === "WETH" ? "2519.00"
                      : (trade.amount / (Math.random() * 10 + 5)).toFixed(4);
                    setSelectedTrade({
                      id: trade.id,
                      pair,
                      type,
                      confidence,
                      price,
                      secsAgo: Math.floor(Math.random() * 120),
                      hash: trade.hash,
                      amount: trade.amount,
                      yieldAmt: trade.yieldAmt,
                      yieldRate: trade.yieldRate,
                      token: trade.token,
                      fromProto: trade.fromProto,
                      toProto: trade.toProto,
                      buyExchange: trade.buyExchange,
                      sellExchange: trade.sellExchange,
                      buyPrice: trade.buyPrice,
                      sellPrice: trade.sellPrice,
                      spread: trade.spread,
                      volume: trade.volume,
                      totalProfit: trade.totalProfit,
                      fees: trade.fees,
                      feeToken: trade.feeToken,
                      taskId: trade.taskId,
                      chain: trade.chain,
                    });
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = `${C.panel}cc`; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "transparent"; }}
                >
                  <div className="w-0.5 rounded-full flex-shrink-0" style={{ background: C.primary }} />
                  <div className="flex-1 min-w-0 text-sm">
                    {/* 1행: 해시 + 수익/수익률 */}
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs font-bold flex-shrink-0"
                          style={{ color: trade.token === "XP" ? C.gold : trade.token === "XUSD" ? C.cyan : C.primary }}>
                          {trade.token}
                        </span>
                        <span className="font-mono text-xs truncate" style={{ color: C.text }}>{trade.hash}</span>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="text-xs font-bold" style={{ color: C.green }}>+{trade.yieldRate.toFixed(4)}%</div>
                      </div>
                    </div>
                    {/* 2행: 프로토콜 + 금액 + 수익 */}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs truncate" style={{ color: C.subtext }}>{trade.fromProto}→{trade.toProto}</span>
                      <div className="flex items-center gap-3 flex-shrink-0">
                        <span className="text-xs font-semibold" style={{ color: C.text }}>${trade.amount.toFixed(2)}</span>
                        <span className="text-xs font-semibold" style={{ color: C.text }}>+{trade.yieldAmt.toFixed(4)}</span>
                        <ChevronRight className="w-3.5 h-3.5" style={{ color: C.muted }} />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 채팅 탭 */}
        {activeTab === "chat" && (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
            <MessageSquare className="w-16 h-16 mb-4" style={{ color: C.muted }} />
            <h3 className="text-xl font-bold mb-2" style={{ color: C.text }}>커뮤니티 채팅</h3>
            <p className="text-sm mb-6" style={{ color: C.subtext }}>XPlay 트레이더들과 실시간으로 소통하세요.</p>
            <button className="px-6 py-3 rounded-full text-white font-bold" style={{ background: C.primaryGrad }}>
              텔레그램으로 참여하기
            </button>
          </div>
        )}

        {/* 주문 탭 */}
        {activeTab === "orders" && (
          <div className="px-4 py-4">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-1 h-6 rounded-full" style={{ background: C.primary }} />
              <h2 className="text-xl font-bold" style={{ color: C.text }}>내 주문</h2>
            </div>
            <div className="rounded-2xl p-8 text-center" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
              <ClipboardList className="w-12 h-12 mx-auto mb-3" style={{ color: C.muted }} />
              <p className="font-medium mb-1" style={{ color: C.text }}>주문 내역이 없습니다</p>
              <p className="text-sm mb-4" style={{ color: C.subtext }}>지갑을 연결하고 봇을 구독하세요</p>
              <button className="px-6 py-2.5 rounded-full text-white text-sm font-bold" style={{ background: C.primaryGrad }}>
                봇 구독 시작하기
              </button>
            </div>
          </div>
        )}

        {/* 거래 신호 탭 */}
        {activeTab === "signals" && (
          <div className="px-4 py-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-1 h-6 rounded-full" style={{ background: C.primary }} />
                <h2 className="text-xl font-bold" style={{ color: C.text }}>AI 거래 신호</h2>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full animate-pulse" style={{ background: C.primary }} />
                <span className="text-xs font-bold" style={{ color: C.primary }}>LIVE</span>
              </div>
            </div>
            <div className="space-y-3">
              {signals.map(sig => (
                <div
                  key={sig.id}
                  className="rounded-2xl p-4 flex items-center justify-between cursor-pointer transition-all active:scale-[0.98]"
                  style={{ background: C.panel, border: `1px solid ${C.border}` }}
                  onClick={() => setSelectedTrade({
                    id: sig.id,
                    pair: sig.pair,
                    type: sig.type as "BUY" | "SELL",
                    confidence: sig.confidence,
                    price: sig.price,
                    secsAgo: sig.secsAgo,
                  })}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = `${C.primary}66`; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = C.border; }}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xs font-black"
                      style={{ background: sig.type === "BUY" ? C.primaryGrad : `linear-gradient(135deg, ${C.red}, #b71c1c)` }}>
                      {sig.type}
                    </div>
                    <div>
                      <div className="font-bold"
                        style={{ color: sig.pair.startsWith("XP") ? C.gold : sig.pair.startsWith("XUSD") ? C.cyan : C.text }}>
                        {sig.pair}
                      </div>
                      <div className="text-xs" style={{ color: C.subtext }}>
                        {sig.secsAgo < 60 ? `${sig.secsAgo}초 전` : `${Math.floor(sig.secsAgo / 60)}분 전`}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="font-mono font-semibold text-sm" style={{ color: C.text }}>${sig.price}</div>
                      <div className="text-xs font-bold mt-0.5"
                        style={{ color: sig.confidence >= 90 ? C.green : C.gold }}>
                        신뢰도 {sig.confidence}%
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 flex-shrink-0" style={{ color: C.muted }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 내 정보 탭 */}
        {activeTab === "profile" && (
          <div className="pb-4" style={{ background: C.bg }}>

            {/* VIP 배너 */}
            <div className="mx-3 mt-3 rounded-2xl overflow-hidden relative"
              style={{ background: `linear-gradient(135deg, #1a1030, #0d0d1a)`, border: `1px solid ${C.border}`, minHeight: 90 }}>
              <div className="absolute inset-0 flex items-center justify-end pr-4 opacity-10">
                <div className="text-8xl font-black" style={{ color: C.primary }}>X</div>
              </div>
              <div className="relative flex items-center gap-4 p-4">
                <div className="w-14 h-14 rounded-xl flex items-center justify-center"
                  style={{ background: `linear-gradient(135deg, ${C.panel2}, #2a1a3a)`, border: `1px solid ${C.border}` }}>
                  <Star className="w-7 h-7" style={{ color: C.gold }} />
                </div>
                <div className="flex-1">
                  <div className="text-xl font-black" style={{ color: C.text }}>VIP 0</div>
                  <div className="text-sm mt-0.5" style={{ color: C.subtext }}>{address ? `${address.slice(0,6)}...${address.slice(-4)}` : "--"}</div>
                </div>
                <button
                  onClick={() => {
                    if (walletConnected) {
                      disconnect();
                    } else {
                      const injected = connectors.find(c => c.id === "injected") || connectors[0];
                      if (injected) connect({ connector: injected });
                    }
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold"
                  style={{
                    background: walletConnected ? C.panel2 : C.primaryGrad,
                    color: walletConnected ? C.subtext : "#fff",
                    border: `1px solid ${walletConnected ? C.border : "transparent"}`
                  }}>
                  <Wallet className="w-3.5 h-3.5" />
                  {walletConnected ? (address ? `${address.slice(0,6)}...${address.slice(-4)}` : "연결됨") : "지갑 연결"}
                </button>
              </div>
            </div>

            {/* 수익 구조 안내 배너 */}
            <div className="mx-3 mt-2 rounded-xl px-4 py-2.5 flex items-center gap-2"
              style={{ background: `${C.accent}15`, border: `1px solid ${C.accent}33` }}>
              <Info className="w-4 h-4 flex-shrink-0" style={{ color: C.accent }} />
              <p className="text-xs" style={{ color: C.subtext }}>
                매일 수익의 <span className="font-bold" style={{ color: C.cyan }}>50%는 XUSD 토큰</span>으로,
                <span className="font-bold" style={{ color: C.text }}> 50%는 USDT</span>로 지급됩니다.
              </p>
            </div>

            {/* 채굴기 보유 현황 카드 (DB 연동) */}
            <div className="mx-3 mt-3 rounded-2xl p-4" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${C.accent}22` }}>
                    <BarChart3 className="w-4 h-4" style={{ color: C.accent }} />
                  </div>
                  <span className="text-sm font-bold" style={{ color: C.text }}>채굴기 보유 현황</span>
                </div>
                <button onClick={() => setShowStakingModal(true)}
                  className="text-xs font-bold px-3 py-1.5 rounded-lg"
                  style={{ background: `${C.accent}22`, color: C.accent }}>+ 구매</button>
              </div>
              {/* DB 데이터 요약 카드 */}
              <div className="grid grid-cols-2 gap-2 mb-3">
                <div className="rounded-xl p-3" style={{ background: C.panel2 }}>
                  <div className="text-xs mb-1" style={{ color: C.subtext }}>단독 채굴기 (XUSD)</div>
                  <div className="text-xl font-black" style={{ color: C.accent }}>
                    {machineData
                      ? machineData.machines.filter((m: any) => m.machineType === "solo").reduce((s: number, m: any) => s + parseFloat(m.xusdAmount), 0).toLocaleString()
                      : stakedXusd.toLocaleString()}
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: C.muted }}>XUSD • 0.5%/일 채굴</div>
                </div>
                <div className="rounded-xl p-3" style={{ background: C.panel2 }}>
                  <div className="text-xs mb-1" style={{ color: C.subtext }}>합성 채굴기 (XUSD+USDT)</div>
                  <div className="text-xl font-black" style={{ color: C.cyan }}>
                    {machineData
                      ? machineData.machines.filter((m: any) => m.machineType === "combo").reduce((s: number, m: any) => s + parseFloat(m.xusdAmount), 0).toLocaleString()
                      : stakedComboXusd.toLocaleString()}
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: C.muted }}>XUSD • 1%/일 채굴</div>
                </div>
              </div>
              {/* 누적 XP + 일일 예상 */}
              <div className="rounded-xl p-3 flex items-center justify-between" style={{ background: `${C.gold}15`, border: `1px solid ${C.gold}33` }}>
                <div>
                  <div className="text-xs mb-0.5" style={{ color: C.subtext }}>누적 채굴 XP</div>
                  <div className="text-2xl font-black" style={{ color: C.gold }}>
                    {machineData ? parseFloat(machineData.totalXpMined).toLocaleString(undefined, { maximumFractionDigits: 4 }) : minedXp.toLocaleString()}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs" style={{ color: C.subtext }}>일일 채굴 예상</div>
                  <div className="text-sm font-bold mt-0.5" style={{ color: C.gold }}>
                    +{machineData ? parseFloat(machineData.dailyXp).toFixed(4) : ((stakedXusd * 0.005) + (stakedComboXusd * 0.01)).toFixed(2)} XP/일
                  </div>
                </div>
              </div>
              {/* 활성 채굴기 목록 */}
              {machineData && machineData.machines.length > 0 && (
                <div className="mt-3 space-y-2">
                  <div className="text-xs font-semibold" style={{ color: C.subtext }}>활성 채굴기 ({machineData.machines.length}대)</div>
                  {machineData.machines.map((m: any) => (
                    <div key={m.id} className="rounded-xl px-3 py-2.5 flex items-center justify-between"
                      style={{ background: C.panel2, border: `1px solid ${C.border}` }}>
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg flex items-center justify-center"
                          style={{ background: m.machineType === "solo" ? `${C.accent}22` : `${C.cyan}22` }}>
                          <BarChart3 className="w-3.5 h-3.5" style={{ color: m.machineType === "solo" ? C.accent : C.cyan }} />
                        </div>
                        <div>
                          <div className="text-xs font-bold" style={{ color: C.text }}>
                            {m.machineType === "solo" ? "단독" : "합성"} 채굴기
                          </div>
                          <div className="text-[10px]" style={{ color: C.muted }}>
                            {new Date(m.purchasedAt).toLocaleDateString("ko-KR")} 구매
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-bold" style={{ color: C.gold }}>
                          {parseFloat(m.totalXpMined).toFixed(4)} XP
                        </div>
                        <div className="text-[10px]" style={{ color: C.subtext }}>
                          {parseFloat(m.xusdAmount).toLocaleString()} XUSD
                          {parseFloat(m.usdtAmount) > 0 ? ` + ${parseFloat(m.usdtAmount).toLocaleString()} USDT` : ""}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {machineData && machineData.machines.length === 0 && (
                <div className="mt-3 text-center py-4 rounded-xl" style={{ background: C.panel2 }}>
                  <BarChart3 className="w-8 h-8 mx-auto mb-1.5" style={{ color: C.muted }} />
                  <p className="text-xs" style={{ color: C.subtext }}>아직 등록된 채굴기가 없습니다</p>
                </div>
              )}
            </div>

            {/* 출금 가능 XUSD 카드 (50% 수익) */}
            <div className="mx-3 mt-3 rounded-2xl p-4 relative overflow-hidden"
              style={{ background: `linear-gradient(135deg, ${C.accent}cc, #3d1a8a)`, minHeight: 120 }}>
              <div className="absolute right-3 top-3 opacity-20">
                <div className="text-6xl font-black" style={{ color: "#fff" }}>X</div>
              </div>
              <div className="relative">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-sm font-semibold text-white opacity-90">출금 가능 XUSD</span>
                  <button onClick={() => setShowXusdInfo(!showXusdInfo)}>
                    <Info className="w-3.5 h-3.5 text-white opacity-60" />
                  </button>
                </div>
                {showXusdInfo && (
                  <div className="text-xs text-white opacity-75 mb-2 px-2 py-1.5 rounded-lg"
                    style={{ background: "rgba(0,0,0,0.3)" }}>
                    XUSD는 XPlay 생태계 내 유틸리티 토큰입니다. 매일 수익의 50%가 자동 지급됩니다.
                  </div>
                )}
                <div className="text-4xl font-black text-white mt-1">0</div>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-sm text-white opacity-80">오늘 수익 : 0</span>
                  <span className="text-sm text-white opacity-80">총 수익 : 0</span>
                </div>
                <button onClick={() => setShowExchangeModal(true)}
                  className="w-full mt-3 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2"
                  style={{ background: "rgba(255,255,255,0.15)", color: "#fff", border: "1px solid rgba(255,255,255,0.3)" }}>
                  <RefreshCw className="w-4 h-4" /> 즉시 교환
                </button>
              </div>
            </div>

            {/* XP 카드 + 리워드 지갑 2열 */}
            <div className="mx-3 mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-2xl p-4" style={{ background: `linear-gradient(135deg, ${C.cyan}aa, #005f6b)` }}>
                <div className="text-xs font-bold text-white opacity-80">XP 토큰 (채굴)</div>
                <div className="text-2xl font-black mt-1 text-white">0</div>
                <div className="text-xs mt-1 text-white opacity-70">채굴기 구매 후 매일 채굴</div>
                <button onClick={() => setShowTradeModal(true)}
                  className="mt-2 flex items-center gap-1 text-xs font-bold"
                  style={{ color: "rgba(255,255,255,0.9)" }}>
                  <RefreshCw className="w-3 h-3" /> OTC 거래
                </button>
              </div>
              <div className="rounded-2xl p-4" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
                <div className="text-xs font-bold" style={{ color: C.subtext }}>XP 상장가</div>
                <div className="text-2xl font-black mt-1" style={{ color: C.gold }}>1 USDT</div>
                <div className="text-xs mt-1" style={{ color: C.subtext }}>총 발행 2100만</div>
                <div className="flex items-center justify-end mt-3">
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: `${C.gold}22`, color: C.gold }}>내부 OTC</span>
                </div>
              </div>
            </div>

            {/* 누적 수익 USDT 카드 (50% 수익) */}
            <div className="mx-3 mt-3 rounded-2xl p-4 relative overflow-hidden"
              style={{ background: `linear-gradient(135deg, #1a3a5c, #0d2040)`, border: `1px solid ${C.border}`, minHeight: 100 }}>
              <div className="absolute right-4 bottom-2 opacity-15">
                <div className="text-7xl font-black" style={{ color: C.cyan }}>T</div>
              </div>
              <div className="relative">
                <div className="text-sm font-semibold" style={{ color: "rgba(255,255,255,0.8)" }}>누적 수익 USDT</div>
                <div className="text-4xl font-black text-white mt-1">0</div>
                <div className="text-sm mt-2" style={{ color: "rgba(255,255,255,0.7)" }}>오늘 수익 : 0</div>
              </div>
              <button className="absolute right-4 top-4">
                <ChevronRight className="w-5 h-5 text-white opacity-60" />
              </button>
            </div>

            {/* 초대코드 시스템 */}
            <div className="mx-3 mt-3 rounded-2xl overflow-hidden" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
              {/* 내 초대코드 헤더 */}
              <div className="flex items-center justify-between px-4 pt-4 pb-2">
                <div className="flex items-center gap-2">
                  <Gift className="w-4 h-4" style={{ color: C.gold }} />
                  <span className="text-sm font-bold" style={{ color: C.text }}>친구 연결</span>
                </div>
                <button
                  className="text-xs px-2 py-1 rounded-lg"
                  style={{ background: C.panel2, color: C.subtext }}
                  onClick={() => setShowInvitePanel(v => !v)}
                >
                  {showInvitePanel ? "닫기" : "내 초대코드"}
                </button>
              </div>

              {/* 내 초대코드 패널 (toggleable) */}
              {showInvitePanel && (
                <div className="px-4 pb-4">
                  <div className="rounded-xl p-3 mb-3" style={{ background: C.panel2, border: `1px solid ${C.border}` }}>
                    <div className="text-xs mb-1" style={{ color: C.subtext }}>내 초대코드</div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-black tracking-widest" style={{ color: C.gold }}>
                        {inviteInfo?.inviteCode ?? "------"}
                      </span>
                      <button
                        className="ml-auto p-1.5 rounded-lg"
                        style={{ background: copiedInviteCode ? `${C.green}22` : C.panel, border: `1px solid ${C.border}` }}
                        onClick={() => {
                          const code = inviteInfo?.inviteCode ?? "";
                          if (!code) return;
                          navigator.clipboard.writeText(code);
                          setCopiedInviteCode(true);
                          toast.success("초대코드 복사 완료!");
                          setTimeout(() => setCopiedInviteCode(false), 2000);
                        }}
                      >
                        {copiedInviteCode ? <Check className="w-3.5 h-3.5" style={{ color: C.green }} /> : <Copy className="w-3.5 h-3.5" style={{ color: C.subtext }} />}
                      </button>
                    </div>
                    <div className="mt-2 text-xs" style={{ color: C.subtext }}>
                      직접 추천: <span style={{ color: C.cyan }}>{inviteInfo?.directCount ?? 0}명</span>
                      <span className="mx-2">|</span>
                      팀 규모: <span style={{ color: C.cyan }}>{inviteInfo?.totalTeamCount ?? 0}명</span>
                      <span className="mx-2">|</span>
                      링크 클릭: <span style={{ color: C.gold }}>{(inviteInfo as any)?.inviteLinkClicks ?? 0}회</span>
                    </div>
                  </div>

                  {/* 추천인 연결 상태 */}
                  {inviteInfo?.referrerUid ? (
                    <div className="rounded-xl p-3 mb-3" style={{ background: `${C.green}11`, border: `1px solid ${C.green}44` }}>
                      <div className="flex items-center gap-2">
                        <Check className="w-4 h-4" style={{ color: C.green }} />
                        <div className="flex-1">
                          <div className="text-xs font-bold" style={{ color: C.green }}>추천인 연결됨</div>
                          <div className="text-xs mt-0.5" style={{ color: C.subtext }}>
                            {inviteInfo.referrerNickname || (inviteInfo.referrerWallet ? `${inviteInfo.referrerWallet.slice(0,6)}...${inviteInfo.referrerWallet.slice(-4)}` : "")}
                          </div>
                        </div>
                        {/* 변경 요청 버튼 */}
                        {referralChangeStatus?.request?.status !== "pending" && (
                          <button
                            className="text-xs px-2 py-1 rounded-lg"
                            style={{ background: C.panel2, color: C.subtext, border: `1px solid ${C.border}` }}
                            onClick={() => setShowChangeReferralModal(true)}
                          >
                            변경 요청
                          </button>
                        )}
                      </div>
                      {/* 변경 요청 상태 표시 */}
                      {referralChangeStatus?.request && (
                        <div className="mt-2 text-xs px-2 py-1 rounded-lg" style={{
                          background: referralChangeStatus.request.status === "pending" ? `${C.gold}22` :
                            referralChangeStatus.request.status === "approved" ? `${C.green}22` : `${C.red}22`,
                          color: referralChangeStatus.request.status === "pending" ? C.gold :
                            referralChangeStatus.request.status === "approved" ? C.green : C.red,
                        }}>
                          {referralChangeStatus.request.status === "pending" && `변경 요청 검토 중 → ${referralChangeStatus.request.newInviteCode}`}
                          {referralChangeStatus.request.status === "approved" && `변경 승인됨 ✓`}
                          {referralChangeStatus.request.status === "rejected" && `변경 거절됨${referralChangeStatus.request.adminNote ? `: ${referralChangeStatus.request.adminNote}` : ""}`}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl p-3 mb-3" style={{ background: C.panel2, border: `1px solid ${C.border}` }}>
                      <div className="text-xs mb-2" style={{ color: C.subtext }}>추천인 코드 입력</div>
                      <div className="flex gap-2">
                        <input
                          value={inviteCode}
                          onChange={e => setInviteCode(e.target.value.toUpperCase())}
                          placeholder="초대 코드를 입력하세요"
                          className="flex-1 px-3 py-2 rounded-xl text-sm outline-none font-mono"
                          style={{
                            background: C.bg,
                            border: `1px solid ${
                              !inviteCode.trim() ? C.border
                              : isValidating ? C.border
                              : validateResult?.valid ? C.green
                              : validateResult ? C.red
                              : C.border
                            }`,
                            color: C.text
                          }}
                          maxLength={10}
                        />
                        <button
                          className="px-4 py-2 rounded-xl text-sm font-bold text-white flex items-center gap-1 disabled:opacity-50"
                          style={{ background: validateResult?.valid ? C.green : C.primaryGrad }}
                          disabled={!inviteCode.trim() || connectReferralMutation.isPending || (debouncedInviteCode.length >= 4 && !validateResult?.valid)}
                          onClick={() => {
                            if (!inviteCode.trim()) return;
                            connectReferralMutation.mutate({ inviteCode: inviteCode.trim() });
                          }}
                        >
                          {connectReferralMutation.isPending ? (
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <><Gift className="w-3.5 h-3.5" /> 연결</>
                          )}
                        </button>
                      </div>
                      {/* 실시간 유효성 검사 메시지 */}
                      {inviteCode.trim().length >= 4 && (
                        <div className="mt-2 text-xs flex items-center gap-1.5" style={{
                          color: isValidating ? C.subtext : validateResult?.valid ? C.green : validateResult ? C.red : C.subtext
                        }}>
                          {isValidating ? (
                            <><RefreshCw className="w-3 h-3 animate-spin" /> 코드 확인 중...</>
                          ) : validateResult ? (
                            <>{validateResult.valid ? "✓" : "✗"} {validateResult.message}</>
                          ) : null}
                        </div>
                      )}
                    </div>
                  )}

                  {/* 초대 링크 + 공유 문구 + QR코드 + 통계 */}
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        className="py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                        style={{ background: C.accentGrad, color: "#fff" }}
                        onClick={() => {
                          const link = `${window.location.origin}${window.location.pathname}#/?ref=${inviteInfo?.inviteCode ?? ""}`;
                          navigator.clipboard.writeText(link);
                          setCopiedInviteLink(true);
                          toast.success("초대 링크 복사 완료!");
                          setTimeout(() => setCopiedInviteLink(false), 2000);
                        }}
                      >
                        {copiedInviteLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        링크 복사
                      </button>
                      <button
                        className="py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                        style={{ background: C.cyanGrad, color: "#fff" }}
                        onClick={() => setShowShareModal(true)}
                      >
                        <Users className="w-3.5 h-3.5" />
                        공유 문구
                      </button>
                      <button
                        className="py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                        style={{ background: "linear-gradient(135deg, #2196f3, #1565c0)", color: "#fff" }}
                        onClick={() => setShowQrModal(true)}
                      >
                        <span className="text-sm">&#x2588;</span>
                        QR 코드
                      </button>
                      <button
                        className="py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                        style={{ background: "linear-gradient(135deg, #ff9800, #e65100)", color: "#fff" }}
                        onClick={() => setShowReferralStats(true)}
                      >
                        <BarChart3 className="w-3.5 h-3.5" />
                        초대 통계
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* 초대코드 입력 (닫힌 상태에서도 표시) */}
              {!showInvitePanel && !inviteInfo?.referrerUid && (
                <div className="px-4 pb-4">
                  <div className="flex gap-2">
                    <input
                      value={inviteCode}
                      onChange={e => setInviteCode(e.target.value.toUpperCase())}
                      placeholder="초대 코드를 입력하세요"
                      className="flex-1 px-3 py-2.5 rounded-xl text-sm outline-none font-mono"
                      style={{
                        background: C.panel2,
                        border: `1px solid ${
                          !inviteCode.trim() ? C.border
                          : isValidating ? C.border
                          : validateResult?.valid ? C.green
                          : validateResult ? C.red
                          : C.border
                        }`,
                        color: C.text
                      }}
                      maxLength={10}
                    />
                    <button
                      className="px-4 py-2.5 rounded-xl text-sm font-bold text-white flex items-center gap-1 disabled:opacity-50"
                      style={{ background: validateResult?.valid ? C.green : C.primaryGrad }}
                      disabled={!inviteCode.trim() || connectReferralMutation.isPending || (debouncedInviteCode.length >= 4 && !validateResult?.valid)}
                      onClick={() => {
                        if (!inviteCode.trim()) return;
                        connectReferralMutation.mutate({ inviteCode: inviteCode.trim() });
                      }}
                    >
                      {connectReferralMutation.isPending ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <><Gift className="w-3.5 h-3.5" /> 연결</>
                      )}
                    </button>
                  </div>
                  {/* 실시간 유효성 검사 메시지 */}
                  {inviteCode.trim().length >= 4 && (
                    <div className="mt-2 text-xs flex items-center gap-1.5 px-1" style={{
                      color: isValidating ? C.subtext : validateResult?.valid ? C.green : validateResult ? C.red : C.subtext
                    }}>
                      {isValidating ? (
                        <><RefreshCw className="w-3 h-3 animate-spin" /> 코드 확인 중...</>
                      ) : validateResult ? (
                        <>{validateResult.valid ? "✓" : "✗"} {validateResult.message}</>
                      ) : null}
                    </div>
                  )}
                </div>
              )}
              {!showInvitePanel && inviteInfo?.referrerUid && (
                <div className="px-4 pb-3">
                  <div className="flex items-center gap-1.5 text-xs" style={{ color: C.green }}>
                    <Check className="w-3.5 h-3.5" />
                    추천인 연결됨: {inviteInfo.referrerNickname || (
                      inviteInfo.referrerWallet ? `${inviteInfo.referrerWallet.slice(0,6)}...${inviteInfo.referrerWallet.slice(-4)}` : ""
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 공유 문구 모달 */}
            {showShareModal && (
              <div className="fixed inset-0 z-50 flex items-end" style={{ background: "rgba(0,0,0,0.7)" }}
                onClick={() => setShowShareModal(false)}>
                <div className="w-full rounded-t-3xl p-5" style={{ background: C.panel, border: `1px solid ${C.border}` }}
                  onClick={e => e.stopPropagation()}>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm font-bold" style={{ color: C.text }}>공유 문구 생성</span>
                    <button onClick={() => setShowShareModal(false)}><X className="w-5 h-5" style={{ color: C.muted }} /></button>
                  </div>
                  {[
                    {
                      label: "텔레그램 공유",
                      emoji: "💬",
                      text: `🚀 XPlay AI 보트로 자동 수익 생성!

✅ 24시간 AI 자동 거래
✅ 일일 수익 지급
✅ 추천보너스 5%

🔗 지금 바로 시작하세요:
${window.location.origin}${window.location.pathname}#/?ref=${inviteInfo?.inviteCode ?? ""}

🌟 초대코드: ${inviteInfo?.inviteCode ?? ""}`,
                    },
                    {
                      label: "카카오톡 공유",
                      emoji: "📲",
                      text: `[XPlay AI 보트] 함께 수익 내세요! 💰

초대 링크: ${window.location.origin}${window.location.pathname}#/?ref=${inviteInfo?.inviteCode ?? ""}
초대코드: ${inviteInfo?.inviteCode ?? ""}`,
                    },
                    {
                      label: "일반 공유",
                      emoji: "📤",
                      text: `XPlay AI 보트 초대
링크: ${window.location.origin}${window.location.pathname}#/?ref=${inviteInfo?.inviteCode ?? ""}
코드: ${inviteInfo?.inviteCode ?? ""}`,
                    },
                  ].map((item) => (
                    <div key={item.label} className="mb-3">
                      <div className="text-xs mb-1.5" style={{ color: C.subtext }}>{item.emoji} {item.label}</div>
                      <div className="rounded-xl p-3 text-xs" style={{ background: C.panel2, color: C.text, whiteSpace: "pre-line", lineHeight: 1.6 }}>
                        {item.text}
                      </div>
                      <button
                        className="mt-1.5 w-full py-2 rounded-xl text-xs font-bold"
                        style={{ background: C.accentGrad, color: "#fff" }}
                        onClick={() => {
                          navigator.clipboard.writeText(item.text);
                          toast.success(`${item.label} 복사 완료!`);
                          if (navigator.share) {
                            navigator.share({ text: item.text, url: `${window.location.origin}${window.location.pathname}#/?ref=${inviteInfo?.inviteCode ?? ""}` }).catch(() => {});
                          }
                        }}
                      >
                        복사 후 공유
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* QR코드 모달 */}
            {showQrModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: "rgba(0,0,0,0.85)" }}
                onClick={() => setShowQrModal(false)}>
                <div className="rounded-3xl p-6 mx-4 w-full max-w-xs" style={{ background: C.panel, border: `1px solid ${C.border}` }}
                  onClick={e => e.stopPropagation()}>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-sm font-bold" style={{ color: C.text }}>내 초대 QR 코드</span>
                    <button onClick={() => setShowQrModal(false)}><X className="w-5 h-5" style={{ color: C.muted }} /></button>
                  </div>
                  <div className="flex flex-col items-center">
                    <div className="p-4 rounded-2xl mb-4" style={{ background: "#fff" }}>
                      {/* qrcode.react QR 생성 */}
                      {(() => {
                        const QRCode = (window as any).__QRCode;
                        const link = `${window.location.origin}${window.location.pathname}#/?ref=${inviteInfo?.inviteCode ?? ""}`;
                        if (QRCode) {
                          return <QRCode value={link} size={180} />;
                        }
                        // qrcode.react가 없으면 일반 QR 이미지 API 사용
                        return (
                          <img
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(link)}`}
                            alt="QR Code"
                            className="w-44 h-44"
                          />
                        );
                      })()}
                    </div>
                    <div className="text-center mb-4">
                      <div className="text-lg font-black tracking-widest mb-1" style={{ color: C.gold }}>
                        {inviteInfo?.inviteCode ?? "------"}
                      </div>
                      <div className="text-xs" style={{ color: C.subtext }}>QR코드를 스캔하면 자동으로 초대코드가 적용됩니다</div>
                    </div>
                    <button
                      className="w-full py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2"
                      style={{ background: C.accentGrad, color: "#fff" }}
                      onClick={() => {
                        const link = `${window.location.origin}${window.location.pathname}#/?ref=${inviteInfo?.inviteCode ?? ""}`;
                        navigator.clipboard.writeText(link);
                        toast.success("초대 링크 복사 완료!");
                      }}
                    >
                      <Copy className="w-4 h-4" /> 링크 복사
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 초대 통계 대시보드 모달 */}
            {showReferralStats && (
              <div className="fixed inset-0 z-50 flex items-end" style={{ background: "rgba(0,0,0,0.85)" }}
                onClick={() => setShowReferralStats(false)}>
                <div className="w-full rounded-t-3xl" style={{ background: C.panel, border: `1px solid ${C.border}`, maxHeight: "85vh", overflowY: "auto" }}
                  onClick={e => e.stopPropagation()}>
                  <div className="sticky top-0 flex items-center justify-between px-5 pt-5 pb-3" style={{ background: C.panel }}>
                    <span className="text-sm font-bold" style={{ color: C.text }}>초대 통계 대시보드</span>
                    <button onClick={() => setShowReferralStats(false)}><X className="w-5 h-5" style={{ color: C.muted }} /></button>
                  </div>
                  <div className="px-5 pb-6">
                    {/* 요약 통계 카드 */}
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      {[
                        { label: "직접 초대", value: `${referralStats?.directFriends?.length ?? 0}명`, color: C.cyan },
                        { label: "전체 보너스", value: `$${parseFloat(referralStats?.totalReferralBonus ?? "0").toFixed(2)}`, color: C.gold },
                        { label: "이번 달", value: `$${parseFloat(referralStats?.monthlyReferralBonus ?? "0").toFixed(2)}`, color: C.primary },
                      ].map(stat => (
                        <div key={stat.label} className="rounded-xl p-3 text-center" style={{ background: C.panel2, border: `1px solid ${C.border}` }}>
                          <div className="text-base font-black" style={{ color: stat.color }}>{stat.value}</div>
                          <div className="text-xs mt-0.5" style={{ color: C.subtext }}>{stat.label}</div>
                        </div>
                      ))}
                    </div>

                    {/* 초대한 친구 목록 */}
                    <div className="mb-4">
                      <div className="text-xs font-bold mb-2" style={{ color: C.subtext }}>초대한 친구 ({referralStats?.directFriends?.length ?? 0}명)</div>
                      {!referralStats?.directFriends?.length ? (
                        <div className="rounded-xl p-4 text-center" style={{ background: C.panel2 }}>
                          <Users className="w-8 h-8 mx-auto mb-2" style={{ color: C.muted }} />
                          <div className="text-xs" style={{ color: C.subtext }}>아직 초대한 친구가 없습니다</div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {referralStats.directFriends.map((f) => (
                            <div key={f.uid} className="flex items-center justify-between rounded-xl px-3 py-2.5" style={{ background: C.panel2, border: `1px solid ${C.border}` }}>
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: f.isActive ? `${C.green}22` : `${C.muted}22`, color: f.isActive ? C.green : C.muted }}>
                                  {(f.nickname || f.walletAddress).slice(0,1).toUpperCase()}
                                </div>
                                <div>
                                  <div className="text-xs font-medium" style={{ color: C.text }}>
                                    {f.nickname || `${f.walletAddress.slice(0,6)}...${f.walletAddress.slice(-4)}`}
                                  </div>
                                  <div className="text-xs" style={{ color: C.subtext }}>
                                    Lv.{f.level} · {f.createdAt ? new Date(f.createdAt).toLocaleDateString() : ""}
                                  </div>
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="text-xs font-bold" style={{ color: C.gold }}>${parseFloat(f.totalEarned).toFixed(2)}</div>
                                <div className="text-xs" style={{ color: f.isActive ? C.green : C.muted }}>{f.isActive ? "활성" : "비활성"}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* 월별 추천 보너스 막대 차트 */}
                    {referralStats?.monthlyChartData && referralStats.monthlyChartData.length > 0 && (
                      <div className="mb-4">
                        <div className="text-xs font-bold mb-2" style={{ color: C.subtext }}>월별 추천 보너스 추이</div>
                        <div className="rounded-xl p-3" style={{ background: C.panel2, border: `1px solid ${C.border}` }}>
                          <ResponsiveContainer width="100%" height={140}>
                            <BarChart data={referralStats.monthlyChartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke={C.border} vertical={false} />
                              <XAxis dataKey="label" tick={{ fill: C.subtext, fontSize: 10 }} axisLine={false} tickLine={false} />
                              <YAxis tick={{ fill: C.subtext, fontSize: 10 }} axisLine={false} tickLine={false} />
                              <Tooltip
                                contentStyle={{ background: C.panel, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 11 }}
                                labelStyle={{ color: C.text }}
                                formatter={(value: number) => [`$${value.toFixed(2)}`, "보너스"]}
                              />
                              <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                                {referralStats.monthlyChartData.map((entry, index) => (
                                  <Cell
                                    key={`cell-${index}`}
                                    fill={index === referralStats.monthlyChartData!.length - 1 ? C.gold : C.primary}
                                    opacity={index === referralStats.monthlyChartData!.length - 1 ? 1 : 0.6}
                                  />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                          <div className="flex items-center justify-center gap-3 mt-1">
                            <div className="flex items-center gap-1">
                              <div className="w-2.5 h-2.5 rounded-sm" style={{ background: C.primary, opacity: 0.6 }} />
                              <span className="text-xs" style={{ color: C.subtext }}>이전 달</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <div className="w-2.5 h-2.5 rounded-sm" style={{ background: C.gold }} />
                              <span className="text-xs" style={{ color: C.subtext }}>이번 달</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 추천 보너스 내역 */}
                    {referralStats?.bonusHistory && referralStats.bonusHistory.length > 0 && (
                      <div>
                        <div className="text-xs font-bold mb-2" style={{ color: C.subtext }}>최근 추천 보너스 내역</div>
                        <div className="space-y-1.5">
                          {referralStats.bonusHistory.map((b, i) => (
                            <div key={i} className="flex items-center justify-between rounded-lg px-3 py-2" style={{ background: C.panel2 }}>
                              <div className="text-xs" style={{ color: C.subtext }}>{b.date}</div>
                              <div className="flex items-center gap-2">
                                {b.fromNickname && <span className="text-xs" style={{ color: C.text }}>{b.fromNickname}</span>}
                                <span className="text-xs font-bold" style={{ color: C.gold }}>+${parseFloat(b.amount).toFixed(4)}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 추천인 변경 요청 모달 */}
            {showChangeReferralModal && (
              <div className="fixed inset-0 z-50 flex items-end justify-center" style={{ background: "rgba(0,0,0,0.7)" }}
                onClick={() => setShowChangeReferralModal(false)}>
                <div className="w-full max-w-md rounded-t-3xl p-6 pb-8" style={{ background: C.panel, border: `1px solid ${C.border}` }}
                  onClick={e => e.stopPropagation()}>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-base font-bold" style={{ color: C.text }}>추천인 변경 요청</h3>
                    <button onClick={() => setShowChangeReferralModal(false)}><X className="w-5 h-5" style={{ color: C.muted }} /></button>
                  </div>
                  <p className="text-xs mb-4" style={{ color: C.subtext }}>관리자 승인 후 추천인이 변경됩니다. 승인에 수일이 소요될 수 있습니다.</p>
                  <div className="mb-3">
                    <div className="text-xs mb-1 font-medium" style={{ color: C.subtext }}>새 추천인 초대코드</div>
                    <input
                      value={changeReferralCode}
                      onChange={e => setChangeReferralCode(e.target.value.toUpperCase())}
                      placeholder="새 추천인의 초대코드 입력"
                      className="w-full px-3 py-2 rounded-xl text-sm outline-none font-mono"
                      style={{ background: C.bg, border: `1px solid ${C.border}`, color: C.text }}
                      maxLength={10}
                    />
                  </div>
                  <div className="mb-4">
                    <div className="text-xs mb-1 font-medium" style={{ color: C.subtext }}>변경 사유 (선택)</div>
                    <textarea
                      value={changeReferralReason}
                      onChange={e => setChangeReferralReason(e.target.value)}
                      placeholder="변경 이유를 입력하세요..."
                      className="w-full px-3 py-2 rounded-xl text-sm outline-none resize-none"
                      style={{ background: C.bg, border: `1px solid ${C.border}`, color: C.text }}
                      rows={3}
                      maxLength={500}
                    />
                  </div>
                  <button
                    className="w-full py-3 rounded-xl font-bold text-white disabled:opacity-50"
                    style={{ background: C.primaryGrad }}
                    disabled={!changeReferralCode.trim() || requestReferralChangeMutation.isPending}
                    onClick={() => requestReferralChangeMutation.mutate({ newInviteCode: changeReferralCode.trim(), reason: changeReferralReason || undefined })}
                  >
                    {requestReferralChangeMutation.isPending ? (
                      <RefreshCw className="w-4 h-4 animate-spin mx-auto" />
                    ) : "변경 요청 제출"}
                  </button>
                </div>
              </div>
            )}

            {/* 메뉴 목록 */}
            <div className="mx-3 mt-3 rounded-2xl overflow-hidden" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
              {[
                { icon: BarChart3, label: "채굴기 구매", color: C.primary, action: () => setShowStakingModal(true) },
                { icon: RefreshCw, label: "OTC 거래", color: C.cyan, action: () => setShowOtcModal(true) },
                { icon: Download, label: "수익 내역", color: C.subtext, action: () => setShowEarningsModal(true) },
                { icon: Wallet, label: "수령 주소 설정", color: C.cyan, action: () => setShowAddrModal(true), badge: usdtReceiveAddr ? "등록완료" : "미등록" },
                { icon: RefreshCw, label: "교환 내역", color: C.subtext, action: null },
                { icon: BarChart3, label: "AI 거래 내역", color: C.subtext, action: null },
                { icon: Star, label: "즐겨찾기 신호", color: C.gold, action: () => { window.location.hash = "/signals/history"; } },
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="flex items-center justify-between px-4 py-3.5 cursor-pointer"
                    style={{ borderBottom: i < 6 ? `1px solid ${C.border}` : "none" }}
                    onClick={() => item.action ? item.action() : undefined}>
                    <div className="flex items-center gap-3">
                      <Icon className="w-5 h-5" style={{ color: item.color }} />
                      <span className="text-sm font-medium" style={{ color: C.text }}>{item.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {(item as any).badge && (
                        <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: usdtReceiveAddr ? `${C.green}22` : `${C.red}22`, color: usdtReceiveAddr ? C.green : C.red }}>
                          {(item as any).badge}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4" style={{ color: C.muted }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* 통계 그리드 */}
            <div className="mx-3 mt-3 rounded-2xl p-4" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: "직접 추천", value: "0" },
                  { label: "팀 규모", value: "0" },
                  { label: "실적", value: "0" },
                  { label: "개인 실적", value: "0" },
                ].map(stat => (
                  <div key={stat.label}>
                    <div className="text-xs" style={{ color: C.subtext }}>{stat.label}</div>
                    <div className="text-xl font-black mt-0.5" style={{ color: C.text }}>{stat.value}</div>
                  </div>
                ))}
              </div>
              <div className="mt-4 pt-4 grid grid-cols-2 gap-4" style={{ borderTop: `1px solid ${C.border}` }}>
                {[
                  { label: "팀 총 실적", value: "0" },
                  { label: "소구역 실적", value: "0" },
                ].map(stat => (
                  <div key={stat.label}>
                    <div className="text-xs" style={{ color: C.subtext }}>{stat.label}</div>
                    <div className="text-xl font-black mt-0.5" style={{ color: C.text }}>{stat.value}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* 사용자 목록 탭 */}
            <div className="mx-3 mt-3">
              <div className="flex gap-4 mb-3">
                <button onClick={() => setProfileTab("direct")}
                  className="text-sm font-bold pb-1"
                  style={{
                    color: profileTab === "direct" ? C.primary : C.subtext,
                    borderBottom: profileTab === "direct" ? `2px solid ${C.primary}` : "2px solid transparent"
                  }}>
                  직접 사용자 목록
                </button>
                <button onClick={() => setProfileTab("indirect")}
                  className="text-sm font-bold pb-1"
                  style={{
                    color: profileTab === "indirect" ? C.primary : C.subtext,
                    borderBottom: profileTab === "indirect" ? `2px solid ${C.primary}` : "2px solid transparent"
                  }}>
                  간접 사용자 목록
                </button>
              </div>
              <div className="rounded-2xl p-6 text-center" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
                <Users className="w-10 h-10 mx-auto mb-2" style={{ color: C.muted }} />
                <p className="text-sm" style={{ color: C.subtext }}>
                  {profileTab === "direct" ? "직접 추천한 사용자가 없습니다" : "간접 사용자가 없습니다"}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── 하단 탭 ── */}
      <div className="fixed bottom-0 left-0 right-0 z-50 flex items-center border-t"
        style={{ background: C.panel, borderColor: C.border }}>
        {TABS.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className="flex-1 flex flex-col items-center justify-center py-3 gap-1 transition-all relative">
              <Icon className="w-5 h-5" style={{ color: isActive ? C.primary : C.muted }} />
              <span className="text-[10px] font-medium" style={{ color: isActive ? C.primary : C.muted }}>{tab.label}</span>
              {isActive && <div className="absolute bottom-0 w-8 h-0.5 rounded-full" style={{ background: C.primary }} />}
            </button>
          );
        })}
      </div>

      {/* ── XP 거래 모달 ── */}
      {showTradeModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center"
          style={{ background: "rgba(0,0,0,0.75)" }}
          onClick={e => { if (e.target === e.currentTarget) setShowTradeModal(false); }}>
          <div className="w-full max-w-lg rounded-t-3xl p-6 pb-8"
            style={{ background: C.panel, border: `1px solid ${C.border}` }}>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-xl font-black" style={{ color: C.text }}>XP 토큰 거래</h3>
                {xpPrice && (
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-sm font-mono" style={{ color: C.text }}>${xpPrice.price.toFixed(6)}</span>
                    <span className="text-xs font-bold"
                      style={{ color: xpPrice.change >= 0 ? C.green : C.red }}>
                      {xpPrice.change >= 0 ? "▲" : "▼"}{Math.abs(xpPrice.change).toFixed(2)}%
                    </span>
                  </div>
                )}
              </div>
              <button onClick={() => setShowTradeModal(false)} className="p-2 rounded-full"
                style={{ background: C.panel2 }}>
                <X className="w-5 h-5" style={{ color: C.text }} />
              </button>
            </div>

            <div className="flex rounded-xl overflow-hidden mb-5" style={{ background: C.panel2 }}>
              <div className="flex-1 py-2.5 text-sm font-bold text-center"
                style={{ background: `linear-gradient(135deg, ${C.red}, #b71c1c)`, color: "#fff" }}>
                매도 (Sell) — XP는 채굴로만 획득 가능
              </div>
            </div>

            <div className="rounded-xl p-4 mb-3" style={{ background: C.panel2 }}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs" style={{ color: C.subtext }}>XP 수량</span>
                <span className="text-xs" style={{ color: C.subtext }}>잔액: 0 XP</span>
              </div>
              <div className="flex items-center gap-2">
                <input type="number" value={tradeAmount} onChange={e => setTradeAmount(e.target.value)}
                  placeholder="0.00"
                  className="flex-1 bg-transparent text-xl font-bold outline-none"
                  style={{ color: C.text, minWidth: 0 }} />
                <span className="text-sm font-bold px-2 py-1 rounded-lg"
                  style={{ background: C.bg, color: C.primary }}>XP</span>
              </div>
            </div>

            <div className="rounded-xl p-4 mb-5" style={{ background: C.panel2 }}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs" style={{ color: C.subtext }}>예상 {tradeSide === "buy" ? "지불" : "수령"} 금액</span>
                <span className="text-xs" style={{ color: C.subtext }}>USDT</span>
              </div>
              <div className="text-xl font-bold" style={{ color: C.text }}>{tradeTotal}</div>
              <div className="flex items-center justify-between mt-2 text-xs" style={{ color: C.subtext }}>
                <span>수수료 ({tradeSide === "buy" ? "1.5%" : "20%"})</span>
                <span>{tradeAmount ? tradeFeeAmt.toFixed(4) : "0.0000"} USDT</span>
              </div>
            </div>

            <div className="flex gap-2 mb-5">
              {["25%", "50%", "75%", "100%"].map(pct => (
                <button key={pct} onClick={() => setTradeAmount((1000 * parseInt(pct) / 100).toString())}
                  className="flex-1 py-1.5 rounded-lg text-xs font-bold"
                  style={{ background: C.panel2, color: C.subtext, border: `1px solid ${C.border}` }}>
                  {pct}
                </button>
              ))}
            </div>

            {!walletConnected && (
              <div className="mb-4">
                <p className="text-xs text-center mb-3" style={{ color: C.subtext }}>지갑을 연결하여 거래하세요</p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { name: "MetaMask", color: "#f6851b", icon: "🦊" },
                    { name: "TokenPocket", color: "#2980fe", icon: "💼" },
                    { name: "TrustWallet", color: "#3375bb", icon: "🛡️" },
                  ].map(w => (
                    <button key={w.name} onClick={() => { const injected = connectors.find(c => c.id === "injected") || connectors[0]; if (injected) connect({ connector: injected }); setShowTradeModal(false); }}
                      className="flex flex-col items-center gap-1.5 py-3 rounded-xl text-xs font-bold"
                      style={{ background: C.panel2, color: "#fff", border: `1px solid ${w.color}44` }}>
                      <span className="text-xl">{w.icon}</span>
                      <span style={{ color: w.color }}>{w.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button className="w-full py-4 rounded-2xl text-white font-black text-lg"
              style={{ background: `linear-gradient(135deg, ${C.red}, #b71c1c)` }}
              onClick={() => {
                if (!walletConnected) { alert("지갑을 먼저 연결해주세요"); return; }
                alert(`${tradeSide === "buy" ? "매수" : "매도"} 주문이 제출되었습니다.\n수량: ${tradeAmount || 0} XP\n금액: $${tradeTotal} USDT`);
                setShowTradeModal(false);
              }}>
              {walletConnected ? "XP 매도하기" : "지갑 연결 후 거래"}
            </button>
          </div>
        </div>
      )}

      {/* ── 즉시 교환 모달 (XUSD → USDT) ── */}
      {showExchangeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4"
          style={{ background: "rgba(0,0,0,0.75)" }}
          onClick={e => { if (e.target === e.currentTarget) setShowExchangeModal(false); }}>
          <div className="w-full max-w-sm rounded-3xl p-6" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-black" style={{ color: C.text }}>즉시 교환</h3>
              <button onClick={() => setShowExchangeModal(false)} className="p-1.5 rounded-full"
                style={{ background: C.panel2 }}>
                <X className="w-4 h-4" style={{ color: C.subtext }} />
              </button>
            </div>

            {/* XUSD 입력 */}
            <div className="mb-1">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium" style={{ color: C.subtext }}>금액 입력</span>
                <span className="text-xs" style={{ color: C.subtext }}>잔액 : 0</span>
              </div>
              <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl"
                style={{ background: C.panel2, border: `1px solid ${C.border}` }}>
                <span className="font-bold" style={{ color: C.cyan }}>XUSD</span>
                <input type="number" value={exchangeAmount} onChange={e => setExchangeAmount(e.target.value)}
                  placeholder="00.00"
                  className="flex-1 bg-transparent text-right text-lg font-bold outline-none"
                  style={{ color: C.subtext }} />
              </div>
            </div>

            {/* 방향 화살표 */}
            <div className="flex justify-center my-3">
              <div className="w-10 h-6 rounded-full flex items-center justify-center"
                style={{ background: C.primaryGrad }}>
                <span className="text-white text-xs">▼</span>
              </div>
            </div>

            {/* USDT 출력 */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs" style={{ color: C.subtext }}></span>
                <span className="text-xs" style={{ color: C.subtext }}>잔액 : 0</span>
              </div>
              <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl"
                style={{ background: C.panel2, border: `1px solid ${C.border}` }}>
                <span className="font-bold" style={{ color: C.text }}>USDT</span>
                <div className="flex-1 text-right text-lg font-bold" style={{ color: C.subtext }}>{exchangeTotal}</div>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs mb-5" style={{ color: C.subtext }}>
              <span>수수료</span>
              <span>{exchangeFee}</span>
            </div>

            <button className="w-full py-4 rounded-2xl text-white font-black text-base"
              style={{ background: C.primaryGrad }}
              onClick={() => { alert("교환이 완료되었습니다"); setShowExchangeModal(false); setExchangeAmount(""); }}>
              교환 확인
            </button>
          </div>
        </div>
      )}

      {/* ── 수익 내역 모달 ── */}
      {showEarningsModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center"
          style={{ background: "rgba(0,0,0,0.75)" }}
          onClick={e => { if (e.target === e.currentTarget) setShowEarningsModal(false); }}>
          <div className="w-full max-w-sm rounded-t-3xl p-5 pb-8" style={{ background: C.panel, border: `1px solid ${C.border}`, maxHeight: "90vh", overflowY: "auto" }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-black" style={{ color: C.text }}>수익 내역</h3>
              <button onClick={() => setShowEarningsModal(false)} className="p-1.5 rounded-full" style={{ background: C.panel2 }}>
                <X className="w-4 h-4" style={{ color: C.subtext }} />
              </button>
            </div>

            {/* 수익 요약 카드 */}
            <div className="grid grid-cols-3 gap-2 mb-4">
              {[
                { label: "XUSD 수익", value: "0", unit: "XUSD", color: C.accent, desc: "자동 50%" },
                { label: "USDT 수익", value: "0", unit: "USDT", color: C.cyan, desc: "수동 50%" },
                { label: "XP 채굴", value: "0", unit: "XP", color: C.gold, desc: "스테이킹" },
              ].map(card => (
                <div key={card.label} className="rounded-xl p-3 text-center" style={{ background: C.panel2, border: `1px solid ${card.color}33` }}>
                  <div className="text-xs mb-1" style={{ color: C.subtext }}>{card.label}</div>
                  <div className="text-lg font-black" style={{ color: card.color }}>{card.value}</div>
                  <div className="text-xs mt-0.5" style={{ color: C.muted }}>{card.unit}</div>
                  <div className="text-xs mt-1 px-1.5 py-0.5 rounded-full" style={{ background: `${card.color}22`, color: card.color }}>{card.desc}</div>
                </div>
              ))}
            </div>

            {/* 탭 선택 */}
            <div className="flex rounded-xl overflow-hidden mb-4" style={{ background: C.panel2 }}>
              {([
                { key: "daily_xusd", label: "XUSD 자동", color: C.accent },
                { key: "daily_usdt", label: "USDT 수동", color: C.cyan },
                { key: "staking_xp", label: "XP 채굴", color: C.gold },
              ] as const).map(tab => (
                <button key={tab.key} onClick={() => setEarningsTab(tab.key)}
                  className="flex-1 py-2 text-xs font-bold transition-all"
                  style={{
                    background: earningsTab === tab.key ? `${tab.color}33` : "transparent",
                    color: earningsTab === tab.key ? tab.color : C.subtext,
                    borderBottom: earningsTab === tab.key ? `2px solid ${tab.color}` : "2px solid transparent"
                  }}>
                  {tab.label}
                </button>
              ))}
            </div>

            {/* 탭 설명 */}
            <div className="p-3 rounded-xl mb-4" style={{ background: `${earningsTab === "daily_xusd" ? C.accent : earningsTab === "daily_usdt" ? C.cyan : C.gold}15`, border: `1px solid ${earningsTab === "daily_xusd" ? C.accent : earningsTab === "daily_usdt" ? C.cyan : C.gold}33` }}>
              <p className="text-xs" style={{ color: C.subtext }}>
                {earningsTab === "daily_xusd" && (
                  <>긇일 AI 봇 수익의 <span className="font-bold" style={{ color: C.accent }}>50%가 XUSD로 자동 지급</span>됩니다. XUSD는 XPlay 생태계 내 유틸리티 토큰으로, 즉시 교환 또는 스테이킹 마이닝에 활용할 수 있습니다.</>
                )}
                {earningsTab === "daily_usdt" && (
                  <>금일 AI 봇 수익의 <span className="font-bold" style={{ color: C.cyan }}>50%가 USDT로 수동 지급</span>됩니다. 수령 주소 등록 후 직접 지갑으로 출금 가능합니다.</>
                )}
                {earningsTab === "staking_xp" && (
                  <>XUSD 단독 스테이킹 <span className="font-bold" style={{ color: C.gold }}>0.5%/일</span> 또는 XUSD+USDT 조합 <span className="font-bold" style={{ color: C.gold }}>1%/일</span>로 XP 토큰을 채굴합니다. XP 상장가 1 USDT 기준.</>
                )}
              </p>
            </div>

            {/* USDT 수령 주소 등록 (수동 탭에서만 표시) */}
            {earningsTab === "daily_usdt" && (
              <div className="rounded-2xl p-4 mb-4" style={{ background: C.panel2, border: `1px solid ${C.cyan}33` }}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{ background: `${C.cyan}22` }}>
                      <Download className="w-3.5 h-3.5" style={{ color: C.cyan }} />
                    </div>
                    <span className="text-sm font-bold" style={{ color: C.text }}>USDT 수령 주소</span>
                  </div>
                  {usdtReceiveAddr && !editingUsdtAddr && (
                    <button onClick={() => { setUsdtAddrInput(usdtReceiveAddr); setEditingUsdtAddr(true); }}
                      className="text-xs font-bold px-2.5 py-1 rounded-lg"
                      style={{ background: `${C.cyan}22`, color: C.cyan }}>수정</button>
                  )}
                </div>
                {usdtReceiveAddr && !editingUsdtAddr ? (
                  <>
                    <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
                      <span className="flex-1 text-xs font-mono truncate" style={{ color: C.text }}>{usdtReceiveAddr}</span>
                      <button onClick={() => {
                        navigator.clipboard?.writeText(usdtReceiveAddr);
                        setCopiedAddr(true);
                        setTimeout(() => setCopiedAddr(false), 2000);
                      }}
                        className="p-1.5 rounded-lg transition-colors"
                        style={{ background: copiedAddr ? `${C.green}22` : `${C.cyan}22`, color: copiedAddr ? C.green : C.cyan }}>
                        {copiedAddr ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs px-1">
                      <span style={{ color: C.subtext }}>네트워크: <span className="font-bold" style={{ color: C.cyan }}>BSC (BEP-20)</span> • USDT 전용</span>
                      {copiedAddr && <span className="font-bold" style={{ color: C.green }}>✓ 복사됨</span>}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-xs mb-2 px-1" style={{ color: C.subtext }}>
                      BSC(BEP-20) 네트워크의 USDT 수령 주소를 등록하세요. 수익의 50%가 매일 지급됩니다.
                    </div>
                    <input
                      value={usdtAddrInput}
                      onChange={e => setUsdtAddrInput(e.target.value)}
                      placeholder="0x..."
                      className="w-full px-3 py-3 rounded-xl text-sm font-mono outline-none mb-2"
                      style={{ background: C.panel, border: `1px solid ${C.border}`, color: C.text }}
                    />
                    <div className="flex gap-2">
                      {editingUsdtAddr && (
                        <button onClick={() => { setEditingUsdtAddr(false); setUsdtAddrInput(""); }}
                          className="flex-1 py-2.5 rounded-xl text-sm font-bold"
                          style={{ background: C.panel, border: `1px solid ${C.border}`, color: C.subtext }}>취소</button>
                      )}
                      <button
                        className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white"
                        style={{ background: /^0x[a-fA-F0-9]{40}$/.test(usdtAddrInput) ? C.primaryGrad : C.panel2, opacity: /^0x[a-fA-F0-9]{40}$/.test(usdtAddrInput) ? 1 : 0.5 }}
                        onClick={() => {
                          if (!/^0x[a-fA-F0-9]{40}$/.test(usdtAddrInput)) { alert("유효한 BSC 주소를 입력해주세요 (0x로 시작하는 42자리)"); return; }
                          if (!address) { alert("지갑을 먼저 연결해주세요"); return; }
                          saveReceiveAddrMutation.mutate({ walletAddress: address, receiveAddress: usdtAddrInput });
                          setUsdtAddrInput("");
                        }}>
                        주소 등록
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* 내역 리스트 */}
            {earningsData?.items && earningsData.items.length > 0 ? (
              <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${C.border}` }}>
                {earningsData.items.map((item, idx) => (
                  <div key={item.id} className="flex items-center justify-between px-4 py-3" style={{ borderTop: idx > 0 ? `1px solid ${C.border}` : "none", background: idx % 2 === 0 ? C.panel2 : C.panel }}>
                    <div>
                      <div className="text-xs font-bold" style={{ color: C.text }}>{item.date}</div>
                      <div className="text-xs mt-0.5" style={{ color: C.subtext }}>
                        {item.type === "daily" ? "AI 봇 일일 수익" : item.type === "manual" ? "USDT 수동 지급" : "XP 채굴 보상"}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-black" style={{ color: earningsTab === "daily_xusd" ? C.accent : earningsTab === "daily_usdt" ? C.cyan : C.gold }}>
                        +{parseFloat(item.amount).toFixed(4)} {item.currency}
                      </div>
                      {(item as any).status && (
                        <div className="text-xs mt-0.5" style={{ color: (item as any).status === "completed" ? C.green : C.subtext }}>
                          {(item as any).status === "completed" ? "지급완료" : (item as any).status === "pending" ? "대기중" : "처리중"}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl p-8 text-center" style={{ background: C.panel2 }}>
                <BarChart3 className="w-10 h-10 mx-auto mb-2" style={{ color: C.muted }} />
                <p className="text-sm font-bold mb-1" style={{ color: C.text }}>내역이 없습니다</p>
                <p className="text-xs" style={{ color: C.subtext }}>
                  {earningsTab === "daily_xusd" && "AI 봇이 수익을 창출하면 XUSD가 자동 지급됩니다"}
                  {earningsTab === "daily_usdt" && (usdtReceiveAddr ? "USDT 수익이 등록된 주소로 지급됩니다" : "위에서 수령 주소를 먼저 등록해주세요")}
                  {earningsTab === "staking_xp" && "채굴기 구매 후 XP 채굴 내역이 표시됩니다"}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── 채굴기 구매 모달 ── */}
      {showStakingModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center"
          style={{ background: "rgba(0,0,0,0.75)" }}
          onClick={e => { if (e.target === e.currentTarget) setShowStakingModal(false); }}>
          <div className="w-full max-w-sm rounded-t-3xl p-6 pb-8" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-lg font-black" style={{ color: C.text }}>채굴기 구매</h3>
                <div className="text-xs mt-0.5" style={{ color: C.subtext }}>XUSD로 채굴기를 구매하여 XP를 매일 채굴</div>
              </div>
              <button onClick={() => setShowStakingModal(false)} className="p-1.5 rounded-full" style={{ background: C.panel2 }}>
                <X className="w-4 h-4" style={{ color: C.subtext }} />
              </button>
            </div>

            {/* 모드 선택 */}
            <div className="flex rounded-xl overflow-hidden mb-5" style={{ background: C.panel2 }}>
              <button onClick={() => setStakingMode("solo")}
                className="flex-1 py-2.5 text-sm font-bold transition-all"
                style={{ background: stakingMode === "solo" ? C.primaryGrad : "transparent", color: stakingMode === "solo" ? "#fff" : C.subtext }}>
                단독 채굴기
              </button>
              <button onClick={() => setStakingMode("combo")}
                className="flex-1 py-2.5 text-sm font-bold transition-all"
                style={{ background: stakingMode === "combo" ? `linear-gradient(135deg, ${C.accent}, #3d1a8a)` : "transparent", color: stakingMode === "combo" ? "#fff" : C.subtext }}>
                합성 채굴기
              </button>
            </div>

            {/* 수익률 배지 */}
            <div className="flex items-center gap-3 mb-5 p-3 rounded-xl" style={{ background: `${C.green}15`, border: `1px solid ${C.green}33` }}>
              <div className="text-center flex-1">
                <div className="text-xs" style={{ color: C.subtext }}>일일 채굴량</div>
                <div className="text-xl font-black mt-0.5" style={{ color: C.green }}>{stakingMode === "solo" ? "0.5%" : "1.0%"}</div>
                <div className="text-xs" style={{ color: C.subtext }}>{stakingMode === "solo" ? "XUSD 단독" : "XUSD+USDT"}</div>
              </div>
              <div className="w-px h-10" style={{ background: C.border }} />
              <div className="text-center flex-1">
                <div className="text-xs" style={{ color: C.subtext }}>연간 예상</div>
                <div className="text-xl font-black mt-0.5" style={{ color: C.gold }}>{stakingMode === "solo" ? "~182%" : "~365%"}</div>
                <div className="text-xs" style={{ color: C.subtext }}>XP 채굴 (가격상승시 복리)</div>
              </div>
              <div className="w-px h-10" style={{ background: C.border }} />
              <div className="text-center flex-1">
                <div className="text-xs" style={{ color: C.subtext }}>XP 상장가</div>
                <div className="text-xl font-black mt-0.5" style={{ color: C.cyan }}>1 USDT</div>
                <div className="text-xs" style={{ color: C.subtext }}>내부 OTC</div>
              </div>
            </div>

            {/* XUSD 입력 */}
            <div className="mb-3">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium" style={{ color: C.subtext }}>XUSD 수량</span>
                <span className="text-xs" style={{ color: C.subtext }}>잔액: 0 XUSD</span>
              </div>
              <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl" style={{ background: C.panel2, border: `1px solid ${C.border}` }}>
                <span className="font-bold" style={{ color: C.cyan }}>XUSD</span>
                <input type="number" value={stakingAmount} onChange={e => setStakingAmount(e.target.value)}
                  placeholder="0.00" className="flex-1 bg-transparent text-xl font-bold outline-none" style={{ color: C.text, minWidth: 0 }} />
              </div>
            </div>

            {/* USDT 입력 (조합 모드) */}
            {stakingMode === "combo" && (
              <div className="mb-3">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium" style={{ color: C.subtext }}>USDT 수량 (동일 비율 권장)</span>
                  <span className="text-xs" style={{ color: C.subtext }}>잔액: 0 USDT</span>
                </div>
                <div className="flex items-center gap-3 px-4 py-3.5 rounded-2xl" style={{ background: C.panel2, border: `1px solid ${C.border}` }}>
                  <span className="font-bold" style={{ color: C.text }}>USDT</span>
                  <input type="number" value={stakingComboUsdt} onChange={e => setStakingComboUsdt(e.target.value)}
                    placeholder="0.00" className="flex-1 bg-transparent text-xl font-bold outline-none" style={{ color: C.text, minWidth: 0 }} />
                </div>
              </div>
            )}

            {/* 예상 일일 채굴 */}
            {stakingAmount && (
              <div className="mb-4 p-3 rounded-xl" style={{ background: C.panel2 }}>
                <div className="flex items-center justify-between text-xs" style={{ color: C.subtext }}>
                  <span>예상 일일 XP 채굴량</span>
                  <span className="font-bold" style={{ color: C.green }}>+{(parseFloat(stakingAmount) * (stakingMode === "solo" ? 0.005 : 0.01)).toFixed(4)} XP</span>
                </div>
                <div className="flex items-center justify-between text-xs mt-1.5" style={{ color: C.subtext }}>
                  <span>XP 가치 (상장가 기준)</span>
                  <span className="font-bold" style={{ color: C.gold }}>${(parseFloat(stakingAmount) * (stakingMode === "solo" ? 0.005 : 0.01)).toFixed(4)} USDT</span>
                </div>
              </div>
            )}

            <button className="w-full py-4 rounded-2xl text-white font-black text-base"
              style={{ background: stakingMode === "solo" ? C.primaryGrad : `linear-gradient(135deg, ${C.accent}, #3d1a8a)` }}
              onClick={() => {
                if (!walletConnected || !address) { alert("지갑을 먼저 연결해주세요"); return; }
                const amt = parseFloat(stakingAmount) || 0;
                const usdtAmt = parseFloat(stakingComboUsdt) || 0;
                if (amt <= 0) { alert("XUSD 수량을 입력해주세요"); return; }
                purchaseMachineMutation.mutate({
                  walletAddress: address,
                  machineType: stakingMode,
                  xusdAmount: amt,
                  usdtAmount: usdtAmt,
                });
              }}>
              {walletConnected ? `${stakingMode === "solo" ? "단독" : "합성"} 채굴기 구매` : "지갑 연결 후 구매"}
            </button>
          </div>
        </div>
      )}

      {/* ── OTC 호가창 모달 ── */}
      {showOtcModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center"
          style={{ background: "rgba(0,0,0,0.75)" }}
          onClick={e => { if (e.target === e.currentTarget) setShowOtcModal(false); }}>
          <div className="w-full max-w-sm rounded-t-3xl p-5 pb-8" style={{ background: C.panel, border: `1px solid ${C.border}`, maxHeight: "90vh", overflowY: "auto" }}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-black" style={{ color: C.text }}>XP OTC 호가창</h3>
                <div className="text-xs mt-0.5" style={{ color: C.subtext }}>매수 수수료 1.5% · 매도 수수료 30%</div>
              </div>
              <button onClick={() => setShowOtcModal(false)} className="p-1.5 rounded-full" style={{ background: C.panel2 }}>
                <X className="w-4 h-4" style={{ color: C.subtext }} />
              </button>
            </div>

            {/* 현재가 */}
            <div className="flex items-center justify-center gap-3 mb-4 p-3 rounded-xl" style={{ background: C.panel2 }}>
              <div className="text-center">
                <div className="text-xs" style={{ color: C.subtext }}>XP 현재가</div>
                <div className="text-2xl font-black" style={{ color: C.gold }}>${xpPrice?.price.toFixed(4) ?? "1.0000"}</div>
              </div>
              <div className="text-center">
                <div className="text-xs" style={{ color: C.subtext }}>상장가</div>
                <div className="text-lg font-bold" style={{ color: C.cyan }}>$1.0000</div>
              </div>
              <div className="text-center">
                <div className="text-xs" style={{ color: C.subtext }}>총 발행</div>
                <div className="text-lg font-bold" style={{ color: C.text }}>2100만</div>
              </div>
            </div>

            {/* 호가창 헤더 */}
            <div className="grid grid-cols-3 gap-2 px-2 mb-1">
              <div className="text-xs font-bold" style={{ color: C.subtext }}>가격(USDT)</div>
              <div className="text-xs font-bold text-center" style={{ color: C.subtext }}>수량(XP)</div>
              <div className="text-xs font-bold text-right" style={{ color: C.subtext }}>총액(USDT)</div>
            </div>

            {/* 매도 호가 (역순 - 높은 가격이 위) */}
            <div className="mb-1">
              {otcOrders.filter(o => o.side === "sell").sort((a, b) => b.price - a.price).map(o => (
                <div key={o.id} className="grid grid-cols-3 gap-2 px-2 py-1 rounded relative overflow-hidden"
                  onClick={() => { setShowOtcModal(false); setTradeSide("buy"); setTradeAmount(o.amount.toString()); setShowTradeModal(true); }}>
                  <div className="absolute inset-0 opacity-10" style={{ background: C.red, width: `${Math.min(o.amount / 50, 100)}%` }} />
                  <div className="relative text-xs font-mono font-bold" style={{ color: C.red }}>{o.price.toFixed(4)}</div>
                  <div className="relative text-xs font-mono text-center" style={{ color: C.text }}>{o.amount.toLocaleString()}</div>
                  <div className="relative text-xs font-mono text-right" style={{ color: C.subtext }}>{o.total.toLocaleString()}</div>
                </div>
              ))}
            </div>

            {/* 중간 현재가 구분선 */}
            <div className="flex items-center gap-2 my-2 px-2">
              <div className="flex-1 h-px" style={{ background: C.border }} />
              <span className="text-sm font-black px-2" style={{ color: C.gold }}>${xpPrice?.price.toFixed(4) ?? "1.0000"}</span>
              <div className="flex-1 h-px" style={{ background: C.border }} />
            </div>

            {/* 매수 호가 */}
            <div className="mb-4">
              {otcOrders.filter(o => o.side === "buy").sort((a, b) => b.price - a.price).map(o => (
                <div key={o.id} className="grid grid-cols-3 gap-2 px-2 py-1 rounded relative overflow-hidden cursor-pointer"
                  onClick={() => { setShowOtcModal(false); setTradeSide("sell"); setTradeAmount(o.amount.toString()); setShowTradeModal(true); }}>
                  <div className="absolute inset-0 opacity-10" style={{ background: C.green, width: `${Math.min(o.amount / 50, 100)}%` }} />
                  <div className="relative text-xs font-mono font-bold" style={{ color: C.green }}>{o.price.toFixed(4)}</div>
                  <div className="relative text-xs font-mono text-center" style={{ color: C.text }}>{o.amount.toLocaleString()}</div>
                  <div className="relative text-xs font-mono text-right" style={{ color: C.subtext }}>{o.total.toLocaleString()}</div>
                </div>
              ))}
            </div>

            {/* 지정가 주문 등록 폼 */}
            <div className="rounded-2xl p-4 mb-4" style={{ background: C.panel2, border: `1px solid ${C.border}` }}>
              <div className="flex items-center justify-between mb-3">
                <div className="text-sm font-bold" style={{ color: C.text }}>지정가 주문 등록</div>
                <button onClick={() => setTradePrice((xpPrice?.price ?? 1.0).toFixed(6))}
                  className="text-xs px-2.5 py-1 rounded-lg font-bold"
                  style={{ background: `${C.gold}22`, color: C.gold }}>시장가 적용</button>
              </div>
              <div className="flex rounded-xl overflow-hidden mb-3" style={{ background: C.panel }}>
                <button onClick={() => setTradeSide("buy")}
                  className="flex-1 py-2 text-sm font-bold"
                  style={{ background: tradeSide === "buy" ? C.primaryGrad : "transparent", color: tradeSide === "buy" ? "#fff" : C.subtext }}>
                  매수 +1.5%
                </button>
                <button onClick={() => setTradeSide("sell")}
                  className="flex-1 py-2 text-sm font-bold"
                  style={{ background: tradeSide === "sell" ? `linear-gradient(135deg, ${C.red}, #b71c1c)` : "transparent", color: tradeSide === "sell" ? "#fff" : C.subtext }}>
                  매도 -20%
                </button>
              </div>
              <div className="space-y-2 mb-3">
                <div>
                  <div className="text-xs mb-1" style={{ color: C.subtext }}>지정가 (USDT/XP) <span style={{ color: C.muted }}>— 직접 입력 가능</span></div>
                  <input type="number" value={tradePrice}
                    onChange={e => setTradePrice(e.target.value)}
                    placeholder={`${(xpPrice?.price ?? 1.0).toFixed(6)} (시장가)`}
                    className="w-full px-3 py-2.5 rounded-xl text-sm font-mono outline-none"
                    style={{ background: C.panel, border: `1px solid ${tradePrice ? C.gold + "88" : C.border}`, color: C.text }} />
                </div>
                <div>
                  <div className="text-xs mb-1" style={{ color: C.subtext }}>수량 (XP)</div>
                  <input type="number" value={tradeAmount} onChange={e => setTradeAmount(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2.5 rounded-xl text-sm font-mono outline-none"
                    style={{ background: C.panel, border: `1px solid ${C.border}`, color: C.text }} />
                </div>
              </div>
              {tradeAmount && (() => {
                const effectivePrice = tradePrice ? parseFloat(tradePrice) : (xpPrice?.price ?? 1.0);
                const amt = parseFloat(tradeAmount);
                const rawTotal = effectivePrice * amt;
                const feeAmt = tradeSide === "buy" ? rawTotal * 0.015 : amt * 0.20;
                const finalTotal = tradeSide === "buy" ? rawTotal + feeAmt : rawTotal - feeAmt;
                return (
                  <div className="rounded-xl px-3 py-2.5 mb-3 space-y-1" style={{ background: `${tradeSide === "buy" ? C.green : C.red}10`, border: `1px solid ${tradeSide === "buy" ? C.green : C.red}22` }}>
                    <div className="flex justify-between text-xs">
                      <span style={{ color: C.subtext }}>주문 금액</span>
                      <span className="font-mono" style={{ color: C.text }}>${rawTotal.toFixed(4)} USDT</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span style={{ color: C.subtext }}>수수료</span>
                      <span className="font-bold" style={{ color: tradeSide === "buy" ? C.green : C.red }}>
                        {tradeSide === "buy" ? `+$${feeAmt.toFixed(4)} (1.5%)` : `-${feeAmt.toFixed(2)} XP (20%)`}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs border-t pt-1" style={{ borderColor: C.border }}>
                      <span className="font-bold" style={{ color: C.text }}>최종 {tradeSide === "buy" ? "지불" : "수령"}</span>
                      <span className="font-black font-mono" style={{ color: tradeSide === "buy" ? C.red : C.green }}>
                        {tradeSide === "buy" ? `$${finalTotal.toFixed(4)} USDT` : `$${finalTotal.toFixed(4)} USDT`}
                      </span>
                    </div>
                  </div>
                );
              })()}
              <button className="w-full py-3 rounded-xl text-white font-black text-sm"
                disabled={placeOtcOrderMutation.isPending}
                style={{ background: tradeSide === "buy" ? C.primaryGrad : `linear-gradient(135deg, ${C.red}, #b71c1c)`, opacity: placeOtcOrderMutation.isPending ? 0.6 : 1 }}
                onClick={() => {
                  if (!walletConnected || !address) { toast.error("지갑을 먼저 연결해주세요"); return; }
                  if (!tradeAmount || parseFloat(tradeAmount) <= 0) { toast.error("수량을 입력해주세요"); return; }
                  const amt = parseFloat(tradeAmount);
                  const effectivePrice = tradePrice ? parseFloat(tradePrice) : (xpPrice?.price ?? 1.0);
                  if (isNaN(effectivePrice) || effectivePrice <= 0) { toast.error("유효한 지정가를 입력해주세요"); return; }
                  placeOtcOrderMutation.mutate({
                    walletAddress: address,
                    side: tradeSide,
                    xpAmount: amt,
                    pricePerXp: effectivePrice,
                  });
                  setShowMyOrders(true);
                  setTradeAmount("");
                  setTradePrice("");
                }}>
                {placeOtcOrderMutation.isPending ? "처리 중..." : tradeSide === "buy" ? "XP 매수 주문 등록" : "XP 매도 주문 등록"}
              </button>
            </div>

            {/* 내 미체결 주문 리스트 */}
            <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${C.border}` }}>
              <button
                className="w-full flex items-center justify-between px-4 py-3"
                style={{ background: C.panel2 }}
                onClick={() => setShowMyOrders(v => !v)}>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold" style={{ color: C.text }}>내 미체결 주문</span>
                  {(otcOrdersData?.orders?.length ?? 0) > 0 && (
                    <span className="text-xs font-black px-2 py-0.5 rounded-full" style={{ background: C.accent, color: "#fff" }}>{otcOrdersData?.orders?.length}</span>
                  )}
                </div>
                <ChevronRight className="w-4 h-4 transition-transform" style={{ color: C.subtext, transform: showMyOrders ? "rotate(90deg)" : "rotate(0deg)" }} />
              </button>
              {showMyOrders && (
                <div style={{ background: C.panel }}>
                  {(!otcOrdersData?.orders || otcOrdersData.orders.length === 0) ? (
                    <div className="py-8 text-center">
                      <p className="text-sm" style={{ color: C.subtext }}>등록된 미체결 주문이 없습니다</p>
                    </div>
                  ) : (
                    <div>
                      {otcOrdersData.orders.map(o => (
                        <div key={o.id} className="flex items-center gap-2 px-4 py-3" style={{ borderTop: `1px solid ${C.border}` }}>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className="text-xs font-black px-2 py-0.5 rounded" style={{ background: o.side === "buy" ? `${C.green}22` : `${C.red}22`, color: o.side === "buy" ? C.green : C.red }}>
                                {o.side === "buy" ? "매수" : "매도"}
                              </span>
                              <span className="text-xs font-mono font-bold" style={{ color: C.text }}>{parseFloat(o.xpAmount).toLocaleString()} XP</span>
                            </div>
                            <div className="flex items-center gap-2 text-xs" style={{ color: C.subtext }}>
                              <span>가격 ${parseFloat(o.pricePerXp).toFixed(4)}</span>
                              <span>•</span>
                              <span>수수료 {o.side === "buy" ? "1.5%" : "30%"} ({parseFloat(o.feeAmount).toFixed(2)})</span>
                              <span>•</span>
                              <span>{new Date(o.createdAt).toLocaleString("ko-KR", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
                            </div>
                          </div>
                          <button
                            className="text-xs font-bold px-3 py-1.5 rounded-lg flex-shrink-0"
                            style={{ background: `${C.red}22`, color: C.red }}
                            onClick={() => setCancelConfirmOrder({ id: o.id, side: o.side as "buy" | "sell", price: parseFloat(o.pricePerXp), amount: parseFloat(o.xpAmount), total: parseFloat(o.totalUsdt), fee: parseFloat(o.feeAmount), createdAt: new Date(o.createdAt).toLocaleString("ko-KR", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }) })}>
                            취소
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── 수익 내역 모달 ── */}
      {/* 수익 내역은 내 정보 탭 메뉴 '수익 내역' 클릭 시 인라인 섹션으로 표시 */}

      {/* 주문 취소 확인 팝업 */}
      {cancelConfirmOrder && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4"
          style={{ background: "rgba(0,0,0,0.8)" }}
          onClick={e => { if (e.target === e.currentTarget) setCancelConfirmOrder(null); }}>
          <div className="w-full max-w-xs rounded-3xl p-6" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
            {/* 아이콘 */}
            <div className="flex justify-center mb-4">
              <div className="w-14 h-14 rounded-full flex items-center justify-center" style={{ background: `${C.red}22` }}>
                <X className="w-7 h-7" style={{ color: C.red }} />
              </div>
            </div>
            {/* 제목 */}
            <h3 className="text-center text-lg font-black mb-2" style={{ color: C.text }}>주문 취소 확인</h3>
            <p className="text-center text-sm mb-5" style={{ color: C.subtext }}>이 주문을 정말 취소하시겠습니까?</p>
            {/* 주문 요약 */}
            <div className="rounded-2xl p-4 mb-5" style={{ background: C.panel2 }}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black px-2.5 py-1 rounded-lg"
                  style={{ background: cancelConfirmOrder.side === "buy" ? `${C.green}22` : `${C.red}22`, color: cancelConfirmOrder.side === "buy" ? C.green : C.red }}>
                  {cancelConfirmOrder.side === "buy" ? "매수" : "매도"}
                </span>
                <span className="text-sm font-mono font-bold" style={{ color: C.text }}>
                  {cancelConfirmOrder.amount.toLocaleString()} XP
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs" style={{ color: C.subtext }}>
                <div>주문가: <span className="font-bold" style={{ color: C.text }}>${cancelConfirmOrder.price.toFixed(4)}</span></div>
                <div>수수료: <span className="font-bold" style={{ color: cancelConfirmOrder.side === "buy" ? C.green : C.red }}>{cancelConfirmOrder.side === "buy" ? "1.5%" : "30%"}</span></div>
                <div className="col-span-2">등록시간: <span style={{ color: C.text }}>{cancelConfirmOrder.createdAt}</span></div>
              </div>
            </div>
            {/* 버튼 */}
            <div className="grid grid-cols-2 gap-3">
              <button
                className="py-3.5 rounded-2xl text-sm font-bold"
                style={{ background: C.panel2, border: `1px solid ${C.border}`, color: C.subtext }}
                onClick={() => setCancelConfirmOrder(null)}>
                돌아가기
              </button>
              <button
                className="py-3.5 rounded-2xl text-sm font-bold text-white"
                style={{ background: `linear-gradient(135deg, ${C.red}, #b71c1c)` }}
                onClick={() => {
                  if (!address || !cancelConfirmOrder) return;
                  // orderId가 있으면 DB 취소, 없으면 로컴 상태 제거
                  const orderWithId = cancelConfirmOrder as MyOrder & { orderId?: string };
                  if (orderWithId.orderId) {
                    cancelOtcOrderMutation.mutate({ orderId: orderWithId.orderId, walletAddress: address });
                  } else {
                    setCancelConfirmOrder(null);
                  }
                }}>
                취소 확인
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 수령 주소 설정 모달 */}
      {showAddrModal && (
        <div className="fixed inset-0 z-50 flex items-end justify-center"
          style={{ background: "rgba(0,0,0,0.75)" }}
          onClick={e => { if (e.target === e.currentTarget) setShowAddrModal(false); }}>
          <div className="w-full max-w-sm rounded-t-3xl p-6 pb-8" style={{ background: C.panel, border: `1px solid ${C.border}` }}>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-lg font-black" style={{ color: C.text }}>USDT 수령 주소 설정</h3>
                <div className="text-xs mt-0.5" style={{ color: C.subtext }}>BSC (BEP-20) 네트워크 전용</div>
              </div>
              <button onClick={() => setShowAddrModal(false)} className="p-1.5 rounded-full" style={{ background: C.panel2 }}>
                <X className="w-4 h-4" style={{ color: C.subtext }} />
              </button>
            </div>

            {/* 수령 안내 */}
            <div className="p-3 rounded-xl mb-5" style={{ background: `${C.cyan}15`, border: `1px solid ${C.cyan}33` }}>
              <p className="text-xs" style={{ color: C.subtext }}>
                매일 AI 봇 수익의 <span className="font-bold" style={{ color: C.cyan }}>50%가 USDT로 수동 지급</span>됩니다.
                BSC 네트워크의 USDT 수령 주소를 등록하세요.
              </p>
            </div>

            {/* 등록된 주소 표시 */}
            {usdtReceiveAddr && !editingUsdtAddr ? (
              <>
                <div className="text-xs font-medium mb-2" style={{ color: C.subtext }}>등록된 주소</div>
                <div className="flex items-center gap-2 px-4 py-3.5 rounded-2xl mb-4" style={{ background: C.panel2, border: `1px solid ${C.green}44` }}>
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: C.green }} />
                  <span className="flex-1 text-sm font-mono" style={{ color: C.text }}>{usdtReceiveAddr}</span>
                  <button onClick={() => navigator.clipboard?.writeText(usdtReceiveAddr)}
                    className="text-xs font-bold px-2.5 py-1 rounded-lg"
                    style={{ background: `${C.cyan}22`, color: C.cyan }}>복사</button>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    className="py-3.5 rounded-2xl text-sm font-bold"
                    style={{ background: C.panel2, border: `1px solid ${C.border}`, color: C.subtext }}
                    onClick={() => {
                      if (!address) return;
                      removeReceiveAddrMutation.mutate({ walletAddress: address });
                      setUsdtAddrInput("");
                    }}>
                     주소 삭제
                   </button>
                  <button
                    className="py-3.5 rounded-2xl text-sm font-bold text-white"
                    style={{ background: C.primaryGrad }}
                    onClick={() => { setUsdtAddrInput(usdtReceiveAddr); setEditingUsdtAddr(true); }}>
                    수정
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="text-xs font-medium mb-2" style={{ color: C.subtext }}>
                  {editingUsdtAddr ? "새 주소 입력" : "USDT 주소 입력"}
                </div>
                <input
                  value={usdtAddrInput}
                  onChange={e => setUsdtAddrInput(e.target.value)}
                  placeholder="0x..."
                  className="w-full px-4 py-4 rounded-2xl text-sm font-mono outline-none mb-2"
                  style={{ background: C.panel2, border: `1px solid ${/^0x[a-fA-F0-9]{40}$/.test(usdtAddrInput) ? C.green : C.border}`, color: C.text }}
                />
                {usdtAddrInput && !/^0x[a-fA-F0-9]{40}$/.test(usdtAddrInput) && (
                  <div className="text-xs mb-3 px-1" style={{ color: C.red }}>0x로 시작하는 42자리 BSC 주소를 입력해주세요</div>
                )}
                <div className="grid grid-cols-2 gap-3 mt-3">
                  {editingUsdtAddr && (
                    <button
                      className="py-3.5 rounded-2xl text-sm font-bold"
                      style={{ background: C.panel2, border: `1px solid ${C.border}`, color: C.subtext }}
                      onClick={() => { setEditingUsdtAddr(false); setUsdtAddrInput(""); }}>
                      취소
                    </button>
                  )}
                  <button
                    className={`${editingUsdtAddr ? "" : "col-span-2"} py-3.5 rounded-2xl text-sm font-bold text-white`}
                    style={{ background: /^0x[a-fA-F0-9]{40}$/.test(usdtAddrInput) ? C.primaryGrad : C.panel2, opacity: /^0x[a-fA-F0-9]{40}$/.test(usdtAddrInput) ? 1 : 0.5 }}
                    onClick={() => {
                      if (!/^0x[a-fA-F0-9]{40}$/.test(usdtAddrInput)) return;
                      if (!address) { alert("지갑을 먼저 연결해주세요"); return; }
                      saveReceiveAddrMutation.mutate({ walletAddress: address, receiveAddress: usdtAddrInput });
                      setUsdtAddrInput("");
                      setShowAddrModal(false);
                    }}>
                    주소 등록
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* 애니메이션 */}
      <style>{`
        @keyframes marquee { 0% { transform: translateX(0); } 100% { transform: translateX(-50%); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fade-in { animation: fadeIn 0.3s ease-out; }
      `}</style>
    </div>

    {/* AI 거래 상세 패널 */}
          <TradeDetailPanel
        trade={selectedTrade}
        onClose={() => setSelectedTrade(null)}
        onFilterToken={(token) => { setFilter(token); setSelectedTrade(null); }}
      />
    </>
  );
}
