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
  Bot, Cpu, Activity, BarChart3, Lock, Star
} from "lucide-react";

// ─── Navigation ────────────────────────────────────────────────────────────────
function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [, navigate] = useLocation();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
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
            {["Products", "Features", "FAQ", "Guide"].map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase()}`}
                className="text-sm text-[oklch(0.7_0.02_260)] hover:text-white transition-colors duration-200"
              >
                {item}
              </a>
            ))}
          </div>

          {/* CTA Buttons */}
          <div className="hidden md:flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/admin/login")}
              className="border-[oklch(0.35_0.1_25)] text-[oklch(0.8_0.02_260)] hover:bg-[oklch(0.55_0.22_25/0.1)] hover:text-white hover:border-[oklch(0.55_0.22_25)]"
            >
              Admin
            </Button>
            <Button size="sm" className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white border-0 glow-red">
              Connect Wallet
            </Button>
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
              {["Products", "Features", "FAQ", "Guide"].map((item) => (
                <a
                  key={item}
                  href={`#${item.toLowerCase()}`}
                  className="text-sm text-[oklch(0.7_0.02_260)] hover:text-white px-2"
                  onClick={() => setIsOpen(false)}
                >
                  {item}
                </a>
              ))}
              <div className="flex flex-col gap-2 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { navigate("/admin/login"); setIsOpen(false); }}
                  className="w-full border-[oklch(0.35_0.1_25)] text-[oklch(0.8_0.02_260)]"
                >
                  Admin Login
                </Button>
                <Button size="sm" className="w-full bg-gradient-to-r from-red-600 to-red-700 text-white border-0">
                  Connect Wallet
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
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
function HeroSection() {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16">
      {/* Background effects */}
      <div className="absolute inset-0 bg-grid opacity-30" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[oklch(0.08_0.015_260/0.5)] to-[oklch(0.08_0.015_260)]" />

      {/* Radial glow */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-[oklch(0.55_0.22_25/0.08)] blur-[100px] pointer-events-none" />

      <div className="relative z-10 container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl text-center">
        <Badge className="mb-6 bg-[oklch(0.55_0.22_25/0.15)] text-[oklch(0.75_0.22_25)] border border-[oklch(0.55_0.22_25/0.3)] px-4 py-1.5 text-xs font-medium tracking-wider uppercase">
          ⚡ Lightning Network Powered
        </Badge>

        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-display font-bold mb-6 leading-tight">
          <span className="text-white">Lightning Network</span>
          <br />
          <span className="text-gradient-red">Cryptocurrency</span>
          <br />
          <span className="text-white">Exchange</span>
        </h1>

        <p className="text-lg sm:text-xl text-[oklch(0.65_0.02_260)] max-w-2xl mx-auto mb-10 leading-relaxed font-body">
          Advanced AI-powered trading bots with automated arbitrage strategies.
          Maximize your crypto returns with our Matrix Contract Bot technology.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
          <Button
            size="lg"
            className="bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white border-0 glow-red px-8 py-6 text-base font-semibold"
          >
            <Zap className="w-5 h-5 mr-2" />
            Start Trading Now
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="border-[oklch(0.35_0.1_25)] text-[oklch(0.8_0.02_260)] hover:bg-[oklch(0.55_0.22_25/0.1)] hover:text-white hover:border-[oklch(0.55_0.22_25)] px-8 py-6 text-base"
          >
            <ExternalLink className="w-5 h-5 mr-2" />
            View Documentation
          </Button>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
          {[
            { label: "Total Users", value: 467, suffix: "+" },
            { label: "Total Volume", value: 104327, prefix: "$", suffix: "" },
            { label: "Daily ROI", value: 1.5, suffix: "%" },
            { label: "Countries", value: 12, suffix: "+" },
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

      {/* Scroll indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 animate-bounce">
        <div className="w-px h-8 bg-gradient-to-b from-[oklch(0.55_0.22_25)] to-transparent" />
        <div className="w-2 h-2 rounded-full bg-[oklch(0.55_0.22_25)]" />
      </div>
    </section>
  );
}

// ─── Bot Products Section ──────────────────────────────────────────────────────
function ProductsSection() {
  const products = [
    {
      id: "sprint",
      name: "Sprint Bot",
      nameKo: "스프린트 봇",
      icon: <Zap className="w-8 h-8" />,
      badge: "Popular",
      badgeColor: "bg-[oklch(0.55_0.22_25/0.2)] text-[oklch(0.75_0.22_25)] border-[oklch(0.55_0.22_25/0.3)]",
      minAmount: "100",
      maxAmount: "9,999",
      dailyRoi: "1.5%",
      cycleDays: 30,
      totalRoi: "45%",
      features: ["Automated arbitrage", "Daily distributions", "Low entry barrier", "24/7 operation"],
      color: "from-red-600/20 to-red-800/10",
      borderColor: "border-red-500/30",
      glowColor: "hover:border-red-500/60 hover:shadow-[0_0_30px_oklch(0.55_0.22_25/0.2)]",
    },
    {
      id: "velocity",
      name: "Velocity Bot",
      nameKo: "벨로시티 봇",
      icon: <Cpu className="w-8 h-8" />,
      badge: "Premium",
      badgeColor: "bg-orange-500/20 text-orange-400 border-orange-500/30",
      minAmount: "10,000",
      maxAmount: "99,999",
      dailyRoi: "2.0%",
      cycleDays: 60,
      totalRoi: "120%",
      features: ["Advanced AI trading", "Priority execution", "Higher ROI", "Dedicated support"],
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
            Matrix Contract Bot
          </Badge>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold text-white mb-4">
            Choose Your <span className="text-gradient-red">Trading Bot</span>
          </h2>
          <p className="text-[oklch(0.65_0.02_260)] max-w-2xl mx-auto text-lg">
            Select the bot that matches your investment strategy and start earning automated returns.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {products.map((product) => (
            <div
              key={product.id}
              className={`relative bg-gradient-to-br ${product.color} border ${product.borderColor} ${product.glowColor} rounded-2xl p-8 transition-all duration-300 hover-lift`}
            >
              {/* Badge */}
              <div className="flex items-start justify-between mb-6">
                <div className={`text-[oklch(0.75_0.22_25)] p-3 rounded-xl bg-[oklch(0.55_0.22_25/0.1)] border border-[oklch(0.55_0.22_25/0.2)]`}>
                  {product.icon}
                </div>
                <Badge className={`${product.badgeColor} border text-xs font-medium`}>
                  {product.badge}
                </Badge>
              </div>

              {/* Product Name */}
              <h3 className="text-2xl font-display font-bold text-white mb-1">{product.name}</h3>
              <p className="text-[oklch(0.55_0.02_260)] text-sm mb-6">{product.nameKo}</p>

              {/* ROI Stats */}
              <div className="grid grid-cols-3 gap-4 mb-6 p-4 bg-[oklch(0.08_0.015_260/0.5)] rounded-xl border border-[oklch(0.22_0.035_260)]">
                <div className="text-center">
                  <div className="text-xl font-display font-bold text-gradient-red">{product.dailyRoi}</div>
                  <div className="text-xs text-[oklch(0.5_0.02_260)] mt-1">Daily ROI</div>
                </div>
                <div className="text-center border-x border-[oklch(0.22_0.035_260)]">
                  <div className="text-xl font-display font-bold text-white">{product.cycleDays}d</div>
                  <div className="text-xs text-[oklch(0.5_0.02_260)] mt-1">Cycle</div>
                </div>
                <div className="text-center">
                  <div className="text-xl font-display font-bold text-green-400">{product.totalRoi}</div>
                  <div className="text-xs text-[oklch(0.5_0.02_260)] mt-1">Total ROI</div>
                </div>
              </div>

              {/* Amount Range */}
              <div className="flex items-center justify-between mb-6 text-sm">
                <span className="text-[oklch(0.55_0.02_260)]">Investment Range</span>
                <span className="text-white font-medium">${product.minAmount} – ${product.maxAmount}</span>
              </div>

              {/* Features */}
              <ul className="space-y-2 mb-8">
                {product.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2 text-sm text-[oklch(0.75_0.02_260)]">
                    <CheckCircle className="w-4 h-4 text-[oklch(0.55_0.22_25)] flex-shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>

              <Button className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white border-0 font-semibold">
                Get Started <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Features Section ──────────────────────────────────────────────────────────
function FeaturesSection() {
  const features = [
    {
      icon: <Shield className="w-6 h-6" />,
      title: "Zero-Knowledge Proof",
      description: "Advanced ZKP technology ensures complete privacy and security for all transactions on the Lightning Network.",
    },
    {
      icon: <Zap className="w-6 h-6" />,
      title: "Lightning Fast",
      description: "Transactions complete in milliseconds using the Lightning Network protocol for instant settlements.",
    },
    {
      icon: <TrendingUp className="w-6 h-6" />,
      title: "Automated Arbitrage",
      description: "AI-powered bots continuously scan markets for arbitrage opportunities to maximize your returns.",
    },
    {
      icon: <Users className="w-6 h-6" />,
      title: "Referral System",
      description: "Earn additional rewards by referring new users to the platform with our multi-level referral program.",
    },
    {
      icon: <Globe className="w-6 h-6" />,
      title: "Global Access",
      description: "Available in 12+ countries with support for multiple cryptocurrencies and fiat currencies.",
    },
    {
      icon: <Lock className="w-6 h-6" />,
      title: "Non-Custodial",
      description: "Your funds remain in your wallet at all times. We never hold your assets — true DeFi principles.",
    },
  ];

  return (
    <section id="features" className="py-24 relative">
      <div className="absolute inset-0 bg-[oklch(0.1_0.018_260/0.5)]" />
      <div className="relative container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold text-white mb-4">
            Why Choose <span className="text-gradient-red">XPlayBot</span>
          </h2>
          <p className="text-[oklch(0.65_0.02_260)] max-w-2xl mx-auto text-lg">
            Built on cutting-edge blockchain technology with enterprise-grade security.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="group bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] hover:border-[oklch(0.55_0.22_25/0.4)] rounded-xl p-6 transition-all duration-300 hover-lift"
            >
              <div className="w-12 h-12 rounded-xl bg-[oklch(0.55_0.22_25/0.1)] border border-[oklch(0.55_0.22_25/0.2)] flex items-center justify-center text-[oklch(0.65_0.22_25)] mb-4 group-hover:bg-[oklch(0.55_0.22_25/0.2)] transition-colors">
                {feature.icon}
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
function LiveFeedSection() {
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
        time: "just now",
      };
      setTransactions((prev) => [newTx, ...prev.slice(0, 4)]);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <section className="py-24 relative overflow-hidden">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-display font-bold text-white">
              Live <span className="text-gradient-red">Transactions</span>
            </h2>
            <p className="text-[oklch(0.55_0.02_260)] text-sm mt-1">Real-time global trading activity</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
            <span className="text-green-400 text-sm font-medium">LIVE</span>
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
function FAQSection() {
  const faqs = [
    {
      q: "What is XPlayBot?",
      a: "XPlayBot is a Lightning Network-based cryptocurrency exchange platform that uses AI-powered trading bots (Matrix Contract Bot) to automate arbitrage strategies and generate consistent returns for users.",
    },
    {
      q: "How does the Matrix Contract Bot work?",
      a: "The Matrix Contract Bot uses advanced algorithms to scan multiple exchanges simultaneously, identifying price discrepancies and executing arbitrage trades automatically. All transactions are secured using Zero-Knowledge Proof (ZKP) technology.",
    },
    {
      q: "What is the minimum investment?",
      a: "The Sprint Bot requires a minimum investment of $100 USDT, while the Velocity Bot requires a minimum of $10,000 USDT. Both bots offer daily ROI distributions.",
    },
    {
      q: "How are profits distributed?",
      a: "Profits are distributed daily to your registered receiving address. The distribution threshold is set at 5 USDT by default, and you can customize this in your account settings.",
    },
    {
      q: "Is my investment safe?",
      a: "XPlayBot operates on a non-custodial basis — your funds remain in your wallet at all times. We use smart contracts on the Polygon network with multi-signature security for all operations.",
    },
    {
      q: "How does the referral system work?",
      a: "You can earn additional rewards by referring new users to XPlayBot. Our multi-level referral program rewards you based on the trading volume of users you've referred, with different reward rates for each level.",
    },
    {
      q: "What cryptocurrencies are supported?",
      a: "XPlayBot currently supports USDT (Polygon), with plans to add support for USDC, ETH, and BNB in future updates.",
    },
    {
      q: "How do I connect my wallet?",
      a: "Click the 'Connect Wallet' button in the navigation bar. We support MetaMask, WalletConnect, and other Web3 wallets. Make sure you're connected to the Polygon network.",
    },
    {
      q: "What is Zero-Knowledge Proof (ZKP)?",
      a: "ZKP is a cryptographic method that allows one party to prove to another that a statement is true without revealing any additional information. XPlayBot uses ZKP to ensure complete transaction privacy while maintaining verifiability.",
    },
    {
      q: "How can I contact support?",
      a: "You can reach our support team through the official Telegram channel @xplaybot_official or through the customer service portal on our platform.",
    },
  ];

  return (
    <section id="faq" className="py-24 relative">
      <div className="absolute inset-0 bg-[oklch(0.1_0.018_260/0.3)]" />
      <div className="relative container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold text-white mb-4">
            Frequently Asked <span className="text-gradient-red">Questions</span>
          </h2>
          <p className="text-[oklch(0.65_0.02_260)] text-lg">
            Everything you need to know about XPlayBot.
          </p>
        </div>

        <Accordion type="single" collapsible className="space-y-3">
          {faqs.map((faq, i) => (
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
function GuideSection() {
  const steps = [
    { step: "01", title: "Connect Wallet", desc: "Connect your Web3 wallet (MetaMask or WalletConnect) to the Polygon network." },
    { step: "02", title: "Choose a Bot", desc: "Select Sprint Bot or Velocity Bot based on your investment amount and goals." },
    { step: "03", title: "Deposit USDT", desc: "Send USDT to the contract address provided. Minimum $100 for Sprint Bot." },
    { step: "04", title: "Earn Daily", desc: "Your bot starts trading automatically. Profits are distributed daily to your wallet." },
  ];

  return (
    <section id="guide" className="py-24 relative">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold text-white mb-4">
            How to <span className="text-gradient-red">Get Started</span>
          </h2>
          <p className="text-[oklch(0.65_0.02_260)] text-lg max-w-2xl mx-auto">
            Start earning in 4 simple steps. No technical knowledge required.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step, i) => (
            <div key={step.step} className="relative">
              {i < steps.length - 1 && (
                <div className="hidden lg:block absolute top-8 left-full w-full h-px bg-gradient-to-r from-[oklch(0.55_0.22_25/0.5)] to-transparent z-10" />
              )}
              <div className="bg-[oklch(0.12_0.022_260/0.8)] border border-[oklch(0.22_0.035_260)] hover:border-[oklch(0.55_0.22_25/0.4)] rounded-xl p-6 transition-all duration-300 hover-lift">
                <div className="text-4xl font-display font-bold text-gradient-red mb-4">{step.step}</div>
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
function Footer() {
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
              Lightning Network-based cryptocurrency exchange platform with AI-powered automated trading bots.
            </p>
          </div>

          <div>
            <h4 className="font-display font-semibold text-white mb-4 text-sm uppercase tracking-wider">Platform</h4>
            <ul className="space-y-2">
              {["Sprint Bot", "Velocity Bot", "Referral Program", "Documentation"].map((item) => (
                <li key={item}>
                  <a href="#" className="text-sm text-[oklch(0.55_0.02_260)] hover:text-white transition-colors">{item}</a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold text-white mb-4 text-sm uppercase tracking-wider">Community</h4>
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
          <p className="text-xs text-[oklch(0.45_0.02_260)]">
            © 2026 XPlayBot. All rights reserved.
          </p>
          <p className="text-xs text-[oklch(0.45_0.02_260)]">
            Trading involves risk. Past performance does not guarantee future results.
          </p>
        </div>
      </div>
    </footer>
  );
}

// ─── Main Export ───────────────────────────────────────────────────────────────
export default function Home() {
  return (
    <div className="min-h-screen bg-[oklch(0.08_0.015_260)] text-white">
      <Navbar />
      <HeroSection />
      <ProductsSection />
      <FeaturesSection />
      <LiveFeedSection />
      <FAQSection />
      <GuideSection />
      <Footer />
    </div>
  );
}
