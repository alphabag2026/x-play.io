import { useState, useCallback, useEffect, useRef } from "react";
import CompactTradeMonitor from "@/components/CompactTradeMonitor";
import { trpc } from "@/lib/trpc";
import { Users, ShoppingCart, TrendingUp, DollarSign, Activity, Clock, BarChart3, ArrowUpRight, Wifi, WifiOff, Bell, PieChart, Download, Play, Loader2, Wallet, RefreshCw, AlertTriangle } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, LineChart, Line, Legend, PieChart as RechartsPieChart, Pie, Cell } from "recharts";
import { useRealtime, LiveOrder, LiveUser, LiveEarnings, BotEarningsBreakdown } from "@/hooks/useRealtime";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { useAdminDemo } from "@/hooks/useAdminDemo";

const BOT_COLORS = [
  "oklch(0.7 0.15 260)", // blue
  "oklch(0.7 0.15 150)", // green
  "oklch(0.7 0.15 30)",  // orange
  "oklch(0.7 0.15 320)", // pink
  "oklch(0.7 0.15 200)", // cyan
  "oklch(0.7 0.15 80)",  // yellow
];

function StatCard({
  title, value, subtitle, icon, trend, color, live
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: string;
  color: string;
  live?: boolean;
}) {
  return (
    <div className={`bg-[oklch(0.12_0.022_260/0.8)] border rounded-xl p-5 transition-all duration-300 ${live ? "border-[oklch(0.55_0.22_25/0.4)] shadow-[0_0_12px_oklch(0.55_0.22_25/0.15)]" : "border-[oklch(0.22_0.035_260)] hover:border-[oklch(0.35_0.1_25/0.5)]"}`}>
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
          {icon}
        </div>
        <div className="flex items-center gap-2">
          {live && <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />}
          {trend && (
            <div className="flex items-center gap-1 text-xs text-green-400">
              <ArrowUpRight className="w-3 h-3" />
              {trend}
            </div>
          )}
        </div>
      </div>
      <div className="text-2xl font-display font-bold text-white mb-1">{value}</div>
      <div className="text-sm text-[oklch(0.55_0.02_260)]">{title}</div>
      {subtitle && <div className="text-xs text-[oklch(0.45_0.02_260)] mt-1">{subtitle}</div>}
    </div>
  );
}

function LiveFeedItem({ type, message, time }: { type: "order" | "user" | "redemption"; message: string; time: string }) {
  const colors = {
    order: "text-blue-400 bg-blue-500/10 border-blue-500/20",
    user: "text-green-400 bg-green-500/10 border-green-500/20",
    redemption: "text-orange-400 bg-orange-500/10 border-orange-500/20",
  };
  const labels = { order: "Order", user: "User", redemption: "Redeem" };
  return (
    <div className="flex items-center gap-3 py-2 border-b border-[oklch(0.18_0.025_260)] last:border-0">
      <span className={`text-xs px-2 py-0.5 rounded-full border font-medium flex-shrink-0 ${colors[type]}`}>
        {labels[type]}
      </span>
      <span className="text-sm text-[oklch(0.7_0.02_260)] flex-1 truncate">{message}</span>
      <span className="text-xs text-[oklch(0.45_0.02_260)] flex-shrink-0">{time}</span>
    </div>
  );
}

const tooltipStyle = {
  contentStyle: {
    background: "oklch(0.14 0.025 260)",
    border: "1px solid oklch(0.25 0.04 260)",
    borderRadius: "8px",
    color: "white",
    fontSize: "12px",
  }
};

const PERIOD_OPTIONS = [
  { label: "7일", value: 7 },
  { label: "30일", value: 30 },
  { label: "90일", value: 90 },
] as const;

export default function AdminDashboard() {
  const { t } = useI18n();
  const [chartPeriod, setChartPeriod] = useState(7);
  // 페이아웃 지갑 잔액 조회 (30초마다 자동 갱신)
  const { data: payoutBalanceData, isLoading: payoutLoading, refetch: refetchBalance } = trpc.refund.getPayoutBalance.useQuery(undefined, {
    refetchInterval: 30000,
  });
  const { data: stats, isLoading } = trpc.admin.getDashboardStats.useQuery(undefined, {
    refetchInterval: 30000,
  });
  const { data: chartData, isLoading: chartLoading } = trpc.admin.getChartData.useQuery(
    { days: chartPeriod },
    { refetchInterval: 60000 }
  );

  const [liveFeed, setLiveFeed] = useState<Array<{ type: "order" | "user" | "redemption"; message: string; time: string }>>([]);

  const addFeedItem = useCallback((type: "order" | "user" | "redemption", message: string) => {
    const time = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    setLiveFeed(prev => [{ type, message, time }, ...prev].slice(0, 20));
  }, []);

  const [accumulatedEarnings, setAccumulatedEarnings] = useState(0);
  const earningsRef = useRef<{ rate: number; lastUpdate: number; base: number }>({ rate: 0, lastUpdate: 0, base: 0 });
  const animFrameRef = useRef<number>(0);

  const { connected, liveStats, liveEarnings } = useRealtime({
    isAdmin: true,
    onNewOrder: useCallback((order: LiveOrder) => {
      addFeedItem("order", `New order ${order.orderId} — ${order.amount} ${order.currency}`);
      toast.info(`New order: ${order.amount} ${order.currency}`, { duration: 3000 });
    }, [addFeedItem]),
    onNewUser: useCallback((user: LiveUser) => {
      addFeedItem("user", `New user ${user.uid} from ${user.country || "Unknown"}`);
      toast.success(`New user registered: ${user.uid}`, { duration: 3000 });
    }, [addFeedItem]),
    onRedemptionRequest: useCallback((data: { id: number; userUid: string; amount: string }) => {
      addFeedItem("redemption", `Redemption request #${data.id} — ${data.amount} USDT`);
      toast.warning(`Redemption request: ${data.amount} USDT`, { duration: 5000 });
    }, [addFeedItem]),
  });

  // Live earnings counter animation
  useEffect(() => {
    if (liveEarnings) {
      const rate = parseFloat(liveEarnings.perSecondRate || "0");
      earningsRef.current = {
        rate,
        lastUpdate: Date.now(),
        base: parseFloat(liveEarnings.todayDistributed || "0"),
      };
    }
  }, [liveEarnings]);

  useEffect(() => {
    let running = true;
    const tick = () => {
      if (!running) return;
      const { rate, lastUpdate, base } = earningsRef.current;
      if (rate > 0 && lastUpdate > 0) {
        const elapsed = (Date.now() - lastUpdate) / 1000;
        setAccumulatedEarnings(base + rate * elapsed);
      }
      animFrameRef.current = requestAnimationFrame(tick);
    };
    animFrameRef.current = requestAnimationFrame(tick);
    return () => {
      running = false;
      cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  // Merge live stats with fetched stats
  const displayStats = liveStats || stats;

  // Fallback chart data if API returns empty
  const displayChartData = (chartData && chartData.length > 0) ? chartData : [
    { date: "D-6", users: 0, orders: 0, amount: 0 },
    { date: "D-5", users: 0, orders: 0, amount: 0 },
    { date: "D-4", users: 0, orders: 0, amount: 0 },
    { date: "D-3", users: 0, orders: 0, amount: 0 },
    { date: "D-2", users: 0, orders: 0, amount: 0 },
    { date: "D-1", users: 0, orders: 0, amount: 0 },
    { date: "Today", users: 0, orders: 0, amount: 0 },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">{t.dashboard.title}</h1>
          <p className="text-[oklch(0.55_0.02_260)] text-sm mt-1">
            {t.dashboard.subtitle}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          {connected ? (
            <div className="flex items-center gap-1.5 text-green-400 bg-green-500/10 border border-green-500/20 px-3 py-1.5 rounded-full">
              <Wifi className="w-3 h-3" />
              <span>Live</span>
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-[oklch(0.5_0.02_260)] bg-[oklch(0.15_0.02_260)] border border-[oklch(0.22_0.035_260)] px-3 py-1.5 rounded-full">
              <WifiOff className="w-3 h-3" />
              <span>Connecting...</span>
            </div>
          )}
        </div>
      </div>

      {/* 페이아웃 지갑 잔액 위젯 */}
      {payoutBalanceData?.configured && payoutBalanceData.balance ? (
        <div className="bg-gradient-to-r from-[oklch(0.12_0.04_150/0.9)] to-[oklch(0.12_0.03_200/0.9)] border border-[oklch(0.3_0.1_150/0.4)] rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-green-500/20 flex items-center justify-center">
                <Wallet className="w-4 h-4 text-green-400" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">페이아웃 지갑 잔액</h3>
                <p className="text-xs text-[oklch(0.5_0.02_260)]">자동 출금 지갑 현황</p>
              </div>
            </div>
            <button
              onClick={() => refetchBalance()}
              disabled={payoutLoading}
              className="p-1.5 rounded-lg hover:bg-[oklch(0.2_0.03_260)] transition-colors text-[oklch(0.5_0.02_260)] hover:text-white"
              title="지갑 잔액 새로고침"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${payoutLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-[oklch(0.1_0.02_260/0.6)] rounded-lg p-3">
              <p className="text-xs text-[oklch(0.5_0.02_260)] mb-1">USDT 잔액</p>
              <p className="text-lg font-bold text-green-400">{parseFloat(payoutBalanceData.balance.usdtBalance ?? '0').toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
              <p className="text-xs text-[oklch(0.45_0.02_260)]">USDT (BEP-20)</p>
            </div>
            <div className="bg-[oklch(0.1_0.02_260/0.6)] rounded-lg p-3">
              <p className="text-xs text-[oklch(0.5_0.02_260)] mb-1">BNB 잔액</p>
              <p className="text-lg font-bold text-yellow-400">{parseFloat(payoutBalanceData.balance.bnbBalance ?? '0').toLocaleString(undefined, { minimumFractionDigits: 4, maximumFractionDigits: 4 })}</p>
              <p className="text-xs text-[oklch(0.45_0.02_260)]">BNB (가스비)</p>
            </div>
            <div className="bg-[oklch(0.1_0.02_260/0.6)] rounded-lg p-3">
              <p className="text-xs text-[oklch(0.5_0.02_260)] mb-1">지갑 주소</p>
              <p className="text-sm font-mono text-[oklch(0.7_0.02_260)] truncate" title={payoutBalanceData.balance.address ?? ''}>
                {payoutBalanceData.balance.address ? `${payoutBalanceData.balance.address.slice(0, 6)}...${payoutBalanceData.balance.address.slice(-4)}` : '-'}
              </p>
              <p className="text-xs text-[oklch(0.45_0.02_260)]">BSC 주소</p>
            </div>
          </div>
        </div>
      ) : payoutBalanceData && !payoutBalanceData.configured ? (
        <div className="bg-[oklch(0.12_0.04_50/0.8)] border border-[oklch(0.3_0.1_50/0.4)] rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-yellow-300">페이아웃 지갑 미설정</p>
            <p className="text-xs text-[oklch(0.55_0.02_260)] mt-0.5">보안 설정에서 프라이빗 키를 입력하면 USDT 자동 출금이 활성화됩니다.</p>
          </div>
        </div>
      ) : null}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title={t.dashboard.totalUsers}
          value={isLoading && !displayStats ? "—" : (displayStats?.totalUsers ?? 0).toLocaleString()}
          icon={<Users className="w-5 h-5 text-blue-400" />}
          color="bg-blue-500/10 border border-blue-500/20"
          trend="+12%"
          live={connected}
        />
        <StatCard
          title={t.dashboard.totalOrders}
          value={isLoading && !displayStats ? "—" : (displayStats?.totalOrders ?? 0).toLocaleString()}
          icon={<ShoppingCart className="w-5 h-5 text-purple-400" />}
          color="bg-purple-500/10 border border-purple-500/20"
          trend="+8%"
          live={connected}
        />
        <StatCard
          title={t.dashboard.activeOrders}
          value={isLoading && !displayStats ? "—" : (displayStats?.activeOrders ?? 0).toLocaleString()}
          icon={<Activity className="w-5 h-5 text-green-400" />}
          color="bg-green-500/10 border border-green-500/20"
          live={connected}
        />
        <StatCard
          title={t.dashboard.totalVolume}
          value={isLoading && !displayStats ? "—" : `$${parseFloat((displayStats as any)?.totalAmount ?? (displayStats as any)?.totalVolume ?? "0").toLocaleString()}`}
          icon={<DollarSign className="w-5 h-5 text-yellow-400" />}
          color="bg-yellow-500/10 border border-yellow-500/20"
          trend="+23%"
          live={connected}
        />
        <StatCard
          title={t.dashboard.distributed}
          value={isLoading && !displayStats ? "—" : `$${parseFloat((stats as any)?.totalRewards ?? "0").toLocaleString()}`}
          icon={<TrendingUp className="w-5 h-5 text-[oklch(0.65_0.22_25)]" />}
          color="bg-[oklch(0.55_0.22_25/0.1)] border border-[oklch(0.55_0.22_25/0.2)]"
        />
        <StatCard
          title={t.dashboard.pendingRedemptions}
          value={isLoading && !displayStats ? "—" : ((displayStats as any)?.pendingRedemptions ?? (stats as any)?.pendingRewards ?? 0)}
          icon={<Clock className="w-5 h-5 text-orange-400" />}
          color="bg-orange-500/10 border border-orange-500/20"
          live={connected}
        />
      </div>

      {/* Period Filter */}
      <div className="flex items-center gap-2 justify-end">
        <span className="text-xs text-[oklch(0.5_0.02_260)] mr-1">기간:</span>
        {PERIOD_OPTIONS.map(opt => (
          <button
            key={opt.value}
            onClick={() => setChartPeriod(opt.value)}
            className={`px-3 py-1.5 text-xs rounded-lg font-medium transition-all ${
              chartPeriod === opt.value
                ? "bg-[oklch(0.55_0.22_25)] text-white shadow-[0_0_8px_oklch(0.55_0.22_25/0.3)]"
                : "bg-[oklch(0.15_0.02_260)] text-[oklch(0.55_0.02_260)] border border-[oklch(0.22_0.035_260)] hover:border-[oklch(0.35_0.1_25/0.5)]"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Charts Row 1: User Growth + Volume */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* User Growth Chart - Real Data */}
        <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-display font-semibold text-white">{t.dashboard.userGrowth}</h3>
              <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">
                지난 {chartPeriod}일
                {chartLoading && <span className="ml-2 text-[oklch(0.45_0.02_260)]">Loading...</span>}
              </p>
            </div>
            <BarChart3 className="w-4 h-4 text-[oklch(0.5_0.02_260)]" />
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={displayChartData}>
              <defs>
                <linearGradient id="userGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#a78bfa" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#a78bfa" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="orderGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7dd3fc" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#7dd3fc" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.22 0.035 260)" />
              <XAxis dataKey="date" tick={{ fill: "oklch(0.5 0.02 260)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "oklch(0.5 0.02 260)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip {...tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: "11px", color: "oklch(0.6 0.02 260)" }} />
              <Area type="monotone" dataKey="users" name="신규 사용자" stroke="#a78bfa" fill="url(#userGradient)" strokeWidth={2} />
              <Area type="monotone" dataKey="orders" name="신규 주문" stroke="#7dd3fc" fill="url(#orderGradient)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Volume Chart - Real Data */}
        <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-display font-semibold text-white">{t.dashboard.tradingVolume}</h3>
              <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">
                지난 {chartPeriod}일 USDT
                {chartLoading && <span className="ml-2 text-[oklch(0.45_0.02_260)]">Loading...</span>}
              </p>
            </div>
            <Activity className="w-4 h-4 text-[oklch(0.5_0.02_260)]" />
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={displayChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.22 0.035 260)" />
              <XAxis dataKey="date" tick={{ fill: "oklch(0.5 0.02 260)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "oklch(0.5 0.02 260)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip {...tooltipStyle} formatter={(value: number) => [`$${value.toLocaleString()}`, "거래량"]} />
              <Bar dataKey="amount" name="거래량 (USDT)" fill="#f59e0b" radius={[4, 4, 0, 0]} opacity={0.85} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2: Combined Line Chart + Live Feed */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Combined Trend Chart */}
        <div className="lg:col-span-2 bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-display font-semibold text-white flex items-center gap-2">
                <PieChart className="w-4 h-4 text-[oklch(0.65_0.22_25)]" />
                종합 트렌드 (7일)
              </h3>
              <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">사용자 · 주문 · 거래량 통합 추이</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={displayChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.22 0.035 260)" />
              <XAxis dataKey="date" tick={{ fill: "oklch(0.5 0.02 260)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="left" tick={{ fill: "oklch(0.5 0.02 260)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="right" orientation="right" tick={{ fill: "oklch(0.5 0.02 260)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip {...tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: "11px", color: "oklch(0.6 0.02 260)" }} />
              <Line yAxisId="left" type="monotone" dataKey="users" name="사용자" stroke="#a78bfa" strokeWidth={2} dot={{ fill: "#a78bfa", r: 3 }} />
              <Line yAxisId="left" type="monotone" dataKey="orders" name="주문" stroke="#7dd3fc" strokeWidth={2} dot={{ fill: "#7dd3fc", r: 3 }} />
              <Line yAxisId="right" type="monotone" dataKey="amount" name="거래량" stroke="#34d399" strokeWidth={2} dot={{ fill: "#34d399", r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Live Activity Feed */}
        <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-display font-semibold text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-[oklch(0.65_0.22_25)]" />
                {t.dashboard.liveActivity}
              </h3>
              <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">{t.dashboard.realtimeEvents}</p>
            </div>
            {connected && <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />}
          </div>
          <div className="space-y-0 max-h-[200px] overflow-y-auto">
            {liveFeed.length === 0 ? (
              <div className="text-center py-8 text-[oklch(0.45_0.02_260)] text-sm">
                {connected ? t.dashboard.waitingForEvents : "Connecting to live feed..."}
              </div>
            ) : (
              liveFeed.map((item, i) => (
                <LiveFeedItem key={i} type={item.type} message={item.message} time={item.time} />
              ))
            )}
          </div>
        </div>
      </div>

      {/* Live Earnings Monitor */}
      <div className="bg-gradient-to-br from-[oklch(0.14_0.04_260)] to-[oklch(0.12_0.03_280)] border border-[oklch(0.25_0.06_260)] rounded-xl p-5 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-[oklch(0.55_0.22_25/0.05)] rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="relative">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-display font-semibold text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-[oklch(0.65_0.22_25)]" />
                Live Transaction Monitor
              </h3>
              <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">Real-time earnings accumulation from active orders</p>
            </div>
            {connected && liveEarnings && (
              <div className="flex items-center gap-1.5 text-green-400 text-xs">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                Live
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
            {/* Live Counter - Main */}
            <div className="col-span-2 bg-[oklch(0.1_0.02_260)] rounded-xl p-5 border border-[oklch(0.2_0.04_260)]">
              <div className="text-xs text-[oklch(0.5_0.02_260)] mb-2">Today's Accumulated Earnings</div>
              <div className="text-3xl font-display font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-300 tabular-nums">
                ${accumulatedEarnings > 0 ? accumulatedEarnings.toFixed(6) : (liveEarnings ? parseFloat(liveEarnings.todayDistributed || "0").toFixed(6) : "0.000000")}
              </div>
              <div className="text-xs text-[oklch(0.45_0.02_260)] mt-1">
                +${liveEarnings ? parseFloat(liveEarnings.perSecondRate || "0").toFixed(8) : "0.00000000"}/sec
              </div>
            </div>

            {/* Active Orders */}
            <div className="bg-[oklch(0.1_0.02_260)] rounded-xl p-4 border border-[oklch(0.2_0.04_260)]">
              <div className="text-xs text-[oklch(0.5_0.02_260)] mb-1">Active Orders</div>
              <div className="text-xl font-display font-bold text-white">
                {liveEarnings?.activeOrderCount ?? displayStats?.activeOrders ?? 0}
              </div>
              <div className="text-xs text-[oklch(0.45_0.02_260)] mt-1">generating revenue</div>
            </div>

            {/* Daily Projection */}
            <div className="bg-[oklch(0.1_0.02_260)] rounded-xl p-4 border border-[oklch(0.2_0.04_260)]">
              <div className="text-xs text-[oklch(0.5_0.02_260)] mb-1">Daily Projection</div>
              <div className="text-xl font-display font-bold text-yellow-400">
                ${liveEarnings ? parseFloat(liveEarnings.totalDailyEarnings || "0").toFixed(2) : "0.00"}
              </div>
              <div className="text-xs text-[oklch(0.45_0.02_260)] mt-1">estimated daily</div>
            </div>
          </div>

          {/* Bot-by-Bot Earnings Breakdown */}
          {liveEarnings?.botBreakdown && liveEarnings.botBreakdown.length > 0 && (
            <div className="mt-5 border-t border-[oklch(0.2_0.04_260)] pt-5">
              <h4 className="text-xs font-medium text-[oklch(0.55_0.02_260)] mb-3 uppercase tracking-wider">Bot Product Breakdown</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {liveEarnings.botBreakdown.map((bot, idx) => {
                  const colorSets = [
                    { gradient: "from-blue-500 to-cyan-400", text: "text-blue-400", bg: "bg-blue-500/10", border: "border-blue-500/20" },
                    { gradient: "from-purple-500 to-pink-400", text: "text-purple-400", bg: "bg-purple-500/10", border: "border-purple-500/20" },
                    { gradient: "from-emerald-500 to-green-400", text: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
                    { gradient: "from-orange-500 to-amber-400", text: "text-orange-400", bg: "bg-orange-500/10", border: "border-orange-500/20" },
                    { gradient: "from-rose-500 to-red-400", text: "text-rose-400", bg: "bg-rose-500/10", border: "border-rose-500/20" },
                    { gradient: "from-teal-500 to-cyan-400", text: "text-teal-400", bg: "bg-teal-500/10", border: "border-teal-500/20" },
                  ];
                  const c = colorSets[idx % colorSets.length];
                  const botPerSecond = parseFloat(bot.perSecondRate || "0");

                  return (
                    <div key={bot.productId} className={`bg-[oklch(0.1_0.02_260)] rounded-xl p-4 border ${c.border} relative overflow-hidden`}>
                      {/* Share indicator bar */}
                      <div className="absolute top-0 left-0 h-1 rounded-t-xl transition-all duration-1000"
                        style={{ width: `${parseFloat(bot.share)}%`, background: `linear-gradient(to right, var(--tw-gradient-stops))` }}
                      >
                        <div className={`h-full w-full bg-gradient-to-r ${c.gradient} rounded-t-xl`} />
                      </div>

                      {/* Bot Header */}
                      <div className="flex items-center justify-between mb-3 mt-1">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full bg-gradient-to-r ${c.gradient}`} />
                          <span className="text-white text-sm font-medium truncate max-w-[120px]">{bot.productName}</span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded ${c.bg} ${c.text} font-medium`}>{bot.productType}</span>
                        </div>
                        <span className="text-xs text-[oklch(0.5_0.02_260)]">{bot.share}%</span>
                      </div>

                      {/* Bot Stats Grid */}
                      <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                        <div>
                          <div className="text-[10px] text-[oklch(0.45_0.02_260)]">Investment</div>
                          <div className="text-sm text-white font-mono">${parseFloat(bot.totalInvestment).toLocaleString()}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-[oklch(0.45_0.02_260)]">Daily Earnings</div>
                          <div className={`text-sm font-mono ${c.text}`}>${parseFloat(bot.dailyEarnings).toFixed(2)}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-[oklch(0.45_0.02_260)]">Orders</div>
                          <div className="text-sm text-white font-mono">{bot.orderCount}</div>
                        </div>
                        <div>
                          <div className="text-[10px] text-[oklch(0.45_0.02_260)]">Avg ROI</div>
                          <div className="text-sm text-green-400 font-mono">{bot.avgRoi}%/day</div>
                        </div>
                      </div>

                      {/* Per-second rate */}
                      <div className="mt-2 pt-2 border-t border-[oklch(0.15_0.02_260)]">
                        <div className="flex justify-between items-center">
                          <span className="text-[10px] text-[oklch(0.4_0.02_260)]">Rate</span>
                          <span className={`text-xs font-mono tabular-nums ${c.text}`}>+${botPerSecond.toFixed(8)}/sec</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Progress Bars */}
          <div className="grid grid-cols-2 gap-4 mt-5">
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-[oklch(0.55_0.02_260)]">Active Investment</span>
                <span className="text-white font-mono">${liveEarnings ? parseFloat(liveEarnings.totalActiveInvestment || "0").toLocaleString() : "0"}</span>
              </div>
              <div className="h-2 bg-[oklch(0.1_0.02_260)] rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full transition-all duration-1000"
                  style={{ width: `${Math.min(100, (parseFloat(liveEarnings?.totalActiveInvestment || "0") / Math.max(parseFloat((displayStats as any)?.totalVolume || liveEarnings?.totalActiveInvestment || "1"), 1)) * 100)}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-[oklch(0.55_0.02_260)]">Today Distributed</span>
                <span className="text-white font-mono">{liveEarnings?.todayDistributedCount ?? 0} txns</span>
              </div>
              <div className="h-2 bg-[oklch(0.1_0.02_260)] rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-emerald-500 to-green-400 rounded-full transition-all duration-1000"
                  style={{ width: `${Math.min(100, (liveEarnings?.todayDistributedCount ?? 0) / Math.max(liveEarnings?.activeOrderCount ?? 1, 1) * 100)}%` }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-5">
        <h3 className="text-sm font-display font-semibold text-white mb-4">{t.dashboard.quickActions}</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: t.dashboard.pauseAllRewards, href: "/admin/users", color: "text-orange-400 bg-orange-500/10 border-orange-500/20" },
            { label: t.dashboard.reviewRedemptions, href: "/admin/redemption-review", color: "text-blue-400 bg-blue-500/10 border-blue-500/20" },
            { label: t.dashboard.addContract, href: "/admin/contract-addresses", color: "text-green-400 bg-green-500/10 border-green-500/20" },
            { label: t.dashboard.systemSettings, href: "/admin/settings", color: "text-purple-400 bg-purple-500/10 border-purple-500/20" },
          ].map((action) => (
            <button
              key={action.label}
              onClick={() => { window.location.hash = action.href; }}
              className={`flex items-center justify-center text-center p-3 rounded-lg border text-xs font-medium transition-all hover:opacity-80 ${action.color}`}
            >
              {action.label}
            </button>
          ))}
        </div>
      </div>

      {/* AI 거래 모니터 */}
      <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-display font-semibold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-[oklch(0.65_0.22_25)]" />
              AI 실시간 거래 모니터
            </h3>
            <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">차익거래 봇 실시간 거래 흐름 및 AI 신호 모니터링</p>
          </div>
          <div className="flex items-center gap-1.5 text-green-400 text-xs">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            Live
          </div>
        </div>
        <CompactTradeMonitor mode="both" maxHeight={380} />
      </div>

      {/* ROI Heatmap */}
      <RoiHeatmapSection period={chartPeriod} />

      {/* Revenue Forecast */}
      <RevenueForecastSection />

      {/* Data Export & Cron Management */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* CSV Export */}
        <CsvExportSection />
        {/* Cron Job Management */}
        <CronJobSection />
      </div>
    </div>
  );
}

function RoiHeatmapSection({ period }: { period: number }) {
  const adminToken = localStorage.getItem("admin_token") || "";
  const [heatmapData, setHeatmapData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/trpc/botProducts.getRoiHeatmap?input=${encodeURIComponent(JSON.stringify({ days: period }))}`, {
      headers: { "x-admin-token": adminToken },
    })
      .then(r => r.json())
      .then(d => {
        const raw = d?.result?.data;
        setHeatmapData(raw && typeof raw === 'object' && 'json' in raw ? raw.json : raw);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [period, adminToken]);

  if (loading) {
    return (
      <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-5">
        <h3 className="text-sm font-display font-semibold text-white mb-4 flex items-center gap-2">
          <PieChart className="w-4 h-4 text-[oklch(0.65_0.22_25)]" />
          수익률 히트맵
        </h3>
        <div className="flex items-center justify-center h-48 text-[oklch(0.45_0.02_260)] text-sm">
          <Loader2 className="w-5 h-5 animate-spin mr-2" />
          데이터 로딩 중...
        </div>
      </div>
    );
  }

  const products = heatmapData?.products || [];
  const data = heatmapData?.heatmapData || [];

  // 날짜 목록 생성
  const dates = Array.from(new Set(data.map((d: any) => d.date))).sort() as string[];

  // ROI 값 범위에 따른 색상 계산
  const getHeatColor = (roi: number) => {
    if (roi === 0) return "bg-[oklch(0.15_0.02_260)]";
    if (roi < 0.3) return "bg-blue-900/60";
    if (roi < 0.5) return "bg-blue-700/60";
    if (roi < 0.8) return "bg-green-800/60";
    if (roi < 1.0) return "bg-green-600/60";
    if (roi < 1.5) return "bg-yellow-700/60";
    if (roi < 2.0) return "bg-orange-600/60";
    return "bg-red-600/60";
  };

  const getHeatText = (roi: number) => {
    if (roi === 0) return "text-[oklch(0.35_0.02_260)]";
    if (roi < 0.5) return "text-blue-300";
    if (roi < 1.0) return "text-green-300";
    if (roi < 1.5) return "text-yellow-300";
    return "text-red-300";
  };

  return (
    <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-5">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h3 className="text-sm font-display font-semibold text-white flex items-center gap-2">
            <PieChart className="w-4 h-4 text-[oklch(0.65_0.22_25)]" />
            수익률 히트맵 (봇별/일별 ROI)
          </h3>
          <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">
            지난 {period}일간 봇별 실제 수익률 분포
          </p>
        </div>
        <div className="flex items-center gap-2 text-[10px]">
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-700/60" /> 0-0.5%</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-600/60" /> 0.5-1%</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-yellow-700/60" /> 1-1.5%</span>
          <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-600/60" /> 1.5%+</span>
        </div>
      </div>

      {products.length === 0 || dates.length === 0 ? (
        <div className="flex items-center justify-center h-32 text-[oklch(0.45_0.02_260)] text-sm">
          해당 기간에 수익 데이터가 없습니다.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr>
                <th className="text-left text-[oklch(0.5_0.02_260)] font-medium p-2 sticky left-0 bg-[oklch(0.12_0.022_260)] z-10 min-w-[120px]">봇 제품</th>
                {dates.slice(-14).map(date => (
                  <th key={date} className="text-center text-[oklch(0.5_0.02_260)] font-medium p-1 min-w-[48px]">
                    {date.slice(5)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {products.map((product: any) => (
                <tr key={product.id} className="border-t border-[oklch(0.18_0.025_260)]">
                  <td className="p-2 text-white font-medium sticky left-0 bg-[oklch(0.12_0.022_260)] z-10">
                    <div className="flex items-center gap-2">
                      <span className="truncate max-w-[100px]">{product.name}</span>
                      <span className="text-[oklch(0.5_0.02_260)] text-[10px]">({product.dailyRoi}%)</span>
                    </div>
                  </td>
                  {dates.slice(-14).map(date => {
                    const cell = data.find((d: any) => d.date === date && d.botProductId === product.id);
                    const roi = cell?.roiPercent || 0;
                    return (
                      <td key={date} className="p-1 text-center">
                        <div
                          className={`rounded px-1 py-1.5 ${getHeatColor(roi)} transition-all hover:ring-1 hover:ring-white/20`}
                          title={`${product.name} | ${date} | ROI: ${roi.toFixed(2)}% | 배분: $${cell?.totalDistributed?.toFixed(2) || '0'}`}
                        >
                          <span className={`font-mono text-[10px] ${getHeatText(roi)}`}>
                            {roi > 0 ? roi.toFixed(1) : "–"}
                          </span>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function RevenueForecastSection() {
  const [forecastDays, setForecastDays] = useState<7 | 30>(7);
  const { data: forecastData, isLoading } = trpc.forecast.getRevenueForecast.useQuery(
    { days: forecastDays },
    { refetchInterval: 300000 }
  );

  // 데모 모드(dailyRevenue) vs 실제 DB 모드(expectedRevenue) 필드명 통일
  const chartData = (forecastData?.forecast || []).map((item: any) => ({
    ...item,
    expectedRevenue: item.expectedRevenue ?? item.dailyRevenue ?? 0,
    cumulativeRevenue: item.cumulativeRevenue ?? 0,
  }));
  const summary = forecastData?.summary;

  return (
    <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <TrendingUp className="w-5 h-5 text-cyan-400" />
          <h3 className="text-sm font-display font-semibold text-white">수익 예측 시뮬레이션</h3>
        </div>
        <div className="flex gap-1">
          {([7, 30] as const).map(d => (
            <button key={d} onClick={() => setForecastDays(d)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                forecastDays === d
                  ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30"
                  : "text-gray-400 hover:text-white hover:bg-[oklch(0.18_0.03_260)]"
              }`}>{d}일</button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          <div className="bg-[oklch(0.15_0.025_260)] rounded-lg p-3 border border-[oklch(0.22_0.035_260)]">
            <div className="text-[10px] text-gray-400 uppercase">활성 주문</div>
            <div className="text-lg font-bold text-white">{summary.activeOrders}</div>
          </div>
          <div className="bg-[oklch(0.15_0.025_260)] rounded-lg p-3 border border-[oklch(0.22_0.035_260)]">
            <div className="text-[10px] text-gray-400 uppercase">총 투자액</div>
            <div className="text-lg font-bold text-white">${Number((summary as any).totalInvestment ?? (summary as any).totalInvested ?? 0).toLocaleString()}</div>
          </div>
          <div className="bg-[oklch(0.15_0.025_260)] rounded-lg p-3 border border-[oklch(0.22_0.035_260)]">
            <div className="text-[10px] text-gray-400 uppercase">예상 일 수익</div>
            <div className="text-lg font-bold text-green-400">${Number(summary.avgDaily).toLocaleString()}</div>
          </div>
          <div className="bg-[oklch(0.15_0.025_260)] rounded-lg p-3 border border-[oklch(0.22_0.035_260)]">
            <div className="text-[10px] text-gray-400 uppercase">{forecastDays}일 예상 총 수익</div>
            <div className="text-lg font-bold text-cyan-400">${Number((summary as any).totalProjected ?? (summary as any).totalExpected ?? 0).toLocaleString()}</div>
          </div>
        </div>
      )}

      {/* Forecast Chart */}
      {isLoading ? (
        <div className="h-[250px] flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
        </div>
      ) : chartData.length === 0 ? (
        <div className="h-[250px] flex items-center justify-center text-gray-400 text-sm">활성 주문이 없어 예측 데이터가 없습니다.</div>
      ) : (
        <ResponsiveContainer width="100%" height={250}>
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="forecastGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="oklch(0.7 0.15 200)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="oklch(0.7 0.15 200)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="cumulativeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="oklch(0.7 0.15 150)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="oklch(0.7 0.15 150)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.2 0.02 260)" />
            <XAxis dataKey="date" stroke="oklch(0.4 0.02 260)" tick={{ fontSize: 10 }} />
            <YAxis yAxisId="left" stroke="oklch(0.4 0.02 260)" tick={{ fontSize: 10 }} />
            <YAxis yAxisId="right" orientation="right" stroke="oklch(0.4 0.02 260)" tick={{ fontSize: 10 }} />
            <Tooltip {...tooltipStyle} formatter={(value: number) => [`$${value.toLocaleString()}`, '']} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
            <Area yAxisId="left" type="monotone" dataKey="expectedRevenue" name="일 예상 수익" stroke="oklch(0.7 0.15 200)" fill="url(#forecastGrad)" strokeWidth={2} />
            <Area yAxisId="right" type="monotone" dataKey="cumulativeRevenue" name="누적 예상 수익" stroke="oklch(0.7 0.15 150)" fill="url(#cumulativeGrad)" strokeWidth={2} strokeDasharray="5 5" />
          </AreaChart>
        </ResponsiveContainer>
      )}
      {/* Bot Revenue Pie Chart */}
      {forecastData?.botSummary && forecastData.botSummary.length > 0 && (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Investment Distribution Donut */}
          <div className="bg-[oklch(0.15_0.025_260)] rounded-lg p-4 border border-[oklch(0.22_0.035_260)]">
            <h4 className="text-xs font-semibold text-white mb-3 flex items-center gap-2">
              <PieChart className="w-3.5 h-3.5 text-purple-400" />
              봇별 투자 비중
            </h4>
            <ResponsiveContainer width="100%" height={200}>
              <RechartsPieChart>
                <Pie
                  data={forecastData.botSummary.map((b: any, i: number) => ({
                    name: b.name,
                    value: b.invested,
                    fill: BOT_COLORS[i % BOT_COLORS.length],
                  }))}
                  cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                  paddingAngle={3} dataKey="value"
                  label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {forecastData.botSummary.map((_: any, i: number) => (
                    <Cell key={i} fill={BOT_COLORS[i % BOT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip {...tooltipStyle} formatter={(value: number) => [`$${value.toLocaleString()}`, '']} />
              </RechartsPieChart>
            </ResponsiveContainer>
          </div>

          {/* Daily Revenue Distribution Donut */}
          <div className="bg-[oklch(0.15_0.025_260)] rounded-lg p-4 border border-[oklch(0.22_0.035_260)]">
            <h4 className="text-xs font-semibold text-white mb-3 flex items-center gap-2">
              <TrendingUp className="w-3.5 h-3.5 text-green-400" />
              봇별 일 예상 수익
            </h4>
            <ResponsiveContainer width="100%" height={200}>
              <RechartsPieChart>
                <Pie
                  data={forecastData.botSummary.map((b: any, i: number) => ({
                    name: b.name,
                    value: b.dailyRevenue,
                    fill: BOT_COLORS[i % BOT_COLORS.length],
                  }))}
                  cx="50%" cy="50%" innerRadius={50} outerRadius={80}
                  paddingAngle={3} dataKey="value"
                  label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {forecastData.botSummary.map((_: any, i: number) => (
                    <Cell key={i} fill={BOT_COLORS[i % BOT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip {...tooltipStyle} formatter={(value: number) => [`$${value.toLocaleString()}`, '']} />
              </RechartsPieChart>
            </ResponsiveContainer>
          </div>

          {/* Bot Summary Table */}
          <div className="md:col-span-2 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-[oklch(0.5_0.02_260)] text-xs border-b border-[oklch(0.18_0.025_260)]">
                  <th className="text-left p-2">봇</th>
                  <th className="text-right p-2">주문 수</th>
                  <th className="text-right p-2">투자액</th>
                  <th className="text-right p-2">일 예상 수익</th>
                  <th className="text-right p-2">투자 비중</th>
                </tr>
              </thead>
              <tbody>
                {forecastData.botSummary.map((bot: any, i: number) => {
                  const totalInvested = forecastData.botSummary.reduce((s: number, b: any) => s + b.invested, 0);
                  const pct = totalInvested > 0 ? ((bot.invested / totalInvested) * 100).toFixed(1) : "0";
                  return (
                    <tr key={i} className="border-b border-[oklch(0.15_0.02_260)] hover:bg-[oklch(0.14_0.02_260)]">
                      <td className="p-2">
                        <div className="flex items-center gap-2">
                          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: BOT_COLORS[i % BOT_COLORS.length] }} />
                          <span className="text-white text-xs">{bot.name}</span>
                        </div>
                      </td>
                      <td className="p-2 text-right text-white font-mono text-xs">{bot.orderCount}</td>
                      <td className="p-2 text-right text-white font-mono text-xs">${bot.invested.toLocaleString()}</td>
                      <td className="p-2 text-right text-green-400 font-mono text-xs">${bot.dailyRevenue.toLocaleString()}</td>
                      <td className="p-2 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 h-1.5 bg-[oklch(0.18_0.02_260)] rounded-full overflow-hidden">
                            <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: BOT_COLORS[i % BOT_COLORS.length] }} />
                          </div>
                          <span className="text-xs text-gray-400 font-mono">{pct}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function CsvExportSection() {
  const [downloading, setDownloading] = useState<string | null>(null);
  const adminToken = localStorage.getItem("admin_token") || "";

  const downloadCsv = async (type: "exportUsers" | "exportOrders" | "exportRewards", filename: string) => {
    setDownloading(type);
    try {
      const res = await fetch(`/api/trpc/admin.${type}`, {
        headers: { "x-admin-token": adminToken },
      });
      const json = await res.json();
      const rawData = json?.result?.data;
      const parsed = rawData && typeof rawData === 'object' && 'json' in rawData ? rawData.json : rawData;
      const csv = parsed?.csv;
      if (!csv) { toast.error("데이터가 없습니다."); return; }
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = filename; a.click();
      URL.revokeObjectURL(url);
      toast.success(`${filename} 다운로드 완료`);
    } catch (e) {
      toast.error("다운로드 실패");
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-5">
      <h3 className="text-sm font-display font-semibold text-white mb-4 flex items-center gap-2">
        <Download className="w-4 h-4" />데이터 내보내기 (CSV)
      </h3>
      <div className="space-y-2">
        {[
          { key: "exportUsers" as const, label: "사용자 목록", file: "bot_users.csv", color: "text-blue-400" },
          { key: "exportOrders" as const, label: "주문 목록", file: "exchange_orders.csv", color: "text-green-400" },
          { key: "exportRewards" as const, label: "수익 배분 내역", file: "reward_distributions.csv", color: "text-yellow-400" },
        ].map(item => (
          <button
            key={item.key}
            onClick={() => downloadCsv(item.key, item.file)}
            disabled={downloading === item.key}
            className="w-full flex items-center justify-between p-3 rounded-lg border border-gray-800/50 bg-[#0a0a14] hover:border-gray-700 transition-colors text-sm"
          >
            <span className={item.color}>{item.label}</span>
            {downloading === item.key ? (
              <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
            ) : (
              <Download className="w-4 h-4 text-gray-500" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

function CronJobSection() {
  const { isDemo, demoGuard } = useAdminDemo();
  const [running, setRunning] = useState(false);
  const [lastResult, setLastResult] = useState<any>(null);
  const adminToken = localStorage.getItem("admin_token") || "";

  useEffect(() => {
    fetch(`/api/trpc/admin.getCronStatus`, { headers: { "x-admin-token": adminToken } })
      .then(r => r.json())
      .then(d => {
        const raw = d?.result?.data;
        const data = raw && typeof raw === 'object' && 'json' in raw ? raw.json : raw;
        if (data) {
          setRunning(data.running);
          setLastResult(data.lastResult);
        }
      }).catch(() => {});
  }, []);

  const runManually = async () => {
    if (demoGuard()) return;
    setRunning(true);
    try {
      const res = await fetch(`/api/trpc/admin.runCronManually`, {
        method: "POST",
        headers: { "x-admin-token": adminToken, "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const json = await res.json();
      const rawResult = json?.result?.data;
      const result = rawResult && typeof rawResult === 'object' && 'json' in rawResult ? rawResult.json : rawResult;
      setLastResult(result);
      if (result?.success) {
        toast.success(`ROI 배분 완료: ${result.processedOrders}건 처리, $${result.totalDistributed} 배분`);
      } else {
        toast.error(result?.errors?.join(", ") || "실행 실패");
      }
    } catch (e) {
      toast.error("크론잡 실행 실패");
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-5">
      <h3 className="text-sm font-display font-semibold text-white mb-4 flex items-center gap-2">
        <Clock className="w-4 h-4" />일일 ROI 크론잡
      </h3>
      <div className="space-y-3">
        <div className="bg-[#0a0a14] rounded-lg p-3 border border-gray-800/50">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-xs">스케줄</span>
            <span className="text-white text-xs">매일 00:00 UTC</span>
          </div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-400 text-xs">상태</span>
            <span className={`text-xs ${running ? "text-yellow-400" : "text-green-400"}`}>
              {running ? "실행 중..." : "대기"}
            </span>
          </div>
          {lastResult && (
            <>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-xs">마지막 실행</span>
                <span className="text-white text-xs">
                  {lastResult.executedAt ? new Date(lastResult.executedAt).toLocaleString() : "-"}
                </span>
              </div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400 text-xs">처리 주문</span>
                <span className="text-white text-xs">{lastResult.processedOrders ?? 0}건</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-400 text-xs">배분 금액</span>
                <span className="text-green-400 text-xs">${lastResult.totalDistributed ?? "0"}</span>
              </div>
            </>
          )}
        </div>
        <button
          onClick={runManually}
          disabled={running || isDemo}
          className="w-full flex items-center justify-center gap-2 p-3 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 text-sm font-medium hover:bg-red-500/20 transition-colors disabled:opacity-50"
        >
          {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          {running ? "실행 중..." : "수동 실행"}
        </button>
      </div>
    </div>
  );
}
