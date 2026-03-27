import { useState } from "react";
import { useLocation } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ArrowLeft, BookOpen, Calendar, Clock, ChevronRight, Search, Tag, TrendingUp, Shield, Bot, Zap, Users, ExternalLink
} from "lucide-react";

// Static blog posts data
const blogPosts = [
  {
    id: 1,
    slug: "matrix-contract-bot-explained",
    title: "Matrix Contract Bot: 차익거래 자동화의 미래",
    titleEn: "Matrix Contract Bot: The Future of Automated Arbitrage",
    excerpt: "AI 기반 매트릭스 컨트랙트 봇이 어떻게 여러 거래소의 가격 차이를 실시간으로 감지하고 자동 차익거래를 실행하는지 알아봅니다.",
    excerptEn: "Learn how the AI-powered Matrix Contract Bot detects price discrepancies across multiple exchanges in real-time and executes automated arbitrage trades.",
    category: "Technology",
    categoryKo: "기술",
    date: "2026-03-15",
    readTime: "5 min",
    icon: Bot,
    color: "#a78bfa",
    content: `## Matrix Contract Bot이란?

Matrix Contract Bot은 XPlayBot의 핵심 기술로, 고급 AI 알고리즘을 사용하여 여러 암호화폐 거래소의 가격 차이를 실시간으로 감지하고 자동으로 차익거래를 실행합니다.

### 작동 원리

1. **실시간 가격 모니터링**: 봇은 10개 이상의 주요 거래소를 동시에 모니터링합니다.
2. **가격 차이 감지**: 밀리초 단위로 가격 차이를 분석하여 수익 기회를 포착합니다.
3. **자동 실행**: 수익성이 확인되면 즉시 거래를 실행합니다.
4. **ZKP 보안**: 모든 거래는 영지식 증명 기술로 보호됩니다.

### 봇 등급

| 봇 | 최소 투자 | 일일 ROI | 주기 |
|---|---|---|---|
| Sprint | $100 | 0.8% | 90일 |
| Velocity | $10,000 | 1.0% | 120일 |
| Turbo | $50,000 | 1.2% | 150일 |`,
  },
  {
    id: 2,
    slug: "security-zkp-technology",
    title: "ZKP 기술로 보호되는 트레이딩 보안",
    titleEn: "Trading Security Protected by ZKP Technology",
    excerpt: "영지식 증명(Zero-Knowledge Proof) 기술이 XPlayBot의 거래를 어떻게 보호하는지, 그리고 비수탁형 운영의 장점을 설명합니다.",
    excerptEn: "Explaining how Zero-Knowledge Proof technology protects XPlayBot transactions and the advantages of non-custodial operations.",
    category: "Security",
    categoryKo: "보안",
    date: "2026-03-10",
    readTime: "4 min",
    icon: Shield,
    color: "#34d399",
    content: `## ZKP 기술이란?

영지식 증명(Zero-Knowledge Proof)은 한 당사자가 다른 당사자에게 특정 정보를 알고 있다는 것을 증명하면서도 그 정보 자체는 공개하지 않는 암호학적 방법입니다.

### XPlayBot에서의 ZKP 활용

- **거래 프라이버시**: 거래 세부 정보를 공개하지 않고도 거래의 유효성을 증명
- **자산 보호**: 사용자의 자산 정보가 외부에 노출되지 않음
- **비수탁형 운영**: 사용자의 자산은 항상 본인의 지갑에 보관

### 다중 서명 보안

XPlayBot은 BSC 네트워크의 스마트 컨트랙트에 다중 서명(Multi-Sig) 보안을 적용하여 단일 실패 지점을 제거합니다.`,
  },
  {
    id: 3,
    slug: "referral-program-guide",
    title: "추천 프로그램 완벽 가이드",
    titleEn: "Complete Guide to the Referral Program",
    excerpt: "XPlayBot의 다단계 추천 프로그램을 통해 추가 수익을 얻는 방법과 레벨별 보상 구조를 상세히 안내합니다.",
    excerptEn: "A detailed guide on how to earn additional income through XPlayBot's multi-level referral program and the reward structure for each level.",
    category: "Guide",
    categoryKo: "가이드",
    date: "2026-03-05",
    readTime: "6 min",
    icon: Users,
    color: "#7dd3fc",
    content: `## 추천 프로그램 개요

XPlayBot의 추천 프로그램은 커뮤니티 성장에 기여하는 사용자에게 보상을 제공합니다.

### 레벨별 보상

- **Level 0 (기본)**: 1세대 5%, 2세대 2%
- **Level 1**: 1세대 7%, 2세대 3%
- **Level 2**: 1세대 8%, 2세대 4%
- **Level 3+**: 최대 1세대 12%, 2세대 6%

### 승급 조건

레벨 승급은 산하 팀의 총 거래량에 따라 자동으로 이루어집니다. 대시보드의 "레벨 승급" 메뉴에서 현재 진행률을 확인할 수 있습니다.`,
  },
  {
    id: 4,
    slug: "bsc-network-advantages",
    title: "BSC 네트워크에서 운영하는 이유",
    titleEn: "Why We Operate on BSC Network",
    excerpt: "BNB Smart Chain의 빠른 처리 속도, 낮은 수수료, 높은 보안성이 XPlayBot에 최적인 이유를 분석합니다.",
    excerptEn: "Analyzing why BNB Smart Chain's fast processing speed, low fees, and high security make it optimal for XPlayBot.",
    category: "Technology",
    categoryKo: "기술",
    date: "2026-02-28",
    readTime: "3 min",
    icon: Zap,
    color: "#fbbf24",
    content: `## BSC 네트워크의 장점

### 빠른 처리 속도
BSC는 약 3초의 블록 생성 시간으로 빠른 거래 확인을 제공합니다.

### 낮은 수수료
이더리움 대비 훨씬 낮은 가스비로 소액 거래도 효율적입니다.

### 높은 호환성
EVM 호환으로 다양한 DeFi 프로토콜과 쉽게 통합됩니다.`,
  },
  {
    id: 5,
    slug: "daily-roi-distribution",
    title: "일일 ROI 분배 시스템 상세 안내",
    titleEn: "Daily ROI Distribution System Explained",
    excerpt: "매일 자동으로 수익이 분배되는 시스템의 작동 원리와 수익 극대화 전략을 소개합니다.",
    excerptEn: "Introducing the mechanism behind the daily automatic profit distribution system and strategies to maximize returns.",
    category: "Guide",
    categoryKo: "가이드",
    date: "2026-02-20",
    readTime: "4 min",
    icon: TrendingUp,
    color: "#f472b6",
    content: `## 일일 ROI 분배

### 분배 프로세스
1. 매일 UTC 00:00에 수익 계산 시작
2. 각 활성 구독의 일일 ROI 계산
3. 최소 분배 임계값(5 USDT) 확인
4. 등록된 수신 주소로 자동 전송

### 수익 극대화 전략
- 복리 효과를 위해 수익을 재투자
- 상위 봇 등급으로 업그레이드
- 추천 프로그램 활용`,
  },
];

export default function Blog() {
  const [, navigate] = useLocation();
  const [lang, setLang] = useState<"en" | "ko">(() => {
    try {
      const stored = localStorage.getItem("xplay_home_lang");
      return stored === "ko" ? "ko" : "en";
    } catch { return "en"; }
  });
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedPost, setSelectedPost] = useState<typeof blogPosts[0] | null>(null);

  const categories = ["all", ...Array.from(new Set(blogPosts.map(p => p.category)))];
  const categoryLabels: Record<string, string> = { all: lang === "ko" ? "전체" : "All", Technology: lang === "ko" ? "기술" : "Technology", Security: lang === "ko" ? "보안" : "Security", Guide: lang === "ko" ? "가이드" : "Guide" };

  const filtered = blogPosts.filter(post => {
    const title = lang === "ko" ? post.title : post.titleEn;
    const excerpt = lang === "ko" ? post.excerpt : post.excerptEn;
    const matchesSearch = !search || title.toLowerCase().includes(search.toLowerCase()) || excerpt.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = selectedCategory === "all" || post.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Post detail view
  if (selectedPost) {
    return (
      <div className="min-h-screen text-white" style={{ background: "#080612" }}>
        <header className="border-b border-[#2a1f4e] px-4 sm:px-6 py-3 flex items-center gap-3 backdrop-blur-sm bg-[#080612]/80 sticky top-0 z-40">
          <button onClick={() => setSelectedPost(null)} className="text-gray-400 hover:text-white transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#a78bfa]" />
            <h1 className="font-bold text-lg">Blog</h1>
          </div>
        </header>
        <article className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
          <Badge className="mb-4" style={{ background: `${selectedPost.color}20`, color: selectedPost.color, borderColor: `${selectedPost.color}40` }}>
            {lang === "ko" ? selectedPost.categoryKo : selectedPost.category}
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-3">
            {lang === "ko" ? selectedPost.title : selectedPost.titleEn}
          </h1>
          <div className="flex items-center gap-4 text-gray-500 text-sm mb-8">
            <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {selectedPost.date}</span>
            <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {selectedPost.readTime}</span>
          </div>
          <div className="prose prose-invert prose-sm max-w-none">
            {selectedPost.content.split('\n').map((line, i) => {
              if (line.startsWith('## ')) return <h2 key={i} className="text-xl font-bold text-white mt-8 mb-4">{line.replace('## ', '')}</h2>;
              if (line.startsWith('### ')) return <h3 key={i} className="text-lg font-semibold text-white mt-6 mb-3">{line.replace('### ', '')}</h3>;
              if (line.startsWith('- ')) return <li key={i} className="text-gray-300 ml-4 mb-1">{line.replace('- ', '')}</li>;
              if (line.startsWith('| ')) {
                const cells = line.split('|').filter(Boolean).map(c => c.trim());
                if (cells.every(c => c.match(/^-+$/))) return null;
                return (
                  <div key={i} className="grid grid-cols-4 gap-2 text-xs py-1.5 border-b border-gray-800/30">
                    {cells.map((cell, j) => (
                      <span key={j} className={j === 0 ? "text-white font-medium" : "text-gray-400"}>{cell}</span>
                    ))}
                  </div>
                );
              }
              if (line.match(/^\d+\./)) return <p key={i} className="text-gray-300 mb-2 ml-4">{line}</p>;
              if (line.trim() === '') return <br key={i} />;
              return <p key={i} className="text-gray-300 mb-3 leading-relaxed">{line}</p>;
            })}
          </div>
          <div className="mt-10 pt-6 border-t border-[#2a1f4e]">
            <Button variant="outline" onClick={() => setSelectedPost(null)} className="border-[#3a2a6e] text-[#b8a8e8]">
              <ArrowLeft className="w-4 h-4 mr-2" /> {lang === "ko" ? "목록으로 돌아가기" : "Back to Blog"}
            </Button>
          </div>
        </article>
      </div>
    );
  }

  // Blog list view
  return (
    <div className="min-h-screen text-white" style={{ background: "#080612" }}>
      {/* Header */}
      <header className="border-b border-[#2a1f4e] px-4 sm:px-6 py-3 flex items-center justify-between backdrop-blur-sm bg-[#080612]/80 sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate("/")} className="text-gray-400 hover:text-white transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#a78bfa]" />
            <h1 className="font-bold text-lg">Blog</h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setLang("en")} className={`px-2 py-1 rounded text-xs ${lang === "en" ? "bg-[#7c5cbf] text-white" : "text-gray-400"}`}>EN</button>
          <button onClick={() => setLang("ko")} className={`px-2 py-1 rounded text-xs ${lang === "ko" ? "bg-[#7c5cbf] text-white" : "text-gray-400"}`}>KO</button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Hero */}
        <div className="text-center space-y-3">
          <Badge className="bg-[#7c5cbf]/20 text-[#a78bfa] border border-[#7c5cbf]/30">
            <BookOpen className="w-3 h-3 mr-1" /> Blog
          </Badge>
          <h2 className="text-2xl sm:text-3xl font-bold">
            {lang === "ko" ? "최신 " : "Latest "}
            <span className="bg-gradient-to-r from-[#7c5cbf] to-[#4f8ef7] bg-clip-text text-transparent">
              {lang === "ko" ? "소식 & 가이드" : "News & Guides"}
            </span>
          </h2>
          <p className="text-gray-400 text-sm max-w-lg mx-auto">
            {lang === "ko" ? "XPlayBot의 기술, 보안, 가이드에 대한 최신 정보를 확인하세요." : "Stay updated with the latest on XPlayBot technology, security, and guides."}
          </p>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder={lang === "ko" ? "글 검색..." : "Search posts..."}
            className="pl-10 bg-[#111118] border-[#2a1f4e] text-white" />
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {categories.map((cat) => (
            <button key={cat} onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
                selectedCategory === cat
                  ? "bg-[#7c5cbf]/30 text-[#a78bfa] border border-[#7c5cbf]/50"
                  : "bg-[#111118] text-gray-400 border border-[#2a1f4e] hover:border-[#3a2a6e]"
              }`}>
              {categoryLabels[cat] || cat}
            </button>
          ))}
        </div>

        {/* Blog Posts Grid */}
        {filtered.length === 0 ? (
          <div className="text-center py-16">
            <Search className="w-10 h-10 text-gray-700 mx-auto mb-3" />
            <p className="text-gray-500 text-sm">{lang === "ko" ? "검색 결과가 없습니다" : "No posts found"}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filtered.map((post) => {
              const PostIcon = post.icon;
              return (
                <Card key={post.id} className="bg-[#0d0d18] border-[#2a1f4e] hover:border-[#3a2a6e] transition-all cursor-pointer group"
                  onClick={() => setSelectedPost(post)}>
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${post.color}15` }}>
                        <PostIcon className="w-5 h-5" style={{ color: post.color }} />
                      </div>
                      <Badge className="text-[10px]" style={{ background: `${post.color}15`, color: post.color, borderColor: `${post.color}30` }}>
                        {lang === "ko" ? post.categoryKo : post.category}
                      </Badge>
                    </div>
                    <h3 className="text-white font-semibold text-sm group-hover:text-[#a78bfa] transition-colors line-clamp-2">
                      {lang === "ko" ? post.title : post.titleEn}
                    </h3>
                    <p className="text-gray-500 text-xs line-clamp-2">
                      {lang === "ko" ? post.excerpt : post.excerptEn}
                    </p>
                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-3 text-gray-600 text-[10px]">
                        <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {post.date}</span>
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {post.readTime}</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-[#a78bfa] transition-colors" />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
