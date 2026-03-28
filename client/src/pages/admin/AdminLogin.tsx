import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Zap, Lock, Eye, EyeOff, Shield, Play } from "lucide-react";
import { setAdminSession } from "./AdminLayout";
import { useI18n, LanguageSwitcher } from "@/i18n";

export default function AdminLogin() {
  const { t } = useI18n();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);

  const loginMutation = trpc.admin.login.useMutation({
    onSuccess: (data: any) => {
      if (data.success && data.sessionToken) {
        setAdminSession({
          sessionToken: data.sessionToken,
          username: data.username || username,
          role: data.role || "admin",
        });
        toast.success(t.login.loginButton + " \u2713");
        if (!data.totpEnabled) {
          setTimeout(() => {
            toast.warning("2FA is not enabled. Please set up Google Authenticator for enhanced security.", { duration: 8000 });
          }, 500);
        }
        setTimeout(() => {
          window.location.href = "/#/admin/dashboard";
        }, 300);
      } else {
        toast.error(data.message || t.common.error);
      }
      setIsLoading(false);
    },
    onError: (err) => {
      toast.error(err.message || t.common.error);
      setIsLoading(false);
    },
  });

  const demoLoginMutation = trpc.admin.demoLogin.useMutation({
    onSuccess: (data: any) => {
      if (data.success && data.sessionToken) {
        setAdminSession({
          sessionToken: data.sessionToken,
          username: data.username,
          role: data.role,
          isDemo: true,
        });
        toast.success("Demo mode activated \u2713");
        setTimeout(() => {
          window.location.href = "/#/admin/dashboard";
        }, 300);
      } else {
        toast.error(data.message || "Demo login failed");
      }
      setIsDemoLoading(false);
    },
    onError: (err) => {
      toast.error(err.message || "Demo login failed");
      setIsDemoLoading(false);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password || !totpCode) {
      toast.error(t.common.error);
      return;
    }
    setIsLoading(true);
    loginMutation.mutate({ username, password, totpCode });
  };

  const handleDemoLogin = () => {
    setIsDemoLoading(true);
    demoLoginMutation.mutate();
  };

  return (
    <div className="min-h-screen bg-[oklch(0.08_0.015_260)] flex items-center justify-center p-4">
      {/* Background grid */}
      <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none" />
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full bg-[oklch(0.55_0.22_25/0.06)] blur-[80px] pointer-events-none" />

      {/* Language switcher top-right */}
      <div className="absolute top-4 right-4 z-10">
        <LanguageSwitcher />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-red-600 to-red-800 mb-4 glow-red">
            <Zap className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-display font-bold text-white">{t.login.title}</h1>
          <p className="text-[oklch(0.55_0.02_260)] text-sm mt-1">{t.login.subtitle}</p>
        </div>

        {/* Demo Login Card */}
        <div className="bg-gradient-to-r from-[oklch(0.2_0.08_150/0.3)] to-[oklch(0.2_0.08_200/0.3)] border border-[oklch(0.4_0.15_150/0.4)] rounded-2xl p-5 mb-4 backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-white font-semibold text-sm flex items-center gap-2">
                <Play className="w-4 h-4 text-green-400" />
                Demo Mode
              </h3>
              <p className="text-[oklch(0.6_0.02_260)] text-xs mt-1">
                비밀번호/2FA 없이 바로 관리자 페이지를 체험해보세요
              </p>
            </div>
            <Button
              onClick={handleDemoLogin}
              disabled={isDemoLoading}
              className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white border-0 font-semibold px-6 shadow-lg shadow-green-900/30"
            >
              {isDemoLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  접속 중...
                </div>
              ) : (
                "데모 접속"
              )}
            </Button>
          </div>
        </div>

        {/* Divider */}
        <div className="flex items-center gap-3 mb-4">
          <div className="flex-1 h-px bg-[oklch(0.22_0.035_260)]" />
          <span className="text-xs text-[oklch(0.45_0.02_260)]">또는 관리자 계정으로 로그인</span>
          <div className="flex-1 h-px bg-[oklch(0.22_0.035_260)]" />
        </div>

        {/* Login Card */}
        <div className="bg-[oklch(0.12_0.022_260/0.9)] border border-[oklch(0.22_0.035_260)] rounded-2xl p-8 backdrop-blur-xl">
          <div className="flex items-center gap-2 mb-6">
            <Lock className="w-5 h-5 text-[oklch(0.55_0.22_25)]" />
            <h2 className="text-lg font-display font-semibold text-white">Admin Login</h2>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-[oklch(0.75_0.02_260)] text-sm">
                {t.login.username}
              </Label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={t.login.username}
                className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white placeholder:text-[oklch(0.4_0.02_260)] focus:border-[oklch(0.55_0.22_25)] focus:ring-[oklch(0.55_0.22_25/0.2)]"
                autoComplete="username"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-[oklch(0.75_0.02_260)] text-sm">
                {t.login.password}
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.login.password}
                  className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white placeholder:text-[oklch(0.4_0.02_260)] focus:border-[oklch(0.55_0.22_25)] pr-10"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[oklch(0.5_0.02_260)] hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="totp" className="text-[oklch(0.75_0.02_260)] text-sm flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[oklch(0.55_0.22_25)]" />
                {t.login.totpCode}
              </Label>
              <Input
                id="totp"
                type="text"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder={t.login.totpPlaceholder}
                className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white placeholder:text-[oklch(0.4_0.02_260)] focus:border-[oklch(0.55_0.22_25)] font-mono text-center text-lg tracking-widest"
                maxLength={6}
                autoComplete="one-time-code"
              />
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white border-0 font-semibold py-5 glow-red mt-2"
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t.login.loggingIn}
                </div>
              ) : (
                t.login.loginButton
              )}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-[oklch(0.4_0.02_260)] mt-6">
          {t.login.footer}
        </p>
      </div>
    </div>
  );
}
