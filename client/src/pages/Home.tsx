import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
  type CarouselApi,
} from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import {
  Zap, Shield, TrendingUp, Users, Globe, ChevronRight,
  Menu, X, ExternalLink, CheckCircle, ArrowRight,
  Bot, Cpu, Activity, BarChart3, Lock, Star, ChevronDown,
  Gamepad2, Bitcoin, Target, Dice5, Sparkles, Brain,
  ChevronUp, Coins, Trophy, Flame, Play, DollarSign, Eye
} from "lucide-react";
import { homeTranslations, homeLangOptions, type HomeLang } from "@/i18n/homeTranslations";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { toast } from "sonner";
import { useAccount } from "wagmi";
import { WalletConnectModal, WalletStatus } from "@/components/WalletConnectModal";
import { DynamicHeroBackground } from "@/components/DynamicBackground";
import TradingMonitorSection from "@/components/TradingMonitorSection";
import MiningSimulator from "@/components/MiningSimulator";

const XPLAY_LOGO = "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/xplay-logo_cd3b128c.png";

// ─── CDN Image URLs ─────────────────────────────────────────────────────────────
const IMG_HERO_BG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/hero-bg_6c1cd530.jpg";
const IMG_BOT_SPRINT = "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/bot-sprint_c6c5f248.png";
const IMG_BOT_VELOCITY = "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/bot-velocity_7b041e04.png";
const IMG_BOT_TURBO = "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/bot-turbo_b4fc8735.png";
const IMG_GAME_BANNER = "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/game-banner_b8226198.jpg";
const IMG_FUTURE_PRED = "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/future-prediction_6b760464.jpg";
const IMG_BITCOIN_HASH = "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/bitcoin-hash_c3f4bc69.jpg";
const IMG_SPORTS = "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/sports-prediction_0286b3ca.jpg";
const IMG_SLOTS = "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/slots-game_5ecdf96b.jpg";
const IMG_FEATURES_BG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/features-bg_4ac4553b.jpg";
const IMG_REFERRAL = "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/referral-banner_96764e38.jpg";
const IMG_STATS_BG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/stats-bg_435dba53.jpg";
const IMG_SECURITY = "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/security-banner_389d45d6.jpg";
const IMG_AI_BRAIN = "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/ai-brain_477f2d31.png";
const IMG_DASHBOARD = "https://d2xsxph8kpxj0f.cloudfront.net/310519663373200888/PXokMdspU6JqhQBBpgZpDu/dashboard-preview_1e4af166.jpg";

// ─── Smooth Scroll Helper ──────────────────────────────────────────────────────
function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ─── Language Hook ─────────────────────────────────────────────────────────────
const SUPPORTED_LANGS: HomeLang[] = ["en", "ko", "zh", "ja", "vi", "th", "id", "ru", "ar", "es", "pt", "de", "fr", "tr"];
const RTL_LANGS: HomeLang[] = ["ar"];

function detectBrowserLang(): HomeLang {
  const nav = navigator.language || (navigator as any).userLanguage || "";
  const primary = nav.split("-")[0].toLowerCase();
  // Map browser language codes to supported langs
  const map: Record<string, HomeLang> = {
    ko: "ko", kr: "ko",
    zh: "zh", cn: "zh",
    ja: "ja", jp: "ja",
    vi: "vi",
    th: "th",
    id: "id",
    ru: "ru",
    ar: "ar",
    es: "es",
    pt: "pt",
    de: "de",
    fr: "fr",
    tr: "tr",
    en: "en",
  };
  return map[primary] || "en";
}

function useHomeLang() {
  const [lang, setLangState] = useState<HomeLang>(() => {
    const saved = localStorage.getItem("xplaybot-lang") as HomeLang | null;
    if (saved && SUPPORTED_LANGS.includes(saved)) return saved;
    return detectBrowserLang();
  });
  const setLang = (l: HomeLang) => { localStorage.setItem("xplaybot-lang", l); setLangState(l); };
  const t = homeTranslations[lang];
  const isRTL = RTL_LANGS.includes(lang);
  return { lang, setLang, t, isRTL };
}

// ─── Language Switcher ─────────────────────────────────────────────────────────
function LangSwitcher({ lang, setLang }: { lang: HomeLang; setLang: (l: HomeLang) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = homeLangOptions.find((o) => o.code === lang)!;
  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#3a2a6e] text-[#b8a8e8] hover:border-[#7c5cbf] hover:text-white transition-all text-sm">
        <span>{current.flag}</span>
        <span className="hidden sm:inline">{current.label}</span>
        <ChevronDown className="w-3 h-3 opacity-60" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 w-36 bg-[#0d0a1a] border border-[#2a1f4e] rounded-xl shadow-2xl z-50 overflow-hidden">
          {homeLangOptions.map((opt) => (
            <button key={opt.code} onClick={() => { setLang(opt.code); setOpen(false); }}
              className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors ${lang === opt.code ? "bg-[#7c5cbf]/20 text-white" : "text-[#9080c0] hover:bg-[#1a1230] hover:text-white"}`}>
              <span className="text-base">{opt.flag}</span><span>{opt.label}</span>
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
  const [xpPrice, setXpPrice] = useState({ price: 1.0000, change: 8.32 });
  const [, navigate] = useLocation();
  const t = homeTranslations[lang].nav;
  const { isConnected } = useAccount();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setXpPrice(prev => ({
        price: parseFloat((prev.price * (1 + (Math.random() * 0.0008 - 0.0002))).toFixed(4)),
        change: parseFloat(Math.min(Math.max(prev.change + (Math.random() * 0.04 - 0.01), 0.5), 25.0).toFixed(2)),
      }));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { key: "products", label: t.products },
    { key: "games", label: lang === "ko" ? "게임" : lang === "zh" ? "游戏" : lang === "ja" ? "ゲーム" : "Games" },
    { key: "features", label: t.features },
    { key: "faq", label: t.faq, route: "/faq" },
    { key: "blog", label: "Blog", route: "/blog" },
    { key: "guide", label: t.guide },
  ];

  const handleNavClick = (e: React.MouseEvent, key: string, route?: string) => {
    e.preventDefault();
    if (route) {
      navigate(route);
    } else {
      scrollToSection(key);
    }
    setIsOpen(false);
  };

  return (
    <>
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? "bg-[#080612]/95 backdrop-blur-xl border-b border-[#2a1f4e]" : "bg-transparent"}`}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="flex items-center justify-between h-16">
          {/* XPlay Logo */}
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => scrollToSection("hero")}>
            <img src={XPLAY_LOGO} alt="XPlay" className="w-9 h-9 object-contain" />
            <span className="font-bold text-xl bg-gradient-to-r from-[#7dd3fc] via-[#a78bfa] to-[#7c5cbf] bg-clip-text text-transparent">XPlay</span>
          </div>

          {/* CTA Buttons (항상 표시) */}
          <div className="flex items-center gap-2">
            {/* XP 실시간 가격 배지 */}
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold"
              style={{ background: "rgba(232,64,64,0.12)", border: "1px solid rgba(232,64,64,0.3)", color: "#e8eaf6" }}>
              <span style={{ color: "#ffc107" }}>XP</span>
              <span>${xpPrice.price.toFixed(4)}</span>
              <span style={{ color: xpPrice.change >= 0 ? "#4caf50" : "#f44336" }}>
                {xpPrice.change >= 0 ? "▲" : "▼"}{Math.abs(xpPrice.change).toFixed(2)}%
              </span>
            </div>
            <LangSwitcher lang={lang} setLang={setLang} />
            {isConnected ? <WalletStatus /> : (
              <Button size="sm" onClick={() => navigate("/demo")}
                className="bg-gradient-to-r from-[#7c5cbf] to-[#4f8ef7] hover:from-[#9b7fd4] hover:to-[#6ba3f9] text-white border-0 shadow-[0_0_20px_#7c5cbf50] text-xs px-3">
                {t.connectWallet}
              </Button>
            )}
            {/* 햄버거 메뉴 버튼 (PC + 모바일 모두) */}
            <button className="text-white p-2 hover:bg-white/10 rounded-lg transition-colors" onClick={() => setIsOpen(!isOpen)}>
              {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {isOpen && (
          <div className="absolute top-16 right-0 left-0 z-50 bg-[#080612]/98 backdrop-blur-xl border-b border-[#2a1f4e] shadow-2xl">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl py-5">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 mb-4">
                {navItems.map((item) => (
                  <button key={item.key} onClick={(e) => handleNavClick(e, item.key, (item as any).route)}
                    className="text-sm text-[#9080c0] hover:text-white hover:bg-white/5 px-4 py-3 rounded-lg bg-transparent border-0 cursor-pointer text-left transition-colors">
                    {item.label}
                  </button>
                ))}
              </div>
              <div className="border-t border-[#2a1f4e] pt-4 flex flex-col sm:flex-row gap-2">
                <Button size="sm" onClick={() => { navigate("/referral"); setIsOpen(false); }}
                  className="flex-1 bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-white border-0">
                  🎁 {lang === "ko" ? "친구 초대" : lang === "zh" ? "邀请好友" : lang === "ja" ? "友達招待" : "Invite Friends"}
                </Button>
                {!isConnected && (
                  <Button size="sm" onClick={() => { navigate("/demo"); setIsOpen(false); }}
                    className="flex-1 bg-gradient-to-r from-[#7c5cbf] to-[#4f8ef7] text-white border-0">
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
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !hasAnimated.current) {
        hasAnimated.current = true;
        let start = 0;
        const step = end / (2000 / 16);
        const timer = setInterval(() => {
          start += step;
          if (start >= end) { setCount(end); clearInterval(timer); }
          else setCount(Math.floor(start));
        }, 16);
      }
    }, { threshold: 0.5 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [end]);
  return <span ref={ref}>{prefix}{count.toLocaleString()}{suffix}</span>;
}

// ─── Floating Particle ─────────────────────────────────────────────────────────
function FloatingParticles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {Array.from({ length: 20 }).map((_, i) => (
        <div key={i} className="absolute rounded-full opacity-20 animate-pulse"
          style={{
            width: `${Math.random() * 4 + 2}px`,
            height: `${Math.random() * 4 + 2}px`,
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            background: i % 2 === 0 ? "#7c5cbf" : "#4f8ef7",
            animationDelay: `${Math.random() * 3}s`,
            animationDuration: `${Math.random() * 3 + 2}s`,
          }}
        />
      ))}
    </div>
  );
}

// ─── Animated Gradient Mesh Background ─────────────────────────────────────────
function AnimatedMeshBg() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" style={{ zIndex: 0 }}>
      {/* Animated gradient blobs */}
      <div className="absolute w-[600px] h-[600px] rounded-full blur-[150px] opacity-[0.07]"
        style={{ background: "#7c5cbf", top: "10%", left: "20%", animation: "float-slow 20s ease-in-out infinite" }} />
      <div className="absolute w-[500px] h-[500px] rounded-full blur-[130px] opacity-[0.06]"
        style={{ background: "#4f8ef7", top: "40%", right: "10%", animation: "float-slow 25s ease-in-out infinite reverse" }} />
      <div className="absolute w-[400px] h-[400px] rounded-full blur-[120px] opacity-[0.05]"
        style={{ background: "#a78bfa", bottom: "20%", left: "40%", animation: "float-slow 18s ease-in-out infinite 5s" }} />
      {/* Noise texture overlay */}
      <div className="absolute inset-0 opacity-[0.02]" style={{ backgroundImage: "url('data:image/svg+xml,%3Csvg viewBox=%220 0 256 256%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22n%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.9%22 numOctaves=%224%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23n)%22/%3E%3C/svg%3E')" }} />
    </div>
  );
}

// ─── Hero Section ──────────────────────────────────────────────────────────────
function HeroSection({ lang }: { lang: HomeLang }) {
  const t = homeTranslations[lang].hero;
  const [, navigate] = useLocation();

  const heroTexts = {
    ko: {
      badge: "🤖 AI 자동화 봇 × 게임 수익 극대화",
      line1: "AI 봇이 버는 수익으로",
      line2: "XPlay 게임에서",
      line3: "더 크게 불려라",
      desc: "자동화된 AI 차익거래 봇이 24시간 수익을 창출하고, 그 수익으로 미래예측·비트코인 해시·다양한 게임에서 수익을 극대화하는 새로운 Web3 수익 생태계.",
    },
    en: {
      badge: "🤖 AI Automation Bot × Game Profit Maximization",
      line1: "Earn with AI Bots,",
      line2: "Multiply with",
      line3: "XPlay Games",
      desc: "AI arbitrage bots generate profits 24/7. Use those earnings in XPlay's prediction games, Bitcoin hash games, and more to maximize your returns in a new Web3 ecosystem.",
    },
    zh: {
      badge: "🤖 AI 自动化机器人 × 游戏收益最大化",
      line1: "AI机器人赚取收益",
      line2: "在XPlay游戏中",
      line3: "成倍增长",
      desc: "自动化AI套利机器人24小时创造收益，利用这些收益在未来预测、比特币哈希等各种游戏中最大化收益，开创全新的Web3收益生态系统。",
    },
    ja: {
      badge: "🤖 AI自動化ボット × ゲーム収益最大化",
      line1: "AIボットで稼いで",
      line2: "XPlayゲームで",
      line3: "さらに増やす",
      desc: "自動化AIアービトラージボットが24時間収益を生み出し、その収益で未来予測・ビットコインハッシュ・各種ゲームで収益を最大化する新しいWeb3収益エコシステム。",
    },
    vi: { badge: "🤖 Bot AI × Tối đa hóa lợi nhuận trò chơi", line1: "Bot AI kiếm tiền,", line2: "Trò chơi XPlay", line3: "Nhân lên", desc: "Bot AI tự động tạo ra lợi nhuận 24/7. Sử dụng thu nhập đó trong các trò chơi dự đoán, hash Bitcoin và nhiều trò chơi khác để tối đa hóa lợi nhuận." },
    th: { badge: "🤖 AI Bot × การเพิ่มผลกำไรจากเกม", line1: "AI Bot สร้างรายได้,", line2: "เกม XPlay", line3: "เพิ่มทวีคูณ", desc: "บอท AI อัตโนมัติสร้างผลกำไร 24/7 ใช้รายได้นั้นในเกมทำนาย เกม Bitcoin hash และอื่นๆ เพื่อเพิ่มผลตอบแทนสูงสุด" },
    id: { badge: "🤖 Bot AI × Maksimalisasi Keuntungan Game", line1: "Bot AI Menghasilkan,", line2: "Game XPlay", line3: "Melipatgandakan", desc: "Bot arbitrase AI otomatis menghasilkan keuntungan 24/7. Gunakan pendapatan tersebut dalam game prediksi, hash Bitcoin, dan lainnya untuk memaksimalkan keuntungan." },
    ru: { badge: "🤖 AI Бот × Максимизация игровой прибыли", line1: "AI Бот Зарабатывает,", line2: "Игры XPlay", line3: "Умножают", desc: "Автоматизированные AI арбитражные боты генерируют прибыль 24/7. Используйте эти доходы в играх предсказаний, Bitcoin hash и других для максимизации прибыли." },
    ar: { badge: "🤖 روبوت الذكاء الاصطناعي × تعظيم أرباح الألعاب", line1: "روبوت الذكاء الاصطناعي يكسب,", line2: "ألعاب XPlay", line3: "تضاعف", desc: "روبوتات المراجحة الذكاء الاصطناعي الآلية تولد أرباحاً على مدار الساعة. استخدم هذه الأرباح في ألعاب التنبؤ وهاش البيتكوين وغيرها لتعظيم عوائدك." },
    es: { badge: "🤖 Bot IA × Maximización de ganancias en juegos", line1: "El Bot IA Gana,", line2: "Los Juegos XPlay", line3: "Lo Multiplican", desc: "Los bots de arbitraje IA automatizados generan ganancias 24/7. Usa esas ganancias en juegos de predicción, hash de Bitcoin y más para maximizar tus retornos." },
    pt: { badge: "🤖 Bot IA × Maximização de lucros em jogos", line1: "O Bot IA Ganha,", line2: "Os Jogos XPlay", line3: "Multiplicam", desc: "Bots de arbitragem IA automatizados geram lucros 24/7. Use esses ganhos em jogos de previsão, hash do Bitcoin e mais para maximizar seus retornos." },
    de: { badge: "🤖 KI-Bot × Spielgewinn-Maximierung", line1: "KI-Bot Verdient,", line2: "XPlay Spiele", line3: "Multiplizieren", desc: "Automatisierte KI-Arbitrage-Bots generieren 24/7 Gewinne. Nutze diese Einnahmen in Vorhersagespielen, Bitcoin-Hash und mehr, um deine Renditen zu maximieren." },
    fr: { badge: "🤖 Bot IA × Maximisation des profits de jeux", line1: "Le Bot IA Gagne,", line2: "Les Jeux XPlay", line3: "Multiplient", desc: "Les bots d'arbitrage IA automatisés génèrent des profits 24/7. Utilisez ces gains dans les jeux de prédiction, hash Bitcoin et plus pour maximiser vos rendements." },
    tr: { badge: "🤖 AI Bot × Oyun Kârı Maksimizasyonu", line1: "AI Bot Kazanır,", line2: "XPlay Oyunları", line3: "Çarpar", desc: "Otomatik AI arbitraj botları 24/7 kâr üretir. Bu kazançları tahmin oyunlarında, Bitcoin hash oyunlarında ve daha fazlasında kullanarak getirilerinizi maksimize edin." },
  } as Record<string, { badge: string; line1: string; line2: string; line3: string; desc: string }>;

  const ht = (heroTexts[lang] ?? heroTexts['en'])!;

  return (
    <section id="hero" className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
      {/* Hero background image */}
      <div className="absolute inset-0">
        <img src={IMG_HERO_BG} alt="" className="w-full h-full object-cover opacity-35" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, #080612cc 0%, #080612aa 40%, #080612ee 80%, #080612 100%)" }} />
      </div>
      {/* Dynamic Canvas Background */}
      <DynamicHeroBackground />
      {/* Glow orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full blur-[120px] opacity-20 animate-[float-slow_20s_ease-in-out_infinite]" style={{ background: "#7c5cbf" }} />
      <div className="absolute top-1/3 right-1/4 w-80 h-80 rounded-full blur-[100px] opacity-15 animate-[float-slow_25s_ease-in-out_infinite_reverse]" style={{ background: "#4f8ef7" }} />
      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          {/* Left: Text content */}
          <div className="text-left">
            <div className="inline-flex items-center gap-2 mb-6 px-5 py-2 rounded-full border text-sm font-medium"
              style={{ borderColor: "#7c5cbf50", background: "#7c5cbf15", color: "#c4b0f0" }}>
              <Sparkles className="w-4 h-4" />{ht.badge}
            </div>
            <div className="flex items-center gap-3 mb-6">
              <img src={XPLAY_LOGO} alt="XPlay" className="w-14 h-14 object-contain drop-shadow-[0_0_20px_#7c5cbf80]" />
              <span className="font-black text-2xl" style={{ background: "linear-gradient(135deg, #7dd3fc, #a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>XPlayBot</span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 leading-tight tracking-tight">
              <span className="text-white">{ht.line1}</span>
              <br />
              <span style={{ background: "linear-gradient(135deg, #7dd3fc, #a78bfa, #7c5cbf)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>{ht.line2}</span>
              <br />
              <span className="text-white">{ht.line3}</span>
            </h1>
            <p className="text-lg max-w-xl mb-8 leading-relaxed" style={{ color: "#9080c0" }}>{ht.desc}</p>
            <div className="flex flex-col sm:flex-row gap-3 mb-10">
              <Button size="lg" onClick={() => navigate("/demo")}
                className="px-8 py-6 text-base font-semibold text-white border-0"
                style={{ background: "linear-gradient(135deg, #7c5cbf, #4f8ef7)", boxShadow: "0 0 30px #7c5cbf50" }}>
                <Bot className="w-5 h-5 mr-2" />
                {lang === "ko" ? "AI 봇 시작하기" : lang === "zh" ? "开始AI机器人" : lang === "ja" ? "AIボットを始める" : "Start AI Bot"}
              </Button>
              <Button variant="outline" size="lg" onClick={() => scrollToSection("games")}
                className="px-8 py-6 text-base border-[#3a2a6e] text-[#b8a8e8] hover:bg-[#7c5cbf]/10 hover:text-white hover:border-[#7c5cbf]">
                <Gamepad2 className="w-5 h-5 mr-2" />
                {lang === "ko" ? "게임 탐색" : lang === "zh" ? "探索游戏" : lang === "ja" ? "ゲームを探す" : "Explore Games"}
              </Button>
            </div>
            {/* Live stats bar */}
            <div className="flex items-center gap-6 flex-wrap">
              {[
                { icon: "users", label: lang === "ko" ? "활성 사용자" : "Active Users", value: "12,847" },
                { icon: "dollar", label: lang === "ko" ? "총 수익 지급" : "Total Paid", value: "$4.2M" },
                { icon: "activity", label: lang === "ko" ? "가동률" : "Uptime", value: "99.9%" },
              ].map((stat) => (
                <div key={stat.label} className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: "#7c5cbf20", color: "#a78bfa" }}>
                    {stat.icon === "users" ? <Users className="w-4 h-4" /> : stat.icon === "dollar" ? <DollarSign className="w-4 h-4" /> : <Activity className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="text-white font-bold text-sm">{stat.value}</div>
                    <div className="text-xs" style={{ color: "#6050a0" }}>{stat.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          {/* Right: Dashboard preview image */}
          <div className="hidden lg:block relative">
            <div className="relative rounded-2xl overflow-hidden border border-[#3a2a6e] shadow-[0_0_60px_#7c5cbf30]">
              <img src={IMG_DASHBOARD} alt="Dashboard Preview" className="w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#080612] via-transparent to-transparent" />
            </div>
            <div className="absolute -top-4 -right-4 px-4 py-2 rounded-xl border text-sm font-bold text-white"
              style={{ background: "linear-gradient(135deg, #7c5cbf, #4f8ef7)", borderColor: "#7c5cbf50" }}>
              🔥 {lang === "ko" ? "실시간 운영중" : "Live Now"}
            </div>
            <div className="absolute -bottom-4 -left-4 px-4 py-3 rounded-xl border"
              style={{ background: "#12091f", borderColor: "#3a2a6e" }}>
              <div className="text-green-400 font-bold text-lg">+1.2% / {lang === "ko" ? "일" : "day"}</div>
              <div className="text-xs" style={{ color: "#6050a0" }}>{lang === "ko" ? "터보봇 수익률" : "Turbo Bot ROI"}</div>
            </div>
          </div>
        </div>
        {/* Stats row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mt-16">
          {[
            { label: t.stats.totalUsers, value: 12847, suffix: "+" },
            { label: t.stats.totalVolume, value: 42, prefix: "$", suffix: "M+" },
            { label: t.stats.dailyRoi, value: 1.2, suffix: "%" },
            { label: t.stats.countries, value: 48, suffix: "+" },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl p-4 border text-center"
              style={{ background: "#12091f80", borderColor: "#2a1f4e" }}>
              <div className="text-2xl font-bold mb-1"
                style={{ background: "linear-gradient(135deg, #7dd3fc, #a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                <AnimatedCounter end={stat.value} suffix={stat.suffix} prefix={stat.prefix || ""} />
              </div>
              <div className="text-xs" style={{ color: "#6050a0" }}>{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
// ─── Profit Flow Sectionn (AI봇 → 게임 수익 극대화 구조) ───────────────────────
function ProfitFlowSection({ lang }: { lang: HomeLang }) {
  const texts = {
    ko: {
      badge: "수익 지급 구조",
      title: "매일 수익의",
      highlight: " 50%는 USDT 자동 지급",
      subtitle: "XPlay의 투명한 2분할 수익 구조: 매일 수익의 50%는 USDT로 자동 지급되고, 나머지 50%는 XUSD로 자동 입금됩니다. 입금된 XUSD는 USDT 자동 출금 또는 XP 토큰 채굴기로 전환할 수 있습니다.",
      step1: { icon: "💵", title: "50% USDT 자동 지급", desc: "매일 수익의 절반은 USDT로 자동 지급됩니다. 별도 신청 없이 매일 지갑에 자동 입금됩니다." },
      step2: { icon: "🪙", title: "50% XUSD 자동 입금", desc: "나머지 절반은 XUSD로 자동 입금됩니다. USDT 자동 출금 또는 XP 토큰 채굴기로 전환할 수 있습니다." },
      step3: { icon: "🔄", title: "XUSD 활용 방법", desc: "입금된 XUSD는 ① USDT로 자동 출금하거나 ② XP 토큰 채굴기로 전환하여 추가 XP 채굴 수익을 얻을 수 있습니다." },
      cta: "지금 시작하기",
    },
    en: {
      badge: "Profit Distribution Structure",
      title: "50% of Daily Profits",
      highlight: " Auto-Paid as USDT",
      subtitle: "XPlay's transparent dual-split profit system: 50% of daily profits are automatically paid as USDT, and the remaining 50% is automatically deposited as XUSD — which can be manually withdrawn as USDT or converted to an XP token miner.",
      step1: { icon: "💵", title: "50% USDT Auto Withdrawal", desc: "Half of daily profits are automatically withdrawn as USDT — no manual claim needed, deposited daily." },
      step2: { icon: "🪙", title: "50% XUSD Auto Deposit", desc: "The other half is automatically deposited as XUSD. Auto-withdraw as USDT or convert to XP token miner." },
      step3: { icon: "🔄", title: "How to Use XUSD", desc: "Your XUSD can be: ① Auto-withdrawn as USDT, or ② Converted to an XP token miner for additional XP mining rewards." },
      cta: "Get Started Now",
    },
    zh: {
      badge: "收益分配结构",
      title: "每日收益的",
      highlight: "50%自动发放USDT",
      subtitle: "XPlay透明的双重分配收益系统：每日收益的50%自动以USDT发放，另外50%自动以XUSD入账。入账的XUSD可手动提取为USDT，或转换为XP代币矿机。",
      step1: { icon: "💵", title: "50% USDT自动到账", desc: "每日收益的一半自动以USDT存入钱包，无需手动申领，每日自动发放。" },
      step2: { icon: "🪙", title: "50% XUSD自动入账", desc: "另一半自动以XUSD入账，可手动提取为USDT，或转换为XP代币矿机。" },
      step3: { icon: "🔄", title: "XUSD使用方式", desc: "入账的XUSD可以：① 直接提取为USDT，或 ② 转换为XP代币矿机，获得额外XP挖矿收益。" },
      cta: "立即开始",
    },
    ja: {
      badge: "収益分配構造",
      title: "毎日収益の",
      highlight: "50%がUSDTで自動支払い",
      subtitle: "XPlayの透明な2分割収益システム：毎日の収益の50%はUSDTとして自動支払いされ、残り50%はXUSDとして自動入金されます。入金されたXUSDは手動でUSDT出金またはXPトークンマイナーへ転換できます。",
      step1: { icon: "💵", title: "50% USDT自動入金", desc: "毎日の収益の半分はUSDTとして自動でウォレットに入金されます。" },
      step2: { icon: "🪙", title: "50% XUSD自動入金", desc: "残り半分はXUSDとして自動入金されます。手動でUSDT出金またはXPトークンマイナーへ転換できます。" },
      step3: { icon: "🔄", title: "XUSDの活用方法", desc: "入金されたXUSDは ① USDTとして直接出金、または ② XPトークンマイナーへ転換して追加XP採掘収益を得られます。" },
      cta: "今すぐ始める",
    },
    vi: { badge: "Cấu trúc phân phối lợi nhuận", title: "50% lợi nhuận hàng ngày", highlight: " Tự động trả USDT", subtitle: "Hệ thống phân chia lợi nhuận minh bạch của XPlay: 50% lợi nhuận hàng ngày tự động trả dưới dạng USDT, 50% còn lại tự động nhận dưới dạng XUSD — có thể rút thủ công thành USDT hoặc chuyển đổi thành máy đào XP.", step1: { icon: "💵", title: "50% USDT Tự động", desc: "Nửa lợi nhuận hàng ngày tự động được ghi có dưới dạng USDT." }, step2: { icon: "🪙", title: "50% XUSD Tự động nhận", desc: "Nửa còn lại tự động nhận dưới dạng XUSD. Có thể rút thủ công thành USDT hoặc chuyển đổi thành máy đào XP." }, step3: { icon: "🔄", title: "Cách sử dụng XUSD", desc: "XUSD nhận được có thể: ① Rút trực tiếp thành USDT, hoặc ② Chuyển đổi thành máy đào XP để nhận thêm phần thưởng khai thác XP." }, cta: "Bắt đầu ngay" },
    th: { badge: "โครงสร้างการจ่ายผลกำไร", title: "50% ของผลกำไรรายวัน", highlight: " จ่าย USDT อัตโนมัติ", subtitle: "ระบบแบ่งผลกำไรสองส่วนที่โปร่งใสของ XPlay: 50% จ่ายอัตโนมัติเป็น USDT, อีก 50% เข้าบัญชีอัตโนมัติเป็น XUSD — สามารถถอนเป็น USDT หรือแปลงเป็นเครื่องขุด XP ได้", step1: { icon: "💵", title: "50% USDT อัตโนมัติ", desc: "ครึ่งหนึ่งของผลกำไรรายวันเข้าบัญชีอัตโนมัติเป็น USDT" }, step2: { icon: "🪙", title: "50% XUSD เข้าอัตโนมัติ", desc: "อีกครึ่งหนึ่งเข้าบัญชีอัตโนมัติเป็น XUSD สามารถถอนเป็น USDT หรือแปลงเป็นเครื่องขุด XP ได้" }, step3: { icon: "🔄", title: "วิธีใช้ XUSD", desc: "XUSD ที่ได้รับสามารถ: ① ถอนโดยตรงเป็น USDT หรือ ② แปลงเป็นเครื่องขุด XP เพื่อรับรางวัลการขุด XP เพิ่มเติม" }, cta: "เริ่มต้นเลย" },
    id: { badge: "Struktur Distribusi Keuntungan", title: "50% Keuntungan Harian", highlight: " Dibayar Otomatis USDT", subtitle: "Sistem pembagian keuntungan transparan XPlay: 50% keuntungan harian dibayar otomatis sebagai USDT, 50% sisanya otomatis masuk sebagai XUSD — dapat ditarik manual sebagai USDT atau dikonversi ke mesin penambang XP.", step1: { icon: "💵", title: "50% USDT Penarikan Otomatis", desc: "Setengah keuntungan harian ditarik otomatis sebagai USDT, tanpa perlu klaim manual." }, step2: { icon: "🪙", title: "50% XUSD Otomatis Masuk", desc: "Setengah lainnya otomatis masuk sebagai XUSD. Penarikan otomatis sebagai USDT atau konversi ke mesin penambang XP." }, step3: { icon: "🔄", title: "Cara Menggunakan XUSD", desc: "XUSD yang diterima dapat: ① Ditarik otomatis sebagai USDT, atau ② Dikonversi ke mesin penambang XP untuk mendapatkan reward penambangan XP tambahan." }, cta: "Mulai Sekarang" },
    ru: { badge: "Структура распределения прибыли", title: "50% ежедневной прибыли", highlight: " Авто-выплата USDT", subtitle: "Прозрачная двойная система XPlay: 50% ежедневной прибыли автоматически выплачивается как USDT, 50% автоматически поступает как XUSD — который можно вывести в USDT или конвертировать в майнер XP токенов.", step1: { icon: "💵", title: "50% USDT Авто", desc: "Половина ежедневной прибыли автоматически зачисляется как USDT." }, step2: { icon: "🪙", title: "50% XUSD Авто Зачисление", desc: "Другая половина автоматически поступает как XUSD. Можно вывести в USDT или конвертировать в майнер XP токенов." }, step3: { icon: "🔄", title: "Как использовать XUSD", desc: "Полученный XUSD можно: ① Вывести напрямую в USDT, или ② Конвертировать в майнер XP токенов для получения дополнительного дохода от майнинга XP." }, cta: "Начать сейчас" },
    ar: { badge: "هيكل توزيع الأرباح", title: "50% من الأرباح اليومية", highlight: " دفع تلقائي USDT", subtitle: "نظام XPlay الشفاف: 50% من الأرباح اليومية تُدفَع تلقائياً كـ USDT، و50% المتبقية تُودَع تلقائياً كـ XUSD — يمكن سحبه يدوياً كـ USDT أو تحويله إلى جهاز تعدين XP.", step1: { icon: "💵", title: "50% USDT تلقائي", desc: "نصف الأرباح اليومية يُودَع تلقائياً كـ USDT." }, step2: { icon: "🪙", title: "50% XUSD إيداع تلقائي", desc: "النصف الآخر يُودَع تلقائياً كـ XUSD. يمكن سحبه يدوياً كـ USDT أو تحويله إلى جهاز تعدين XP." }, step3: { icon: "🔄", title: "كيفية استخدام XUSD", desc: "يمكن استخدام XUSD المُودَع: ① سحبه مباشرةً كـ USDT، أو ② تحويله إلى جهاز تعدين XP للحصول على مكافآت تعدين XP إضافية." }, cta: "ابدأ الآن" },
    es: { badge: "Estructura de Distribución de Ganancias", title: "50% de Ganancias Diarias", highlight: " Pagado Automáticamente en USDT", subtitle: "Sistema transparente de XPlay: 50% de ganancias diarias pagadas automáticamente como USDT, el 50% restante depositado automáticamente como XUSD — que puede retirarse como USDT o convertirse en un minero de XP.", step1: { icon: "💵", title: "50% USDT Retiro Automático", desc: "La mitad de las ganancias diarias se retira automáticamente como USDT, sin necesidad de solicitud manual." }, step2: { icon: "🪙", title: "50% XUSD Depósito Auto", desc: "La otra mitad se deposita automáticamente como XUSD. Retiro automático como USDT o conversión a minero de XP." }, step3: { icon: "🔄", title: "Cómo usar XUSD", desc: "El XUSD recibido puede: ① Retirarse automáticamente como USDT, o ② Convertirse en un minero de XP para obtener recompensas adicionales de minería XP." }, cta: "Comenzar Ahora" },
    pt: { badge: "Estrutura de Distribuição de Lucros", title: "50% dos Lucros Diários", highlight: " Pago Automaticamente em USDT", subtitle: "Sistema transparente da XPlay: 50% dos lucros diários pagos automaticamente como USDT, os 50% restantes depositados automaticamente como XUSD — que pode ser sacado como USDT ou convertido em minerador de XP.", step1: { icon: "💵", title: "50% USDT Saque Automático", desc: "Metade dos lucros diários é sacada automaticamente como USDT, sem necessidade de solicitação manual." }, step2: { icon: "🪙", title: "50% XUSD Depósito Auto", desc: "A outra metade é depositada automaticamente como XUSD. Saque automático como USDT ou conversão em minerador de XP." }, step3: { icon: "🔄", title: "Como usar XUSD", desc: "O XUSD recebido pode: ① Ser sacado automaticamente como USDT, ou ② Convertido em minerador de XP para obter recompensas adicionais de mineração XP." }, cta: "Começar Agora" },
    de: { badge: "Gewinnverteilungsstruktur", title: "50% der täglichen Gewinne", highlight: " Automatisch als USDT Ausgezahlt", subtitle: "XPlays transparentes System: 50% der täglichen Gewinne werden automatisch als USDT ausgezahlt, 50% werden automatisch als XUSD eingezahlt — welches manuell als USDT abgehoben oder in einen XP-Miner umgewandelt werden kann.", step1: { icon: "💵", title: "50% USDT Automatische Auszahlung", desc: "Die Hälfte der täglichen Gewinne wird automatisch als USDT ausgezahlt, ohne manuelle Anfrage." }, step2: { icon: "🪙", title: "50% XUSD Auto Einzahlung", desc: "Die andere Hälfte wird automatisch als XUSD eingezahlt. Automatische Auszahlung als USDT oder Umwandlung in XP-Miner." }, step3: { icon: "🔄", title: "XUSD verwenden", desc: "Das erhaltene XUSD kann: ① Automatisch als USDT ausgezahlt, oder ② In einen XP-Token-Miner umgewandelt werden für zusätzliche XP-Mining-Belohnungen." }, cta: "Jetzt Starten" },
    fr: { badge: "Structure de Distribution des Profits", title: "50% des Profits Quotidiens", highlight: " Payés Automatiquement en USDT", subtitle: "Système transparent de XPlay: 50% des profits quotidiens payés automatiquement en USDT, les 50% restants déposés automatiquement en XUSD — qui peut être retiré en USDT ou converti en mineur de tokens XP.", step1: { icon: "💵", title: "50% USDT Retrait Automatique", desc: "La moitié des profits quotidiens est automatiquement retirée en USDT, sans demande manuelle." }, step2: { icon: "🪙", title: "50% XUSD Dépôt Auto", desc: "L'autre moitié est automatiquement déposée en XUSD. Retrait automatique en USDT ou conversion en mineur XP." }, step3: { icon: "🔄", title: "Comment utiliser XUSD", desc: "Le XUSD reçu peut: ① Être retiré automatiquement en USDT, ou ② Être converti en mineur de tokens XP pour obtenir des récompenses de minage XP supplémentaires." }, cta: "Commencer Maintenant" },
    tr: { badge: "Kâr Dağıtım Yapısı", title: "Günlük Kârın %50'si", highlight: " Otomatik USDT Ödemesi", subtitle: "XPlay'in şeffaf sistemi: Günlük kârın %50'si otomatik olarak USDT olarak çekilir, kalan %50 otomatik olarak XUSD olarak yatırılır — otomatik USDT çekimi veya XP token madencisine dönüştürme yapılabilir.", step1: { icon: "💵", title: "%50 USDT Otomatik Çekim", desc: "Günlük kârın yarısı otomatik olarak USDT olarak çekilir, manuel talep gerekmez." }, step2: { icon: "🪙", title: "%50 XUSD Otomatik Yatırım", desc: "Diğer yarı otomatik olarak XUSD olarak yatırılır. Otomatik USDT çekimi veya XP token madencisine dönüştürme yapılabilir." }, step3: { icon: "🔄", title: "XUSD Nasıl Kullanılır", desc: "Alınan XUSD: ① Otomatik olarak USDT olarak çekilebilir, veya ② Ek XP madencilik ödülleri için XP token madencisine dönüştürülebilir." }, cta: "Hemen Başla" },
  } as Record<string, any>;
  const tx = (texts[lang] ?? texts['en'])!;

  return (
    <section className="py-24 relative overflow-hidden">
      <div className="absolute inset-0">
        <img src={IMG_GAME_BANNER} alt="" className="w-full h-full object-cover opacity-10" />
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, #080612 0%, #0e0820 50%, #080612 100%)" }} />
      </div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[400px] rounded-full blur-[150px] opacity-10" style={{ background: "#7c5cbf" }} />

      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 mb-4 px-4 py-1.5 rounded-full border text-xs font-medium uppercase tracking-wider"
            style={{ borderColor: "#7c5cbf50", background: "#7c5cbf15", color: "#c4b0f0" }}>
            <Sparkles className="w-3.5 h-3.5" />{tx.badge}
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4">
            {tx.title}
            <span style={{ background: "linear-gradient(135deg, #7dd3fc, #a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              {tx.highlight}
            </span>
          </h2>
          <p className="text-lg max-w-3xl mx-auto leading-relaxed" style={{ color: "#9080c0" }}>{tx.subtitle}</p>
        </div>

        {/* 3-step flow */}
        <div className="grid md:grid-cols-3 gap-6 relative">
          {/* connector lines */}
          <div className="hidden md:block absolute top-12 left-1/3 right-1/3 h-px" style={{ background: "linear-gradient(90deg, #7c5cbf, #4f8ef7)" }} />

          {[tx.step1, tx.step2, tx.step3].map((step, i) => (
            <div key={i} className="relative rounded-2xl p-8 border transition-all duration-300 hover:scale-105"
              style={{ background: i === 1 ? "linear-gradient(135deg, #1a0a3e, #0d1a3e)" : "#12091f", borderColor: i === 1 ? "#7c5cbf80" : "#2a1f4e", boxShadow: i === 1 ? "0 0 40px #7c5cbf30" : "none" }}>
              {i === 1 && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-xs font-bold text-white"
                  style={{ background: "linear-gradient(135deg, #7c5cbf, #4f8ef7)" }}>
                  {lang === "ko" ? "핵심" : lang === "zh" ? "核心" : lang === "ja" ? "コア" : "CORE"}
                </div>
              )}
              {i === 0 && (
                <div className="w-full h-24 rounded-xl overflow-hidden mb-4 border border-[#7c5cbf30]">
                  <img src={IMG_AI_BRAIN} alt="AI" className="w-full h-full object-cover opacity-80" />
                </div>
              )}
              {i === 1 && (
                <div className="w-full h-24 rounded-xl overflow-hidden mb-4 border border-[#4f8ef730]">
                  <img src={IMG_SLOTS} alt="Games" className="w-full h-full object-cover opacity-80" />
                </div>
              )}
              {i === 2 && (
                <div className="w-full h-24 rounded-xl overflow-hidden mb-4 border border-[#34d39930]">
                  <img src={IMG_STATS_BG} alt="Stats" className="w-full h-full object-cover opacity-80" />
                </div>
              )}
              <div className="text-4xl mb-4">{step.icon}</div>
              <h3 className="text-lg font-bold text-white mb-3">{step.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "#9080c0" }}>{step.desc}</p>
              {i < 2 && (
                <div className="md:hidden flex justify-center mt-6">
                  <ChevronDown className="w-6 h-6" style={{ color: "#7c5cbf" }} />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="text-center mt-12">
          <Button size="lg" onClick={() => window.location.hash = "#/demo"}
            className="px-10 py-6 text-base font-semibold text-white border-0"
            style={{ background: "linear-gradient(135deg, #7c5cbf, #4f8ef7)", boxShadow: "0 0 30px #7c5cbf40" }}>
            <Zap className="w-5 h-5 mr-2" />{tx.cta}
          </Button>
        </div>
      </div>
    </section>
  );
}

// ─── Bot Card Slider (Mobile) ─────────────────────────────────────────────────
function BotCardSlider({ products, t }: { products: any[]; t: any }) {
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);
  const [total, setTotal] = useState(0);
  const [selectedBot, setSelectedBot] = useState<any>(null);
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!api) return;
    setTotal(api.scrollSnapList().length);
    setCurrent(api.selectedScrollSnap());
    api.on("select", () => setCurrent(api.selectedScrollSnap()));
  }, [api]);

  return (
    <>
    <div className="md:hidden">
      <Carousel
        setApi={setApi}
        opts={{ align: "start", loop: true }}
        plugins={[Autoplay({ delay: 4000, stopOnInteraction: true })]}
        className="w-full"
      >
        <CarouselContent className="-ml-3">
          {products.map((product) => (
            <CarouselItem key={product.id} className="pl-3 basis-[85%]">
              <div className={`relative bg-gradient-to-br ${product.gradient} border ${product.border} rounded-2xl overflow-hidden`}>
                <div className="relative h-36 overflow-hidden">
                  <img src={product.image} alt={product.name} className="w-full h-full object-cover opacity-80" />
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#0d1228]" />
                  <span className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-medium border ${product.badgeStyle}`}>{product.badge}</span>
                  {product.isNew && (
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-white animate-pulse"
                      style={{ background: "linear-gradient(135deg, #f97316, #ef4444)", boxShadow: "0 0 12px #f9731680, 0 0 24px #ef444440" }}>
                      NEW
                    </span>
                  )}
                </div>
                <div className="p-5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="p-2 rounded-xl border" style={{ color: product.accentColor, background: `${product.accentColor}15`, borderColor: `${product.accentColor}30` }}>
                      {product.icon}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-white">{product.name}</h3>
                      <p className="text-xs" style={{ color: "#6050a0" }}>{product.nameKo}</p>
                    </div>
                  </div>
                  <div className="relative grid grid-cols-3 gap-2 mb-4 p-3 rounded-xl border" style={{ background: "#08061280", borderColor: "#2a1f4e" }}>
                    <span className="absolute -top-2 right-3 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wider bg-purple-500/20 text-purple-400 border border-purple-500/30">
                      <span className="w-1 h-1 rounded-full bg-purple-400 animate-pulse" /> LIVE
                    </span>
                    <div className="text-center">
                      <div className="text-lg font-bold" style={{ color: product.accentColor }}>{product.dailyRoi}</div>
                      <div className="text-[10px] mt-0.5" style={{ color: "#5040a0" }}>{t.dailyRoi}</div>
                    </div>
                    <div className="text-center border-x" style={{ borderColor: "#2a1f4e" }}>
                      <div className="text-lg font-bold text-white">{product.cycleDays}d</div>
                      <div className="text-[10px] mt-0.5" style={{ color: "#5040a0" }}>{t.cycle}</div>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-bold text-purple-400">{product.totalRoi}</div>
                      <div className="text-[10px] mt-0.5" style={{ color: "#5040a0" }}>{t.totalRoi}</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mb-4 text-sm">
                    <span style={{ color: "#6050a0" }}>{t.investmentRange}</span>
                    <span className="text-white font-medium">${product.minAmount} \u2013 ${product.maxAmount}</span>
                  </div>
                  <ul className="space-y-1.5 mb-5">
                    {product.features.map((feature: string) => (
                      <li key={feature} className="flex items-center gap-2 text-sm" style={{ color: "#b0a0d8" }}>
                        <CheckCircle className="w-3.5 h-3.5 flex-shrink-0" style={{ color: product.accentColor }} />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <Button onClick={() => setSelectedBot(product)} className="w-full font-semibold text-white border-0 text-sm"
                    style={{ background: `linear-gradient(135deg, ${product.accentColor}80, ${product.accentColor}40)`, border: `1px solid ${product.accentColor}40` }}>
                    {t.getStarted} <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
              </div>
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
      {/* Pagination dots */}
      <div className="flex justify-center gap-2 mt-4">
        {Array.from({ length: total }).map((_, i) => (
          <button key={i} onClick={() => api?.scrollTo(i)}
            className={`w-2 h-2 rounded-full transition-all duration-300 ${i === current ? "w-6 bg-[#a78bfa]" : "bg-[#2a1f4e]"}`} />
        ))}
      </div>
    </div>

    {/* Bot Detail Sheet */}
    <Sheet open={!!selectedBot} onOpenChange={(open) => !open && setSelectedBot(null)}>
      <SheetContent side="bottom" className="h-[90vh] overflow-y-auto rounded-t-2xl" style={{ background: "#0a0b14", borderTop: "1px solid #2a1f4e" }}>
        {selectedBot && (
          <>
            <SheetHeader className="mb-6">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl border" style={{ color: selectedBot.accentColor, background: `${selectedBot.accentColor}15`, borderColor: `${selectedBot.accentColor}30` }}>
                  {selectedBot.icon}
                </div>
                <div>
                  <SheetTitle className="text-white text-xl">{selectedBot.name}</SheetTitle>
                  <p className="text-sm" style={{ color: selectedBot.accentColor }}>{selectedBot.nameKo}</p>
                </div>
              </div>
            </SheetHeader>

            {/* Stats Grid */}
            <div className="grid grid-cols-3 gap-3 mb-6 p-4 rounded-2xl border" style={{ background: "#111320", borderColor: "#2a1f4e" }}>
              <div className="text-center">
                <div className="text-2xl font-black" style={{ color: selectedBot.accentColor }}>{selectedBot.dailyRoi}</div>
                <div className="text-xs mt-1" style={{ color: "#6050a0" }}>일일 ROI</div>
              </div>
              <div className="text-center border-x" style={{ borderColor: "#2a1f4e" }}>
                <div className="text-2xl font-black text-white">{selectedBot.cycleDays}d</div>
                <div className="text-xs mt-1" style={{ color: "#6050a0" }}>사이클</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-black" style={{ color: "#a78bfa" }}>{selectedBot.totalRoi}</div>
                <div className="text-xs mt-1" style={{ color: "#6050a0" }}>총 ROI</div>
              </div>
            </div>

            {/* Investment Range */}
            <div className="flex items-center justify-between mb-4 p-3 rounded-xl" style={{ background: "#111320", border: "1px solid #2a1f4e" }}>
              <span className="text-sm" style={{ color: "#8b90a8" }}>투자 범위</span>
              <span className="text-white font-bold">${selectedBot.minAmount} – ${selectedBot.maxAmount}</span>
            </div>

            {/* Features */}
            <div className="mb-6">
              <h4 className="text-sm font-semibold text-white mb-3">주요 기능</h4>
              <ul className="space-y-2">
                {selectedBot.features.map((feature: string) => (
                  <li key={feature} className="flex items-center gap-2.5 p-2.5 rounded-xl" style={{ background: "#111320" }}>
                    <CheckCircle className="w-4 h-4 flex-shrink-0" style={{ color: selectedBot.accentColor }} />
                    <span className="text-sm" style={{ color: "#b0a0d8" }}>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* USDT/XUSD 수익 구조 */}
            <div className="mb-6 p-4 rounded-2xl border" style={{ background: "#111320", borderColor: "#2a1f4e" }}>
              <h4 className="text-sm font-semibold text-white mb-3">💰 수익 지급 구조</h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs" style={{ color: "#8b90a8" }}>50% USDT</span>
                  <span className="text-xs font-bold" style={{ color: "#4caf50" }}>본인 계정 지갑 자동 입금</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs" style={{ color: "#8b90a8" }}>50% XUSD</span>
                  <span className="text-xs font-bold" style={{ color: "#7c4dff" }}>플랫폼 자동 입금 → USDT 출금 또는 채굴기 전환</span>
                </div>
              </div>
            </div>

            {/* CTA Buttons */}
            <div className="flex gap-3">
              <Button className="flex-1 font-bold text-white border-0 h-12 text-base"
                style={{ background: `linear-gradient(135deg, ${selectedBot.accentColor}, ${selectedBot.accentColor}80)` }}
                onClick={() => { navigate("/demo"); setSelectedBot(null); }}>
                지금 시작하기 <ArrowRight className="w-5 h-5 ml-1" />
              </Button>
              <Button variant="outline" className="h-12 px-4" style={{ borderColor: "#2a1f4e", color: "#8b90a8" }}
                onClick={() => setSelectedBot(null)}>
                닫기
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
    </>
  );
}
// ─── Bot Products Section ────────────────────────────────────────────────────────
function ProductsSection({ lang }: { lang: HomeLang }) {
  const t = homeTranslations[lang].products;

  // Fetch live bot product data from DB
  const { data: liveProducts } = trpc.botProducts.list.useQuery(undefined, {
    staleTime: 30_000, // refresh every 30s
    refetchInterval: 30_000,
  });

  // Helper to get live ROI for a product name
  const getLiveRoi = (name: string, fallback: string) => {
    if (!liveProducts) return fallback;
    const match = liveProducts.find(p => p.name.toLowerCase().includes(name.toLowerCase()));
    if (!match) return fallback;
    return `${parseFloat(match.dailyRoi).toFixed(1)}%`;
  };
  const getLiveTotalRoi = (name: string, fallback: string) => {
    if (!liveProducts) return fallback;
    const match = liveProducts.find(p => p.name.toLowerCase().includes(name.toLowerCase()));
    if (!match) return fallback;
    return `${parseFloat(match.totalRoi).toFixed(0)}%`;
  };
  const getLiveCycleDays = (name: string, fallback: number) => {
    if (!liveProducts) return fallback;
    const match = liveProducts.find(p => p.name.toLowerCase().includes(name.toLowerCase()));
    if (!match) return fallback;
    return match.cycleDays;
  };

  const products = [
    {
      id: "sprint", name: "Sprint Bot", nameKo: "스프린트 봇",
      image: IMG_BOT_SPRINT,
      icon: <Zap className="w-8 h-8" />,
      badge: t.popular,
      minAmount: "100", maxAmount: "999",
      dailyRoi: getLiveRoi("Sprint", "0.5%"), cycleDays: getLiveCycleDays("Sprint", 30), totalRoi: getLiveTotalRoi("Sprint", "15%"),
      features: t.sprintFeatures,
      gradient: "from-[#1a0a3e] to-[#0d1228]",
      border: "border-[#7c5cbf]/40",
      glow: "hover:shadow-[0_0_40px_#7c5cbf30] hover:border-[#7c5cbf]/70",
      badgeStyle: "bg-[#7c5cbf]/20 text-[#c4b0f0] border-[#7c5cbf]/40",
      accentColor: "#a78bfa",
    },
    {
      id: "velocity", name: "Velocity Bot", nameKo: "벨로시티 봇",
      image: IMG_BOT_VELOCITY,
      icon: <Cpu className="w-8 h-8" />,
      badge: t.premium,
      minAmount: "1,000", maxAmount: "4,999",
      dailyRoi: getLiveRoi("Velocity", "0.8%"), cycleDays: getLiveCycleDays("Velocity", 45), totalRoi: getLiveTotalRoi("Velocity", "36%"),
      features: t.velocityFeatures,
      gradient: "from-[#0a1a3e] to-[#0d1228]",
      border: "border-[#4f8ef7]/40",
      glow: "hover:shadow-[0_0_40px_#4f8ef730] hover:border-[#4f8ef7]/70",
      badgeStyle: "bg-[#4f8ef7]/20 text-[#93c5fd] border-[#4f8ef7]/40",
      accentColor: "#7dd3fc",
    },
    {
      id: "turbo", name: "Turbo Bot", nameKo: "터보 봇",
      image: IMG_BOT_TURBO,
      icon: <Flame className="w-8 h-8" />,
      badge: lang === "ko" ? "VIP" : "VIP",
      isNew: true,
      minAmount: "5,000", maxAmount: "50,000",
      dailyRoi: getLiveRoi("Turbo", "1.2%"), cycleDays: getLiveCycleDays("Turbo", 60), totalRoi: getLiveTotalRoi("Turbo", "72%"),     features: lang === "ko"
        ? ["고빈도 차익거래 알고리즘", "다중 거래소 동시 실행", "VIP 전용 지원", "우선 출금 처리"]
        : lang === "zh"
        ? ["高频套利算法", "多交易所同时执行", "VIP专属支持", "优先提款处理"]
        : lang === "ja"
        ? ["高頻度アービトラージアルゴリズム", "複数取引所同時実行", "VIP専用サポート", "優先出金処理"]
        : ["High-frequency arbitrage algorithm", "Multi-exchange simultaneous execution", "VIP dedicated support", "Priority withdrawal processing"],
      gradient: "from-[#1a0f0a] to-[#0d1228]",
      border: "border-[#f97316]/40",
      glow: "hover:shadow-[0_0_40px_#f9731630] hover:border-[#f97316]/70",
      badgeStyle: "bg-[#f97316]/20 text-[#fdba74] border-[#f97316]/40",
      accentColor: "#fb923c",
    },
  ];

  return (
    <section id="products" className="py-24 relative">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 mb-4 px-4 py-1.5 rounded-full border text-xs font-medium uppercase tracking-wider"
            style={{ borderColor: "#7c5cbf50", background: "#7c5cbf15", color: "#c4b0f0" }}>
            <Bot className="w-3.5 h-3.5" />{t.badge}
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4">
            {t.title}<span style={{ background: "linear-gradient(135deg, #7dd3fc, #a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>{t.titleHighlight}</span>
          </h2>
          <p className="text-lg max-w-2xl mx-auto" style={{ color: "#9080c0" }}>{t.subtitle}</p>
        </div>

        {/* Desktop: grid, Mobile: carousel slider */}
        <div className="hidden md:grid md:grid-cols-3 gap-6">
          {products.map((product) => (
            <div key={product.id}
              className={`relative bg-gradient-to-br ${product.gradient} border ${product.border} ${product.glow} rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1`}>
              <div className="relative h-40 overflow-hidden">
                <img src={product.image} alt={product.name} className="w-full h-full object-cover opacity-80" />
                <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#0d1228]" />
                <span className={`absolute top-3 right-3 px-3 py-1 rounded-full text-xs font-medium border ${product.badgeStyle}`}>{product.badge}</span>
                {product.isNew && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider text-white animate-pulse"
                    style={{ background: "linear-gradient(135deg, #f97316, #ef4444)", boxShadow: "0 0 12px #f9731680, 0 0 24px #ef444440" }}>
                    NEW
                  </span>
                )}
              </div>
              <div className="p-8">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 rounded-xl border" style={{ color: product.accentColor, background: `${product.accentColor}15`, borderColor: `${product.accentColor}30` }}>
                  {product.icon}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">{product.name}</h3>
                  <p className="text-xs" style={{ color: "#6050a0" }}>{product.nameKo}</p>
                </div>
              </div>
              <div className="relative grid grid-cols-3 gap-3 mb-6 p-4 rounded-xl border" style={{ background: "#08061280", borderColor: "#2a1f4e" }}>
                {liveProducts && (
                  <span className="absolute -top-2 right-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-purple-500/20 text-purple-400 border border-purple-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" /> LIVE
                  </span>
                )}
                <div className="text-center">
                  <div className="text-xl font-bold" style={{ color: product.accentColor }}>{product.dailyRoi}</div>
                  <div className="text-xs mt-1" style={{ color: "#5040a0" }}>{t.dailyRoi}</div>
                </div>
                <div className="text-center border-x" style={{ borderColor: "#2a1f4e" }}>
                  <div className="text-xl font-bold text-white">{product.cycleDays}d</div>
                  <div className="text-xs mt-1" style={{ color: "#5040a0" }}>{t.cycle}</div>
                </div>
                <div className="text-center">
                  <div className="text-xl font-bold text-green-400">{product.totalRoi}</div>
                  <div className="text-xs mt-1" style={{ color: "#5040a0" }}>{t.totalRoi}</div>
                </div>
              </div>
              <div className="flex items-center justify-between mb-6 text-sm">
                <span style={{ color: "#6050a0" }}>{t.investmentRange}</span>
                <span className="text-white font-medium">${product.minAmount} – ${product.maxAmount}</span>
              </div>
              <ul className="space-y-2 mb-8">
                {product.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2 text-sm" style={{ color: "#b0a0d8" }}>
                    <CheckCircle className="w-4 h-4 flex-shrink-0" style={{ color: product.accentColor }} />
                    {feature}
                  </li>
                ))}
              </ul>
              <Button onClick={() => window.location.hash = "#/demo"} className="w-full font-semibold text-white border-0"
                style={{ background: `linear-gradient(135deg, ${product.accentColor}80, ${product.accentColor}40)`, border: `1px solid ${product.accentColor}40` }}>
                {t.getStarted} <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
              </div>
            </div>
          ))}
        </div>

        {/* Mobile Carousel Slider */}
        <BotCardSlider products={products} t={t} />
      </div>
    </section>
  );
}

// ─── XPlay Games Section ───────────────────────────────────────────────────────
function GamesSection({ lang }: { lang: HomeLang }) {
  const texts = {
    ko: {
      badge: "XPlay 게임 생태계",
      title: "AI 봇 수익을 게임으로",
      highlight: " 더 크게",
      subtitle: "미래예측부터 비트코인 해시까지 — XPlay의 다양한 게임으로 AI 봇 수익을 극대화하세요.",
      comingSoon: "출시 예정",
      live: "라이브",
      games: [
        { icon: <Target className="w-8 h-8" />, name: "미래예측 게임", desc: "암호화폐 가격 방향을 예측하여 수익 창출. AI 봇 수익으로 베팅하면 수익이 배가됩니다.", tag: "라이브", color: "#a78bfa", image: IMG_FUTURE_PRED },
        { icon: <Bitcoin className="w-8 h-8" />, name: "비트코인 해시 게임", desc: "비트코인 블록 해시값을 기반으로 한 공정한 게임. 완전 투명하고 조작 불가능한 결과.", tag: "라이브", color: "#f59e0b", image: IMG_BITCOIN_HASH },
        { icon: <Dice5 className="w-8 h-8" />, name: "크립토 슬롯", desc: "블록체인 기반 슬롯머신. 스마트 컨트랙트로 완전 공정한 결과를 보장합니다.", tag: "출시 예정", color: "#34d399", image: IMG_SLOTS },
        { icon: <Trophy className="w-8 h-8" />, name: "토너먼트", desc: "전 세계 플레이어와 경쟁하는 주간 토너먼트. 상위 입상자에게 특별 보너스 지급.", tag: "출시 예정", color: "#fb923c" },
        { icon: <Coins className="w-8 h-8" />, name: "스테이킹 게임", desc: "XPlay 토큰을 스테이킹하고 게임 수익의 일부를 자동으로 배분받는 패시브 수익 게임.", tag: "출시 예정", color: "#7dd3fc" },
        { icon: <Brain className="w-8 h-8" />, name: "AI 대전", desc: "AI와 1:1 전략 대결. AI의 패턴을 분석하고 예측하여 수익을 획득하는 고급 게임.", tag: "출시 예정", color: "#c084fc" },
      ],
    },
    en: {
      badge: "XPlay Game Ecosystem",
      title: "Amplify Bot Profits",
      highlight: " Through Games",
      subtitle: "From prediction games to Bitcoin hash — maximize your AI bot profits with XPlay's diverse game ecosystem.",
      comingSoon: "Coming Soon",
      live: "Live",
      games: [
        { icon: <Target className="w-8 h-8" />, name: "Prediction Game", desc: "Predict crypto price directions to earn. Bet with bot profits to double your gains.", tag: "Live", color: "#a78bfa", image: IMG_FUTURE_PRED },
        { icon: <Bitcoin className="w-8 h-8" />, name: "Bitcoin Hash Game", desc: "Fair game based on Bitcoin block hash values. Fully transparent and manipulation-proof results.", tag: "Live", color: "#f59e0b", image: IMG_BITCOIN_HASH },
        { icon: <Dice5 className="w-8 h-8" />, name: "Crypto Slots", desc: "Blockchain-based slot machine. Smart contracts guarantee completely fair outcomes.", tag: "Coming Soon", color: "#34d399", image: IMG_SLOTS },
        { icon: <Trophy className="w-8 h-8" />, name: "Tournament", desc: "Weekly tournaments competing with players worldwide. Special bonuses for top finishers.", tag: "Coming Soon", color: "#fb923c" },
        { icon: <Coins className="w-8 h-8" />, name: "Staking Game", desc: "Stake XPlay tokens and automatically receive a portion of game profits as passive income.", tag: "Coming Soon", color: "#7dd3fc" },
        { icon: <Brain className="w-8 h-8" />, name: "AI Battle", desc: "1v1 strategic battle against AI. Analyze and predict AI patterns to win advanced game rewards.", tag: "Coming Soon", color: "#c084fc" },
      ],
    },
    zh: {
      badge: "XPlay游戏生态系统",
      title: "通过游戏放大",
      highlight: "机器人收益",
      subtitle: "从预测游戏到比特币哈希——用XPlay多样化的游戏生态系统最大化您的AI机器人收益。",
      comingSoon: "即将推出",
      live: "上线",
      games: [
        { icon: <Target className="w-8 h-8" />, name: "预测游戏", desc: "预测加密货币价格方向以获取收益。用机器人收益下注，收益翻倍。", tag: "上线", color: "#a78bfa", image: IMG_FUTURE_PRED },
        { icon: <Bitcoin className="w-8 h-8" />, name: "比特币哈希游戏", desc: "基于比特币区块哈希值的公平游戏。完全透明，无法操纵的结果。", tag: "上线", color: "#f59e0b", image: IMG_BITCOIN_HASH },
        { icon: <Dice5 className="w-8 h-8" />, name: "加密老虎机", desc: "基于区块链的老虎机。智能合约保证完全公平的结果。", tag: "即将推出", color: "#34d399", image: IMG_SLOTS },
        { icon: <Trophy className="w-8 h-8" />, name: "锦标赛", desc: "与全球玩家竞争的每周锦标赛。为前几名颁发特别奖励。", tag: "即将推出", color: "#fb923c" },
        { icon: <Coins className="w-8 h-8" />, name: "质押游戏", desc: "质押XPlay代币并自动获得游戏收益的一部分作为被动收入。", tag: "即将推出", color: "#7dd3fc" },
        { icon: <Brain className="w-8 h-8" />, name: "AI对战", desc: "与AI进行1v1策略对决。分析并预测AI模式以赢取高级游戏奖励。", tag: "即将推出", color: "#c084fc" },
      ],
    },
    ja: {
      badge: "XPlayゲームエコシステム",
      title: "ゲームでボット収益を",
      highlight: "さらに増やす",
      subtitle: "予測ゲームからビットコインハッシュまで — XPlayの多様なゲームでAIボット収益を最大化しましょう。",
      comingSoon: "近日公開",
      live: "ライブ",
      games: [
        { icon: <Target className="w-8 h-8" />, name: "未来予測ゲーム", desc: "暗号通貨の価格方向を予測して収益を獲得。ボット収益でベットすると収益が倍増します。", tag: "ライブ", color: "#a78bfa", image: IMG_FUTURE_PRED },
        { icon: <Bitcoin className="w-8 h-8" />, name: "ビットコインハッシュゲーム", desc: "ビットコインブロックハッシュ値に基づく公正なゲーム。完全透明で操作不可能な結果。", tag: "ライブ", color: "#f59e0b", image: IMG_BITCOIN_HASH },
        { icon: <Dice5 className="w-8 h-8" />, name: "クリプトスロット", desc: "ブロックチェーンベースのスロットマシン。スマートコントラクトで完全公正な結果を保証。", tag: "近日公開", color: "#34d399", image: IMG_SLOTS },
        { icon: <Trophy className="w-8 h-8" />, name: "トーナメント", desc: "世界中のプレイヤーと競う週次トーナメント。上位入賞者に特別ボーナスを進呼。", tag: "近日公開", color: "#fb923c" },
        { icon: <Coins className="w-8 h-8" />, name: "ステーキングゲーム", desc: "XPlayトークンをステーキングしてゲーム収益の一部を自動的に受け取るパッシブ収益ゲーム。", tag: "近日公開", color: "#7dd3fc" },
        { icon: <Brain className="w-8 h-8" />, name: "AIバトル", desc: "AIとの1v1戦略対決。AIのパターンを分析・予測して高度なゲーム報酬を獲得。", tag: "近日公開", color: "#c084fc" },
      ],
    },
    vi: { badge: "Hệ sinh thái trò chơi XPlay", title: "Khuếch đại lợi nhuận Bot", highlight: " Qua trò chơi", subtitle: "Từ trò chơi dự đoán đến hash Bitcoin — tối đa hóa lợi nhuận bot AI với hệ sinh thái trò chơi đa dạng của XPlay.", comingSoon: "Sắp ra mắt", live: "Trực tiếp", games: [ { icon: <Target className="w-8 h-8" />, name: "Trò chơi dự đoán", desc: "Dự đoán hướng giá crypto để kiếm lời. Đặt cược với lợi nhuận bot để nhân đôi thu nhập.", tag: "Trực tiếp", color: "#a78bfa", image: IMG_FUTURE_PRED }, { icon: <Bitcoin className="w-8 h-8" />, name: "Trò chơi Bitcoin Hash", desc: "Trò chơi công bằng dựa trên giá trị hash khối Bitcoin.", tag: "Trực tiếp", color: "#f59e0b", image: IMG_BITCOIN_HASH }, { icon: <Dice5 className="w-8 h-8" />, name: "Crypto Slots", desc: "Máy đánh bạc blockchain. Hợp đồng thông minh đảm bảo kết quả hoàn toàn công bằng.", tag: "Sắp ra mắt", color: "#34d399", image: IMG_SLOTS }, { icon: <Trophy className="w-8 h-8" />, name: "Giải đấu", desc: "Giải đấu hàng tuần thi đấu với người chơi toàn cầu.", tag: "Sắp ra mắt", color: "#fb923c" }, { icon: <Coins className="w-8 h-8" />, name: "Trò chơi Staking", desc: "Stake token XPlay và tự động nhận một phần lợi nhuận trò chơi.", tag: "Sắp ra mắt", color: "#7dd3fc" }, { icon: <Brain className="w-8 h-8" />, name: "AI Battle", desc: "1v1 chiến lược với AI. Phân tích mẫu AI để giành phần thưởng.", tag: "Sắp ra mắt", color: "#c084fc" } ] },
    th: { badge: "ระบบเกม XPlay", title: "เพิ่มผลกำไร Bot", highlight: " ผ่านเกม", subtitle: "จากเกมทำนายถึง Bitcoin hash — เพิ่มผลกำไร AI bot สูงสุดด้วยระบบเกมที่หลากหลายของ XPlay", comingSoon: "เร็วๆ นี้", live: "สด", games: [ { icon: <Target className="w-8 h-8" />, name: "เกมทำนาย", desc: "ทำนายทิศทางราคา crypto เพื่อรับผลตอบแทน", tag: "สด", color: "#a78bfa", image: IMG_FUTURE_PRED }, { icon: <Bitcoin className="w-8 h-8" />, name: "เกม Bitcoin Hash", desc: "เกมยุติธรรมบนค่า hash บล็อก Bitcoin", tag: "สด", color: "#f59e0b", image: IMG_BITCOIN_HASH }, { icon: <Dice5 className="w-8 h-8" />, name: "Crypto Slots", desc: "สล็อตบนบล็อกเชน สัญญาอัจฉริยะรับประกันความยุติธรรม", tag: "เร็วๆ นี้", color: "#34d399", image: IMG_SLOTS }, { icon: <Trophy className="w-8 h-8" />, name: "ทัวร์นาเมนต์", desc: "ทัวร์นาเมนต์รายสัปดาห์แข่งกับผู้เล่นทั่วโลก", tag: "เร็วๆ นี้", color: "#fb923c" }, { icon: <Coins className="w-8 h-8" />, name: "เกม Staking", desc: "เดิมพันธ์โทเคน XPlay และรับส่วนหนึ่งของผลกำไรเกมอัตโนมัติ", tag: "เร็วๆ นี้", color: "#7dd3fc" }, { icon: <Brain className="w-8 h-8" />, name: "AI Battle", desc: "1v1 ยุทธศาสตร์กับ AI", tag: "เร็วๆ นี้", color: "#c084fc" } ] },
    id: { badge: "Ekosistem Game XPlay", title: "Perkuat Keuntungan Bot", highlight: " Melalui Game", subtitle: "Dari game prediksi hingga hash Bitcoin — maksimalkan keuntungan bot AI dengan ekosistem game XPlay yang beragam.", comingSoon: "Segera Hadir", live: "Live", games: [ { icon: <Target className="w-8 h-8" />, name: "Game Prediksi", desc: "Prediksi arah harga crypto untuk mendapatkan keuntungan.", tag: "Live", color: "#a78bfa", image: IMG_FUTURE_PRED }, { icon: <Bitcoin className="w-8 h-8" />, name: "Game Bitcoin Hash", desc: "Game adil berdasarkan nilai hash blok Bitcoin.", tag: "Live", color: "#f59e0b", image: IMG_BITCOIN_HASH }, { icon: <Dice5 className="w-8 h-8" />, name: "Crypto Slots", desc: "Mesin slot berbasis blockchain. Smart contract menjamin hasil yang adil.", tag: "Segera Hadir", color: "#34d399", image: IMG_SLOTS }, { icon: <Trophy className="w-8 h-8" />, name: "Turnamen", desc: "Turnamen mingguan bersaing dengan pemain di seluruh dunia.", tag: "Segera Hadir", color: "#fb923c" }, { icon: <Coins className="w-8 h-8" />, name: "Game Staking", desc: "Stake token XPlay dan terima otomatis sebagian keuntungan game.", tag: "Segera Hadir", color: "#7dd3fc" }, { icon: <Brain className="w-8 h-8" />, name: "AI Battle", desc: "Pertarungan strategi 1v1 melawan AI.", tag: "Segera Hadir", color: "#c084fc" } ] },
    ru: { badge: "Игровая экосистема XPlay", title: "Усильте прибыль Бота", highlight: " Через игры", subtitle: "От игр предсказаний до Bitcoin hash — максимизируйте прибыль AI бота с разнообразными играми XPlay.", comingSoon: "Скоро", live: "Живо", games: [ { icon: <Target className="w-8 h-8" />, name: "Игра предсказаний", desc: "Предсказывайте направление цены crypto для получения прибыли.", tag: "Живо", color: "#a78bfa", image: IMG_FUTURE_PRED }, { icon: <Bitcoin className="w-8 h-8" />, name: "Игра Bitcoin Hash", desc: "Честная игра на основе значений hash блока Bitcoin.", tag: "Живо", color: "#f59e0b", image: IMG_BITCOIN_HASH }, { icon: <Dice5 className="w-8 h-8" />, name: "Crypto Slots", desc: "Слот-машина на блокчейне. Смарт-контракты гарантируют честные результаты.", tag: "Скоро", color: "#34d399", image: IMG_SLOTS }, { icon: <Trophy className="w-8 h-8" />, name: "Турнир", desc: "Еженедельные турниры с игроками всего мира.", tag: "Скоро", color: "#fb923c" }, { icon: <Coins className="w-8 h-8" />, name: "Игра Стейкинга", desc: "Стейкайте токены XPlay и автоматически получайте часть прибыли.", tag: "Скоро", color: "#7dd3fc" }, { icon: <Brain className="w-8 h-8" />, name: "AI Battle", desc: "1v1 стратегическая битва с AI.", tag: "Скоро", color: "#c084fc" } ] },
    ar: { badge: "نظام ألعاب XPlay", title: "تضخيم أرباح البوت", highlight: " عبر الألعاب", subtitle: "من ألعاب التنبؤ إلى hash البيتكوين — عظّم أرباح بوت AI بألعاب XPlay.", comingSoon: "قريباً", live: "مباشر", games: [ { icon: <Target className="w-8 h-8" />, name: "لعبة التنبؤ", desc: "توقع اتجاه سعر crypto لكسب الأرباح.", tag: "مباشر", color: "#a78bfa", image: IMG_FUTURE_PRED }, { icon: <Bitcoin className="w-8 h-8" />, name: "لعبة Bitcoin Hash", desc: "لعبة عادلة مبنية على قيم hash كتلة Bitcoin.", tag: "مباشر", color: "#f59e0b", image: IMG_BITCOIN_HASH }, { icon: <Dice5 className="w-8 h-8" />, name: "Crypto Slots", desc: "آلة قمار على البلوكشين. العقود الذكية تضمن نتائج عادلة.", tag: "قريباً", color: "#34d399", image: IMG_SLOTS }, { icon: <Trophy className="w-8 h-8" />, name: "بطولة", desc: "بطولات أسبوعية مع لاعبين من جميع أنحاء العالم.", tag: "قريباً", color: "#fb923c" }, { icon: <Coins className="w-8 h-8" />, name: "لعبة التخزين", desc: "خزّن رموز XPlay واحصل تلقائياً على جزء من أرباح اللعبة.", tag: "قريباً", color: "#7dd3fc" }, { icon: <Brain className="w-8 h-8" />, name: "AI Battle", desc: "معركة 1v1 استراتيجية ضد AI.", tag: "قريباً", color: "#c084fc" } ] },
    es: { badge: "Ecosistema de Juegos XPlay", title: "Amplifica Ganancias del Bot", highlight: " Con Juegos", subtitle: "Desde juegos de predicción hasta hash de Bitcoin — maximiza tus ganancias del bot IA con el diverso ecosistema de juegos XPlay.", comingSoon: "Próximamente", live: "En Vivo", games: [ { icon: <Target className="w-8 h-8" />, name: "Juego de Predicción", desc: "Predice la dirección del precio crypto para ganar.", tag: "En Vivo", color: "#a78bfa", image: IMG_FUTURE_PRED }, { icon: <Bitcoin className="w-8 h-8" />, name: "Juego Bitcoin Hash", desc: "Juego justo basado en valores hash de bloques Bitcoin.", tag: "En Vivo", color: "#f59e0b", image: IMG_BITCOIN_HASH }, { icon: <Dice5 className="w-8 h-8" />, name: "Crypto Slots", desc: "Máquina tragaperras blockchain. Contratos inteligentes garantizan resultados justos.", tag: "Próximamente", color: "#34d399", image: IMG_SLOTS }, { icon: <Trophy className="w-8 h-8" />, name: "Torneo", desc: "Torneos semanales compitiendo con jugadores de todo el mundo.", tag: "Próximamente", color: "#fb923c" }, { icon: <Coins className="w-8 h-8" />, name: "Juego de Staking", desc: "Haz staking de tokens XPlay y recibe automáticamente parte de las ganancias.", tag: "Próximamente", color: "#7dd3fc" }, { icon: <Brain className="w-8 h-8" />, name: "AI Battle", desc: "Batalla estratégica 1v1 contra IA.", tag: "Próximamente", color: "#c084fc" } ] },
    pt: { badge: "Ecossistema de Jogos XPlay", title: "Amplifica Lucros do Bot", highlight: " Com Jogos", subtitle: "De jogos de previsão ao hash do Bitcoin — maximize os lucros do bot IA com o diverso ecossistema de jogos XPlay.", comingSoon: "Em Breve", live: "Ao Vivo", games: [ { icon: <Target className="w-8 h-8" />, name: "Jogo de Previsão", desc: "Preveja a direção do preço crypto para ganhar.", tag: "Ao Vivo", color: "#a78bfa", image: IMG_FUTURE_PRED }, { icon: <Bitcoin className="w-8 h-8" />, name: "Jogo Bitcoin Hash", desc: "Jogo justo baseado em valores hash de blocos Bitcoin.", tag: "Ao Vivo", color: "#f59e0b", image: IMG_BITCOIN_HASH }, { icon: <Dice5 className="w-8 h-8" />, name: "Crypto Slots", desc: "Máquina caça-níqueis blockchain. Contratos inteligentes garantem resultados justos.", tag: "Em Breve", color: "#34d399", image: IMG_SLOTS }, { icon: <Trophy className="w-8 h-8" />, name: "Torneio", desc: "Torneios semanais competindo com jogadores do mundo todo.", tag: "Em Breve", color: "#fb923c" }, { icon: <Coins className="w-8 h-8" />, name: "Jogo de Staking", desc: "Faça staking de tokens XPlay e receba automaticamente parte dos lucros.", tag: "Em Breve", color: "#7dd3fc" }, { icon: <Brain className="w-8 h-8" />, name: "AI Battle", desc: "Batalha estratégica 1v1 contra IA.", tag: "Em Breve", color: "#c084fc" } ] },
    de: { badge: "XPlay Spiel-Ökosystem", title: "Bot-Gewinne Verstärken", highlight: " Durch Spiele", subtitle: "Von Vorhersagespielen bis Bitcoin-Hash — maximiere deine KI-Bot-Gewinne mit XPlays vielfältigem Spiel-Ökosystem.", comingSoon: "Demnächst", live: "Live", games: [ { icon: <Target className="w-8 h-8" />, name: "Vorhersagespiel", desc: "Sage die Kursrichtung von Krypto vorher, um zu gewinnen.", tag: "Live", color: "#a78bfa", image: IMG_FUTURE_PRED }, { icon: <Bitcoin className="w-8 h-8" />, name: "Bitcoin Hash Spiel", desc: "Faires Spiel basierend auf Bitcoin-Block-Hash-Werten.", tag: "Live", color: "#f59e0b", image: IMG_BITCOIN_HASH }, { icon: <Dice5 className="w-8 h-8" />, name: "Crypto Slots", desc: "Blockchain-basierter Spielautomat. Smart Contracts garantieren faire Ergebnisse.", tag: "Demnächst", color: "#34d399", image: IMG_SLOTS }, { icon: <Trophy className="w-8 h-8" />, name: "Turnier", desc: "Wöchentliche Turniere mit Spielern weltweit.", tag: "Demnächst", color: "#fb923c" }, { icon: <Coins className="w-8 h-8" />, name: "Staking Spiel", desc: "Stake XPlay-Token und erhalte automatisch einen Teil der Spielgewinne.", tag: "Demnächst", color: "#7dd3fc" }, { icon: <Brain className="w-8 h-8" />, name: "AI Battle", desc: "1v1 Strategieschlacht gegen KI.", tag: "Demnächst", color: "#c084fc" } ] },
    fr: { badge: "Ecosystème de Jeux XPlay", title: "Amplifier les Profits du Bot", highlight: " Via les Jeux", subtitle: "Des jeux de prédiction au hash Bitcoin — maximisez vos profits du bot IA avec le divers écosystème de jeux XPlay.", comingSoon: "Bientôt", live: "En Direct", games: [ { icon: <Target className="w-8 h-8" />, name: "Jeu de Prédiction", desc: "Prédites la direction du prix crypto pour gagner.", tag: "En Direct", color: "#a78bfa", image: IMG_FUTURE_PRED }, { icon: <Bitcoin className="w-8 h-8" />, name: "Jeu Bitcoin Hash", desc: "Jeu équitable basé sur les valeurs hash des blocs Bitcoin.", tag: "En Direct", color: "#f59e0b", image: IMG_BITCOIN_HASH }, { icon: <Dice5 className="w-8 h-8" />, name: "Crypto Slots", desc: "Machine à sous blockchain. Les contrats intelligents garantissent des résultats équitables.", tag: "Bientôt", color: "#34d399", image: IMG_SLOTS }, { icon: <Trophy className="w-8 h-8" />, name: "Tournoi", desc: "Tournois hebdomadaires en compétition avec des joueurs du monde entier.", tag: "Bientôt", color: "#fb923c" }, { icon: <Coins className="w-8 h-8" />, name: "Jeu de Staking", desc: "Stakez des tokens XPlay et recevez automatiquement une partie des profits.", tag: "Bientôt", color: "#7dd3fc" }, { icon: <Brain className="w-8 h-8" />, name: "AI Battle", desc: "Bataille stratégique 1v1 contre IA.", tag: "Bientôt", color: "#c084fc" } ] },
    tr: { badge: "XPlay Oyun Ekosistemi", title: "Bot Kârlarını Artır", highlight: " Oyunlarla", subtitle: "Tahmin oyunlarından Bitcoin hash'e — XPlay'in çeşitli oyun ekosistemiyle AI bot kârlarınızı maksimize edin.", comingSoon: "Yakında", live: "Canlı", games: [ { icon: <Target className="w-8 h-8" />, name: "Tahmin Oyunu", desc: "Crypto fiyat yönünü tahmin ederek kazanın.", tag: "Canlı", color: "#a78bfa", image: IMG_FUTURE_PRED }, { icon: <Bitcoin className="w-8 h-8" />, name: "Bitcoin Hash Oyunu", desc: "Bitcoin blok hash değerlerine dayalı adil oyun.", tag: "Canlı", color: "#f59e0b", image: IMG_BITCOIN_HASH }, { icon: <Dice5 className="w-8 h-8" />, name: "Crypto Slots", desc: "Blockchain tabanlı slot makinesi. Akıllı sözleşmeler adil sonuçları garanti eder.", tag: "Yakında", color: "#34d399", image: IMG_SLOTS }, { icon: <Trophy className="w-8 h-8" />, name: "Turnuva", desc: "Dünya genelindeki oyuncularla yarışan haftalık turnuvalar.", tag: "Yakında", color: "#fb923c" }, { icon: <Coins className="w-8 h-8" />, name: "Staking Oyunu", desc: "XPlay tokenlarını stake edin ve oyun kârlarının bir kısmını otomatik alın.", tag: "Yakında", color: "#7dd3fc" }, { icon: <Brain className="w-8 h-8" />, name: "AI Battle", desc: "AI'ya karşı 1v1 strateji savaşı.", tag: "Yakında", color: "#c084fc" } ] },
  } as Record<string, any>;
  const tx = (texts[lang] ?? texts['en'])!;

  return (
    <section id="games" className="py-24 relative overflow-hidden">
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, #080612 0%, #0a0618 50%, #080612 100%)" }} />
      <FloatingParticles />

      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 mb-4 px-4 py-1.5 rounded-full border text-xs font-medium uppercase tracking-wider"
            style={{ borderColor: "#7c5cbf50", background: "#7c5cbf15", color: "#c4b0f0" }}>
            <Gamepad2 className="w-3.5 h-3.5" />{tx.badge}
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4">
            {tx.title}
            <span style={{ background: "linear-gradient(135deg, #7dd3fc, #a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              {tx.highlight}
            </span>
          </h2>
          <p className="text-lg max-w-2xl mx-auto" style={{ color: "#9080c0" }}>{tx.subtitle}</p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {tx.games.map((game: any, i: number) => (
            <div key={i} className="group relative rounded-2xl p-6 border transition-all duration-300 hover:-translate-y-1 cursor-pointer"
              style={{ background: "#12091f", borderColor: "#2a1f4e" }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = `${game.color}60`; (e.currentTarget as HTMLElement).style.boxShadow = `0 0 30px ${game.color}20`; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#2a1f4e"; (e.currentTarget as HTMLElement).style.boxShadow = "none"; }}>
              {/* Game image */}
              {game.image && (
                <div className="relative h-32 -mx-6 -mt-6 mb-4 overflow-hidden rounded-t-2xl">
                  <img src={game.image} alt={game.name} className="w-full h-full object-cover opacity-70" />
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#12091f]" />
                  <span className={`absolute top-2 right-2 px-2.5 py-1 rounded-full text-xs font-medium border ${game.tag === tx.live || game.tag === "Live" || game.tag === "上线" || game.tag === "ライブ" ? "text-green-400 bg-green-400/10 border-green-400/30" : "text-[#9080c0] bg-[#2a1f4e]/50 border-[#3a2a6e]"}`}>
                    {game.tag}
                  </span>
                </div>
              )}
              <div className="flex items-start justify-between mb-4">
                <div className="p-3 rounded-xl border" style={{ color: game.color, background: `${game.color}15`, borderColor: `${game.color}30` }}>
                  {game.icon}
                </div>
                {!game.image && (
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${game.tag === tx.live || game.tag === "Live" || game.tag === "上线" || game.tag === "ライブ" ? "text-green-400 bg-green-400/10 border-green-400/30" : "text-[#9080c0] bg-[#2a1f4e]/50 border-[#3a2a6e]"}`}>
                    {game.tag}
                  </span>
                )}
              </div>
              <h3 className="text-lg font-bold text-white mb-2">{game.name}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "#7060a8" }}>{game.desc}</p>
              <div className="mt-4 flex items-center gap-1 text-xs font-medium" style={{ color: game.color }}>
                <ChevronRight className="w-3.5 h-3.5" />
                {lang === "ko" ? "자세히 보기" : lang === "zh" ? "了解更多" : lang === "ja" ? "詳細を見る" : "Learn More"}
              </div>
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
    <Shield className="w-6 h-6" />, <Zap className="w-6 h-6" />, <TrendingUp className="w-6 h-6" />,
    <Users className="w-6 h-6" />, <Globe className="w-6 h-6" />, <Lock className="w-6 h-6" />,
  ];
  const colors = ["#a78bfa", "#7dd3fc", "#34d399", "#fb923c", "#f472b6", "#60a5fa"];

  return (
    <section id="features" className="py-24 relative">
      <div className="absolute inset-0">
        <img src={IMG_FEATURES_BG} alt="" className="w-full h-full object-cover opacity-15" />
        <div className="absolute inset-0" style={{ background: "#0e0820cc" }} />
      </div>
      <div className="relative container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4">
            {t.title}<span style={{ background: "linear-gradient(135deg, #7dd3fc, #a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>{t.titleHighlight}</span>
          </h2>
          <p className="text-lg max-w-2xl mx-auto" style={{ color: "#9080c0" }}>{t.subtitle}</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {t.items.map((feature, idx) => (
            <div key={feature.title} className="group rounded-xl p-6 border transition-all duration-300 hover:-translate-y-1"
              style={{ background: "#12091f", borderColor: "#2a1f4e" }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = `${colors[idx]}50`; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#2a1f4e"; }}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 border"
                style={{ color: colors[idx], background: `${colors[idx]}15`, borderColor: `${colors[idx]}30` }}>
                {icons[idx]}
              </div>
              <h3 className="text-lg font-bold text-white mb-2">{feature.title}</h3>
              <p className="text-sm leading-relaxed" style={{ color: "#7060a8" }}>{feature.description}</p>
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
    { id: 4, user: "0x0ea7****20af", amount: "12,500.00", type: "Turbo Bot", country: "🇺🇸", time: "1m ago" },
    { id: 5, user: "0xe2b2****4bb6", amount: "3,200.00", type: "Velocity Bot", country: "🇯🇵", time: "2m ago" },
  ]);

  useEffect(() => {
    const interval = setInterval(() => {
      const countries = ["🇰🇷", "🇻🇳", "🇺🇸", "🇯🇵", "🇨🇳", "🇸🇬"];
      const types = ["Sprint Bot", "Velocity Bot", "Turbo Bot", "미래예측 게임", "Bitcoin Hash"];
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
      <div className="absolute inset-0">
        <img src={IMG_STATS_BG} alt="" className="w-full h-full object-cover opacity-8" />
        <div className="absolute inset-0" style={{ background: "#080612e8" }} />
      </div>
      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white">
              {t.title}<span style={{ background: "linear-gradient(135deg, #7dd3fc, #a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>{t.titleHighlight}</span>
            </h2>
            <p className="text-sm mt-1" style={{ color: "#6050a0" }}>{t.subtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
            <span className="text-purple-400 text-sm font-medium">{t.liveLabel}</span>
          </div>
        </div>
        <div className="space-y-3">
          {transactions.map((tx) => (
            <div key={tx.id} className="flex items-center justify-between rounded-xl px-5 py-4 border transition-all"
              style={{ background: "#12091f80", borderColor: "#2a1f4e" }}>
              <div className="flex items-center gap-3">
                <span className="text-2xl">{tx.country}</span>
                <div>
                  <div className="text-sm font-medium text-white font-mono">{tx.user}</div>
                  <div className="text-xs" style={{ color: "#6050a0" }}>{tx.type}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-bold text-purple-400">+${tx.amount}</div>
                <div className="text-xs" style={{ color: "#6050a0" }}>{tx.time}</div>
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
      <div className="absolute inset-0">
        <img src={IMG_SECURITY} alt="" className="w-full h-full object-cover opacity-8" />
        <div className="absolute inset-0" style={{ background: "#0a0618e8" }} />
      </div>
      <div className="relative container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4">
            {t.title}<span style={{ background: "linear-gradient(135deg, #7dd3fc, #a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>{t.titleHighlight}</span>
          </h2>
          <p className="text-lg" style={{ color: "#9080c0" }}>{t.subtitle}</p>
        </div>
        <Accordion type="single" collapsible className="space-y-3">
          {t.items.map((faq, i) => (
            <AccordionItem key={i} value={`item-${i}`}
              className="rounded-xl px-6 border transition-colors"
              style={{ background: "#12091f", borderColor: "#2a1f4e" }}>
              <AccordionTrigger className="text-white font-medium text-left hover:no-underline py-5">{faq.q}</AccordionTrigger>
              <AccordionContent className="pb-5 leading-relaxed" style={{ color: "#9080c0" }}>{faq.a}</AccordionContent>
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
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4">
            {t.title}<span style={{ background: "linear-gradient(135deg, #7dd3fc, #a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>{t.titleHighlight}</span>
          </h2>
          <p className="text-lg max-w-2xl mx-auto" style={{ color: "#9080c0" }}>{t.subtitle}</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {t.steps.map((step, i) => (
            <div key={i} className="relative">
              {i < t.steps.length - 1 && (
                <div className="hidden lg:block absolute top-8 left-full w-full h-px z-10"
                  style={{ background: "linear-gradient(90deg, #7c5cbf50, transparent)" }} />
              )}
              <div className="rounded-xl p-6 border transition-all duration-300 hover:-translate-y-1"
                style={{ background: "#12091f", borderColor: "#2a1f4e" }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#7c5cbf60"; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "#2a1f4e"; }}>
                <div className="text-4xl font-bold mb-4"
                  style={{ background: "linear-gradient(135deg, #7dd3fc, #a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                  0{i + 1}
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{step.title}</h3>
                <p className="text-sm leading-relaxed" style={{ color: "#7060a8" }}>{step.desc}</p>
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
    <footer className="border-t py-12" style={{ borderColor: "#2a1f4e" }}>
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <img src={XPLAY_LOGO} alt="XPlay" className="w-8 h-8 object-contain" />
              <span className="font-bold text-xl" style={{ background: "linear-gradient(135deg, #7dd3fc, #a78bfa)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>XPlay</span>
            </div>
            <p className="text-sm max-w-xs leading-relaxed" style={{ color: "#6050a0" }}>{t.desc}</p>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">{t.platform}</h4>
            <ul className="space-y-2">
              {["Sprint Bot", "Velocity Bot", "Turbo Bot", nav.guide].map((item) => (
                <li key={item}><a href="#" className="text-sm transition-colors" style={{ color: "#6050a0" }} onMouseEnter={(e) => (e.target as HTMLElement).style.color = "white"} onMouseLeave={(e) => (e.target as HTMLElement).style.color = "#6050a0"}>{item}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4 text-sm uppercase tracking-wider">{t.community}</h4>
            <ul className="space-y-2">
              {["Telegram", "Twitter", "Discord", "Support"].map((item) => (
                <li key={item}><a href="#" className="text-sm transition-colors" style={{ color: "#6050a0" }} onMouseEnter={(e) => (e.target as HTMLElement).style.color = "white"} onMouseLeave={(e) => (e.target as HTMLElement).style.color = "#6050a0"}>{item}</a></li>
              ))}
            </ul>
          </div>
        </div>
        <div className="border-t pt-8 flex flex-col sm:flex-row items-center justify-between gap-4" style={{ borderColor: "#2a1f4e" }}>
          <p className="text-xs" style={{ color: "#4030a0" }}>{t.copyright}</p>
          <p className="text-xs" style={{ color: "#4030a0" }}>{t.disclaimer}</p>
        </div>
      </div>
    </footer>
  );
}

// ─── Main Export ───────────────────────────────────────────────────────────────
export default function Home() {
  const { lang, setLang, isRTL } = useHomeLang();
  const [activeTab, setActiveTab] = useState("home");
  const isHomeTab = activeTab === "home";
  return (
    <div className="min-h-screen text-white" dir={isRTL ? "rtl" : "ltr"} style={{ background: "#080612" }}>
      <Navbar lang={lang} setLang={setLang} />
      <TradingMonitorSection activeTab={activeTab} onTabChange={setActiveTab} />
      {isHomeTab && (
        <>
          <HeroSection lang={lang} />
          <ProfitFlowSection lang={lang} />
          <ProductsSection lang={lang} />
          <MiningSimulator lang={lang} />
          <GamesSection lang={lang} />
          <FeaturesSection lang={lang} />
          <LiveFeedSection lang={lang} />
          <FAQSection lang={lang} />
          <GuideSection lang={lang} />
          <Footer lang={lang} />
        </>
      )}
    </div>
  );
}
