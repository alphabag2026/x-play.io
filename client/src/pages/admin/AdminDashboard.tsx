import { trpc } from "@/lib/trpc";
import { Users, ShoppingCart, TrendingUp, DollarSign, Activity, Clock, BarChart3, ArrowUpRight } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";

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
  title, value, subtitle, icon, trend, color
}: {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: string;
  color: string;
}) {
  return (
    <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] hover:border-[oklch(0.35_0.1_25/0.5)] rounded-xl p-5 transition-all duration-200">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
          {icon}
        </div>
        {trend && (
          <div className="flex items-center gap-1 text-xs text-green-400">
            <ArrowUpRight className="w-3 h-3" />
            {trend}
          </div>
        )}
      </div>
      <div className="text-2xl font-display font-bold text-white mb-1">{value}</div>
      <div className="text-sm text-[oklch(0.55_0.02_260)]">{title}</div>
      {subtitle && <div className="text-xs text-[oklch(0.45_0.02_260)] mt-1">{subtitle}</div>}
    </div>
  );
}

export default function AdminDashboard() {
  const { data: stats, isLoading } = trpc.admin.getDashboardStats.useQuery();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-display font-bold text-white">Dashboard</h1>
        <p className="text-[oklch(0.55_0.02_260)] text-sm mt-1">
          Platform overview and real-time statistics
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title="Total Users"
          value={isLoading ? "—" : (stats?.totalUsers ?? 0).toLocaleString()}
          icon={<Users className="w-5 h-5 text-blue-400" />}
          color="bg-blue-500/10 border border-blue-500/20"
          trend="+12%"
        />
        <StatCard
          title="Total Orders"
          value={isLoading ? "—" : (stats?.totalOrders ?? 0).toLocaleString()}
          icon={<ShoppingCart className="w-5 h-5 text-purple-400" />}
          color="bg-purple-500/10 border border-purple-500/20"
          trend="+8%"
        />
        <StatCard
          title="Active Orders"
          value={isLoading ? "—" : (stats?.activeOrders ?? 0).toLocaleString()}
          icon={<Activity className="w-5 h-5 text-green-400" />}
          color="bg-green-500/10 border border-green-500/20"
        />
        <StatCard
          title="Total Volume"
          value={isLoading ? "—" : `$${parseFloat(stats?.totalAmount ?? "0").toLocaleString()}`}
          icon={<DollarSign className="w-5 h-5 text-yellow-400" />}
          color="bg-yellow-500/10 border border-yellow-500/20"
          trend="+23%"
        />
        <StatCard
          title="Distributed"
          value={isLoading ? "—" : `$${parseFloat(stats?.totalRewards ?? "0").toLocaleString()}`}
          icon={<TrendingUp className="w-5 h-5 text-[oklch(0.65_0.22_25)]" />}
          color="bg-[oklch(0.55_0.22_25/0.1)] border border-[oklch(0.55_0.22_25/0.2)]"
        />
        <StatCard
          title="Pending Rewards"
          value={isLoading ? "—" : `$${parseFloat(stats?.pendingRewards ?? "0").toLocaleString()}`}
          icon={<Clock className="w-5 h-5 text-orange-400" />}
          color="bg-orange-500/10 border border-orange-500/20"
        />
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* User Growth Chart */}
        <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-display font-semibold text-white">User Growth</h3>
              <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">Last 7 days</p>
            </div>
            <BarChart3 className="w-4 h-4 text-[oklch(0.5_0.02_260)]" />
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={mockChartData}>
              <defs>
                <linearGradient id="userGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="oklch(0.55 0.22 25)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="oklch(0.55 0.22 25)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.22 0.035 260)" />
              <XAxis dataKey="date" tick={{ fill: "oklch(0.5 0.02 260)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "oklch(0.5 0.02 260)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  background: "oklch(0.14 0.025 260)",
                  border: "1px solid oklch(0.25 0.04 260)",
                  borderRadius: "8px",
                  color: "white",
                  fontSize: "12px",
                }}
              />
              <Area type="monotone" dataKey="users" stroke="oklch(0.55 0.22 25)" fill="url(#userGradient)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Volume Chart */}
        <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-sm font-display font-semibold text-white">Trading Volume</h3>
              <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">Last 7 days (USDT)</p>
            </div>
            <Activity className="w-4 h-4 text-[oklch(0.5_0.02_260)]" />
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={mockChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.22 0.035 260)" />
              <XAxis dataKey="date" tick={{ fill: "oklch(0.5 0.02 260)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "oklch(0.5 0.02 260)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  background: "oklch(0.14 0.025 260)",
                  border: "1px solid oklch(0.25 0.04 260)",
                  borderRadius: "8px",
                  color: "white",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="amount" fill="oklch(0.55 0.22 25)" radius={[4, 4, 0, 0]} opacity={0.8} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-5">
        <h3 className="text-sm font-display font-semibold text-white mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Pause All Rewards", href: "/admin/users", color: "text-orange-400 bg-orange-500/10 border-orange-500/20" },
            { label: "Review Redemptions", href: "/admin/redemption-review", color: "text-blue-400 bg-blue-500/10 border-blue-500/20" },
            { label: "Add Contract", href: "/admin/contract-addresses", color: "text-green-400 bg-green-500/10 border-green-500/20" },
            { label: "System Settings", href: "/admin/settings", color: "text-purple-400 bg-purple-500/10 border-purple-500/20" },
          ].map((action) => (
            <a
              key={action.label}
              href={action.href}
              className={`flex items-center justify-center text-center p-3 rounded-lg border text-xs font-medium transition-all hover:opacity-80 ${action.color}`}
            >
              {action.label}
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
