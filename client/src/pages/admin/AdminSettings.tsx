import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Settings, Save, Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { useI18n } from "@/i18n";
import { useAdminDemo } from "@/hooks/useAdminDemo";

export default function AdminSettings() {
  const { t } = useI18n();
  const { isDemo, demoGuard } = useAdminDemo();
  const utils = trpc.useUtils();
  const { data: settings, isLoading } = trpc.settings.list.useQuery();
  const [editKey, setEditKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const setMutation = trpc.settings.set.useMutation({
    onSuccess: () => { toast.success(t.settings.saveSuccess); utils.settings.list.invalidate(); setEditKey(null); setShowAdd(false); },
    onError: (e) => toast.error(e.message),
  });
  const { register, handleSubmit, reset } = useForm({
    defaultValues: { key: "", value: "", description: "", category: "general" }
  });
  const grouped = settings?.reduce((acc, s) => {
    const cat = s.category || "general";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(s);
    return acc;
  }, {} as Record<string, typeof settings>);
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Settings className="w-5 h-5 text-[oklch(0.65_0.22_25)]" />
          <div>
            <h1 className="text-xl font-display font-bold text-white">{t.settings.title}</h1>
            <p className="text-xs text-[oklch(0.5_0.02_260)] mt-0.5">{t.settings.subtitle}</p>
          </div>
        </div>
        <Button size="sm" disabled={isDemo} onClick={() => setShowAdd(!showAdd)} className="bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] text-white border-0 disabled:opacity-50">
          <Plus className="w-4 h-4 mr-1" /> {t.common.add}
        </Button>
      </div>
      {showAdd && (
        <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.55_0.22_25/0.3)] rounded-xl p-5">
          <h3 className="text-sm font-display font-semibold text-white mb-4">{t.common.add}</h3>
          <form onSubmit={handleSubmit(d => { if (demoGuard()) return; setMutation.mutate(d); })} className="grid sm:grid-cols-2 gap-3">
            <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.settings.key}</Label><Input {...register("key")} placeholder="setting_key" className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1 font-mono text-sm" /></div>
            <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.settings.value}</Label><Input {...register("value")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
            <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.settings.description}</Label><Input {...register("description")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
            <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">Category</Label><Input {...register("category")} defaultValue="general" className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
            <div className="sm:col-span-2 flex gap-2">
              <Button type="submit" size="sm" disabled={setMutation.isPending || isDemo} className="bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] text-white border-0">
                <Save className="w-3 h-3 mr-1" /> {t.common.save}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={() => { setShowAdd(false); reset(); }} className="border-[oklch(0.25_0.04_260)] text-[oklch(0.6_0.02_260)]">{t.common.cancel}</Button>
            </div>
          </form>
        </div>
      )}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-16 bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl animate-pulse" />)}
        </div>
      ) : !grouped || Object.keys(grouped).length === 0 ? (
        <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-12 text-center text-[oklch(0.45_0.02_260)]">
          {t.settings.noSettings}
        </div>
      ) : Object.entries(grouped).map(([category, items]) => (
        <div key={category} className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl overflow-hidden">
          <div className="px-5 py-3 border-b border-[oklch(0.22_0.035_260)] bg-[oklch(0.1_0.018_260)]">
            <h3 className="text-xs font-semibold text-[oklch(0.55_0.02_260)] uppercase tracking-wider">{category}</h3>
          </div>
          <div className="divide-y divide-[oklch(0.18_0.03_260)]">
            {items?.map(setting => (
              <div key={setting.id} className="px-5 py-4 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="font-mono text-sm text-[oklch(0.65_0.22_25)]">{setting.key}</div>
                  {setting.description && <div className="text-xs text-[oklch(0.45_0.02_260)] mt-0.5">{setting.description}</div>}
                </div>
                {editKey === setting.key ? (
                  <div className="flex items-center gap-2">
                    <Input value={editValue} onChange={e => setEditValue(e.target.value)} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white text-sm w-48 h-8" />
                    <Button size="sm" className="h-8 px-3 bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] text-white border-0 text-xs" disabled={isDemo} onClick={() => { if (demoGuard()) return; setMutation.mutate({ key: setting.key, value: editValue }); }}>{t.common.save}</Button>
                    <Button size="sm" variant="outline" className="h-8 px-3 border-[oklch(0.25_0.04_260)] text-[oklch(0.6_0.02_260)] text-xs" onClick={() => setEditKey(null)}>{t.common.cancel}</Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <span className="text-sm text-white font-mono">{setting.value || "—"}</span>
                    <Button size="sm" variant="outline" className="h-7 px-2 border-[oklch(0.25_0.04_260)] text-[oklch(0.6_0.02_260)] text-xs" onClick={() => { setEditKey(setting.key); setEditValue(setting.value || ""); }}>{t.common.edit}</Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
