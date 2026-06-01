import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import {
  LayoutDashboard, Users, TreePine, ShoppingCart, Bot,
  FileText, Settings, LogOut, Menu, X, Zap, ChevronRight,
  Activity, Shield, Database, BarChart3, RefreshCw,
  Wallet, GitBranch, ClipboardList, Sliders, ArrowLeftRight, Cpu, DollarSign, PowerOff
} from "lucide-react";
import { useI18n, LanguageSwitcher } from "@/i18n";

// Admin session helpers using cookies (more reliable across environments)
function setCookie(name: string, value: string, days: number) {
  const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

function getCookie(name: string): string | null {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))
  return match ? decodeURIComponent(match[1]) : null;
}

function deleteCookie(name: string) {
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;`;
}

export function getAdminSession() {
  try {
    // Try cookie first, fallback to localStorage
    const cookieRaw = getCookie("xplaybot_admin");
    const raw = cookieRaw || localStorage.getItem("xplaybot_admin_session");
    if (!raw) return null;
    const session = JSON.parse(raw);
    // Check expiry
    if (session.expiresAt && new Date(session.expiresAt) < new Date()) {
      deleteCookie("xplaybot_admin");
      localStorage.removeItem("xplaybot_admin_session");
      return null;
    }
    return session as { token: string; username: string; role: string; expiresAt: string; isDemo?: boolean };
  } catch {
    return null;
  }
}

export function setAdminSession(data: { sessionToken: string; username: string; role: string; isDemo?: boolean }) {
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const sessionData = JSON.stringify({
    token: data.sessionToken,
    username: data.username,
    role: data.role,
    expiresAt,
    isDemo: data.isDemo || false,
  });
  // Save to both cookie and localStorage for maximum compatibility
  setCookie("xplaybot_admin", sessionData, 1);
  try { localStorage.setItem("xplaybot_admin_session", sessionData); } catch {}
}

export function clearAdminSession() {
  deleteCookie("xplaybot_admin");
  try { localStorage.removeItem("xplaybot_admin_session"); } catch {}
}

export function isAdminDemo(): boolean {
  const session = getAdminSession();
  return session?.isDemo === true;
}

// Hash-based navigation helper - sets window.location.hash for SPA routing
function hashNavigate(href: string) {
  window.location.hash = href;
}

function Sidebar({ isOpen, onClose, username }: { isOpen: boolean; onClose: () => void; username: string }) {
  const [location] = useLocation();
  const { t } = useI18n();

  const navGroups = [
    {
      title: t.nav.overview,
      items: [
        { label: t.nav.dashboard, icon: <LayoutDashboard className="w-4 h-4" />, href: "/admin/dashboard" },
      ],
    },
    {
      title: t.nav.userManagement,
      items: [
        { label: t.nav.userList, icon: <Users className="w-4 h-4" />, href: "/admin/users" },
        { label: t.nav.userTree, icon: <TreePine className="w-4 h-4" />, href: "/admin/user-tree" },
      ],
    },
    {
      title: t.nav.financial,
      items: [
        { label: t.nav.exchangeOrders, icon: <ArrowLeftRight className="w-4 h-4" />, href: "/admin/exchange-orders" },
        { label: t.nav.arbitrageOrders, icon: <Activity className="w-4 h-4" />, href: "/admin/arbitrage-orders" },
        { label: t.nav.redemptionReview, icon: <RefreshCw className="w-4 h-4" />, href: "/admin/redemption-review" },
        { label: t.nav.paymentApproval, icon: <ShoppingCart className="w-4 h-4" />, href: "/admin/payment-approval" },
        { label: "환급 심사", icon: <Wallet className="w-4 h-4" />, href: "/admin/refund-review" },
        { label: "추천인 변경 요청", icon: <Users className="w-4 h-4" />, href: "/admin/referral-requests" },
        { label: "KYC 심사", icon: <Shield className="w-4 h-4" />, href: "/admin/kyc-review" },
      ],
    },
    {
      title: t.nav.products,
      items: [
        { label: t.nav.botProducts, icon: <Bot className="w-4 h-4" />, href: "/admin/bot-products" },
      ],
    },
    {
      title: "채굴기 & OTC",
      items: [
        { label: "채굴기 구매 현황", icon: <Cpu className="w-4 h-4" />, href: "/admin/mining-machines" },
        { label: "채굴기 관리", icon: <PowerOff className="w-4 h-4" />, href: "/admin/mining-manage" },
        { label: "OTC 주문 관리", icon: <ArrowLeftRight className="w-4 h-4" />, href: "/admin/otc-orders" },
        { label: "수익 내역 관리", icon: <DollarSign className="w-4 h-4" />, href: "/admin/earnings" },
      ],
    },
    {
      title: t.nav.reports,
      items: [
        { label: t.nav.dailyReports, icon: <BarChart3 className="w-4 h-4" />, href: "/admin/daily-reports" },
        { label: t.nav.auditLogs, icon: <ClipboardList className="w-4 h-4" />, href: "/admin/audit-logs" },
      ],
    },
    {
      title: t.nav.system,
      items: [
        { label: t.nav.contractAddresses, icon: <Wallet className="w-4 h-4" />, href: "/admin/contract-addresses" },
        { label: t.nav.arbitrageAddresses, icon: <Database className="w-4 h-4" />, href: "/admin/arbitrage-addresses" },
        { label: t.nav.exchangeConfig, icon: <Sliders className="w-4 h-4" />, href: "/admin/exchange-config" },
        { label: t.nav.settings, icon: <Settings className="w-4 h-4" />, href: "/admin/settings" },
        { label: t.nav.security, icon: <Shield className="w-4 h-4" />, href: "/admin/security" },
      ],
    },
  ];

  const handleLogout = () => {
    clearAdminSession();
    toast.success("Logged out successfully");
    window.location.href = "/#/admin/login";
  };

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
          <button onClick={() => hashNavigate("/admin/dashboard")} className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-red-600 to-red-800 flex items-center justify-center">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-sm font-display font-bold text-white">XPlayBot</div>
              <div className="text-xs text-[oklch(0.45_0.02_260)]">Management</div>
            </div>
          </button>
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
                  <button
                    key={item.href}
                    onClick={() => { hashNavigate(item.href); onClose(); }}
                    className={`
                      w-full flex items-center gap-3 px-3 py-2.5 rounded-lg mb-0.5 transition-all duration-150 cursor-pointer text-left
                      ${isActive
                        ? "bg-[oklch(0.55_0.22_25/0.15)] text-white border border-[oklch(0.55_0.22_25/0.3)]"
                        : "text-[oklch(0.65_0.02_260)] hover:bg-[oklch(0.16_0.028_260)] hover:text-white"
                      }
                    `}
                  >
                    <span className={isActive ? "text-[oklch(0.65_0.22_25)]" : ""}>{item.icon}</span>
                    <span className="text-sm font-medium">{item.label}</span>
                    {isActive && <ChevronRight className="w-3 h-3 ml-auto text-[oklch(0.55_0.22_25)]" />}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-[oklch(0.2_0.03_260)]">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-[oklch(0.55_0.02_260)] hover:bg-red-500/10 hover:text-red-400 transition-colors text-sm"
          >
            <LogOut className="w-4 h-4" />
            {t.nav.logout}
          </button>
        </div>
      </aside>
    </>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [location] = useLocation();
  const [session, setSession] = useState<ReturnType<typeof getAdminSession>>(null);
  const [checked, setChecked] = useState(false);
  const { t } = useI18n();

  useEffect(() => {
    const s = getAdminSession();
    setSession(s);
    setChecked(true);
    if (!s) {
      window.location.href = "/#/admin/login";
    }
  }, []);

  if (!checked) {
    return (
      <div className="min-h-screen bg-[oklch(0.08_0.015_260)] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-[oklch(0.55_0.22_25)] border-t-transparent rounded-full animate-spin" />
          <p className="text-[oklch(0.55_0.02_260)] text-sm">{t.common.loading}</p>
        </div>
      </div>
    );
  }

  if (!session) return null;

  // Build nav groups for current page title lookup
  const allNavItems = [
    { label: t.nav.dashboard, href: "/admin/dashboard" },
    { label: t.nav.userList, href: "/admin/users" },
    { label: t.nav.userTree, href: "/admin/user-tree" },
    { label: t.nav.exchangeOrders, href: "/admin/exchange-orders" },
    { label: t.nav.arbitrageOrders, href: "/admin/arbitrage-orders" },
    { label: t.nav.redemptionReview, href: "/admin/redemption-review" },
    { label: t.nav.paymentApproval, href: "/admin/payment-approval" },
    { label: "환급 심사", href: "/admin/refund-review" },
    { label: t.nav.botProducts, href: "/admin/bot-products" },
    { label: t.nav.dailyReports, href: "/admin/daily-reports" },
    { label: t.nav.auditLogs, href: "/admin/audit-logs" },
    { label: t.nav.contractAddresses, href: "/admin/contract-addresses" },
    { label: t.nav.arbitrageAddresses, href: "/admin/arbitrage-addresses" },
    { label: t.nav.exchangeConfig, href: "/admin/exchange-config" },
    { label: t.nav.settings, href: "/admin/settings" },
    { label: t.nav.security, href: "/admin/security" },
  ];
  const currentNav = allNavItems.find(item => location === item.href);

  return (
    <div className="min-h-screen bg-[oklch(0.08_0.015_260)] flex">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} username={session.username} />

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
              <span className="text-white font-medium">{currentNav?.label || t.nav.dashboard}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Language Switcher */}
            <LanguageSwitcher />

            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-xs text-[oklch(0.55_0.02_260)] hidden sm:block">{t.dashboard.systemOnline}</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-red-600 to-red-800 flex items-center justify-center text-xs font-bold text-white">
                {session.username?.charAt(0).toUpperCase() || "A"}
              </div>
              <span className="text-xs text-[oklch(0.6_0.02_260)] hidden sm:block">{session.username}</span>
            </div>
          </div>
        </header>

        {/* Demo Mode Banner */}
        {session.isDemo && (
          <div className="bg-amber-500/10 border-b border-amber-500/30 px-4 py-2 flex items-center justify-center gap-2">
            <Shield className="w-4 h-4 text-amber-400" />
            <span className="text-xs text-amber-300 font-medium">DEMO MODE — Read Only (데모 모드 — 읽기 전용)</span>
          </div>
        )}

        {/* Page Content */}
        <main className="flex-1 p-4 sm:p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
