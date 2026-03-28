import { useState, useCallback, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Bot, Plus, Power, Sliders, ArrowUpDown, Check, RotateCcw } from "lucide-react";
import { useForm } from "react-hook-form";
import { useI18n } from "@/i18n";
import { useAdminDemo } from "@/hooks/useAdminDemo";

interface RoiAdjustment {
  productId: number;
  productName: string;
  currentRoi: string;
  newRoi: string;
  cycleDays: number;
}

export default function AdminBotProducts() {
  const { t } = useI18n();
  const { isDemo, demoGuard } = useAdminDemo();
  const utils = trpc.useUtils();
  const { data: products, isLoading } = trpc.botProducts.listAll.useQuery();
  const [open, setOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [adjustments, setAdjustments] = useState<RoiAdjustment[]>([]);
  const [globalMultiplier, setGlobalMultiplier] = useState("1.0");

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
  const bulkUpdateMutation = trpc.botProducts.bulkUpdateRoi.useMutation({
    onSuccess: (data) => {
      toast.success(`${data.updated.length}개 봇 수익률 일괄 조정 완료`);
      utils.botProducts.listAll.invalidate();
      setBulkOpen(false);
      setAdjustments([]);
    },
    onError: (e) => toast.error(e.message),
  });

  const initAdjustments = useCallback(() => {
    if (!products) return;
    setAdjustments(products.filter(p => p.isActive).map(p => ({
      productId: p.id,
      productName: p.name,
      currentRoi: p.dailyRoi,
      newRoi: p.dailyRoi,
      cycleDays: p.cycleDays,
    })));
    setGlobalMultiplier("1.0");
  }, [products]);

  const applyGlobalMultiplier = () => {
    const mult = parseFloat(globalMultiplier);
    if (isNaN(mult) || mult <= 0) return;
    setAdjustments(prev => prev.map(a => ({
      ...a,
      newRoi: (parseFloat(a.currentRoi) * mult).toFixed(4),
    })));
  };

  const resetAdjustments = () => {
    setAdjustments(prev => prev.map(a => ({ ...a, newRoi: a.currentRoi })));
    setGlobalMultiplier("1.0");
  };

  const handleBulkSubmit = () => {
    const changed = adjustments.filter(a => a.newRoi !== a.currentRoi);
    if (changed.length === 0) {
      toast.info("변경된 항목이 없습니다");
      return;
    }
    if (demoGuard()) return;
    bulkUpdateMutation.mutate({
      adjustments: changed.map(a => ({
        productId: a.productId,
        newDailyRoi: a.newRoi,
        newTotalRoi: (parseFloat(a.newRoi) * a.cycleDays).toFixed(4),
      })),
    });
  };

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
        <div className="flex items-center gap-2">
          {/* Bulk ROI Adjust Button */}
          <Dialog open={bulkOpen} onOpenChange={(o) => { setBulkOpen(o); if (o) initAdjustments(); }}>
            <DialogTrigger asChild>
              <Button size="sm" variant="outline" className="border-[oklch(0.3_0.1_25)] text-[oklch(0.7_0.15_25)] hover:bg-[oklch(0.55_0.22_25)]/10">
                <Sliders className="w-4 h-4 mr-1" /> 수익률 일괄 조정
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-[oklch(0.12_0.022_260)] border-[oklch(0.25_0.04_260)] text-white max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="font-display text-white flex items-center gap-2">
                  <ArrowUpDown className="w-5 h-5 text-[oklch(0.65_0.22_25)]" />
                  봇 수익률 일괄 조정
                </DialogTitle>
              </DialogHeader>

              {/* Global Multiplier */}
              <div className="bg-[oklch(0.08_0.015_260)] border border-[oklch(0.22_0.035_260)] rounded-xl p-4 mt-3">
                <p className="text-xs text-[oklch(0.55_0.02_260)] mb-2">전체 배율 적용 (예: 0.8 = 20% 감소, 1.2 = 20% 증가)</p>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={globalMultiplier}
                    onChange={(e) => setGlobalMultiplier(e.target.value)}
                    className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white w-24"
                  />
                  <span className="text-[oklch(0.5_0.02_260)] text-xs">x 배율</span>
                  <Button size="sm" onClick={applyGlobalMultiplier} className="bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] text-white border-0 text-xs">
                    적용
                  </Button>
                  <Button size="sm" variant="outline" onClick={resetAdjustments} className="border-[oklch(0.25_0.04_260)] text-[oklch(0.6_0.02_260)] text-xs">
                    <RotateCcw className="w-3 h-3 mr-1" />초기화
                  </Button>
                </div>
              </div>

              {/* Individual Adjustments */}
              <div className="space-y-3 mt-4">
                <div className="grid grid-cols-[1fr_80px_30px_80px_80px] gap-2 text-xs text-[oklch(0.5_0.02_260)] px-1">
                  <span>봇 이름</span>
                  <span className="text-center">현재 ROI</span>
                  <span />
                  <span className="text-center">새 ROI</span>
                  <span className="text-center">변동</span>
                </div>
                {adjustments.map((adj, idx) => {
                  const diff = parseFloat(adj.newRoi) - parseFloat(adj.currentRoi);
                  const diffPct = parseFloat(adj.currentRoi) > 0 ? ((diff / parseFloat(adj.currentRoi)) * 100).toFixed(1) : "0";
                  const changed = adj.newRoi !== adj.currentRoi;
                  return (
                    <div key={adj.productId} className={`grid grid-cols-[1fr_80px_30px_80px_80px] gap-2 items-center px-3 py-2.5 rounded-lg border transition-colors ${
                      changed ? "bg-[oklch(0.55_0.22_25)]/5 border-[oklch(0.55_0.22_25)]/20" : "bg-[oklch(0.08_0.015_260)] border-[oklch(0.22_0.035_260)]"
                    }`}>
                      <span className="text-white text-sm font-medium truncate">{adj.productName}</span>
                      <span className="text-center text-[oklch(0.55_0.02_260)] text-sm">{adj.currentRoi}%</span>
                      <span className="text-center text-[oklch(0.4_0.02_260)]">&rarr;</span>
                      <Input
                        type="number"
                        step="0.0001"
                        min="0"
                        value={adj.newRoi}
                        onChange={(e) => {
                          const newAdj = [...adjustments];
                          newAdj[idx] = { ...newAdj[idx], newRoi: e.target.value };
                          setAdjustments(newAdj);
                        }}
                        className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white text-sm h-8 text-center"
                      />
                      <span className={`text-center text-xs font-medium ${
                        diff > 0 ? "text-green-400" : diff < 0 ? "text-red-400" : "text-[oklch(0.4_0.02_260)]"
                      }`}>
                        {diff > 0 ? "+" : ""}{diffPct}%
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Preview Summary */}
              {adjustments.some(a => a.newRoi !== a.currentRoi) && (
                <div className="bg-[oklch(0.55_0.22_25)]/10 border border-[oklch(0.55_0.22_25)]/30 rounded-xl p-4 mt-3">
                  <p className="text-xs text-[oklch(0.7_0.15_25)] font-medium mb-2">변경 미리보기</p>
                  <div className="space-y-1">
                    {adjustments.filter(a => a.newRoi !== a.currentRoi).map(a => (
                      <div key={a.productId} className="flex items-center justify-between text-xs">
                        <span className="text-white">{a.productName}</span>
                        <span>
                          <span className="text-red-400 line-through">{a.currentRoi}%</span>
                          <span className="text-[oklch(0.5_0.02_260)] mx-1">&rarr;</span>
                          <span className="text-green-400 font-bold">{a.newRoi}%</span>
                          <span className="text-[oklch(0.45_0.02_260)] ml-1">(Total: {(parseFloat(a.newRoi) * a.cycleDays).toFixed(2)}%)</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Submit */}
              <Button
                onClick={handleBulkSubmit}
                disabled={bulkUpdateMutation.isPending || isDemo || !adjustments.some(a => a.newRoi !== a.currentRoi)}
                className="w-full bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] text-white border-0 mt-3"
              >
                {bulkUpdateMutation.isPending ? (
                  "적용 중..."
                ) : (
                  <><Check className="w-4 h-4 mr-1" /> {adjustments.filter(a => a.newRoi !== a.currentRoi).length}개 봇 수익률 일괄 적용</>
                )}
              </Button>
            </DialogContent>
          </Dialog>

          {/* Create Product Button */}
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
              <form onSubmit={handleSubmit(d => { if (demoGuard()) return; createMutation.mutate({ ...d, cycleDays: Number(d.cycleDays) }); })} className="space-y-4 mt-2">
                <div className="grid grid-cols-2 gap-3">
                  <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.botProducts.productName}</Label><Input {...register("name")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
                  <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.botProducts.koreanName}</Label><Input {...register("nameKo")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
                  <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.botProducts.minAmount}</Label><Input {...register("minAmount")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
                  <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.botProducts.maxAmount}</Label><Input {...register("maxAmount")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
                  <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.botProducts.dailyRoi}</Label><Input {...register("dailyRoi")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
                  <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.botProducts.cycleDays}</Label><Input type="number" {...register("cycleDays")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
                  <div><Label className="text-xs text-[oklch(0.65_0.02_260)]">{t.botProducts.totalRoi}</Label><Input {...register("totalRoi")} className="bg-[oklch(0.16_0.028_260)] border-[oklch(0.25_0.04_260)] text-white mt-1" /></div>
                </div>
                <Button type="submit" disabled={createMutation.isPending || isDemo} className="w-full bg-[oklch(0.55_0.22_25)] hover:bg-[oklch(0.6_0.22_25)] text-white border-0">
                  {createMutation.isPending ? t.common.loading : t.botProducts.createProduct}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Product Cards Grid */}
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
              disabled={isDemo} onClick={() => { if (demoGuard()) return; updateMutation.mutate({ id: product.id, isActive: !product.isActive }); }}>
              <Power className="w-3 h-3 mr-1" />
              {product.isActive ? t.botProducts.deactivate : t.botProducts.activate}
            </Button>
          </div>
        ))}
      </div>

      {/* Level Limits Management */}
      <LevelLimitsSection />
    </div>
  );
}

function LevelLimitsSection() {
  const { isDemo, demoGuard } = useAdminDemo();
  const adminToken = localStorage.getItem("admin_token") || "";
  const [limits, setLimits] = useState<any[]>([]);
  const [editLevel, setEditLevel] = useState<number | null>(null);
  const [editData, setEditData] = useState({ maxInvestment: "", maxSubscriptions: 0, referralBonusRate: "0", description: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/trpc/botProducts.getLevelLimits`, { headers: { "x-admin-token": adminToken } })
      .then(r => r.json())
      .then(d => {
        const raw = d?.result?.data;
        setLimits((raw && typeof raw === 'object' && 'json' in raw ? raw.json : raw) || []);
      })
      .catch(() => {});
  }, [adminToken]);

  const handleSave = async (level: number) => {
    if (demoGuard()) return;
    setSaving(true);
    try {
      await fetch(`/api/trpc/botProducts.updateLevelLimit`, {
        method: "POST",
        headers: { "x-admin-token": adminToken, "Content-Type": "application/json" },
        body: JSON.stringify({ level, ...editData }),
      });
      toast.success(`레벨 ${level} 한도 업데이트 완료`);
      // Refresh
      const res = await fetch(`/api/trpc/botProducts.getLevelLimits`, { headers: { "x-admin-token": adminToken } });
      const json = await res.json();
      const rawLimits = json?.result?.data;
      setLimits((rawLimits && typeof rawLimits === 'object' && 'json' in rawLimits ? rawLimits.json : rawLimits) || []);
      setEditLevel(null);
    } catch {
      toast.error("저장 실패");
    } finally {
      setSaving(false);
    }
  };

  const defaultLevels = [0, 1, 2, 3, 4, 5];
  const allLevels = Array.from(new Set([...defaultLevels, ...limits.map(l => l.level)])).sort((a, b) => a - b);

  return (
    <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-5">
      <h3 className="text-sm font-display font-semibold text-white mb-4 flex items-center gap-2">
        <Sliders className="w-4 h-4 text-yellow-400" />
        레벨별 구독 한도 관리
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[oklch(0.5_0.02_260)] text-xs border-b border-[oklch(0.18_0.025_260)]">
              <th className="text-left p-2">레벨</th>
              <th className="text-right p-2">최대 투자(₮)</th>
              <th className="text-right p-2">최대 구독 수</th>
              <th className="text-right p-2">추천 보너스(%)</th>
              <th className="text-left p-2">설명</th>
              <th className="text-center p-2">액션</th>
            </tr>
          </thead>
          <tbody>
            {allLevels.map(level => {
              const existing = limits.find(l => l.level === level);
              const isEditing = editLevel === level;
              return (
                <tr key={level} className="border-b border-[oklch(0.15_0.02_260)] hover:bg-[oklch(0.14_0.02_260)]">
                  <td className="p-2">
                    <Badge className="bg-yellow-500/20 text-yellow-300 border-yellow-500/30 text-xs">Lv.{level}</Badge>
                  </td>
                  <td className="p-2 text-right">
                    {isEditing ? (
                      <Input type="number" value={editData.maxInvestment} onChange={e => setEditData({ ...editData, maxInvestment: e.target.value })}
                        className="w-32 h-7 text-xs bg-[#0a0a14] border-gray-700 text-white text-right ml-auto" />
                    ) : (
                      <span className="text-white font-mono">{existing ? parseFloat(existing.maxInvestment).toLocaleString() : "–"}</span>
                    )}
                  </td>
                  <td className="p-2 text-right">
                    {isEditing ? (
                      <Input type="number" value={editData.maxSubscriptions} onChange={e => setEditData({ ...editData, maxSubscriptions: parseInt(e.target.value) || 0 })}
                        className="w-20 h-7 text-xs bg-[#0a0a14] border-gray-700 text-white text-right ml-auto" />
                    ) : (
                      <span className="text-white">{existing?.maxSubscriptions ?? "–"}</span>
                    )}
                  </td>
                  <td className="p-2 text-right">
                    {isEditing ? (
                      <Input type="number" step="0.5" value={editData.referralBonusRate} onChange={e => setEditData({ ...editData, referralBonusRate: e.target.value })}
                        className="w-20 h-7 text-xs bg-[#0a0a14] border-gray-700 text-white text-right ml-auto" />
                    ) : (
                      <span className="text-green-400 font-mono">{existing?.referralBonusRate ? `${parseFloat(existing.referralBonusRate)}%` : "0%"}</span>
                    )}
                  </td>
                  <td className="p-2">
                    {isEditing ? (
                      <Input value={editData.description} onChange={e => setEditData({ ...editData, description: e.target.value })}
                        placeholder="레벨 설명" className="h-7 text-xs bg-[#0a0a14] border-gray-700 text-white" />
                    ) : (
                      <span className="text-[oklch(0.55_0.02_260)] text-xs">{existing?.description || "–"}</span>
                    )}
                  </td>
                  <td className="p-2 text-center">
                    {isEditing ? (
                      <div className="flex gap-1 justify-center">
                        <Button size="sm" className="h-7 px-2 bg-green-600 hover:bg-green-700 text-xs" onClick={() => handleSave(level)} disabled={saving || isDemo}>
                          <Check className="w-3 h-3" />
                        </Button>
                        <Button size="sm" variant="outline" className="h-7 px-2 text-xs border-gray-700" onClick={() => setEditLevel(null)}>
                          <RotateCcw className="w-3 h-3" />
                        </Button>
                      </div>
                    ) : (
                      <Button size="sm" variant="outline" className="h-7 px-2 text-xs border-gray-700 text-gray-400 hover:text-white"
                        onClick={() => {
                          setEditLevel(level);
                          setEditData({
                            maxInvestment: existing?.maxInvestment || "10000",
                            maxSubscriptions: existing?.maxSubscriptions ?? 5,
                            referralBonusRate: existing?.referralBonusRate || "0",
                            description: existing?.description || "",
                          });
                        }}>
                        수정
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
