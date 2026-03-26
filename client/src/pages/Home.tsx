import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Zap, Shield, TrendingUp, Users, Globe, ChevronRight,
  Menu, X, ExternalLink, CheckCircle, ArrowRight,
  Bot, Cpu, Activity, BarChart3, Lock, Star, ChevronDown
} from "lucide-react";
import { homeTranslations, homeLangOptions, type HomeLang } from "@/i18n/homeTranslations";
import { toast } from "sonner";
import { useAccount } from "wagmi";
import { WalletConnectModal, WalletStatus } from "@/components/WalletConnectModal";

// ─── Smooth Scroll Helper ──────────────────────────────────────────────────────
function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

// ─── Language Hook ─────────────────────────────────────────────────────────────
function useHomeLang() {
  const [lang, setLangState] = useState<HomeLang>(() => {
    const saved = localStorage.getItem("xplaybot-lang") as HomeLang | null;
    return saved && ["en", "ko", "zh", "ja"].includes(saved) ? saved : "ko";
  });

  const setLang = (l: HomeLang) => {
    localStorage.setItem("xplaybot-lang", l);
    setLangState(l);
  };

  const t = homeTranslations[lang];
  return { lang, setLang, t };
}

// ─── Language Switcher ─────────────────────────────────────────────────────────
function LangSwitcher({ lang, setLang }: { lang: HomeLang; setLang: (l: HomeLang) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = homeLangOptions.find((o) => o.code === lang)!;

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[oklch(0.35_0.1_25)] text-[oklch(0.8_0.02_260)] hover:border-[oklch(0.55_0.22_25)] hover:text-white transition-all text-sm"
      >
        <span>{current.flag}</span>
        <span className="hidden sm:inline">{current.label}</span>
        <ChevronDown className="w-3 h-3 opacity-60" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-36 bg-[oklch(0.12_0.022_260)] border border-[oklch(0.25_0.035_260)] rounded-xl shadow-2xl z-50 overflow-hidden">
          {homeLangOptions.map((opt) => (
            <button
              key={opt.code}
              onClick={() => { setLang(opt.code); setOpen(false); }}
              className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors ${
                lang === opt.code
                  ? "bg-[oklch(0.55_0.22_25/0.2)] text-white"
                  : "text-[oklch(0.7_0.02_260)] hover:bg-[oklch(0.18_0.025_260)] hover:text-white"
              }`}
            >
              <span className="text-base">{opt.flag}</span>
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Navigation ────────────────────────────────────────────────────────────────
function Navbar({ lang, setLang }: { lang: HomeLang; setLang: (l: HomeLang) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [, navigate] = useLocation();
  const t = homeTranslations[lang].nav;
  const { isConnected } = useAccount();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navItems = [
    { key: "products", label: t.products },
    { key: "features", label: t.features },
    { key: "faq", label: t.faq },
    { key: "guide", label: t.guide },
  ];

  const handleNavClick = (e: React.MouseEvent, key: string) => {
    e.preventDefault();
    scrollToSection(key);
    setIsOpen(false);
  };

  return (
    <>
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      scrolled ? "bg-[oklch(0.08_0.015_260/0.95)] backdrop-blur-xl border-b border-[oklch(0.22_0.035_260)]" : "bg-transparent"
    }`}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center glow-red">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="font-display text-xl font-bold text-gradient-red">XPlayBot</span>
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-8">
            {navItems.map((item) => (
              <button
                key={item.key}
                onClick={(e) => handleNavClick(e, item.key)}
                className="text-sm text-[oklch(0.7_0.02_260)] hover:text-white transition-colors duration-200 bg-transparent border-0 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* CTA Buttons */}
          <div className="hidden md:flex items-center gap-3">
            <LangSwitcher lang={lang} setLang={setLang} />
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/admin/login")}
              className="border-[oklch(0.35_0.1_25)] text-[oklch(0.8_0.02_260)] hover:bg-[oklch(0.55_0.22_25/0.1)] hover:text-white hover:border-[oklch(0.55_0.22_25)]"
            >
              {t.admin}
            </Button>
            {isConnected ? (
              <WalletStatus />
            ) : (
              <Button
                size="sm"
                onClick={() => setWalletModalOpen(true)}
                className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white border-0 glow-red"
              >
                {t.connectWallet}
              </Button>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            className="md:hidden text-white p-2"
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="md:hidden py-4 border-t border-[oklch(0.22_0.035_260)]">
            <div className="flex flex-col gap-4">
              {navItems.map((item) => (
                <button
                  key={item.key}
                  onClick={(e) => handleNavClick(e, item.key)}
                  className="text-sm text-[oklch(0.7_0.02_260)] hover:text-white px-2 bg-transparent border-0 cursor-pointer text-left"
                >
                  {item.label}
                </button>
              ))}
              <div className="flex flex-col gap-2 pt-2">
                <div className="px-2">
                  <LangSwitcher lang={lang} setLang={setLang} />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { navigate("/admin/login"); setIsOpen(false); }}
                  className="w-full border-[oklch(0.35_0.1_25)] text-[oklch(0.8_0.02_260)]"
                >
                  {t.adminLogin}
                </Button>
                {isConnected ? (
                  <div className="px-2">
                    <WalletStatus onDisconnect={() => setIsOpen(false)} />
                  </div>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => { setWalletModalOpen(true); setIsOpen(false); }}
                    className="w-full bg-gradient-to-r from-red-600 to-red-700 text-white border-0"
                  >
                    {t.connectWallet}
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
    <WalletConnectModal open={walletModalOpen} onClose={() => setWalletModalOpen(false)} />
    </>
  );
}

// ─── Animated Counter ──────────────────────────────────────────────────────────
function AnimatedCounter({ end, suffix = "", prefix = "" }: { end: number; suffix?: string; prefix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true;
          let start = 0;
          const duration = 2000;
          const step = end / (duration / 16);
          const timer = setInterval(() => {
            start += step;
            if (start >= end) {
              setCount(end);
              clearInterval(timer);
            } else {
              setCount(Math.floor(start));
            }
          }, 16);
        }
      },
      { threshold: 0.5 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [end]);

  return (
    <span ref={ref}>
      {prefix}{count.toLocaleString()}{suffix}
    </span>
  );
}

// ─── Hero Section ──────────────────────────────────────────────────────────────
function HeroSection({ lang }: { lang: HomeLang }) {
  const t = homeTranslations[lang].hero;

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
      <div className="absolute inset-0 bg-grid opacity-30" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[oklch(0.08_0.015_260/0.5)] to-[oklch(0.08_0.015_260)]" />
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-[oklch(0.55_0.22_25/0.08)] blur-[100px] pointer-events-none" />

      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl text-center">
        <Badge className="mb-6 bg-[oklch(0.55_0.22_25/0.15)] text-[oklch(0.75_0.22_25)] border border-[oklch(0.55_0.22_25/0.3)] px-4 py-1.5 text-xs font-medium tracking-wider uppercase">
          {t.badge}
        </Badge>

        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-display font-bold mb-6 leading-tight">
          <span className="text-white">{t.title1}</span>
          <br />
          <span className="text-gradient-red">{t.title2}</span>
          <br />
          <span className="text-white">{t.title3}</span>
        </h1>

        <p className="text-lg sm:text-xl text-[oklch(0.65_0.02_260)] max-w-2xl mx-auto mb-10 leading-relaxed font-body">
          {t.desc}
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
          <Button
            size="lg"
            onClick={() => scrollToSection("products")}
            className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white border-0 glow-red px-8 py-6 text-base font-semibold"
          >
            <Zap className="w-5 h-5 mr-2" />
            {t.startTrading}
          </Button>
          <Button
            variant="outline"
            size="lg"
            onClick={() => scrollToSection("guide")}
            className="border-[oklch(0.35_0.1_25)] text-[oklch(0.8_0.02_260)] hover:bg-[oklch(0.55_0.22_25/0.1)] hover:text-white hover:border-[oklch(0.55_0.22_25)] px-8 py-6 text-base"
          >
            <ExternalLink className="w-5 h-5 mr-2" />
            {t.viewDocs}
          </Button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
          {[
            { label: t.stats.totalUsers, value: 467, suffix: "+" },
            { label: t.stats.totalVolume, value: 104327, prefix: "$", suffix: "" },
            { label: t.stats.dailyRoi, value: 1.5, suffix: "%" },
            { label: t.stats.countries, value: 12, suffix: "+" },
          ].map((stat) => (
            <div key={stat.label} className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl p-4 backdrop-blur-sm">
              <div className="text-2xl sm:text-3xl font-display font-bold text-gradient-red">
                <AnimatedCounter end={stat.value} suffix={stat.suffix} prefix={stat.prefix || ""} />
              </div>
              <div className="text-xs text-[oklch(0.55_0.02_260)] mt-1 font-body">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 animate-bounce">
        <div className="w-px h-8 bg-gradient-to-b from-[oklch(0.55_0.22_25)] to-transparent" />
        <div className="w-2 h-2 rounded-full bg-[oklch(0.55_0.22_25)]" />
      </div>
    </section>
  );
}

// ─── Bot Products Section ──────────────────────────────────────────────────────
function ProductsSection({ lang }: { lang: HomeLang }) {
  const t = homeTranslations[lang].products;

  const products = [
    {
      id: "sprint",
      name: "Sprint Bot",
      nameKo: "스프린트 봇",
      icon: <Zap className="w-8 h-8" />,
      badge: t.popular,
      badgeColor: "bg-[oklch(0.55_0.22_25/0.2)] text-[oklch(0.75_0.22_25)] border-[oklch(0.55_0.22_25/0.3)]",
      minAmount: "100",
      maxAmount: "9,999",
      dailyRoi: "1.5%",
      cycleDays: 30,
      totalRoi: "45%",
      features: t.sprintFeatures,
      color: "from-red-600/20 to-red-800/10",
      borderColor: "border-red-500/30",
      glowColor: "hover:border-red-500/60 hover:shadow-[0_0_30px_oklch(0.55_0.22_25/0.2)]",
    },
    {
      id: "velocity",
      name: "Velocity Bot",
      nameKo: "벨로시티 봇",
      icon: <Cpu className="w-8 h-8" />,
      badge: t.premium,
      badgeColor: "bg-orange-500/20 text-orange-400 border-orange-500/30",
      minAmount: "10,000",
      maxAmount: "99,999",
      dailyRoi: "2.0%",
      cycleDays: 60,
      totalRoi: "120%",
      features: t.velocityFeatures,
      color: "from-orange-600/20 to-orange-800/10",
      borderColor: "border-orange-500/30",
      glowColor: "hover:border-orange-500/60 hover:shadow-[0_0_30px_oklch(0.65_0.2_45/0.2)]",
    },
  ];

  return (
    <section id="products" className="py-24 relative">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="text-center mb-16">
          <Badge className="mb-4 bg-[oklch(0.55_0.22_25/0.15)] text-[oklch(0.75_0.22_25)] border border-[oklch(0.55_0.22_25/0.3)] px-4 py-1.5 text-xs uppercase tracking-wider">
            {t.badge}
          </Badge>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold text-white mb-4">
            {t.title}<span className="text-gradient-red">{t.titleHighlight}</span>
          </h2>
          <p className="text-[oklch(0.65_0.02_260)] max-w-2xl mx-auto text-lg">
            {t.subtitle}
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {products.map((product) => (
            <div
              key={product.id}
              className={`relative bg-gradient-to-br ${product.color} border ${product.borderColor} ${product.glowColor} rounded-2xl p-8 transition-all duration-300 hover-lift`}
            >
              <div className="flex items-start justify-between mb-6">
                <div className="text-[oklch(0.75_0.22_25)] p-3 rounded-xl bg-[oklch(0.55_0.22_25/0.1)] border border-[oklch(0.55_0.22_25/0.2)]">
                  {product.icon}
                </div>
                <Badge className={`${product.badgeColor} border text-xs font-medium`}>
                  {product.badge}
                </Badge>
              </div>

              <h3 className="text-2xl font-display font-bold text-white mb-1">{product.name}</h3>
              <p className="text-[oklch(0.55_0.02_260)] text-sm mb-6">{product.nameKo}</p>

              <div className="grid grid-cols-3 gap-4 mb-6 p-4 bg-[oklch(0.08_0.015_260/0.5)] rounded-xl border border-[oklch(0.22_0.035_260)]">
                <div className="text-center">
                  <div className="text-xl font-display font-bold text-gradient-red">{product.dailyRoi}</div>
                  <div className="text-xs text-[oklch(0.5_0.02_260)] mt-1">{t.dailyRoi}</div>
                </div>
                <div className="text-center border-x border-[oklch(0.22_0.035_260)]">
                  <div className="text-xl font-display font-bold text-white">{product.cycleDays}d</div>
                  <div className="text-xs text-[oklch(0.5_0.02_260)] mt-1">{t.cycle}</div>
                </div>
                <div className="text-center">
                  <div className="text-xl font-display font-bold text-green-400">{product.totalRoi}</div>
                  <div className="text-xs text-[oklch(0.5_0.02_260)] mt-1">{t.totalRoi}</div>
                </div>
              </div>

              <div className="flex items-center justify-between mb-6 text-sm">
                <span className="text-[oklch(0.55_0.02_260)]">{t.investmentRange}</span>
                <span className="text-white font-medium">${product.minAmount} – ${product.maxAmount}</span>
              </div>

              <ul className="space-y-2 mb-8">
                {product.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2 text-sm text-[oklch(0.75_0.02_260)]">
                    <CheckCircle className="w-4 h-4 text-[oklch(0.55_0.22_25)] flex-shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>

              <Button
                onClick={() => scrollToSection("guide")}
                className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white border-0 font-semibold"
              >
                {t.getStarted} <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Features Section ──────────────────────────────────────────────────────────
function FeaturesSection({ lang }: { lang: HomeLang }) {
  const t = homeTranslations[lang].features;

  const icons = [
    <Shield className="w-6 h-6" />,
    <Zap className="w-6 h-6" />,
    <TrendingUp className="w-6 h-6" />,
    <Users className="w-6 h-6" />,
    <Globe className="w-6 h-6" />,
    <Lock className="w-6 h-6" />,
  ];

  return (
    <section id="features" className="py-24 relative">
      <div className="absolute inset-0 bg-[oklch(0.1_0.018_260/0.5)]" />
      <div className="relative container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold text-white mb-4">
            {t.title}<span className="text-gradient-red">{t.titleHighlight}</span>
          </h2>
          <p className="text-[oklch(0.65_0.02_260)] max-w-2xl mx-auto text-lg">
            {t.subtitle}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {t.items.map((feature, idx) => (
            <div
              key={feature.title}
              className="group bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] hover:border-[oklch(0.55_0.22_25/0.4)] rounded-xl p-6 transition-all duration-300 hover-lift"
            >
              <div className="w-12 h-12 rounded-xl bg-[oklch(0.55_0.22_25/0.1)] border border-[oklch(0.55_0.22_25/0.2)] flex items-center justify-center text-[oklch(0.65_0.22_25)] mb-4 group-hover:bg-[oklch(0.55_0.22_25/0.2)] transition-colors">
                {icons[idx]}
              </div>
              <h3 className="text-lg font-display font-semibold text-white mb-2">{feature.title}</h3>
              <p className="text-sm text-[oklch(0.6_0.02_260)] leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Live Feed Section ─────────────────────────────────────────────────────────
function LiveFeedSection({ lang }: { lang: HomeLang }) {
  const t = homeTranslations[lang].live;
  const [transactions, setTransactions] = useState([
    { id: 1, user: "0x76ab****e7c2", amount: "1,250.00", type: "Sprint Bot", country: "🇰🇷", time: "2s ago" },
    { id: 2, user: "0xae8f****3b4a", amount: "5,000.00", type: "Velocity Bot", country: "🇻🇳", time: "15s ago" },
    { id: 3, user: "0x8c6c****ed49", amount: "800.00", type: "Sprint Bot", country: "🇰🇷", time: "32s ago" },
    { id: 4, user: "0x0ea7****20af", amount: "12,500.00", type: "Velocity Bot", country: "🇺🇸", time: "1m ago" },
    { id: 5, user: "0xe2b2****4bb6", amount: "3,200.00", type: "Sprint Bot", country: "🇯🇵", time: "2m ago" },
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
      const countries = ["🇰🇷", "🇻🇳", "🇺🇸", "🇯🇵", "🇨🇳", "🇸🇬"];
      const types = ["Sprint Bot", "Velocity Bot"];
      const newTx = {
        id: Date.now(),
        user: `0x${Math.random().toString(16).slice(2, 6)}****${Math.random().toString(16).slice(2, 6)}`,
        amount: (Math.random() * 10000 + 100).toFixed(2),
        type: types[Math.floor(Math.random() * types.length)],
        country: countries[Math.floor(Math.random() * countries.length)],
        time: t.justNow,
      };
      setTransactions((prev) => [newTx, ...prev.slice(0, 4)]);
    }, 3000);
    return () => clearInterval(interval);
  }, [t.justNow]);

  return (
    <section className="py-24 relative overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-white">
              {t.title}<span className="text-gradient-red">{t.titleHighlight}</span>
            </h2>
            <p className="text-[oklch(0.55_0.02_260)] text-sm mt-1">{t.subtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-green-400 text-sm font-medium">{t.liveLabel}</span>
          </div>
        </div>

        <div className="space-y-3">
          {transactions.map((tx) => (
            <div
              key={tx.id}
              className="flex items-center justify-between bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl px-5 py-4 animate-slide-up"
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl">{tx.country}</span>
                <div>
                  <div className="text-sm font-medium text-white font-mono">{tx.user}</div>
                  <div className="text-xs text-[oklch(0.5_0.02_260)]">{tx.type}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold text-green-400">+${tx.amount}</div>
                <div className="text-xs text-[oklch(0.5_0.02_260)]">{tx.time}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── FAQ Section ──────────────────────────────────────────────────────────────
function FAQSection({ lang }: { lang: HomeLang }) {
  const t = homeTranslations[lang].faq;

  return (
    <section id="faq" className="py-24 relative">
      <div className="absolute inset-0 bg-[oklch(0.1_0.018_260/0.3)]" />
      <div className="relative container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold text-white mb-4">
            {t.title}<span className="text-gradient-red">{t.titleHighlight}</span>
          </h2>
          <p className="text-[oklch(0.65_0.02_260)] text-lg">
            {t.subtitle}
          </p>
        </div>

        <Accordion type="single" collapsible className="space-y-3">
          {t.items.map((faq, i) => (
            <AccordionItem
              key={i}
              value={`item-${i}`}
              className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] rounded-xl px-6 data-[state=open]:border-[oklch(0.55_0.22_25/0.4)] transition-colors"
            >
              <AccordionTrigger className="text-white font-medium text-left hover:no-underline py-5 font-body">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-[oklch(0.65_0.02_260)] pb-5 leading-relaxed font-body">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

// ─── Guide Section ─────────────────────────────────────────────────────────────
function GuideSection({ lang }: { lang: HomeLang }) {
  const t = homeTranslations[lang].guide;

  return (
    <section id="guide" className="py-24 relative">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold text-white mb-4">
            {t.title}<span className="text-gradient-red">{t.titleHighlight}</span>
          </h2>
          <p className="text-[oklch(0.65_0.02_260)] text-lg max-w-2xl mx-auto">
            {t.subtitle}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {t.steps.map((step, i) => (
            <div key={i} className="relative">
              {i < t.steps.length - 1 && (
                <div className="hidden lg:block absolute top-8 left-full w-full h-px bg-gradient-to-r from-[oklch(0.55_0.22_25/0.5)] to-transparent z-10" />
              )}
              <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] hover:border-[oklch(0.55_0.22_25/0.4)] rounded-xl p-6 transition-all duration-300 hover-lift">
                <div className="text-4xl font-display font-bold text-gradient-red mb-4">0{i + 1}</div>
                <h3 className="text-lg font-display font-semibold text-white mb-2">{step.title}</h3>
                <p className="text-sm text-[oklch(0.6_0.02_260)] leading-relaxed">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Footer ────────────────────────────────────────────────────────────────────
function Footer({ lang }: { lang: HomeLang }) {
  const t = homeTranslations[lang].footer;
  const nav = homeTranslations[lang].nav;

  return (
    <footer className="border-t border-[oklch(0.22_0.035_260)] py-12">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <span className="font-display text-xl font-bold text-gradient-red">XPlayBot</span>
            </div>
            <p className="text-sm text-[oklch(0.55_0.02_260)] max-w-xs leading-relaxed">
              {t.desc}
            </p>
          </div>

          <div>
            <h4 className="font-display font-semibold text-white mb-4 text-sm uppercase tracking-wider">{t.platform}</h4>
            <ul className="space-y-2">
              {["Sprint Bot", "Velocity Bot", nav.products, nav.guide].map((item) => (
                <li key={item}>
                  <a href="#" className="text-sm text-[oklch(0.55_0.02_260)] hover:text-white transition-colors">{item}</a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold text-white mb-4 text-sm uppercase tracking-wider">{t.community}</h4>
            <ul className="space-y-2">
              {["Telegram", "Twitter", "Discord", "Support"].map((item) => (
                <li key={item}>
                  <a href="#" className="text-sm text-[oklch(0.55_0.02_260)] hover:text-white transition-colors">{item}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-[oklch(0.22_0.035_260)] pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-[oklch(0.45_0.02_260)]">{t.copyright}</p>
          <p className="text-xs text-[oklch(0.45_0.02_260)]">{t.disclaimer}</p>
        </div>
      </div>
    </footer>
  );
}

// ─── Main Export ───────────────────────────────────────────────────────────────
export default function Home() {
  const { lang, setLang } = useHomeLang();

  return (
    <div className="min-h-screen bg-[oklch(0.08_0.015_260)] text-white">
      <Navbar lang={lang} setLang={setLang} />
      <HeroSection lang={lang} />
      <ProductsSection lang={lang} />
      <FeaturesSection lang={lang} />
      <LiveFeedSection lang={lang} />
      <FAQSection lang={lang} />
      <GuideSection lang={lang} />
      <Footer lang={lang} />
    </div>
  );
}
