import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Shield, Key, Smartphone, CheckCircle, AlertCircle, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export default function AdminSecurity() {
  const [setupStep, setSetupStep] = useState<"password" | "qr" | "verify" | "done">("password");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [totpSecret, setTotpSecret] = useState<string | null>(null);

  const getTotpQR = trpc.admin.getTotpQR.useMutation({
    onSuccess: (data) => {
      if (data.success && data.qrCode) {
        setQrCode(data.qrCode);
        setTotpSecret(data.secret || null);
        setSetupStep("qr");
      } else {
        toast.error("Failed to get QR code. Check credentials.");
      }
    },
    onError: () => toast.error("Error fetching QR code"),
  });

  const enableTotp = trpc.admin.enableTotp.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        toast.success("2FA enabled successfully!");
        setSetupStep("done");
      } else {
        toast.error(data.message || "Failed to enable 2FA");
      }
    },
    onError: () => toast.error("Error enabling 2FA"),
  });

  const telegramStatus = trpc.admin.getTelegramStatus.useQuery();

  const sendTestNotification = trpc.admin.sendTestNotification.useMutation({
    onSuccess: (data) => {
      if (data.success) toast.success("Test notification sent!");
      else toast.error("Failed to send notification");
    },
  });

  const [testChatId, setTestChatId] = useState("");
  const [testMessage, setTestMessage] = useState("🔔 XPlayBot Admin: Test notification from your platform!");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-display font-bold text-white">Security Settings</h1>
        <p className="text-[oklch(0.55_0.02_260)] text-sm mt-1">
          Configure 2FA authentication and notification settings
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* 2FA Setup */}
        <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-[oklch(0.55_0.22_25/0.1)] border border-[oklch(0.55_0.22_25/0.2)] flex items-center justify-center">
              <Shield className="w-5 h-5 text-[oklch(0.65_0.22_25)]" />
            </div>
            <div>
              <h2 className="text-base font-display font-semibold text-white">Google Authenticator 2FA</h2>
              <p className="text-xs text-[oklch(0.5_0.02_260)]">Set up two-factor authentication</p>
            </div>
          </div>

          {setupStep === "done" ? (
            <div className="text-center py-8">
              <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
              <h3 className="text-lg font-display font-semibold text-white mb-2">2FA Enabled!</h3>
              <p className="text-sm text-[oklch(0.55_0.02_260)]">
                Your account is now protected with Google Authenticator.
              </p>
            </div>
          ) : setupStep === "password" ? (
            <div className="space-y-4">
              <p className="text-sm text-[oklch(0.6_0.02_260)]">
                Enter your admin credentials to get the QR code for Google Authenticator setup.
              </p>
              <div>
                <label className="text-xs text-[oklch(0.55_0.02_260)] mb-1.5 block">Admin Username</label>
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className="bg-[oklch(0.1_0.02_260)] border-[oklch(0.22_0.035_260)] text-white"
                />
              </div>
              <div>
                <label className="text-xs text-[oklch(0.55_0.02_260)] mb-1.5 block">Password</label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="bg-[oklch(0.1_0.02_260)] border-[oklch(0.22_0.035_260)] text-white pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[oklch(0.5_0.02_260)]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <Button
                onClick={() => getTotpQR.mutate({ username, password })}
                disabled={!username || !password || getTotpQR.isPending}
                className="w-full bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.5_0.22_25)] text-white"
              >
                {getTotpQR.isPending ? "Loading..." : "Get QR Code"}
              </Button>
            </div>
          ) : setupStep === "qr" ? (
            <div className="space-y-4">
              <div className="flex items-start gap-2 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                <AlertCircle className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-blue-300">
                  Scan this QR code with Google Authenticator, then enter the 6-digit code below to verify and enable 2FA.
                </p>
              </div>
              {qrCode && (
                <div className="flex justify-center p-4 bg-white rounded-xl">
                  <img src={qrCode} alt="2FA QR Code" className="w-48 h-48" />
                </div>
              )}
              {totpSecret && (
                <div className="p-3 bg-[oklch(0.1_0.02_260)] border border-[oklch(0.22_0.035_260)] rounded-lg">
                  <p className="text-xs text-[oklch(0.5_0.02_260)] mb-1">Manual entry key:</p>
                  <code className="text-xs text-[oklch(0.65_0.22_25)] font-mono break-all">{totpSecret}</code>
                </div>
              )}
              <div>
                <label className="text-xs text-[oklch(0.55_0.02_260)] mb-1.5 block">Verification Code (6 digits)</label>
                <Input
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  maxLength={6}
                  className="bg-[oklch(0.1_0.02_260)] border-[oklch(0.22_0.035_260)] text-white text-center text-xl tracking-widest font-mono"
                />
              </div>
              <Button
                onClick={() => enableTotp.mutate({ username, password, totpCode })}
                disabled={totpCode.length !== 6 || enableTotp.isPending}
                className="w-full bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.5_0.22_25)] text-white"
              >
                {enableTotp.isPending ? "Verifying..." : "Enable 2FA"}
              </Button>
              <button
                onClick={() => setSetupStep("password")}
                className="w-full text-xs text-[oklch(0.5_0.02_260)] hover:text-white transition-colors"
              >
                ← Back
              </button>
            </div>
          ) : null}
        </div>

        {/* Telegram Bot Settings */}
        <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
              <Smartphone className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h2 className="text-base font-display font-semibold text-white">Telegram Notifications</h2>
              <p className="text-xs text-[oklch(0.5_0.02_260)]">Configure admin alert notifications</p>
            </div>
          </div>

          <div className="space-y-4">
            {/* Status */}
            <div className={`flex items-center gap-2 p-3 rounded-lg border text-sm ${
              telegramStatus.data?.configured
                ? "bg-green-500/10 border-green-500/20 text-green-400"
                : "bg-orange-500/10 border-orange-500/20 text-orange-400"
            }`}>
              {telegramStatus.data?.configured ? (
                <><CheckCircle className="w-4 h-4" /> Bot is configured and active</>
              ) : (
                <><AlertCircle className="w-4 h-4" /> Bot not configured — set TELEGRAM_BOT_TOKEN env variable</>
              )}
            </div>

            {telegramStatus.data?.configured && (
              <>
                <div>
                  <label className="text-xs text-[oklch(0.55_0.02_260)] mb-1.5 block">Admin Chat ID</label>
                  <Input
                    value={testChatId}
                    onChange={(e) => setTestChatId(e.target.value)}
                    placeholder="e.g. 123456789"
                    className="bg-[oklch(0.1_0.02_260)] border-[oklch(0.22_0.035_260)] text-white"
                  />
                  <p className="text-xs text-[oklch(0.45_0.02_260)] mt-1">
                    Get your Chat ID by messaging @userinfobot on Telegram
                  </p>
                </div>
                <div>
                  <label className="text-xs text-[oklch(0.55_0.02_260)] mb-1.5 block">Test Message</label>
                  <Input
                    value={testMessage}
                    onChange={(e) => setTestMessage(e.target.value)}
                    className="bg-[oklch(0.1_0.02_260)] border-[oklch(0.22_0.035_260)] text-white"
                  />
                </div>
                <Button
                  onClick={() => sendTestNotification.mutate({ chatId: testChatId, message: testMessage })}
                  disabled={!testChatId || sendTestNotification.isPending}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {sendTestNotification.isPending ? "Sending..." : "Send Test Notification"}
                </Button>
              </>
            )}

            {!telegramStatus.data?.configured && (
              <div className="space-y-3">
                <p className="text-sm text-[oklch(0.6_0.02_260)]">
                  To enable Telegram notifications:
                </p>
                <ol className="space-y-2 text-sm text-[oklch(0.55_0.02_260)]">
                  <li className="flex gap-2"><span className="text-[oklch(0.65_0.22_25)] font-bold">1.</span> Create a bot via @BotFather on Telegram</li>
                  <li className="flex gap-2"><span className="text-[oklch(0.65_0.22_25)] font-bold">2.</span> Copy the bot token</li>
                  <li className="flex gap-2"><span className="text-[oklch(0.65_0.22_25)] font-bold">3.</span> Set <code className="text-[oklch(0.65_0.22_25)]">TELEGRAM_BOT_TOKEN</code> in environment</li>
                  <li className="flex gap-2"><span className="text-[oklch(0.65_0.22_25)] font-bold">4.</span> Restart the server</li>
                </ol>
              </div>
            )}
          </div>
        </div>

        {/* Security Info */}
        <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-6 lg:col-span-2">
          <div className="flex items-center gap-3 mb-4">
            <Key className="w-5 h-5 text-[oklch(0.65_0.22_25)]" />
            <h2 className="text-base font-display font-semibold text-white">Security Overview</h2>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            {[
              { label: "Password Hashing", status: "active", desc: "bcrypt with 12 rounds" },
              { label: "Session Management", status: "active", desc: "24h expiry, DB-stored tokens" },
              { label: "Role-Based Access", status: "active", desc: "admin / sub_admin / user" },
              { label: "Audit Logging", status: "active", desc: "All admin actions logged" },
              { label: "Address Masking", status: "active", desc: "Wallet addresses masked in UI" },
              { label: "2FA (TOTP)", status: "optional", desc: "Google Authenticator support" },
            ].map((item) => (
              <div key={item.label} className="flex items-start gap-3 p-3 bg-[oklch(0.1_0.02_260)] rounded-lg border border-[oklch(0.18_0.025_260)]">
                <div className={`w-2 h-2 rounded-full mt-1.5 flex-shrink-0 ${item.status === "active" ? "bg-green-400" : "bg-yellow-400"}`} />
                <div>
                  <div className="text-sm font-medium text-white">{item.label}</div>
                  <div className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
