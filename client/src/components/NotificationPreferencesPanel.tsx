import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Bell } from "lucide-react";

export default function NotificationPreferencesPanel({ walletToken }: { walletToken: string }) {
  const notifSettings = trpc.wallet.getNotificationSettings.useQuery(undefined, {
    enabled: !!walletToken,
  });
  const updateNotifSettings = trpc.wallet.updateNotificationSettings.useMutation({
    onSuccess: () => {
      toast.success("Notification settings saved");
      notifSettings.refetch();
    },
    onError: () => toast.error("Failed to save notification settings"),
  });

  const toggleSetting = (key: string, currentValue: boolean) => {
    updateNotifSettings.mutate({ [key]: !currentValue });
  };

  if (!notifSettings.data) return null;

  const channels = [
    { key: "telegramEnabled", label: "Telegram", desc: "Receive via Telegram", value: notifSettings.data.telegramEnabled },
    { key: "inAppEnabled", label: "In-App", desc: "Dashboard notifications", value: notifSettings.data.inAppEnabled },
    { key: "emailEnabled", label: "Email", desc: "Email notifications (coming soon)", value: notifSettings.data.emailEnabled },
  ];

  const types = [
    { key: "notifyEarnings", label: "Earnings", desc: "Daily earnings distribution", value: notifSettings.data.notifyEarnings },
    { key: "notifyExpiry", label: "Expiry", desc: "Subscription expiry alerts", value: notifSettings.data.notifyExpiry },
    { key: "notifyPayment", label: "Payment", desc: "Payment approval/rejection", value: notifSettings.data.notifyPayment },
    { key: "notifyLevelUp", label: "Level Up", desc: "Level upgrade notifications", value: notifSettings.data.notifyLevelUp },
    { key: "notifySystem", label: "System", desc: "System announcements", value: notifSettings.data.notifySystem },
  ];

  return (
    <div className="bg-[#111118] border border-gray-800/50 rounded-xl p-4">
      <h3 className="text-white text-sm font-medium mb-3 flex items-center gap-2">
        <Bell className="w-4 h-4 text-blue-400" />
        Notification Settings
      </h3>

      {/* Channels */}
      <div className="space-y-2 mb-4">
        <p className="text-gray-500 text-xs font-medium">Channels</p>
        {channels.map(ch => (
          <div key={ch.key} className="flex items-center justify-between py-1.5">
            <div>
              <span className="text-white text-sm">{ch.label}</span>
              <p className="text-gray-600 text-[10px]">{ch.desc}</p>
            </div>
            <button
              onClick={() => toggleSetting(ch.key, ch.value)}
              disabled={updateNotifSettings.isPending}
              className={`relative w-10 h-5 rounded-full transition-colors ${
                ch.value ? "bg-blue-600" : "bg-gray-700"
              }`}
            >
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                ch.value ? "translate-x-5" : "translate-x-0"
              }`} />
            </button>
          </div>
        ))}
      </div>

      {/* Notification Types */}
      <div className="space-y-2 border-t border-gray-800/50 pt-3">
        <p className="text-gray-500 text-xs font-medium">Notification Types</p>
        {types.map(t => (
          <div key={t.key} className="flex items-center justify-between py-1.5">
            <div>
              <span className="text-white text-sm">{t.label}</span>
              <p className="text-gray-600 text-[10px]">{t.desc}</p>
            </div>
            <button
              onClick={() => toggleSetting(t.key, t.value)}
              disabled={updateNotifSettings.isPending}
              className={`relative w-10 h-5 rounded-full transition-colors ${
                t.value ? "bg-green-600" : "bg-gray-700"
              }`}
            >
              <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                t.value ? "translate-x-5" : "translate-x-0"
              }`} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
