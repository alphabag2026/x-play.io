export type HomeLang = "en" | "ko" | "zh" | "ja";

export interface HomeTranslation {
  // Navbar
  nav: {
    products: string;
    features: string;
    faq: string;
    guide: string;
    admin: string;
    adminLogin: string;
    connectWallet: string;
  };
  // Hero
  hero: {
    badge: string;
    title1: string;
    title2: string;
    title3: string;
    desc: string;
    startTrading: string;
    viewDocs: string;
    stats: {
      totalUsers: string;
      totalVolume: string;
      dailyRoi: string;
      countries: string;
    };
  };
  // Products
  products: {
    badge: string;
    title: string;
    titleHighlight: string;
    subtitle: string;
    popular: string;
    premium: string;
    dailyRoi: string;
    cycle: string;
    totalRoi: string;
    investmentRange: string;
    getStarted: string;
    sprintFeatures: string[];
    velocityFeatures: string[];
  };
  // Features
  features: {
    title: string;
    titleHighlight: string;
    subtitle: string;
    items: { title: string; description: string }[];
  };
  // Live Feed
  live: {
    title: string;
    titleHighlight: string;
    subtitle: string;
    liveLabel: string;
    justNow: string;
  };
  // FAQ
  faq: {
    title: string;
    titleHighlight: string;
    subtitle: string;
    items: { q: string; a: string }[];
  };
  // Guide
  guide: {
    title: string;
    titleHighlight: string;
    subtitle: string;
    steps: { title: string; desc: string }[];
  };
  // Footer
  footer: {
    desc: string;
    platform: string;
    community: string;
    copyright: string;
    disclaimer: string;
  };
}

const en: HomeTranslation = {
  nav: {
    products: "Products",
    features: "Features",
    faq: "FAQ",
    guide: "Guide",
    admin: "Admin",
    adminLogin: "Admin Login",
    connectWallet: "Connect Wallet",
  },
  hero: {
    badge: "🤖 AI Bot × Game Profit Maximization",
    title1: "AI Bot Earns,",
    title2: "XPlay Games",
    title3: "Multiply It",
    desc: "50% of daily profits auto-credited as XUSD. The remaining 50% withdrawable as USDT. Purchase XP Miners with XUSD to mine XP tokens daily — platform coin with 21M total supply.",
    startTrading: "Start AI Bot",
    viewDocs: "Explore Games",
    stats: {
      totalUsers: "Total Users",
      totalVolume: "Total Volume",
      dailyRoi: "Daily ROI",
      countries: "Countries",
    },
  },
  products: {
    badge: "AI Trading Bot",
    title: "Choose Your ",
    titleHighlight: "Trading Bot",
    subtitle: "Select the bot that matches your investment strategy. 50% of daily profits auto-credited as XUSD, 50% withdrawable as USDT.",
    popular: "Popular",
    premium: "Premium",
    dailyRoi: "Daily ROI",
    cycle: "Cycle",
    totalRoi: "Total ROI",
    investmentRange: "Investment Range",
    getStarted: "Get Started",
    sprintFeatures: ["Automated arbitrage 24/7", "50% XUSD auto daily credit", "50% USDT manual withdrawal", "Low entry barrier $100"],
    velocityFeatures: ["Advanced AI trading algorithm", "50% XUSD auto daily credit", "50% USDT manual withdrawal", "Priority execution & support"],
  },
  features: {
    title: "Why Choose ",
    titleHighlight: "XPlay",
    subtitle: "A transparent dual-profit ecosystem combining AI bots, platform stablecoin XUSD, and XP token mining.",
    items: [
      { title: "50% XUSD Auto Credit", description: "Half of your daily bot profits are automatically credited as XUSD (platform stablecoin) — no manual claim required." },
      { title: "50% USDT Withdrawal", description: "The remaining half accumulates as USDT and can be withdrawn at any time via a simple withdrawal request." },
      { title: "XP Token Mining", description: "XP is the platform coin with a total supply of 21 million — fully mined by users. Launch price: 1 USDT per XP. Traded on the internal OTC market." },
      { title: "XUSD Staking", description: "Buy a Solo Miner with XUSD to earn 0.5%/day in XP. Buy a Combo Miner with XUSD+USDT to earn 1%/day. As XP price rises, compound returns maximize profits." },
      { title: "OTC Trading", description: "Buy XP: 1.5% fee. Sell XP: 30% fee. High sell fee encourages long-term holding, supporting XP price growth." },
      { title: "Non-Custodial", description: "Your funds remain in your wallet at all times. True DeFi principles — we never hold your assets." },
    ],
  },
  live: {
    title: "Live ",
    titleHighlight: "Transactions",
    subtitle: "Real-time global trading activity",
    liveLabel: "LIVE",
    justNow: "just now",
  },
  faq: {
    title: "Frequently Asked ",
    titleHighlight: "Questions",
    subtitle: "Everything you need to know about XPlay.",
    items: [
      { q: "What is XPlay?", a: "XPlay is an AI-powered trading bot platform where bots generate daily profits. 50% of profits are auto-credited as XUSD (platform stablecoin), and the remaining 50% can be manually withdrawn as USDT." },
      { q: "What is XUSD?", a: "XUSD is the XPlay platform stablecoin. It is automatically credited daily as 50% of your bot profits. You can stake XUSD to mine additional XP tokens." },
      { q: "What is XP token?", a: "XP is the XPlay platform coin with a total supply of 21 million — all mined by users through staking. The launch price is 1 USDT per XP, traded on the internal OTC market." },
      { q: "How are profits distributed?", a: "Every day, 50% of your bot profits are automatically credited as XUSD to your wallet. The other 50% accumulates as USDT and can be withdrawn manually at any time." },
      { q: "How does XUSD staking work?", a: "Buy a Solo Miner (XUSD only) to mine 0.5%/day in XP. Buy a Combo Miner (XUSD+USDT) to mine 1%/day in XP. No principal refund obligation — profits grow as XP price rises." },
      { q: "What are the OTC trading fees?", a: "Buying XP on the internal OTC market incurs a 1.5% fee. Selling XP incurs a 30% fee. The high sell fee discourages dumping and supports XP price stability. All trades are settled on the internal OTC order book." },
      { q: "What is the minimum investment?", a: "Sprint Bot requires a minimum of $100 USDT. Velocity Bot requires a minimum of $1,000 USDT. Turbo Bot requires a minimum of $5,000 USDT." },
      { q: "How do I connect my wallet?", a: "Click the 'Connect Wallet' button in the navigation bar. We support MetaMask, TokenPocket, WalletConnect, and other Web3 wallets." },
      { q: "How do I buy XP on OTC?", a: "Go to the OTC tab, place a buy order at your desired price. A 1.5% transaction fee applies. XP is listed at a launch price of 1 USDT." },
      { q: "How can I contact support?", a: "You can reach our support team through the official Telegram channel or through the customer service portal on our platform." },
    ],
  },
  guide: {
    title: "How to ",
    titleHighlight: "Get Started",
    subtitle: "Start earning in 4 simple steps. No technical knowledge required.",
    steps: [
      { title: "Connect Wallet", desc: "Connect your Web3 wallet (MetaMask or WalletConnect) to get started." },
      { title: "Choose a Bot & Deposit", desc: "Select Sprint, Velocity, or Turbo Bot based on your investment amount. Minimum $100 USDT." },
      { title: "Receive Daily Profits", desc: "50% auto-credited as XUSD daily. 50% accumulates as USDT for manual withdrawal." },
      { title: "Buy XP Miner → Mine Daily", desc: "Buy a Solo Miner (0.5%/day) or Combo Miner (1%/day) with XUSD. XP price appreciation creates compound returns." },
    ],
  },
  footer: {
    desc: "AI-powered trading bot platform with transparent dual-profit structure. 50% XUSD auto-credit + 50% USDT withdrawal. XP token: 21M supply, fully mined.",
    platform: "Platform",
    community: "Community",
    copyright: "© 2026 XPlay. All rights reserved.",
    disclaimer: "Trading involves risk. Past performance does not guarantee future results.",
  },
};

const ko: HomeTranslation = {
  nav: {
    products: "제품",
    features: "특징",
    faq: "FAQ",
    guide: "가이드",
    admin: "관리자",
    adminLogin: "관리자 로그인",
    connectWallet: "지갑 연결",
  },
  hero: {
    badge: "🤖 AI 자동화 봇 × 게임 수익 극대화",
    title1: "AI 봇이 버는 수익으로",
    title2: "XPlay 게임에서",
    title3: "더 크게 불려라",
    desc: "매일 수익의 50%는 XUSD(플랫폼 스테이블코인)로 자동 지급. 나머지 50%는 USDT로 수동 출금. XUSD로 XP 채굴기를 구매하면 매일 XP 토큰(총 2100만 발행, 전량 채굴)을 채굴할 수 있습니다.",
    startTrading: "AI 봇 시작하기",
    viewDocs: "게임 탐색",
    stats: {
      totalUsers: "총 사용자",
      totalVolume: "총 거래량",
      dailyRoi: "일일 ROI",
      countries: "서비스 국가",
    },
  },
  products: {
    badge: "AI 트레이딩 봇",
    title: "트레이딩 봇 ",
    titleHighlight: "선택하기",
    subtitle: "투자 전략에 맞는 봇을 선택하세요. 매일 수익의 50%는 XUSD 자동 지급, 50%는 USDT 수동 출금.",
    popular: "인기",
    premium: "프리미엄",
    dailyRoi: "일일 ROI",
    cycle: "사이클",
    totalRoi: "총 ROI",
    investmentRange: "투자 범위",
    getStarted: "시작하기",
    sprintFeatures: ["24/7 자동화 차익거래", "50% XUSD 매일 자동 지급", "50% USDT 수동 출금", "낮은 진입 장벽 $100"],
    velocityFeatures: ["고급 AI 트레이딩 알고리즘", "50% XUSD 매일 자동 지급", "50% USDT 수동 출금", "우선 실행 및 전담 지원"],
  },
  features: {
    title: "왜 ",
    titleHighlight: "XPlay",
    subtitle: "AI 봇, 플랫폼 스테이블코인 XUSD, XP 토큰 채굴을 결합한 투명한 이중 수익 생태계.",
    items: [
      { title: "50% XUSD 자동 지급", description: "매일 봇 수익의 절반이 XUSD(플랫폼 스테이블코인)로 자동 지급됩니다. 별도 신청 없이 매일 지갑에 자동 입금." },
      { title: "50% USDT 수동 출금", description: "나머지 절반은 USDT로 적립되며, 원하는 시점에 직접 출금 신청하여 수령할 수 있습니다." },
      { title: "XP 토큰 채굴", description: "XP는 총 발행량 2100만 개의 플랫폼 코인으로 전량 채굴로 생산됩니다. 상장가 1U, 내부 OTC에서 거래." },
      { title: "XUSD 스테이킹", description: "XUSD로 단독 채굴기 구매 시 매일 0.5% XP 채굴. XUSD+USDT로 합성 채굴기 구매 시 매일 1% XP 채굴. XP 가격 상승 시 복리 효과로 수익 극대화." },
      { title: "OTC 거래", description: "XP 매수 수수료 1.5%, XP 매도 수수료 30%. 매도 수수료가 높아 장기 보유를 유도하여 XP 가격 상승을 지원합니다." },
      { title: "비수탁형", description: "자산은 항상 내 지갑에 있습니다. 진정한 DeFi 원칙 — 플랫폼이 자산을 보관하지 않습니다." },
    ],
  },
  live: {
    title: "실시간 ",
    titleHighlight: "거래 현황",
    subtitle: "전 세계 실시간 거래 활동",
    liveLabel: "실시간",
    justNow: "방금",
  },
  faq: {
    title: "자주 묻는 ",
    titleHighlight: "질문",
    subtitle: "XPlay에 대해 알아야 할 모든 것.",
    items: [
      { q: "XPlay란 무엇인가요?", a: "XPlay는 AI 트레이딩 봇이 매일 수익을 창출하는 플랫폼입니다. 수익의 50%는 XUSD(플랫폼 스테이블코인)로 자동 지급되고, 나머지 50%는 USDT로 수동 출금할 수 있습니다." },
      { q: "XUSD란 무엇인가요?", a: "XUSD는 XPlay 플랫폼 스테이블코인입니다. 봇 수익의 50%가 매일 자동으로 XUSD로 지급됩니다. XUSD를 스테이킹하면 XP 토큰을 추가로 채굴할 수 있습니다." },
      { q: "XP 토큰이란 무엇인가요?", a: "XP는 총 발행량 2100만 개의 XPlay 플랫폼 코인으로, 전량 사용자 스테이킹을 통해 채굴됩니다. 상장가는 1 USDT이며, 내부 OTC 시장에서 거래됩니다." },
      { q: "수익은 어떻게 분배되나요?", a: "매일 봇 수익의 50%는 XUSD로 자동 지급됩니다. 나머지 50%는 USDT로 적립되며 원하는 시점에 수동 출금할 수 있습니다." },
      { q: "XP 채굴기는 어떻게 작동하나요?", a: "XUSD로 단독 채굴기를 구매하면 매일 0.5% XP를 채굴합니다. XUSD+USDT로 합성 채굴기를 구매하면 매일 1% XP를 채굴합니다. 채굴기 구매 후 원금 반환 의무가 없으며, XP 가격 상승 시 복리 효과로 수익이 극대화됩니다." },
      { q: "OTC 거래 수수료는 얼마인가요?", a: "내부 OTC에서 XP 매수 시 수수료 1.5%, 매도 시 수수료 30%가 부과됩니다. 매도 수수료가 높아 장기 보유(HODL)를 유도하여 XP 가격 상승을 지원합니다." },
      { q: "최소 투자금은 얼마인가요?", a: "스프린트 봇 최소 $100 USDT, 벨로시티 봇 최소 $1,000 USDT, 터보 봇 최소 $5,000 USDT입니다." },
      { q: "지갑은 어떻게 연결하나요?", a: "네비게이션 바의 '지갑 연결' 버튼을 클릭하세요. MetaMask, TokenPocket, WalletConnect 등 Web3 지갑을 지원합니다." },
      { q: "OTC에서 XP를 어떻게 구매하나요?", a: "OTC 탭에서 원하는 가격으로 매수 주문을 넣으세요. 1.5% 수수료가 부과됩니다. XP 상장가는 1 USDT입니다." },
      { q: "고객 지원은 어떻게 받나요?", a: "공식 텔레그램 채널 또는 플랫폼의 고객 서비스 포털을 통해 지원팀에 연락할 수 있습니다." },
    ],
  },
  guide: {
    title: "시작하는 ",
    titleHighlight: "방법",
    subtitle: "4단계로 수익을 시작하세요. 기술 지식이 필요 없습니다.",
    steps: [
      { title: "지갑 연결", desc: "MetaMask 또는 WalletConnect 등 Web3 지갑을 연결하세요." },
      { title: "봇 선택 & 입금", desc: "스프린트/벨로시티/터보 봇 중 선택 후 USDT 입금. 최소 $100." },
      { title: "매일 수익 수령", desc: "50%는 XUSD로 자동 지급, 50%는 USDT로 적립 후 수동 출금." },
      { title: "XP 채굴기 구매 → 매일 채굴", desc: "XUSD로 단독 채굴기(0.5%/일) 또는 XUSD+USDT로 합성 채굴기(1%/일) 구매. XP 가격 상승 시 복리 수익." },
    ],
  },
  footer: {
    desc: "AI 트레이딩 봇 플랫폼. 투명한 이중 수익 구조: 50% XUSD 자동 지급 + 50% USDT 출금. XP 토큰: 2100만 발행, 전량 채굴.",
    platform: "플랫폼",
    community: "커뮤니티",
    copyright: "© 2026 XPlay. 모든 권리 보유.",
    disclaimer: "투자에는 위험이 따릅니다. 과거 실적이 미래 결과를 보장하지 않습니다.",
  },
};

const zh: HomeTranslation = {
  nav: {
    products: "产品",
    features: "特点",
    faq: "常见问题",
    guide: "指南",
    admin: "管理员",
    adminLogin: "管理员登录",
    connectWallet: "连接钱包",
  },
  hero: {
    badge: "🤖 AI自动化机器人 × 游戏收益最大化",
    title1: "AI机器人创造收益",
    title2: "在XPlay游戏中",
    title3: "更大地增值",
    desc: "每日收益的50%自动以XUSD（平台稳定币）到账，另外50%可手动提取为USDT。质押XUSD挖矿XP代币——总发行量2100万枚，全部挖矿产出。",
    startTrading: "启动AI机器人",
    viewDocs: "探索游戏",
    stats: {
      totalUsers: "总用户数",
      totalVolume: "总交易量",
      dailyRoi: "日收益率",
      countries: "服务国家",
    },
  },
  products: {
    badge: "AI交易机器人",
    title: "选择您的",
    titleHighlight: "交易机器人",
    subtitle: "选择符合您投资策略的机器人。每日收益50%自动以XUSD到账，50%以USDT手动提取。",
    popular: "热门",
    premium: "高级",
    dailyRoi: "日收益率",
    cycle: "周期",
    totalRoi: "总收益率",
    investmentRange: "投资范围",
    getStarted: "立即开始",
    sprintFeatures: ["24/7自动套利", "50% XUSD每日自动到账", "50% USDT手动提取", "低门槛入场$100"],
    velocityFeatures: ["高级AI交易算法", "50% XUSD每日自动到账", "50% USDT手动提取", "优先执行与专属支持"],
  },
  features: {
    title: "为什么选择",
    titleHighlight: "XPlay",
    subtitle: "结合AI机器人、平台稳定币XUSD和XP代币挖矿的透明双重收益生态系统。",
    items: [
      { title: "50% XUSD自动到账", description: "每日机器人收益的一半自动以XUSD（平台稳定币）存入钱包，无需手动申领，每日自动发放。" },
      { title: "50% USDT手动提取", description: "另一半以USDT形式累积，可随时提交提款申请进行提取。" },
      { title: "XP代币挖矿", description: "XP是总发行量2100万枚的平台币，全部通过挖矿产出。上线价格1U，走内盘OTC挂卖单。" },
      { title: "XUSD质押挖矿", description: "单独质押XUSD每日获得0.5%金本位XP代币。XUSD+USDT组合质押每日获得1%XP代币。" },
      { title: "OTC交易", description: "买入XP手续费1.5%，卖出XP手续费20%。所有交易在内盘OTC挂单撮合。" },
      { title: "非托管", description: "您的资金始终在您的钱包中。真正的DeFi原则——平台从不持有您的资产。" },
    ],
  },
  live: {
    title: "实时",
    titleHighlight: "交易",
    subtitle: "全球实时交易活动",
    liveLabel: "直播",
    justNow: "刚刚",
  },
  faq: {
    title: "常见",
    titleHighlight: "问题",
    subtitle: "您需要了解的关于XPlay的一切。",
    items: [
      { q: "什么是XPlay？", a: "XPlay是一个AI交易机器人平台，机器人每天产生收益。收益的50%自动以XUSD（平台稳定币）到账，另外50%可手动提取为USDT。" },
      { q: "什么是XUSD？", a: "XUSD是XPlay平台稳定币。每日机器人收益的50%自动以XUSD发放到您的钱包。您可以质押XUSD来挖矿额外的XP代币。" },
      { q: "什么是XP代币？", a: "XP是XPlay平台币，总发行量2100万枚，全部通过用户质押挖矿产出。上线价格1 USDT，在内盘OTC市场交易。" },
      { q: "收益如何分配？", a: "每天机器人收益的50%自动以XUSD到账。另外50%以USDT形式累积，可随时手动提取。" },
      { q: "XUSD质押如何运作？", a: "单独质押XUSD每日获得0.5%金本位XP代币。XUSD+USDT组合质押每日获得1%XP代币。" },
      { q: "OTC交易手续费是多少？", a: "在内盘OTC买入XP手续费1.5%，卖出XP手续费20%。所有交易在内盘OTC挂单撮合成交。" },
      { q: "最低投资金额是多少？", a: "Sprint Bot最低$100 USDT，Velocity Bot最低$1,000 USDT，Turbo Bot最低$5,000 USDT。" },
      { q: "如何连接钱包？", a: "点击导航栏中的'连接钱包'按钮。支持MetaMask、TokenPocket、WalletConnect等Web3钱包。" },
      { q: "如何在OTC购买XP？", a: "进入OTC标签，以您希望的价格挂买单。收取1.5%手续费。XP上线价格为1 USDT。" },
      { q: "如何联系支持？", a: "您可以通过官方Telegram频道或平台上的客户服务门户联系我们的支持团队。" },
    ],
  },
  guide: {
    title: "如何",
    titleHighlight: "开始",
    subtitle: "4个简单步骤开始赚取收益。无需技术知识。",
    steps: [
      { title: "连接钱包", desc: "连接您的Web3钱包（MetaMask或WalletConnect）即可开始。" },
      { title: "选择机器人并存款", desc: "根据投资金额选择Sprint/Velocity/Turbo Bot，存入USDT，最低$100。" },
      { title: "每日领取收益", desc: "50%自动以XUSD到账，50%以USDT累积可手动提取。" },
      { title: "质押XUSD → 挖矿XP", desc: "质押XUSD挖矿XP代币，每日0.5%。在内盘OTC交易XP。" },
    ],
  },
  footer: {
    desc: "AI交易机器人平台，透明双重收益结构：50% XUSD自动到账 + 50% USDT提取。XP代币：2100万枚，全部挖矿产出。",
    platform: "平台",
    community: "社区",
    copyright: "© 2026 XPlay. 版权所有。",
    disclaimer: "投资存在风险。过去的表现不保证未来的结果。",
  },
};

const ja: HomeTranslation = {
  nav: {
    products: "製品",
    features: "特徴",
    faq: "よくある質問",
    guide: "ガイド",
    admin: "管理者",
    adminLogin: "管理者ログイン",
    connectWallet: "ウォレット接続",
  },
  hero: {
    badge: "🤖 AI自動化ボット × ゲーム収益最大化",
    title1: "AIボットが稼ぐ収益を",
    title2: "XPlayゲームで",
    title3: "さらに大きく育てる",
    desc: "毎日の収益の50%はXUSD（プラットフォームステーブルコイン）として自動入金。残り50%はUSDTとして手動出金可能。XUSDをステーキングしてXPトークン（総発行量2100万枚、全量マイニング）を採掘。",
    startTrading: "AIボット開始",
    viewDocs: "ゲームを探す",
    stats: {
      totalUsers: "総ユーザー数",
      totalVolume: "総取引量",
      dailyRoi: "日次ROI",
      countries: "対応国数",
    },
  },
  products: {
    badge: "AI取引ボット",
    title: "取引ボットを",
    titleHighlight: "選択する",
    subtitle: "投資戦略に合ったボットを選択。毎日の収益50%はXUSD自動入金、50%はUSDT手動出金。",
    popular: "人気",
    premium: "プレミアム",
    dailyRoi: "日次ROI",
    cycle: "サイクル",
    totalRoi: "総ROI",
    investmentRange: "投資範囲",
    getStarted: "始める",
    sprintFeatures: ["24/7自動アービトラージ", "50% XUSD毎日自動入金", "50% USDT手動出金", "低参入障壁$100"],
    velocityFeatures: ["高度なAI取引アルゴリズム", "50% XUSD毎日自動入金", "50% USDT手動出金", "優先実行・専任サポート"],
  },
  features: {
    title: "なぜ",
    titleHighlight: "XPlay",
    subtitle: "AIボット、プラットフォームステーブルコインXUSD、XPトークンマイニングを組み合わせた透明な二重収益エコシステム。",
    items: [
      { title: "50% XUSD自動入金", description: "毎日のボット収益の半分がXUSD（プラットフォームステーブルコイン）として自動でウォレットに入金されます。手動申請不要。" },
      { title: "50% USDT手動出金", description: "残り半分はUSDTとして積み立てられ、希望のタイミングで出金申請して受け取れます。" },
      { title: "XPトークンマイニング", description: "XPは総発行量2100万枚のプラットフォームコインで、全量マイニングで産出。上場価格1U、内部OTCで取引。" },
      { title: "XUSDステーキング", description: "XUSD単独ステーキングで毎日0.5%のXPトークン（金本位）を採掘。XUSD+USDT組み合わせで毎日1%採掘。" },
      { title: "OTC取引", description: "XP購入手数料1.5%、XP売却手数料20%。すべての取引は内部OTC注文板で成立。" },
      { title: "非カストディアル", description: "資産は常にあなたのウォレットにあります。真のDeFi原則——プラットフォームが資産を保管しません。" },
    ],
  },
  live: {
    title: "リアルタイム",
    titleHighlight: "取引",
    subtitle: "グローバルリアルタイム取引活動",
    liveLabel: "ライブ",
    justNow: "たった今",
  },
  faq: {
    title: "よくある",
    titleHighlight: "質問",
    subtitle: "XPlayについて知っておくべきすべてのこと。",
    items: [
      { q: "XPlayとは何ですか？", a: "XPlayはAI取引ボットが毎日収益を生み出すプラットフォームです。収益の50%はXUSD（プラットフォームステーブルコイン）として自動入金され、残り50%はUSDTとして手動出金できます。" },
      { q: "XUSDとは何ですか？", a: "XUSDはXPlayプラットフォームのステーブルコインです。ボット収益の50%が毎日自動でXUSDとして入金されます。XUSDをステーキングすると追加でXPトークンを採掘できます。" },
      { q: "XPトークンとは何ですか？", a: "XPは総発行量2100万枚のXPlayプラットフォームコインで、全量ユーザーのステーキングによるマイニングで産出されます。上場価格は1 USDT、内部OTC市場で取引されます。" },
      { q: "収益はどのように分配されますか？", a: "毎日ボット収益の50%がXUSDとして自動入金されます。残り50%はUSDTとして積み立てられ、いつでも手動出金できます。" },
      { q: "XUSDステーキングはどのように機能しますか？", a: "XUSD単独ステーキングで毎日0.5%の金本位XPトークンを採掘。XUSD+USDT組み合わせステーキングで毎日1%のXPトークンを採掘します。" },
      { q: "OTC取引手数料はいくらですか？", a: "内部OTCでXPを購入する場合は1.5%の手数料、売却する場合は20%の手数料がかかります。すべての取引は内部OTC注文板で成立します。" },
      { q: "最低投資額はいくらですか？", a: "Sprint Botは最低$100 USDT、Velocity Botは最低$1,000 USDT、Turbo Botは最低$5,000 USDTです。" },
      { q: "ウォレットはどのように接続しますか？", a: "ナビゲーションバーの「ウォレット接続」ボタンをクリックしてください。MetaMask、TokenPocket、WalletConnectなどのWeb3ウォレットをサポートしています。" },
      { q: "OTCでXPを購入するにはどうすればよいですか？", a: "OTCタブで希望の価格で買い注文を入れてください。1.5%の手数料がかかります。XPの上場価格は1 USDTです。" },
      { q: "サポートに連絡するにはどうすればよいですか？", a: "公式Telegramチャンネルまたはプラットフォームのカスタマーサービスポータルからサポートチームに連絡できます。" },
    ],
  },
  guide: {
    title: "始め方",
    titleHighlight: "",
    subtitle: "4つの簡単なステップで収益を開始。技術的な知識は不要です。",
    steps: [
      { title: "ウォレット接続", desc: "MetaMaskまたはWalletConnectなどのWeb3ウォレットを接続してください。" },
      { title: "ボット選択＆入金", desc: "Sprint/Velocity/Turbo Botを選択しUSDTを入金。最低$100。" },
      { title: "毎日収益受取", desc: "50%がXUSDとして自動入金、50%がUSDTとして積立・手動出金可能。" },
      { title: "XUSDステーキング→XP採掘", desc: "XUSDをステーキングしてXPトークンを採掘。内部OTCでXPを取引。" },
    ],
  },
  footer: {
    desc: "AI取引ボットプラットフォーム。透明な二重収益構造：50% XUSD自動入金 + 50% USDT出金。XPトークン：2100万枚発行、全量マイニング。",
    platform: "プラットフォーム",
    community: "コミュニティ",
    copyright: "© 2026 XPlay. 全著作権所有。",
    disclaimer: "投資にはリスクが伴います。過去の実績は将来の結果を保証しません。",
  },
};

export const homeTranslations: Record<HomeLang, HomeTranslation> = { en, ko, zh, ja };

export const homeLangOptions: { code: HomeLang; flag: string; label: string }[] = [
  { code: "en", flag: "🇺🇸", label: "English" },
  { code: "ko", flag: "🇰🇷", label: "한국어" },
  { code: "zh", flag: "🇨🇳", label: "中文" },
  { code: "ja", flag: "🇯🇵", label: "日本語" },
];
