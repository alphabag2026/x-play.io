import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Bot, Plus, Power } from "lucide-react";
import { useForm } from "react-hook-form";
import { useI18n } from "@/i18n";

export default function AdminBotProducts() {
  const { t } = useI18n();
  const utils = trpc.useUtils();
  const { data: products, isLoading } = trpc.botProducts.listAll.useQuery();
  const [open, setOpen] = useState(false);
  const { register, handleSubmit, reset } = useForm({
    defaultValues: { name: "", nameKo: "", nameEn: "", type: "sprint" as "sprint" | "velocity" | "custom", minAmount: "", maxAmount: "", dailyRoi: "", cycleDays: 30, totalRoi: "", description: "" }
  });
  const createMutation = trpc.botProducts.create.useMutation({
    onSuccess: () => { toast.success(t.common.success); utils.botProducts.listAll.invalidate(); setOpen(false); reset(); },
    onError: (e) => toast.error(e.message),
  });
  const updateMutation = trpc.botProducts.update.useMutation({
    onSuccess: () => { toast.success(t.common.success); utils.botProducts.listAll.invalidate(); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Bot className="w-5 h-5 text-[oklch(0.65_0.22_25)]" />
          <div>
            <h1 className="text-xl font-display font-bold text-white">{t.botProducts.title}</h1>
            <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">{t.botProducts.subtitle}</p>
          </div>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] text-white border-0">
              <Plus className="w-4 h-4 mr-1" /> {t.botProducts.addProduct}
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[oklch(0.12_0.022_260)] border-[oklch(0.25_0.04_260)] text-white max-w-lg">
            <DialogHeader>
              <DialogTitle className="font-display text-white">{t.botProducts.createProduct}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit(d => createMutation.mutate({ ...d, cycleDays: Number(d.cycleDays) }))} className="space-y-4 mt-2">
              <div className="grid grid-cols-2 gap-3">
                <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.botProducts.productName}</Label><Input {...register("name")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
                <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.botProducts.koreanName}</Label><Input {...register("nameKo")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
                <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.botProducts.minAmount}</Label><Input {...register("minAmount")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
                <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.botProducts.maxAmount}</Label><Input {...register("maxAmount")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
                <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.botProducts.dailyRoi}</Label><Input {...register("dailyRoi")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
                <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.botProducts.cycleDays}</Label><Input type="number" {...register("cycleDays")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
                <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.botProducts.totalRoi}</Label><Input {...register("totalRoi")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
              </div>
              <Button type="submit" disabled={createMutation.isPending} className="w-full bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] text-white border-0">
                {createMutation.isPending ? t.common.loading : t.botProducts.createProduct}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {isLoading ? Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-5 animate-pulse">
            <div className="h-6 bg-[oklch(0.18_0.03_260)] rounded w-1/2 mb-3" />
            <div className="h-4 bg-[oklch(0.18_0.03_260)] rounded w-3/4" />
          </div>
        )) : products?.map(product => (
          <div key={product.id} className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] hover:border-[oklch(0.35_0.1_25/0.4)] rounded-xl p-5 transition-all">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h3 className="font-display font-semibold text-white">{product.name}</h3>
                {product.nameKo && <p className="text-xs text-[oklch(0.5_0.02_260)]">{product.nameKo}</p>}
              </div>
              <Badge className={product.isActive ? "bg-green-500/20 text-green-400 border-green-500/30 text-xs" : "bg-red-500/20 text-red-400 border-red-500/30 text-xs"}>
                {product.isActive ? t.common.active : t.common.inactive}
              </Badge>
            </div>
            <div className="grid grid-cols-3 gap-2 mb-4">
              <div className="text-center p-2 bg-[oklch(0.08_0.015_260)] rounded-lg">
                <div className="text-sm font-bold text-[oklch(0.65_0.22_25)]">{product.dailyRoi}%</div>
                <div className="text-xs text-[oklch(0.45_0.02_260)]">{t.botProducts.daily}</div>
              </div>
              <div className="text-center p-2 bg-[oklch(0.08_0.015_260)] rounded-lg">
                <div className="text-sm font-bold text-white">{product.cycleDays}d</div>
                <div className="text-xs text-[oklch(0.45_0.02_260)]">{t.botProducts.cycle}</div>
              </div>
              <div className="text-center p-2 bg-[oklch(0.08_0.015_260)] rounded-lg">
                <div className="text-sm font-bold text-green-400">{product.totalRoi}%</div>
                <div className="text-xs text-[oklch(0.45_0.02_260)]">{t.botProducts.total}</div>
              </div>
            </div>
            <div className="text-xs text-[oklch(0.55_0.02_260)] mb-4">
              ${parseFloat(product.minAmount).toLocaleString()} – ${parseFloat(product.maxAmount).toLocaleString()} USDT
            </div>
            <Button size="sm" variant="outline" className="w-full border-[oklch(0.25_0.04_260)] text-[oklch(0.6_0.02_260)] hover:text-white text-xs"
              onClick={() => updateMutation.mutate({ id: product.id, isActive: !product.isActive })}>
              <Power className="w-3 h-3 mr-1" />
              {product.isActive ? t.botProducts.deactivate : t.botProducts.activate}
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
