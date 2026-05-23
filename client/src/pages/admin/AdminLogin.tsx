import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Zap, Lock, Eye, EyeOff, Shield, Play, AlertCircle, CheckCircle2, XCircle } from "lucide-react";
import { setAdminSession } from "./AdminLayout";
import { useI18n, LanguageSwitcher } from "@/i18n";

type LoginStep = "idle" | "loading" | "success" | "error";

const ERROR_MESSAGES: Record<string, string> = {
  "Invalid credentials": "아이디 또는 비밀번호가 올바르지 않습니다.",
  "Invalid TOTP code": "Google 인증 코드가 올바르지 않습니다. 앱에서 최신 코드를 확인해 주세요.",
  "TOTP code expired": "인증 코드가 만료되었습니다. 새 코드를 입력해 주세요.",
  "Account locked": "계정이 잠겼습니다. 잠시 후 다시 시도해 주세요.",
  "Too many attempts": "로그인 시도 횟수를 초과했습니다. 잠시 후 다시 시도해 주세요.",
  "User not found": "존재하지 않는 계정입니다.",
  "Unauthorized": "접근 권한이 없습니다.",
};

function getErrorMessage(raw: string): string {
  for (const [key, msg] of Object.entries(ERROR_MESSAGES)) {
    if (raw.toLowerCase().includes(key.toLowerCase())) return msg;
  }
  return raw || "로그인에 실패했습니다. 입력 정보를 확인해 주세요.";
}

export default function AdminLogin() {
  const { t } = useI18n();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginStep, setLoginStep] = useState<LoginStep>("idle");
  const [isDemoLoading, setIsDemoLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ username?: boolean; password?: boolean; totp?: boolean }>({});

  const loginMutation = trpc.admin.login.useMutation({
    onSuccess: (data: any) => {
      if (data.success && data.sessionToken) {
        setLoginStep("success");
        setErrorMessage(null);
        setAdminSession({
          sessionToken: data.sessionToken,
          username: data.username || username,
          role: data.role || "admin",
        });
        toast.success("로그인 성공! 대시보드로 이동합니다.");
        if (!data.totpEnabled) {
          setTimeout(() => {
            toast.warning("2FA가 설정되지 않았습니다. Google Authenticator를 설정해 보안을 강화하세요.", { duration: 8000 });
          }, 500);
        }
        setTimeout(() => {
          window.location.href = "/#/admin/dashboard";
        }, 800);
      } else {
        const msg = getErrorMessage(data.message || "");
        setErrorMessage(msg);
        setLoginStep("error");
        toast.error(msg);
      }
    },
    onError: (err) => {
      const msg = getErrorMessage(err.message || "");
      setErrorMessage(msg);
      setLoginStep("error");
      toast.error(msg);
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
        toast.success("데모 모드 활성화 ✓");
        setTimeout(() => {
          window.location.href = "/#/admin/dashboard";
        }, 300);
      } else {
        toast.error(data.message || "데모 로그인에 실패했습니다.");
      }
      setIsDemoLoading(false);
    },
    onError: (err) => {
      toast.error(err.message || "데모 로그인에 실패했습니다.");
      setIsDemoLoading(false);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errors: typeof fieldErrors = {};
    if (!username) errors.username = true;
    if (!password) errors.password = true;
    if (!totpCode || totpCode.length < 6) errors.totp = true;

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const msg = !username
        ? "사용자 이름을 입력해 주세요."
        : !password
        ? "비밀번호를 입력해 주세요."
        : "Google 인증 코드 6자리를 입력해 주세요.";
      setErrorMessage(msg);
      setLoginStep("error");
      return;
    }

    setFieldErrors({});
    setErrorMessage(null);
    setLoginStep("loading");
    loginMutation.mutate({ username, password, totpCode });
  };

  const handleDemoLogin = () => {
    setIsDemoLoading(true);
    demoLoginMutation.mutate();
  };

  const isLoading = loginStep === "loading";

  return (
    <div className="min-h-screen bg-[oklch(0.08_0.015_260)] flex items-center justify-center p-4">
      {/* Background grid */}
      <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none" />
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full bg-[oklch(0.55_0.22_25/0.06)] blur-[80px] pointer-events-none" />

      {/* Full-screen loading overlay */}
      {loginStep === "loading" && (
        <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[oklch(0.08_0.015_260/0.85)] backdrop-blur-sm">
          <div className="flex flex-col items-center gap-4">
            <div className="relative w-16 h-16">
              <div className="absolute inset-0 rounded-full border-4 border-[oklch(0.25_0.04_260)] " />
              <div className="absolute inset-0 rounded-full border-4 border-t-[oklch(0.55_0.22_25)] animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Zap className="w-6 h-6 text-[oklch(0.55_0.22_25)]" />
              </div>
            </div>
            <p className="text-white font-semibold text-lg">인증 중...</p>
            <p className="text-[oklch(0.55_0.02_260)] text-sm">잠시만 기다려 주세요</p>
          </div>
        </div>
      )}

      {/* Language switcher top-right */}
      <div className="absolute top-4 right-4 z-10">
        <LanguageSwitcher />
      </div>

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className={`inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br mb-4 transition-all duration-300 ${
            loginStep === "success"
              ? "from-green-600 to-emerald-700 glow-green"
              : loginStep === "error"
              ? "from-red-700 to-red-900"
              : "from-red-600 to-red-800 glow-red"
          }`}>
            {loginStep === "success" ? (
              <CheckCircle2 className="w-8 h-8 text-white" />
            ) : loginStep === "error" ? (
              <XCircle className="w-8 h-8 text-white" />
            ) : (
              <Zap className="w-8 h-8 text-white" />
            )}
          </div>
          <h1 className="text-2xl font-display font-bold text-white">XPlay</h1>
          <p className="text-[oklch(0.55_0.02_260)] text-sm mt-1">관리 시스템</p>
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
        <div className={`bg-[oklch(0.12_0.022_260/0.9)] border rounded-2xl p-8 backdrop-blur-xl transition-all duration-300 ${
          loginStep === "error"
            ? "border-[oklch(0.55_0.22_25/0.6)]"
            : loginStep === "success"
            ? "border-[oklch(0.55_0.2_150/0.6)]"
            : "border-[oklch(0.22_0.035_260)]"
        }`}>
          <div className="flex items-center gap-2 mb-6">
            <Lock className="w-5 h-5 text-[oklch(0.55_0.22_25)]" />
            <h2 className="text-lg font-display font-semibold text-white">관리자 로그인</h2>
          </div>

          {/* Error Banner */}
          {errorMessage && loginStep === "error" && (
            <div className="flex items-start gap-3 bg-[oklch(0.18_0.08_25/0.4)] border border-[oklch(0.45_0.2_25/0.5)] rounded-xl px-4 py-3 mb-5 animate-in fade-in slide-in-from-top-2 duration-300">
              <AlertCircle className="w-4 h-4 text-[oklch(0.7_0.22_25)] mt-0.5 shrink-0" />
              <p className="text-sm text-[oklch(0.85_0.1_25)] leading-relaxed">{errorMessage}</p>
            </div>
          )}

          {/* Success Banner */}
          {loginStep === "success" && (
            <div className="flex items-center gap-3 bg-[oklch(0.18_0.08_150/0.4)] border border-[oklch(0.45_0.2_150/0.5)] rounded-xl px-4 py-3 mb-5 animate-in fade-in slide-in-from-top-2 duration-300">
              <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
              <p className="text-sm text-green-300">로그인 성공! 대시보드로 이동 중...</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-[oklch(0.75_0.02_260)] text-sm">
                {t.login.username}
              </Label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (fieldErrors.username) setFieldErrors(prev => ({ ...prev, username: false }));
                  if (loginStep === "error") { setLoginStep("idle"); setErrorMessage(null); }
                }}
                placeholder={t.login.username}
                className={`bg-[oklch(0.16_0.028_260)] text-white placeholder:text-[oklch(0.4_0.02_260)] transition-colors ${
                  fieldErrors.username
                    ? "border-[oklch(0.55_0.22_25)] focus:border-[oklch(0.65_0.22_25)]"
                    : "border-[oklch(0.25_0.04_260)] focus:border-[oklch(0.55_0.22_25)] focus:ring-[oklch(0.55_0.22_25/0.2)]"
                }`}
                autoComplete="username"
                disabled={isLoading || loginStep === "success"}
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
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors(prev => ({ ...prev, password: false }));
                    if (loginStep === "error") { setLoginStep("idle"); setErrorMessage(null); }
                  }}
                  placeholder={t.login.password}
                  className={`bg-[oklch(0.16_0.028_260)] text-white placeholder:text-[oklch(0.4_0.02_260)] pr-10 transition-colors ${
                    fieldErrors.password
                      ? "border-[oklch(0.55_0.22_25)] focus:border-[oklch(0.65_0.22_25)]"
                      : "border-[oklch(0.25_0.04_260)] focus:border-[oklch(0.55_0.22_25)]"
                  }`}
                  autoComplete="current-password"
                  disabled={isLoading || loginStep === "success"}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[oklch(0.5_0.02_260)] hover:text-white transition-colors"
                  tabIndex={-1}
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
                inputMode="numeric"
                value={totpCode}
                onChange={(e) => {
                  setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                  if (fieldErrors.totp) setFieldErrors(prev => ({ ...prev, totp: false }));
                  if (loginStep === "error") { setLoginStep("idle"); setErrorMessage(null); }
                }}
                placeholder={t.login.totpPlaceholder}
                className={`bg-[oklch(0.16_0.028_260)] text-white placeholder:text-[oklch(0.4_0.02_260)] font-mono text-center text-lg tracking-widest transition-colors ${
                  fieldErrors.totp
                    ? "border-[oklch(0.55_0.22_25)] focus:border-[oklch(0.65_0.22_25)]"
                    : "border-[oklch(0.25_0.04_260)] focus:border-[oklch(0.55_0.22_25)]"
                }`}
                maxLength={6}
                autoComplete="one-time-code"
                disabled={isLoading || loginStep === "success"}
              />
              {totpCode.length > 0 && totpCode.length < 6 && (
                <p className="text-xs text-[oklch(0.6_0.15_60)]">{totpCode.length}/6 자리 입력 중...</p>
              )}
            </div>

            <Button
              type="submit"
              disabled={isLoading || loginStep === "success"}
              className={`w-full text-white border-0 font-semibold py-5 mt-2 transition-all duration-300 ${
                loginStep === "success"
                  ? "bg-gradient-to-r from-green-600 to-emerald-600"
                  : "bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 glow-red"
              }`}
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t.login.loggingIn}
                </div>
              ) : loginStep === "success" ? (
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  이동 중...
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
