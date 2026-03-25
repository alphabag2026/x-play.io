import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";
import { Zap, Lock, Eye, EyeOff, Shield } from "lucide-react";
import { setAdminSession } from "./AdminLayout";

export default function AdminLogin() {
  const [, navigate] = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const loginMutation = trpc.admin.login.useMutation({
    onSuccess: (data) => {
      if (data.success && data.sessionToken) {
        setAdminSession({
          sessionToken: data.sessionToken,
          username: data.username || username,
          role: data.role || "admin",
        });
        toast.success("로그인 성공! 대시보드로 이동합니다.");
        // Use window.location for reliable navigation after session storage
        setTimeout(() => {
          window.location.href = "/#/admin/dashboard";
        }, 300);
      } else {
        toast.error(data.message || "Login failed");
      }
      setIsLoading(false);
    },
    onError: (err) => {
      toast.error(err.message || "Login failed");
      setIsLoading(false);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password || !totpCode) {
      toast.error("Please fill in all fields");
      return;
    }
    setIsLoading(true);
    loginMutation.mutate({ username, password, totpCode });
  };

  return (
    <div className="min-h-screen bg-[oklch(0.08_0.015_260)] flex items-center justify-center p-4">
      {/* Background grid */}
      <div className="absolute inset-0 bg-grid opacity-20 pointer-events-none" />
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full bg-[oklch(0.55_0.22_25/0.06)] blur-[80px] pointer-events-none" />

      <div className="relative w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-red-600 to-red-800 mb-4 glow-red">
            <Zap className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-display font-bold text-white">XPlayBot</h1>
          <p className="text-[oklch(0.55_0.02_260)] text-sm mt-1">Management System</p>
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
                Username
              </Label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white placeholder:text-[oklch(0.4_0.02_260)] focus:border-[oklch(0.55_0.22_25)] focus:ring-[oklch(0.55_0.22_25/0.2)]"
                autoComplete="username"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-[oklch(0.75_0.02_260)] text-sm">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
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
                Google Authenticator Code
              </Label>
              <Input
                id="totp"
                type="text"
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="6-digit code"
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
                  Verifying...
                </div>
              ) : (
                "Login to Dashboard"
              )}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-[oklch(0.4_0.02_260)] mt-6">
          XPlayBot Management System v2.0 — Authorized Access Only
        </p>
      </div>
    </div>
  );
}
