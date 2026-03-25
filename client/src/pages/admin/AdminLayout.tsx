import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  LayoutDashboard, Users, TreePine, ShoppingCart, Bot,
  FileText, Settings, LogOut, Menu, X, Zap, ChevronRight,
  Activity, Shield, Database, BarChart3, RefreshCw,
  Wallet, GitBranch, ClipboardList, Sliders, ArrowLeftRight
} from "lucide-react";

interface NavItem {
  label: string;
  icon: React.ReactNode;
  href: string;
  badge?: string;
}

const navGroups = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", icon: <LayoutDashboard className="w-4 h-4" />, href: "/admin/dashboard" },
    ],
  },
  {
    title: "User Management",
    items: [
      { label: "User List", icon: <Users className="w-4 h-4" />, href: "/admin/users" },
      { label: "User Tree", icon: <TreePine className="w-4 h-4" />, href: "/admin/user-tree" },
    ],
  },
  {
    title: "Financial",
    items: [
      { label: "Exchange Orders", icon: <ArrowLeftRight className="w-4 h-4" />, href: "/admin/exchange-orders" },
      { label: "Arbitrage Orders", icon: <Activity className="w-4 h-4" />, href: "/admin/arbitrage-orders" },
      { label: "Redemption Review", icon: <RefreshCw className="w-4 h-4" />, href: "/admin/redemption-review" },
    ],
  },
  {
    title: "Products",
    items: [
      { label: "Bot Products", icon: <Bot className="w-4 h-4" />, href: "/admin/bot-products" },
    ],
  },
  {
    title: "Reports",
    items: [
      { label: "Daily Reports", icon: <BarChart3 className="w-4 h-4" />, href: "/admin/daily-reports" },
      { label: "Audit Logs", icon: <ClipboardList className="w-4 h-4" />, href: "/admin/audit-logs" },
    ],
  },
  {
    title: "System",
    items: [
      { label: "Contract Addresses", icon: <Wallet className="w-4 h-4" />, href: "/admin/contract-addresses" },
      { label: "Arbitrage Addresses", icon: <Database className="w-4 h-4" />, href: "/admin/arbitrage-addresses" },
      { label: "Exchange Config", icon: <Sliders className="w-4 h-4" />, href: "/admin/exchange-config" },
      { label: "Settings", icon: <Settings className="w-4 h-4" />, href: "/admin/settings" },
      { label: "Security & 2FA", icon: <Shield className="w-4 h-4" />, href: "/admin/security" },
    ],
  },
];

function Sidebar({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [location] = useLocation();
  const { logout } = useAuth();
  const logoutMutation = trpc.auth.logout.useMutation({
    onSuccess: () => {
      window.location.href = "/admin/login";
    },
  });

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 h-full w-64 z-50 flex flex-col
        bg-[oklch(0.1_0.018_260)] border-r border-[oklch(0.2_0.03_260)]
        transition-transform duration-300 ease-in-out
        ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
      `}>
        {/* Logo */}
        <div className="flex items-center justify-between p-5 border-b border-[oklch(0.2_0.03_260)]">
          <Link href="/admin/dashboard" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-red-600 to-red-800 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-sm font-display font-bold text-white">XPlayBot</div>
              <div className="text-xs text-[oklch(0.45_0.02_260)]">Management</div>
            </div>
          </Link>
          <button onClick={onClose} className="lg:hidden text-[oklch(0.5_0.02_260)] hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 px-3">
          {navGroups.map((group) => (
            <div key={group.title} className="mb-4">
              <div className="text-xs font-semibold text-[oklch(0.4_0.02_260)] uppercase tracking-wider px-3 mb-2">
                {group.title}
              </div>
              {group.items.map((item) => {
                const isActive = location === item.href || location.startsWith(item.href + "/");
                return (
                  <Link key={item.href} href={item.href}>
                    <div
                      onClick={onClose}
                      className={`
                        flex items-center gap-3 px-3 py-2.5 rounded-lg mb-0.5 transition-all duration-150 cursor-pointer
                        ${isActive
                          ? "bg-[oklch(0.55_0.22_25/0.15)] text-white border border-[oklch(0.55_0.22_25/0.3)]"
                          : "text-[oklch(0.65_0.02_260)] hover:bg-[oklch(0.16_0.028_260)] hover:text-white"
                        }
                      `}
                    >
                      <span className={isActive ? "text-[oklch(0.65_0.22_25)]" : ""}>{item.icon}</span>
                      <span className="text-sm font-medium">{item.label}</span>
                      {isActive && <ChevronRight className="w-3 h-3 ml-auto text-[oklch(0.55_0.22_25)]" />}
                    </div>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-[oklch(0.2_0.03_260)]">
          <button
            onClick={() => logoutMutation.mutate()}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-[oklch(0.55_0.02_260)] hover:bg-red-500/10 hover:text-red-400 transition-colors text-sm"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [location] = useLocation();
  const { user, loading } = useAuth();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!loading && !user) {
      window.location.href = "/admin/login";
    }
  }, [user, loading]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[oklch(0.08_0.015_260)] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-[oklch(0.55_0.22_25)] border-t-transparent rounded-full animate-spin" />
          <p className="text-[oklch(0.55_0.02_260)] text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  // Get current page title
  const currentNav = navGroups.flatMap(g => g.items).find(item => location === item.href);

  return (
    <div className="min-h-screen bg-[oklch(0.08_0.015_260)] flex">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Main Content */}
      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-[oklch(0.08_0.015_260/0.95)] backdrop-blur-xl border-b border-[oklch(0.2_0.03_260)] px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-[oklch(0.6_0.02_260)] hover:text-white p-1"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-[oklch(0.55_0.02_260)]">
              <span className="text-white font-medium">{currentNav?.label || "Dashboard"}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs text-[oklch(0.55_0.02_260)] hidden sm:block">System Online</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-red-600 to-red-800 flex items-center justify-center text-xs font-bold text-white">
              {user.name?.charAt(0).toUpperCase() || "A"}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
