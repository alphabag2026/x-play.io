import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Sliders, Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { useI18n } from "@/i18n";
import { useAdminDemo } from "@/hooks/useAdminDemo";

export default function AdminExchangeConfig() {
  const { t } = useI18n();
  const { isDemo, demoGuard } = useAdminDemo();
  const utils = trpc.useUtils();
  const [open, setOpen] = useState(false);
  const { data: configs, isLoading } = trpc.settings.listExchangeConfigs.useQuery();
  const { register, handleSubmit, reset } = useForm({
    defaultValues: { name: "", fromCurrency: "USDT", toCurrency: "USDT", rate: "1", minAmount: "", maxAmount: "", fee: "0" }
  });
  const createMutation = trpc.settings.createExchangeConfig.useMutation({
    onSuccess: () => { toast.success(t.common.success); utils.settings.listExchangeConfigs.invalidate(); setOpen(false); reset(); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Sliders className="w-5 h-5 text-[oklch(0.65_0.22_25)]" />
          <div>
            <h1 className="text-xl font-display font-bold text-white">{t.exchangeConfig.title}</h1>
            <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">{t.exchangeConfig.subtitle}</p>
          </div>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" disabled={isDemo} className="bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] text-white border-0 disabled:opacity-50">
              <Plus className="w-4 h-4 mr-1" /> {t.exchangeConfig.addConfig}
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[oklch(0.12_0.022_260)] border-[oklch(0.25_0.04_260)] text-white">
            <DialogHeader>
              <DialogTitle className="font-display text-white">{t.exchangeConfig.addConfig}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(d => { if (demoGuard()) return; createMutation.mutate(d); })} className="space-y-4 mt-2">
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.common.name}</Label><Input {...register("name")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
                <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.common.rate}</Label><Input {...register("rate")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
                <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.exchangeConfig.fromCurrency}</Label><Input {...register("fromCurrency")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
                <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.exchangeConfig.toCurrency}</Label><Input {...register("toCurrency")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
                <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.exchangeConfig.minAmount}</Label><Input {...register("minAmount")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
                <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.exchangeConfig.feeRate}</Label><Input {...register("fee")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
              </div>
              <Button type="submit" disabled={createMutation.isPending || isDemo} className="w-full bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] text-white border-0">
                {createMutation.isPending ? t.common.loading : t.exchangeConfig.addConfig}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[oklch(0.22_0.035_260)]">
              {[t.common.name, t.exchangeConfig.fromCurrency, t.exchangeConfig.toCurrency, t.exchangeConfig.exchangeRate, t.exchangeConfig.minAmount, t.common.fee, t.common.status].map(h => (
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-[oklch(0.5_0.02_260)] uppercase tracking-wider">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? Array.from({ length: 3 }).map((_, i) => (
              <tr key={i} className="border-b border-[oklch(0.18_0.03_260)]">
                {Array.from({ length: 7 }).map((_, j) => <td key={j} className="px-4 py-3"><div className="h-4 bg-[oklch(0.18_0.03_260)] rounded animate-pulse w-16" /></td>)}
              </tr>
            )) : configs?.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-12 text-[oklch(0.45_0.02_260)]">{t.exchangeConfig.noConfigs}</td></tr>
            ) : configs?.map(cfg => (
              <tr key={cfg.id} className="border-b border-[oklch(0.18_0.03_260)] hover:bg-[oklch(0.14_0.025_260)] transition-colors">
                <td className="px-4 py-3 text-white text-xs font-medium">{cfg.name}</td>
                <td className="px-4 py-3 text-xs"><Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30 text-xs">{cfg.fromCurrency}</Badge></td>
                <td className="px-4 py-3 text-xs"><Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30 text-xs">{cfg.toCurrency}</Badge></td>
                <td className="px-4 py-3 text-green-400 text-xs font-medium">{parseFloat(cfg.rate).toFixed(4)}</td>
                <td className="px-4 py-3 text-[oklch(0.6_0.02_260)] text-xs">{cfg.minAmount ? `$${parseFloat(cfg.minAmount).toLocaleString()}` : "—"}</td>
                <td className="px-4 py-3 text-[oklch(0.6_0.02_260)] text-xs">{cfg.fee ? `${parseFloat(cfg.fee).toFixed(2)}%` : "0%"}</td>
                <td className="px-4 py-3"><Badge className={cfg.isActive ? "bg-green-500/20 text-green-400 border-green-500/30 text-xs" : "bg-red-500/20 text-red-400 border-red-500/30 text-xs"}>{cfg.isActive ? t.common.active : t.common.inactive}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
