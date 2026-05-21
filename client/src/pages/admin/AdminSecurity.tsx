import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Shield, Key, Smartphone, CheckCircle, AlertCircle, Eye, EyeOff, Users, RotateCcw, ShieldOff, Copy, Download, RefreshCw, Lock, Unlock, Trash2, Wallet, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useI18n } from "@/i18n";
import { useAdminDemo } from "@/hooks/useAdminDemo";

const BSC_DEFAULT_RPC = "https://bsc-dataseed.binance.org/";
const BSC_RPC_OPTIONS = [
  { label: "Binance Official (무료)", url: "https://bsc-dataseed.binance.org/" },
  { label: "Binance Official 2 (무료)", url: "https://bsc-dataseed1.binance.org/" },
  { label: "Binance Official 3 (무료)", url: "https://bsc-dataseed2.binance.org/" },
];

function PrivateKeyManagement() {
  const { isDemo, demoGuard } = useAdminDemo();
  const [privateKey, setPrivateKey] = useState("");
  const [rpcUrl, setRpcUrl] = useState(BSC_DEFAULT_RPC);
  const [showKey, setShowKey] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const keyStatus = trpc.secureConfig.getPrivateKeyStatus.useQuery();
  const rpcStatus = trpc.secureConfig.getRpcUrl.useQuery();
  const setKeyMutation = trpc.secureConfig.setPrivateKey.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        toast.success("Payout private key encrypted and saved to database");
        setPrivateKey("");
        setRpcUrl("");
        keyStatus.refetch();
        rpcStatus.refetch();
      }
    },
    onError: (err) => toast.error(err.message || "Failed to save key"),
  });
  const deleteKeyMutation = trpc.secureConfig.deletePrivateKey.useMutation({
    onSuccess: () => {
      toast.success("Payout private key removed from database");
      setConfirmDelete(false);
      keyStatus.refetch();
    },
    onError: (err) => toast.error(err.message || "Failed to delete key"),
  });

  return (
    <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-6 lg:col-span-2">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
          <Lock className="w-5 h-5 text-emerald-400" />
        </div>
        <div>
          <h2 className="text-base font-display font-semibold text-white">Payout Wallet Key (AES-256 Encrypted)</h2>
          <p className="text-xs text-[oklch(0.5_0.02_260)]">Manage encrypted private key for automated USDT transfers</p>
        </div>
      </div>

      {/* Current Status */}
      <div className={`flex items-center gap-2 p-3 rounded-lg border text-sm mb-4 ${
        keyStatus.data?.configured
          ? "bg-green-500/10 border-green-500/20 text-green-400"
          : "bg-orange-500/10 border-orange-500/20 text-orange-400"
      }`}>
        {keyStatus.data?.configured ? (
          <>
            <CheckCircle className="w-4 h-4" />
            <span>Key configured via <strong>{keyStatus.data.source === "database" ? "Database (AES-256-GCM)" : "Environment Variable"}</strong></span>
            {keyStatus.data.maskedKey && (
              <code className="ml-2 px-2 py-0.5 bg-[oklch(0.08_0.015_260)] rounded text-xs font-mono">{keyStatus.data.maskedKey}</code>
            )}
          </>
        ) : (
          <><AlertCircle className="w-4 h-4" /> No payout private key configured — auto USDT transfer is disabled</>
        )}
      </div>

      {/* RPC URL Status */}
      {rpcStatus.data && (
        <div className="flex items-center gap-2 p-3 rounded-lg border text-sm mb-4 bg-[oklch(0.1_0.02_260)] border-[oklch(0.18_0.025_260)] text-[oklch(0.6_0.02_260)]">
          <Globe className="w-4 h-4" />
          <span>RPC URL: {rpcStatus.data.url ? <code className="text-xs font-mono text-[oklch(0.7_0.15_180)]">{rpcStatus.data.url.substring(0, 50)}...</code> : <span className="text-orange-400">Not set</span>}</span>
          <span className="text-xs text-[oklch(0.4_0.02_260)] ml-auto">Source: {rpcStatus.data.source}</span>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4">
        {/* Set New Key */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-white flex items-center gap-2">
            <Wallet className="w-4 h-4 text-emerald-400" /> Set Payout Private Key
          </h3>
          <div className="flex items-start gap-2 p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-lg">
            <AlertCircle className="w-3.5 h-3.5 text-amber-400 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-amber-300">The key will be encrypted with AES-256-GCM before storing in the database. It is never stored in plaintext.</p>
          </div>
          <div>
            <label className="text-xs text-[oklch(0.55_0.02_260)] mb-1.5 block">Private Key (Hex)</label>
            <div className="relative">
              <Input
                type={showKey ? "text" : "password"}
                value={privateKey}
                onChange={(e) => setPrivateKey(e.target.value.trim())}
                placeholder="0x..."
                className="bg-[oklch(0.1_0.02_260)] border-[oklch(0.22_0.035_260)] text-white pr-10 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[oklch(0.5_0.02_260)]"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="text-xs text-[oklch(0.55_0.02_260)] mb-1.5 block">BSC RPC URL</label>
            <Input
              value={rpcUrl}
              onChange={(e) => setRpcUrl(e.target.value.trim())}
              placeholder="https://bsc-dataseed.binance.org/"
              className="bg-[oklch(0.1_0.02_260)] border-[oklch(0.22_0.035_260)] text-white text-xs mb-1.5"
            />
            <div className="flex flex-wrap gap-1">
              {BSC_RPC_OPTIONS.map((opt) => (
                <button
                  key={opt.url}
                  type="button"
                  onClick={() => setRpcUrl(opt.url)}
                  className={`text-xs px-2 py-0.5 rounded border transition-colors ${
                    rpcUrl === opt.url
                      ? "bg-yellow-500/20 border-yellow-500/40 text-yellow-400"
                      : "bg-[oklch(0.1_0.02_260)] border-[oklch(0.2_0.03_260)] text-[oklch(0.55_0.02_260)] hover:text-white"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-[oklch(0.45_0.02_260)] mt-1">BSC BEP-20 USDT 자동 출금에 사용됩니다</p>
          </div>
          <Button
            onClick={() => { if (demoGuard()) return; setKeyMutation.mutate({ privateKey, rpcUrl: rpcUrl || undefined }); }}
            disabled={!privateKey || setKeyMutation.isPending || isDemo}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            {setKeyMutation.isPending ? "Encrypting & Saving..." : "Encrypt & Save to Database"}
          </Button>
        </div>

        {/* Delete Key */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-white flex items-center gap-2">
            <Trash2 className="w-4 h-4 text-red-400" /> Remove Key from Database
          </h3>
          <div className="flex items-start gap-2 p-2.5 bg-red-500/10 border border-red-500/20 rounded-lg">
            <AlertCircle className="w-3.5 h-3.5 text-red-400 mt-0.5 flex-shrink-0" />
            <p className="text-xs text-red-300">Removing the key will disable automatic USDT transfers. You can re-add it anytime.</p>
          </div>
          <div className="p-4 bg-[oklch(0.1_0.02_260)] rounded-lg border border-[oklch(0.18_0.025_260)]">
            <div className="text-sm text-[oklch(0.6_0.02_260)] mb-3">
              {keyStatus.data?.configured && keyStatus.data.source === "database" ? (
                <span className="flex items-center gap-2"><Lock className="w-4 h-4 text-emerald-400" /> Key stored in DB (encrypted)</span>
              ) : keyStatus.data?.configured && keyStatus.data.source === "env" ? (
                <span className="flex items-center gap-2"><Unlock className="w-4 h-4 text-yellow-400" /> Key from environment variable (not encrypted)</span>
              ) : (
                <span className="flex items-center gap-2"><AlertCircle className="w-4 h-4 text-[oklch(0.5_0.02_260)]" /> No key configured</span>
              )}
            </div>
            {confirmDelete ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-red-400">Are you sure?</span>
                <Button
                  size="sm"
                  variant="destructive"
onClick={() => { if (demoGuard()) return; deleteKeyMutation.mutate(); }}
                   disabled={deleteKeyMutation.isPending || isDemo}
                  className="h-7 text-xs"
                >
                  {deleteKeyMutation.isPending ? "Deleting..." : "Yes, Delete"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setConfirmDelete(false)}
                  className="h-7 text-xs border-[oklch(0.22_0.035_260)] text-[oklch(0.6_0.02_260)]"
                >
                  Cancel
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setConfirmDelete(true)}
                disabled={!keyStatus.data?.configured || keyStatus.data?.source !== "database"}
                className="h-8 text-xs border-red-500/30 text-red-400 hover:bg-red-500/10"
              >
                <Trash2 className="w-3 h-3 mr-1" /> Remove Encrypted Key
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function BackupCodesDisplay({ codes, onClose }: { codes: string[]; onClose: () => void }) {
  const copyAll = () => {
    navigator.clipboard.writeText(codes.join("\n"));
    toast.success("Backup codes copied to clipboard");
  };

  const downloadCodes = () => {
    const content = `XPlayBot 2FA Backup Codes\n${'='.repeat(30)}\nGenerated: ${new Date().toLocaleString()}\n\n${codes.map((c, i) => `${String(i + 1).padStart(2, '0')}. ${c}`).join('\n')}\n\nEach code can only be used once.\nKeep these codes in a safe place.`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'xplaybot-backup-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Backup codes downloaded");
  };

  return (
    <div className="mt-4 p-4 bg-[oklch(0.1_0.02_260)] border border-amber-500/30 rounded-xl">
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-semibold text-amber-400 flex items-center gap-2">
          <Key className="w-4 h-4" /> Backup Codes (Save These!)
        </h4>
        <button onClick={onClose} className="text-xs text-[oklch(0.5_0.02_260)] hover:text-white">✕</button>
      </div>
      <div className="flex items-start gap-2 p-2.5 bg-red-500/10 border border-red-500/20 rounded-lg mb-3">
        <AlertCircle className="w-3.5 h-3.5 text-red-400 mt-0.5 flex-shrink-0" />
        <p className="text-xs text-red-300">Save these codes now. They won't be shown again. Each code can only be used once.</p>
      </div>
      <div className="grid grid-cols-2 gap-2 mb-3">
        {codes.map((code, i) => (
          <div key={i} className="flex items-center gap-2 p-2 bg-[oklch(0.08_0.015_260)] rounded-lg border border-[oklch(0.18_0.025_260)]">
            <span className="text-xs text-[oklch(0.45_0.02_260)] w-5">{String(i + 1).padStart(2, '0')}</span>
            <code className="text-sm font-mono text-white tracking-wider">{code}</code>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={copyAll} className="flex-1 h-8 text-xs border-[oklch(0.22_0.035_260)] text-[oklch(0.7_0.02_260)]">
          <Copy className="w-3 h-3 mr-1" /> Copy All
        </Button>
        <Button size="sm" variant="outline" onClick={downloadCodes} className="flex-1 h-8 text-xs border-[oklch(0.22_0.035_260)] text-[oklch(0.7_0.02_260)]">
          <Download className="w-3 h-3 mr-1" /> Download .txt
        </Button>
      </div>
    </div>
  );
}

export default function AdminSecurity() {
  const { t } = useI18n();
  const { isDemo, demoGuard } = useAdminDemo();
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
        toast.error(t.common.error);
      }
    },
    onError: () => toast.error(t.common.error),
  });

  const enableTotp = trpc.admin.enableTotp.useMutation({
    onSuccess: (data: any) => {
      if (data.success) {
        toast.success(t.security.twoFAEnabled);
        if (data.backupCodes && data.backupCodes.length > 0) {
          setBackupCodes(data.backupCodes);
          setShowBackupCodes(true);
        }
        setSetupStep("done");
      } else {
        toast.error(data.message || t.common.error);
      }
    },
    onError: () => toast.error(t.common.error),
  });

  const telegramStatus = trpc.admin.getTelegramStatus.useQuery();
  const adminUsers = trpc.admin.listAdminUsers.useQuery();
  const resetTotp = trpc.admin.resetTotp.useMutation({
    onSuccess: (data) => {
      if (data.success) {
        toast.success(data.message);
        adminUsers.refetch();
      } else {
        toast.error(data.message || t.common.error);
      }
    },
    onError: () => toast.error(t.common.error),
  });
  const [resetConfirmId, setResetConfirmId] = useState<number | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [showBackupCodes, setShowBackupCodes] = useState(false);
  const [regenTotpCode, setRegenTotpCode] = useState("");

  const regenerateBackupCodes = trpc.admin.regenerateBackupCodes.useMutation({
    onSuccess: (data) => {
      if (data.success && data.backupCodes) {
        setBackupCodes(data.backupCodes);
        setShowBackupCodes(true);
        toast.success("Backup codes regenerated successfully");
      } else {
        toast.error(data.message || t.common.error);
      }
    },
    onError: () => toast.error(t.common.error),
  });

  const sendTestNotification = trpc.admin.sendTestNotification.useMutation({
    onSuccess: (data) => {
      if (data.success) toast.success(t.common.success);
      else toast.error(t.common.error);
    },
  });

  const [testChatId, setTestChatId] = useState("");
  const [testMessage, setTestMessage] = useState("🔔 XPlayBot Admin: Test notification from your platform!");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-display font-bold text-white">{t.security.title}</h1>
        <p className="text-[oklch(0.55_0.02_260)] text-sm mt-1">{t.security.subtitle}</p>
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
              <p className="text-xs text-[oklch(0.5_0.02_260)]">{t.security.scanQR}</p>
            </div>
          </div>

          {setupStep === "done" ? (
            <div className="py-4">
              <div className="text-center mb-4">
                <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
                <h3 className="text-lg font-display font-semibold text-white mb-1">{t.security.twoFAEnabled}</h3>
                <p className="text-xs text-[oklch(0.55_0.02_260)]">{t.security.setupSuccess}</p>
              </div>
              {showBackupCodes && backupCodes.length > 0 && (
                <BackupCodesDisplay codes={backupCodes} onClose={() => setShowBackupCodes(false)} />
              )}
            </div>
          ) : setupStep === "password" ? (
            <div className="space-y-4">
              <p className="text-sm text-[oklch(0.6_0.02_260)]">
                {t.security.enterCode}
              </p>
              <div>
                <label className="text-xs text-[oklch(0.55_0.02_260)] mb-1.5 block">{t.security.newUsername}</label>
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t.common.username}
                  className="bg-[oklch(0.1_0.02_260)] border-[oklch(0.22_0.035_260)] text-white"
                />
              </div>
              <div>
                <label className="text-xs text-[oklch(0.55_0.02_260)] mb-1.5 block">{t.common.password}</label>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t.common.password}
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
onClick={() => { if (demoGuard()) return; getTotpQR.mutate({ username, password }); }}
                 disabled={!username || !password || getTotpQR.isPending || isDemo}
                className="w-full bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.5_0.22_25)] text-white"
              >
                {getTotpQR.isPending ? t.common.loading : t.security.scanQR}
              </Button>
            </div>
          ) : setupStep === "qr" ? (
            <div className="space-y-4">
              <div className="flex items-start gap-2 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                <AlertCircle className="w-4 h-4 text-blue-400 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-blue-300">
                  {t.security.scanQR}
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
                <label className="text-xs text-[oklch(0.55_0.02_260)] mb-1.5 block">{t.security.enterCode}</label>
                <Input
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  maxLength={6}
                  className="bg-[oklch(0.1_0.02_260)] border-[oklch(0.22_0.035_260)] text-white text-center text-xl tracking-widest font-mono"
                />
              </div>
              <Button
onClick={() => { if (demoGuard()) return; enableTotp.mutate({ username, password, totpCode }); }}
                 disabled={totpCode.length !== 6 || enableTotp.isPending || isDemo}
                className="w-full bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.5_0.22_25)] text-white"
              >
                {enableTotp.isPending ? t.common.loading : t.security.enable2FA}
              </Button>
              <button
                onClick={() => setSetupStep("password")}
                className="w-full text-xs text-[oklch(0.5_0.02_260)] hover:text-white transition-colors"
              >
                ← {t.common.back}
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
onClick={() => { if (demoGuard()) return; sendTestNotification.mutate({ chatId: testChatId, message: testMessage }); }}
                   disabled={!testChatId || sendTestNotification.isPending || isDemo}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                >
                  {sendTestNotification.isPending ? t.common.loading : "Send Test Notification"}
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

        {/* 2FA Management - Admin Users */}
        <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-6 lg:col-span-2">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
              <Users className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h2 className="text-base font-display font-semibold text-white">2FA Management</h2>
              <p className="text-xs text-[oklch(0.5_0.02_260)]">Manage admin accounts 2FA status and reset if needed</p>
            </div>
          </div>

          {adminUsers.isLoading ? (
            <div className="text-center py-8 text-[oklch(0.5_0.02_260)] text-sm">Loading admin users...</div>
          ) : adminUsers.data && adminUsers.data.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[oklch(0.22_0.035_260)]">
                    <th className="text-left py-3 px-4 text-[oklch(0.55_0.02_260)] font-medium">Admin</th>
                    <th className="text-left py-3 px-4 text-[oklch(0.55_0.02_260)] font-medium">Role</th>
                    <th className="text-center py-3 px-4 text-[oklch(0.55_0.02_260)] font-medium">2FA Status</th>
                    <th className="text-right py-3 px-4 text-[oklch(0.55_0.02_260)] font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {adminUsers.data.map((admin) => (
                    <tr key={admin.id} className="border-b border-[oklch(0.18_0.025_260)] hover:bg-[oklch(0.14_0.022_260)]">
                      <td className="py-3 px-4">
                        <div className="text-white font-medium">{admin.name || 'N/A'}</div>
                        <div className="text-xs text-[oklch(0.45_0.02_260)]">{admin.email || 'No email'}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          admin.role === 'admin' 
                            ? 'bg-[oklch(0.55_0.22_25/0.15)] text-[oklch(0.7_0.18_25)]' 
                            : 'bg-blue-500/15 text-blue-400'
                        }`}>
                          {admin.role}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {admin.totpEnabled ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-green-500/15 text-green-400">
                            <Shield className="w-3 h-3" /> Enabled
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-orange-500/15 text-orange-400">
                            <ShieldOff className="w-3 h-3" /> Disabled
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {admin.totpEnabled ? (
                          resetConfirmId === admin.id ? (
                            <div className="flex items-center justify-end gap-2">
                              <span className="text-xs text-orange-400">Confirm?</span>
                              <Button
                                size="sm"
                                variant="destructive"
onClick={() => {
                                   if (demoGuard()) return;
                                   resetTotp.mutate({ userId: admin.id });
                                   setResetConfirmId(null);
                                }}
                                disabled={resetTotp.isPending}
                                className="h-7 text-xs"
                              >
                                {resetTotp.isPending ? '...' : 'Yes, Reset'}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setResetConfirmId(null)}
                                className="h-7 text-xs border-[oklch(0.22_0.035_260)] text-[oklch(0.6_0.02_260)]"
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => setResetConfirmId(admin.id)}
                              className="h-7 text-xs border-orange-500/30 text-orange-400 hover:bg-orange-500/10"
                            >
                              <RotateCcw className="w-3 h-3 mr-1" /> Reset 2FA
                            </Button>
                          )
                        ) : (
                          <span className="text-xs text-[oklch(0.45_0.02_260)]">Not configured</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-8 text-[oklch(0.5_0.02_260)] text-sm">No admin users found</div>
          )}
        </div>

        {/* Backup Codes Regeneration */}
        <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
              <RefreshCw className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h2 className="text-base font-display font-semibold text-white">Backup Codes</h2>
              <p className="text-xs text-[oklch(0.5_0.02_260)]">Regenerate backup codes for 2FA recovery</p>
            </div>
          </div>
          <div className="space-y-4">
            <div className="flex items-start gap-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <AlertCircle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-amber-300">Regenerating backup codes will invalidate all previous codes. You need to verify your identity with TOTP code.</p>
            </div>
            <div>
              <label className="text-xs text-[oklch(0.55_0.02_260)] mb-1.5 block">TOTP Code (from Google Authenticator)</label>
              <Input
                value={regenTotpCode}
                onChange={(e) => setRegenTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                maxLength={6}
                className="bg-[oklch(0.1_0.02_260)] border-[oklch(0.22_0.035_260)] text-white text-center text-lg tracking-widest font-mono"
              />
            </div>
            <Button
onClick={() => { if (demoGuard()) return; regenerateBackupCodes.mutate({ username, password, totpCode: regenTotpCode }); }}
               disabled={regenTotpCode.length !== 6 || !username || !password || regenerateBackupCodes.isPending || isDemo}
              className="w-full bg-amber-600 hover:bg-amber-700 text-white"
            >
              {regenerateBackupCodes.isPending ? t.common.loading : "Regenerate Backup Codes"}
            </Button>
            {showBackupCodes && backupCodes.length > 0 && (
              <BackupCodesDisplay codes={backupCodes} onClose={() => setShowBackupCodes(false)} />
            )}
          </div>
        </div>

        {/* Payout Private Key Management */}
        <PrivateKeyManagement />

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
              { label: "Key Encryption", status: "active", desc: "AES-256-GCM encrypted storage" },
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
