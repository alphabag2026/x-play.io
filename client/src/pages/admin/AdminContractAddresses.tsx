import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Wallet, Plus, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { useI18n } from "@/i18n";
import { useAdminDemo } from "@/hooks/useAdminDemo";

export default function AdminContractAddresses() {
  const { t } = useI18n();
  const { isDemo, demoGuard } = useAdminDemo();
  const utils = trpc.useUtils();
  const [open, setOpen] = useState(false);
  const { data: addresses, isLoading } = trpc.contracts.list.useQuery({ type: "exchange" });
  const { register, handleSubmit, reset } = useForm({
    defaultValues: { address: "", label: "", type: "exchange" as const, network: "polygon" }
  });
  const createMutation = trpc.contracts.create.useMutation({
    onSuccess: () => { toast.success(t.common.success); utils.contracts.list.invalidate(); setOpen(false); reset(); },
    onError: (e) => toast.error(e.message),
  });
  const deleteMutation = trpc.contracts.delete.useMutation({
    onSuccess: () => { toast.success(t.common.success); utils.contracts.list.invalidate(); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Wallet className="w-5 h-5 text-[oklch(0.65_0.22_25)]" />
          <div>
            <h1 className="text-xl font-display font-bold text-white">{t.contracts.title}</h1>
            <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">{t.contracts.subtitle}</p>
          </div>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" disabled={isDemo} className="bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] text-white border-0 disabled:opacity-50">
              <Plus className="w-4 h-4 mr-1" /> {t.contracts.addContract}
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[oklch(0.12_0.022_260)] border-[oklch(0.25_0.04_260)] text-white">
            <DialogHeader>
              <DialogTitle className="font-display text-white">{t.contracts.addContract}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(d => { if (demoGuard()) return; createMutation.mutate(d); })} className="space-y-4 mt-2">
              <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.common.address}</Label><Input {...register("address")} placeholder="0x..." className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1 font-mono" /></div>
              <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.arbitrage.label}</Label><Input {...register("label")} placeholder="Exchange Pool #1" className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
              <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.common.network}</Label><Input {...register("network")} defaultValue="polygon" className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
              <Button type="submit" disabled={createMutation.isPending || isDemo} className="w-full bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] text-white border-0">
                {createMutation.isPending ? t.common.loading : t.contracts.addContract}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[oklch(0.22_0.035_260)]">
              {[t.common.address, t.arbitrage.label, t.common.network, t.common.balance, t.common.status, t.common.actions].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-[oklch(0.5_0.02_260)] uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? Array.from({ length: 3 }).map((_, i) => (
              <tr key={i} className="border-b border-[oklch(0.18_0.03_260)]">
                {Array.from({ length: 6 }).map((_, j) => <td key={j} className="px-4 py-3"><div className="h-4 bg-[oklch(0.18_0.03_260)] rounded animate-pulse w-16" /></td>)}
              </tr>
            )) : addresses?.length === 0 ? (
              <tr><td colSpan={6} className="text-center py-12 text-[oklch(0.45_0.02_260)]">{t.contracts.noContracts}</td></tr>
            ) : addresses?.map(addr => (
              <tr key={addr.id} className="border-b border-[oklch(0.18_0.03_260)] hover:bg-[oklch(0.14_0.025_260)] transition-colors">
                <td className="px-4 py-3 font-mono text-xs text-[oklch(0.65_0.22_25)]">{addr.address.slice(0, 10)}...{addr.address.slice(-6)}</td>
                <td className="px-4 py-3 text-[oklch(0.7_0.02_260)] text-xs">{addr.label || "—"}</td>
                <td className="px-4 py-3 text-xs"><Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 text-xs">{addr.network}</Badge></td>
                <td className="px-4 py-3 text-white text-xs">{parseFloat(addr.balance || "0").toFixed(4)}</td>
                <td className="px-4 py-3"><Badge className={addr.isActive ? "bg-green-500/20 text-green-400 border-green-500/30 text-xs" : "bg-red-500/20 text-red-400 border-red-500/30 text-xs"}>{addr.isActive ? t.common.active : t.common.inactive}</Badge></td>
                <td className="px-4 py-3">
                  <Button size="sm" variant="ghost" disabled={isDemo} className="h-7 px-2 text-red-400 hover:bg-red-500/10 disabled:opacity-50" onClick={() => { if (demoGuard()) return; deleteMutation.mutate({ id: addr.id }); }}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
