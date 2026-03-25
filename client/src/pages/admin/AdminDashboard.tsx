import { useState, useCallback } from "react";
import { trpc } from "@/lib/trpc";
import { Users, ShoppingCart, TrendingUp, DollarSign, Activity, Clock, BarChart3, ArrowUpRight, Wifi, WifiOff, Bell } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { useRealtime, LiveOrder, LiveUser } from "@/hooks/useRealtime";
import { toast } from "sonner";
import { useI18n } from "@/i18n";

const mockChartData = [
  { date: "03/19", users: 12, orders: 8, amount: 4500 },
  { date: "03/20", users: 18, orders: 14, amount: 7200 },
  { date: "03/21", users: 9, orders: 6, amount: 3100 },
  { date: "03/22", users: 25, orders: 20, amount: 11000 },
  { date: "03/23", users: 31, orders: 24, amount: 14500 },
  { date: "03/24", users: 22, orders: 17, amount: 9800 },
  { date: "03/25", users: 28, orders: 21, amount: 12300 },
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

export default function AdminDashboard() {
  const { t } = useI18n();
  const { data: stats, isLoading } = trpc.admin.getDashboardStats.useQuery(undefined, {
    refetchInterval: 30000,
  });

  const [liveFeed, setLiveFeed] = useState<Array<{ type: "order" | "user" | "redemption"; message: string; time: string }>>([]);

  const addFeedItem = useCallback((type: "order" | "user" | "redemption", message: string) => {
    const time = new Date().toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    setLiveFeed(prev => [{ type, message, time }, ...prev].slice(0, 20));
  }, []);

  const { connected, liveStats } = useRealtime({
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

  // Merge live stats with fetched stats
  const displayStats = liveStats || stats;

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

      {/* Charts + Live Feed */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* User Growth Chart */}
        <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-display font-semibold text-white">{t.dashboard.userGrowth}</h3>
              <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">{t.dashboard.last7days}</p>
            </div>
            <BarChart3 className="w-4 h-4 text-[oklch(0.5_0.02_260)]" />
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={mockChartData}>
              <defs>
                <linearGradient id="userGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="oklch(0.55 0.22 25)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="oklch(0.55 0.22 25)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.22 0.035 260)" />
              <XAxis dataKey="date" tick={{ fill: "oklch(0.5 0.02 260)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "oklch(0.5 0.02 260)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "oklch(0.14 0.025 260)", border: "1px solid oklch(0.25 0.04 260)", borderRadius: "8px", color: "white", fontSize: "12px" }} />
              <Area type="monotone" dataKey="users" stroke="oklch(0.55 0.22 25)" fill="url(#userGradient)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Volume Chart */}
        <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-display font-semibold text-white">{t.dashboard.tradingVolume}</h3>
              <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">{t.dashboard.last7daysUSDT}</p>
            </div>
            <Activity className="w-4 h-4 text-[oklch(0.5_0.02_260)]" />
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={mockChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.22 0.035 260)" />
              <XAxis dataKey="date" tick={{ fill: "oklch(0.5 0.02 260)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "oklch(0.5 0.02 260)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: "oklch(0.14 0.025 260)", border: "1px solid oklch(0.25 0.04 260)", borderRadius: "8px", color: "white", fontSize: "12px" }} />
              <Bar dataKey="amount" fill="oklch(0.55 0.22 25)" radius={[4, 4, 0, 0]} opacity={0.8} />
            </BarChart>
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
          <div className="space-y-0 max-h-[180px] overflow-y-auto">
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
    </div>
  );
}
