import { useState, useMemo } from "react";

interface SimLang {
  badge: string;
  title: string;
  titleHighlight: string;
  subtitle: string;
  minerType: string;
  solo: string;
  combo: string;
  soloDesc: string;
  comboDesc: string;
  xusdAmount: string;
  usdtAmount: string;
  usdtNote: string;
  dailyRate: string;
  dailyXP: string;
  monthlyXP: string;
  yearlyXP: string;
  priceScenario: string;
  scenarioLabel: (price: number) => string;
  dailyIncome: string;
  monthlyIncome: string;
  yearlyIncome: string;
  roi: string;
  totalInvest: string;
  breakeven: string;
  breakevenDays: (days: number) => string;
  note: string;
  calculate: string;
  inputPlaceholder: string;
  usdtPlaceholder: string;
}

const LANGS: Record<string, SimLang> = {
  ko: {
    badge: "⛏ 채굴기 수익 시뮬레이터",
    title: "내 수익을 ",
    titleHighlight: "미리 계산해보세요",
    subtitle: "XUSD 투입 금액을 입력하면 일일 XP 채굴량과 XP 가격 시나리오별 예상 수익을 확인할 수 있습니다.",
    minerType: "채굴기 타입 선택",
    solo: "단독 채굴기",
    combo: "합성 채굴기",
    soloDesc: "XUSD만 투입 · 매일 0.5% XP 채굴",
    comboDesc: "XUSD + USDT 투입 · 매일 1% XP 채굴",
    xusdAmount: "XUSD 투입 금액",
    usdtAmount: "USDT 추가 투입 금액",
    usdtNote: "합성 채굴기는 XUSD와 동일 금액의 USDT를 함께 투입합니다.",
    dailyRate: "일일 채굴률",
    dailyXP: "일일 XP 채굴량",
    monthlyXP: "월간 XP 채굴량",
    yearlyXP: "연간 XP 채굴량",
    priceScenario: "XP 가격 시나리오별 수익",
    scenarioLabel: (price: number) => `XP = $${price}`,
    dailyIncome: "일일 수익",
    monthlyIncome: "월간 수익",
    yearlyIncome: "연간 수익",
    roi: "연간 ROI",
    totalInvest: "총 투자금",
    breakeven: "손익분기점",
    breakevenDays: (days: number) => `약 ${days}일`,
    note: "※ 시뮬레이션은 XP 가격이 고정된 경우를 가정합니다. 실제 수익은 XP 가격 변동에 따라 달라질 수 있습니다.",
    calculate: "계산하기",
    inputPlaceholder: "예: 1000",
    usdtPlaceholder: "XUSD와 동일 금액 자동 입력",
  },
  en: {
    badge: "⛏ Mining Profit Simulator",
    title: "Calculate Your ",
    titleHighlight: "Expected Returns",
    subtitle: "Enter your XUSD investment to see daily XP mining output and projected profits across price scenarios.",
    minerType: "Select Miner Type",
    solo: "Solo Miner",
    combo: "Combo Miner",
    soloDesc: "XUSD only · Mine 0.5% XP daily",
    comboDesc: "XUSD + USDT · Mine 1% XP daily",
    xusdAmount: "XUSD Investment",
    usdtAmount: "USDT Co-investment",
    usdtNote: "Combo Miner requires equal USDT alongside XUSD.",
    dailyRate: "Daily Mining Rate",
    dailyXP: "Daily XP Mined",
    monthlyXP: "Monthly XP Mined",
    yearlyXP: "Yearly XP Mined",
    priceScenario: "Profit by XP Price Scenario",
    scenarioLabel: (price: number) => `XP = $${price}`,
    dailyIncome: "Daily Income",
    monthlyIncome: "Monthly Income",
    yearlyIncome: "Yearly Income",
    roi: "Annual ROI",
    totalInvest: "Total Investment",
    breakeven: "Break-even Point",
    breakevenDays: (days: number) => `~${days} days`,
    note: "※ Simulation assumes a fixed XP price. Actual returns may vary with XP price fluctuations.",
    calculate: "Calculate",
    inputPlaceholder: "e.g. 1000",
    usdtPlaceholder: "Auto-filled (same as XUSD)",
  },
  zh: {
    badge: "⛏ 矿机收益模拟器",
    title: "预测您的 ",
    titleHighlight: "挖矿收益",
    subtitle: "输入XUSD投入金额，查看每日XP挖矿量及不同价格情景下的预期收益。",
    minerType: "选择矿机类型",
    solo: "单独矿机",
    combo: "合成矿机",
    soloDesc: "仅投入XUSD · 每日挖矿0.5% XP",
    comboDesc: "投入XUSD + USDT · 每日挖矿1% XP",
    xusdAmount: "XUSD投入金额",
    usdtAmount: "USDT追加投入",
    usdtNote: "合成矿机需要与XUSD等额的USDT一同投入。",
    dailyRate: "每日挖矿率",
    dailyXP: "每日XP挖矿量",
    monthlyXP: "每月XP挖矿量",
    yearlyXP: "每年XP挖矿量",
    priceScenario: "按XP价格情景的收益",
    scenarioLabel: (price: number) => `XP = $${price}`,
    dailyIncome: "每日收益",
    monthlyIncome: "每月收益",
    yearlyIncome: "每年收益",
    roi: "年化ROI",
    totalInvest: "总投资额",
    breakeven: "盈亏平衡点",
    breakevenDays: (days: number) => `约${days}天`,
    note: "※ 模拟假设XP价格固定。实际收益可能因XP价格波动而有所不同。",
    calculate: "计算",
    inputPlaceholder: "例如: 1000",
    usdtPlaceholder: "自动填充（与XUSD相同）",
  },
  ja: {
    badge: "⛏ マイニング収益シミュレーター",
    title: "収益を ",
    titleHighlight: "事前に計算しましょう",
    subtitle: "XUSD投資額を入力すると、日次XPマイニング量とXP価格シナリオ別の予想収益を確認できます。",
    minerType: "マイナータイプを選択",
    solo: "ソロマイナー",
    combo: "コンボマイナー",
    soloDesc: "XUSDのみ投入 · 毎日0.5% XPマイニング",
    comboDesc: "XUSD + USDT投入 · 毎日1% XPマイニング",
    xusdAmount: "XUSD投資額",
    usdtAmount: "USDT追加投資額",
    usdtNote: "コンボマイナーはXUSDと同額のUSDTが必要です。",
    dailyRate: "日次マイニング率",
    dailyXP: "日次XPマイニング量",
    monthlyXP: "月次XPマイニング量",
    yearlyXP: "年次XPマイニング量",
    priceScenario: "XP価格シナリオ別収益",
    scenarioLabel: (price: number) => `XP = $${price}`,
    dailyIncome: "日次収益",
    monthlyIncome: "月次収益",
    yearlyIncome: "年次収益",
    roi: "年間ROI",
    totalInvest: "総投資額",
    breakeven: "損益分岐点",
    breakevenDays: (days: number) => `約${days}日`,
    note: "※ シミュレーションはXP価格が固定されていると仮定しています。実際の収益はXP価格の変動により異なる場合があります。",
    calculate: "計算する",
    inputPlaceholder: "例: 1000",
    usdtPlaceholder: "自動入力（XUSDと同額）",
  },
};

const XP_PRICE_SCENARIOS = [1, 10, 50, 100, 500, 1000];

interface Props {
  lang: string;
}

export default function MiningSimulator({ lang }: Props) {
  const t = LANGS[lang] ?? LANGS["en"];
  const [minerType, setMinerType] = useState<"solo" | "combo">("solo");
  const [xusdInput, setXusdInput] = useState("");

  const xusd = parseFloat(xusdInput) || 0;
  const dailyRate = minerType === "solo" ? 0.005 : 0.01;
  const totalInvest = minerType === "solo" ? xusd : xusd * 2;

  // XP 상장가 1 USDT 기준으로 XP 채굴량 계산
  // XUSD 1개 = 1 USDT 가치 기준
  const dailyXP = useMemo(() => xusd * dailyRate, [xusd, dailyRate]);
  const monthlyXP = useMemo(() => dailyXP * 30, [dailyXP]);
  const yearlyXP = useMemo(() => dailyXP * 365, [dailyXP]);

  const scenarios = useMemo(() =>
    XP_PRICE_SCENARIOS.map((price) => {
      const daily = dailyXP * price;
      const monthly = daily * 30;
      const yearly = daily * 365;
      const roi = totalInvest > 0 ? ((yearly / totalInvest) * 100) : 0;
      const breakeven = totalInvest > 0 && daily > 0 ? Math.ceil(totalInvest / daily) : 0;
      return { price, daily, monthly, yearly, roi, breakeven };
    }),
    [dailyXP, totalInvest]
  );

  const [activeScenario, setActiveScenario] = useState(0);
  const current = scenarios[activeScenario];

  const fmt = (n: number) =>
    n >= 1_000_000_000
      ? `$${(n / 1_000_000_000).toFixed(2)}B`
      : n >= 1_000_000
      ? `$${(n / 1_000_000).toFixed(2)}M`
      : n >= 1_000
      ? `$${(n / 1_000).toFixed(2)}K`
      : `$${n.toFixed(2)}`;

  const fmtXP = (n: number) =>
    n >= 1_000_000
      ? `${(n / 1_000_000).toFixed(2)}M XP`
      : n >= 1_000
      ? `${(n / 1_000).toFixed(2)}K XP`
      : `${n.toFixed(4)} XP`;

  return (
    <section className="py-24 relative overflow-hidden">
      {/* background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, #080612 0%, #0d0a1f 50%, #080612 100%)" }} />
        <div className="absolute top-1/3 left-1/4 w-96 h-96 rounded-full opacity-10 blur-3xl" style={{ background: "radial-gradient(circle, #7c3aed, transparent)" }} />
        <div className="absolute bottom-1/3 right-1/4 w-80 h-80 rounded-full opacity-10 blur-3xl" style={{ background: "radial-gradient(circle, #2563eb, transparent)" }} />
      </div>

      <div className="container relative z-10 max-w-5xl mx-auto px-4">
        {/* header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-purple-500/30 bg-purple-500/10 text-purple-300 text-sm font-medium mb-6">
            {t.badge}
          </div>
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            {t.title}
            <span className="text-transparent bg-clip-text" style={{ backgroundImage: "linear-gradient(135deg, #7c3aed, #2563eb)" }}>
              {t.titleHighlight}
            </span>
          </h2>
          <p className="text-gray-400 max-w-2xl mx-auto">{t.subtitle}</p>
        </div>

        <div className="grid md:grid-cols-2 gap-8">
          {/* ── 입력 패널 ── */}
          <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm p-6 flex flex-col gap-6">
            {/* 채굴기 타입 */}
            <div>
              <p className="text-sm text-gray-400 mb-3">{t.minerType}</p>
              <div className="grid grid-cols-2 gap-3">
                {(["solo", "combo"] as const).map((type) => (
                  <button
                    key={type}
                    onClick={() => setMinerType(type)}
                    className={`rounded-xl p-4 border text-left transition-all ${
                      minerType === type
                        ? "border-purple-500 bg-purple-500/20"
                        : "border-white/10 bg-white/5 hover:border-white/20"
                    }`}
                  >
                    <div className="font-semibold text-white text-sm mb-1">
                      {type === "solo" ? t.solo : t.combo}
                    </div>
                    <div className="text-xs text-gray-400">
                      {type === "solo" ? t.soloDesc : t.comboDesc}
                    </div>
                    <div className={`mt-2 text-xs font-bold ${minerType === type ? "text-purple-300" : "text-gray-500"}`}>
                      {type === "solo" ? "0.5% / day" : "1.0% / day"}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* XUSD 입력 */}
            <div>
              <label className="text-sm text-gray-400 block mb-2">{t.xusdAmount}</label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  value={xusdInput}
                  onChange={(e) => setXusdInput(e.target.value)}
                  placeholder={t.inputPlaceholder}
                  className="w-full rounded-xl border border-white/10 bg-white/5 text-white px-4 py-3 pr-20 focus:outline-none focus:border-purple-500 transition-colors placeholder:text-gray-600"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-purple-300 font-semibold text-sm">XUSD</span>
              </div>
            </div>

            {/* USDT (합성 채굴기) */}
            {minerType === "combo" && (
              <div>
                <label className="text-sm text-gray-400 block mb-2">{t.usdtAmount}</label>
                <div className="relative">
                  <input
                    type="text"
                    readOnly
                    value={xusdInput ? xusdInput : ""}
                    placeholder={t.usdtPlaceholder}
                    className="w-full rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-300 px-4 py-3 pr-20 cursor-not-allowed"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-blue-300 font-semibold text-sm">USDT</span>
                </div>
                <p className="text-xs text-gray-500 mt-2">{t.usdtNote}</p>
              </div>
            )}

            {/* 채굴 요약 */}
            {xusd > 0 && (
              <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-400">{t.dailyRate}</span>
                  <span className="text-purple-300 font-bold">{(dailyRate * 100).toFixed(1)}%</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-400">{t.dailyXP}</span>
                  <span className="text-white font-semibold">{fmtXP(dailyXP)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-400">{t.monthlyXP}</span>
                  <span className="text-white font-semibold">{fmtXP(monthlyXP)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-400">{t.yearlyXP}</span>
                  <span className="text-green-400 font-bold">{fmtXP(yearlyXP)}</span>
                </div>
                <div className="pt-2 border-t border-white/10 flex justify-between items-center">
                  <span className="text-sm text-gray-400">{t.totalInvest}</span>
                  <span className="text-yellow-300 font-bold">${totalInvest.toLocaleString()} USDT</span>
                </div>
              </div>
            )}
          </div>

          {/* ── 시나리오 패널 ── */}
          <div className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm p-6 flex flex-col gap-5">
            <p className="text-sm text-gray-400">{t.priceScenario}</p>

            {/* 시나리오 탭 */}
            <div className="grid grid-cols-3 gap-2">
              {XP_PRICE_SCENARIOS.map((price, i) => (
                <button
                  key={price}
                  onClick={() => setActiveScenario(i)}
                  className={`rounded-xl py-2 text-sm font-semibold border transition-all ${
                    activeScenario === i
                      ? "border-blue-500 bg-blue-500/20 text-blue-300"
                      : "border-white/10 bg-white/5 text-gray-400 hover:border-white/20"
                  }`}
                >
                  ${price}
                </button>
              ))}
            </div>

            {/* 시나리오 결과 */}
            {xusd > 0 ? (
              <div className="flex-1 space-y-4">
                {/* 주요 수치 */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
                    <div className="text-xs text-gray-500 mb-1">{t.dailyIncome}</div>
                    <div className="text-lg font-bold text-green-400">{fmt(current.daily)}</div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
                    <div className="text-xs text-gray-500 mb-1">{t.monthlyIncome}</div>
                    <div className="text-lg font-bold text-blue-400">{fmt(current.monthly)}</div>
                  </div>
                </div>

                <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 p-4 text-center">
                  <div className="text-xs text-gray-500 mb-1">{t.yearlyIncome}</div>
                  <div className="text-2xl font-bold text-transparent bg-clip-text" style={{ backgroundImage: "linear-gradient(135deg, #a855f7, #3b82f6)" }}>
                    {fmt(current.yearly)}
                  </div>
                </div>

                {/* ROI + 손익분기 */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-4 text-center">
                    <div className="text-xs text-gray-500 mb-1">{t.roi}</div>
                    <div className="text-lg font-bold text-yellow-400">{current.roi.toFixed(0)}%</div>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center">
                    <div className="text-xs text-gray-500 mb-1">{t.breakeven}</div>
                    <div className="text-sm font-bold text-orange-400">
                      {current.breakeven > 0 ? t.breakevenDays(current.breakeven) : "—"}
                    </div>
                  </div>
                </div>

                {/* 가격 비교 바 */}
                <div className="space-y-2">
                  {scenarios.map((s, i) => {
                    const maxYearly = Math.max(...scenarios.map((x) => x.yearly));
                    const pct = maxYearly > 0 ? (s.yearly / maxYearly) * 100 : 0;
                    return (
                      <div key={s.price} className="flex items-center gap-3 cursor-pointer" onClick={() => setActiveScenario(i)}>
                        <span className={`text-xs w-12 text-right font-semibold ${activeScenario === i ? "text-blue-300" : "text-gray-500"}`}>
                          ${s.price}
                        </span>
                        <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${pct}%`,
                              background: activeScenario === i
                                ? "linear-gradient(90deg, #7c3aed, #2563eb)"
                                : "rgba(255,255,255,0.2)",
                            }}
                          />
                        </div>
                        <span className={`text-xs w-20 text-right ${activeScenario === i ? "text-white font-semibold" : "text-gray-500"}`}>
                          {fmt(s.yearly)}/yr
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
                <div className="text-5xl mb-4">⛏</div>
                <p className="text-gray-500 text-sm">
                  {lang === "ko" ? "XUSD 금액을 입력하면\n수익이 자동 계산됩니다." :
                   lang === "zh" ? "输入XUSD金额后\n收益将自动计算。" :
                   lang === "ja" ? "XUSD金額を入力すると\n収益が自動計算されます。" :
                   "Enter XUSD amount to\nsee your projected returns."}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* 주의사항 */}
        <p className="text-center text-xs text-gray-600 mt-8">{t.note}</p>
      </div>
    </section>
  );
}
