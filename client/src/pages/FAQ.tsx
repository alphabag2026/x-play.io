import { useState } from "react";
import { useLocation } from "wouter";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, HelpCircle, Search, MessageCircle, ExternalLink, Zap, Shield, TrendingUp, Users, Wallet, Bot } from "lucide-react";
import { homeTranslations, homeLangOptions, type HomeLang } from "@/i18n/homeTranslations";

const categoryIcons: Record<string, typeof Bot> = {
  platform: Bot,
  trading: TrendingUp,
  security: Shield,
  referral: Users,
  wallet: Wallet,
  general: Zap,
};

// Extended FAQ data with categories
const extendedFAQ = {
  en: [
    { category: "platform", q: "What is XPlayBot?", a: "XPlayBot is a Lightning Network-based cryptocurrency exchange platform that uses AI-powered trading bots (Matrix Contract Bot) to automate arbitrage strategies and generate consistent returns for users." },
    { category: "trading", q: "How does the Matrix Contract Bot work?", a: "The Matrix Contract Bot uses advanced algorithms to scan multiple exchanges simultaneously, identifying price discrepancies and executing arbitrage trades automatically. All transactions are secured using Zero-Knowledge Proof (ZKP) technology." },
    { category: "trading", q: "What is the minimum investment?", a: "The Sprint Bot requires a minimum investment of $100 USDT, while the Velocity Bot requires a minimum of $10,000 USDT. Both bots offer daily ROI distributions." },
    { category: "wallet", q: "How are profits distributed?", a: "Profits are distributed daily to your registered receiving address. The distribution threshold is set at 5 USDT by default, and you can customize this in your account settings." },
    { category: "security", q: "Is my investment safe?", a: "XPlayBot operates on a non-custodial basis — your funds remain in your wallet at all times. We use smart contracts on the BSC network with multi-signature security for all operations." },
    { category: "referral", q: "How does the referral system work?", a: "You can earn additional rewards by referring new users to XPlayBot. Our multi-level referral program rewards you based on the trading volume of users you've referred, with different reward rates for each level." },
    { category: "platform", q: "Which networks are supported?", a: "XPlayBot primarily operates on the BNB Smart Chain (BSC) network. USDT (BEP-20) is the main trading and payment token." },
    { category: "wallet", q: "How do I set up my receiving address?", a: "Go to Dashboard > Wallet Settings or the Revenue Address page. Enter your BSC-compatible wallet address that can receive USDT (BEP-20) tokens." },
    { category: "trading", q: "What are the different bot tiers?", a: "Sprint Bot ($100-$9,999): 0.8% daily ROI, 90-day cycle. Velocity Bot ($10,000-$49,999): 1.0% daily ROI, 120-day cycle. Turbo Bot ($50,000+): 1.2% daily ROI, 150-day cycle." },
    { category: "security", q: "What happens if I lose access to my wallet?", a: "Since XPlayBot is non-custodial, your funds are always in your wallet. If you lose access, use your wallet's recovery phrase. XPlayBot cannot access or recover your wallet." },
    { category: "general", q: "Can I cancel my subscription?", a: "Active subscriptions run for their full cycle period. You can request a refund for expired orders through the Refund page in your dashboard." },
    { category: "general", q: "How do I contact support?", a: "You can reach our support team through the Telegram community channel or by using the in-app support chat feature." },
  ],
  ko: [
    { category: "platform", q: "XPlayBot이란 무엇인가요?", a: "XPlayBot은 AI 기반 트레이딩 봇(매트릭스 컨트랙트 봇)을 사용하여 차익거래 전략을 자동화하고 사용자에게 일관된 수익을 제공하는 라이트닝 네트워크 기반 암호화폐 거래 플랫폼입니다." },
    { category: "trading", q: "매트릭스 컨트랙트 봇은 어떻게 작동하나요?", a: "매트릭스 컨트랙트 봇은 고급 알고리즘을 사용하여 여러 거래소를 동시에 스캔하고 가격 차이를 식별하여 차익거래를 자동으로 실행합니다. 모든 거래는 ZKP 기술로 보호됩니다." },
    { category: "trading", q: "최소 투자금은 얼마인가요?", a: "스프린트 봇은 최소 $100 USDT, 벨로시티 봇은 최소 $10,000 USDT가 필요합니다. 두 봇 모두 일일 ROI 분배를 제공합니다." },
    { category: "wallet", q: "수익은 어떻게 분배되나요?", a: "수익은 매일 등록된 수신 주소로 분배됩니다. 기본 분배 임계값은 5 USDT이며 계정 설정에서 변경할 수 있습니다." },
    { category: "security", q: "투자금은 안전한가요?", a: "XPlayBot은 비수탁형으로 운영됩니다. 자산은 항상 내 지갑에 있으며, BSC 네트워크의 스마트 컨트랙트와 다중 서명 보안을 사용합니다." },
    { category: "referral", q: "추천 시스템은 어떻게 작동하나요?", a: "XPlayBot에 새 사용자를 추천하여 추가 보상을 받을 수 있습니다. 다단계 추천 프로그램은 추천한 사용자의 거래량에 따라 보상을 제공합니다." },
    { category: "platform", q: "어떤 네트워크를 지원하나요?", a: "XPlayBot은 주로 BNB Smart Chain (BSC) 네트워크에서 운영됩니다. USDT (BEP-20)가 주요 거래 및 결제 토큰입니다." },
    { category: "wallet", q: "수익 주소는 어떻게 설정하나요?", a: "대시보드 > 지갑 설정 또는 수익 주소 페이지에서 설정할 수 있습니다. USDT (BEP-20) 토큰을 수신할 수 있는 BSC 호환 지갑 주소를 입력하세요." },
    { category: "trading", q: "봇 등급별 차이는 무엇인가요?", a: "Sprint Bot ($100~$9,999): 일일 0.8% ROI, 90일 주기. Velocity Bot ($10,000~$49,999): 일일 1.0% ROI, 120일 주기. Turbo Bot ($50,000+): 일일 1.2% ROI, 150일 주기." },
    { category: "security", q: "지갑 접근을 잃으면 어떻게 되나요?", a: "XPlayBot은 비수탁형이므로 자산은 항상 지갑에 있습니다. 접근을 잃으면 지갑의 복구 문구를 사용하세요. XPlayBot은 지갑에 접근하거나 복구할 수 없습니다." },
    { category: "general", q: "구독을 취소할 수 있나요?", a: "활성 구독은 전체 주기 동안 실행됩니다. 만료된 주문에 대해 대시보드의 환급 페이지에서 환급을 신청할 수 있습니다." },
    { category: "general", q: "고객 지원은 어떻게 받나요?", a: "텔레그램 커뮤니티 채널이나 앱 내 지원 채팅 기능을 통해 지원팀에 연락할 수 있습니다." },
  ],
};

export default function FAQ() {
  const [, navigate] = useLocation();
  const [lang, setLang] = useState<"en" | "ko">(() => {
    try {
      const stored = localStorage.getItem("xplay_home_lang");
      return stored === "ko" ? "ko" : "en";
    } catch { return "en"; }
  });
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const faqData = extendedFAQ[lang] || extendedFAQ.en;
  const categories = ["all", ...Array.from(new Set(faqData.map(f => f.category)))];

  const filtered = faqData.filter(item => {
    const matchesSearch = !search || item.q.toLowerCase().includes(search.toLowerCase()) || item.a.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "all" || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categoryLabels: Record<string, Record<string, string>> = {
    en: { all: "All", platform: "Platform", trading: "Trading", security: "Security", referral: "Referral", wallet: "Wallet", general: "General" },
    ko: { all: "전체", platform: "플랫폼", trading: "트레이딩", security: "보안", referral: "추천", wallet: "지갑", general: "일반" },
  };

  return (
    <div className="min-h-screen text-white" style={{ background: "#080612" }}>
      {/* Header */}
      <header className="border-b border-[#2a1f4e] px-4 sm:px-6 py-3 flex items-center justify-between backdrop-blur-sm bg-[#080612]/80 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/")} className="text-gray-400 hover:text-white transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-[#a78bfa]" />
            <h1 className="font-bold text-lg">FAQ</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setLang("en")} className={`px-2 py-1 rounded text-xs ${lang === "en" ? "bg-[#7c5cbf] text-white" : "text-gray-400"}`}>EN</button>
          <button onClick={() => setLang("ko")} className={`px-2 py-1 rounded text-xs ${lang === "ko" ? "bg-[#7c5cbf] text-white" : "text-gray-400"}`}>KO</button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Hero */}
        <div className="text-center space-y-3">
          <Badge className="bg-[#7c5cbf]/20 text-[#a78bfa] border border-[#7c5cbf]/30">
            <HelpCircle className="w-3 h-3 mr-1" /> {lang === "ko" ? "자주 묻는 질문" : "Frequently Asked Questions"}
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-bold">
            {lang === "ko" ? "무엇이든 " : "Got "}
            <span className="bg-gradient-to-r from-[#7c5cbf] to-[#4f8ef7] bg-clip-text text-transparent">
              {lang === "ko" ? "물어보세요" : "Questions?"}
            </span>
          </h2>
          <p className="text-gray-400 text-sm max-w-lg mx-auto">
            {lang === "ko" ? "XPlayBot에 대해 알아야 할 모든 것을 여기서 확인하세요." : "Everything you need to know about XPlayBot."}
          </p>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === "ko" ? "질문 검색..." : "Search questions..."}
            className="pl-10 bg-[#111118] border-[#2a1f4e] text-white"
          />
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {categories.map((cat) => {
            const Icon = categoryIcons[cat] || HelpCircle;
            return (
              <button key={cat} onClick={() => setSelectedCategory(cat)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                  selectedCategory === cat
                    ? "bg-[#7c5cbf]/30 text-[#a78bfa] border border-[#7c5cbf]/50"
                    : "bg-[#111118] text-gray-400 border border-[#2a1f4e] hover:border-[#3a2a6e]"
                }`}>
                {cat !== "all" && <Icon className="w-3 h-3" />}
                {categoryLabels[lang]?.[cat] || cat}
              </button>
            );
          })}
        </div>

        {/* FAQ Accordion */}
        {filtered.length === 0 ? (
          <div className="text-center py-16">
            <Search className="w-10 h-10 text-gray-700 mx-auto mb-3" />
            <p className="text-gray-500 text-sm">{lang === "ko" ? "검색 결과가 없습니다" : "No results found"}</p>
          </div>
        ) : (
          <Accordion type="single" collapsible className="space-y-2">
            {filtered.map((item, idx) => {
              const Icon = categoryIcons[item.category] || HelpCircle;
              return (
                <AccordionItem key={idx} value={`faq-${idx}`} className="border border-[#2a1f4e] rounded-xl px-4 bg-[#0d0d18]/50 hover:border-[#3a2a6e] transition-colors">
                  <AccordionTrigger className="text-sm text-left py-4 hover:no-underline">
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 text-[#a78bfa] shrink-0" />
                      <span className="text-white">{item.q}</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="text-gray-400 text-sm pb-4 pl-6">
                    {item.a}
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        )}

        {/* Contact CTA */}
        <div className="text-center pt-6 pb-4 space-y-3">
          <p className="text-gray-500 text-sm">{lang === "ko" ? "원하는 답을 찾지 못하셨나요?" : "Still have questions?"}</p>
          <Button variant="outline" className="border-[#3a2a6e] text-[#b8a8e8] hover:bg-[#7c5cbf]/10">
            <MessageCircle className="w-4 h-4 mr-2" />
            {lang === "ko" ? "텔레그램으로 문의" : "Contact via Telegram"}
          </Button>
        </div>
      </div>
    </div>
  );
}
