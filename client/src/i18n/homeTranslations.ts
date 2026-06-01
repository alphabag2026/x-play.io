
export type HomeLang = "en" | "ko" | "zh" | "ja" | "vi" | "th" | "id" | "ru" | "ar" | "es" | "pt" | "de" | "fr" | "tr";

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
    desc: "50% of daily profits auto-credited as XUSD. The remaining 50% auto-deposited as USDT to your personal wallet. Purchase XP Miners with XUSD to mine XP tokens daily — platform coin with 21M total supply.",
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
    subtitle: "Select the bot that matches your investment strategy. 50% of daily profits auto-credited as XUSD, 50% auto-deposited as USDT to your personal wallet.",
    popular: "Popular",
    premium: "Premium",
    dailyRoi: "Daily ROI",
    cycle: "Cycle",
    totalRoi: "Total ROI",
    investmentRange: "Investment Range",
    getStarted: "Get Started",
    sprintFeatures: ["Automated arbitrage 24/7", "50% XUSD auto daily credit", "50% USDT auto deposit to personal wallet", "Low entry barrier $100"],
    velocityFeatures: ["Advanced AI trading algorithm", "50% XUSD auto daily credit", "50% USDT auto deposit to personal wallet", "Priority execution & support"],
  },
  features: {
    title: "Why Choose ",
    titleHighlight: "XPlay",
    subtitle: "A transparent dual-profit ecosystem combining AI bots, platform stablecoin XUSD, and XP token mining.",
    items: [
      { title: "50% XUSD Auto Credit", description: "Half of your daily bot profits are automatically credited as XUSD (platform stablecoin) — no manual claim required." },
      { title: "50% USDT Auto Deposit to Personal Wallet", description: "The remaining half is automatically deposited as USDT to your personal wallet." },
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
      { q: "What is XPlay?", a: "XPlay is an AI-powered trading bot platform where bots generate daily profits. 50% of profits are auto-credited as XUSD (platform stablecoin), and the remaining 50% is automatically deposited as USDT to your personal wallet." },
      { q: "What is XUSD?", a: "XUSD is the XPlay platform stablecoin. It is automatically credited daily as 50% of your bot profits. You can stake XUSD to mine additional XP tokens." },
      { q: "What is XP token?", a: "XP is the XPlay platform coin with a total supply of 21 million — all mined by users through staking. The launch price is 1 USDT per XP, traded on the internal OTC market." },
      { q: "How are profits distributed?", a: "Every day, 50% of your bot profits are automatically credited as XUSD to your wallet. The other 50% is automatically deposited as USDT to your personal wallet." },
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
      { title: "Receive Daily Profits", desc: "50% auto-credited as XUSD daily. 50% automatically deposited as USDT to your personal wallet every day at UTC 00:00. Your deposit address is automatically registered as the wallet address of your logged-in account." },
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
    desc: "매일 수익의 50%는 XUSD(플랫폼 스테이블코인)로 자동 지급. 나머지 50%는 USDT로 본인 계정 지갑 자동 입금. XUSD로 XP 채굴기를 구매하면 매일 XP 토큰(총 2100만 발행, 전량 채굴)을 채굴할 수 있습니다.",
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
    subtitle: "투자 전략에 맞는 봇을 선택하세요. 매일 수익의 50%는 XUSD 자동 지급, 50%는 USDT 본인 계정 지갑 자동 입금.",
    popular: "인기",
    premium: "프리미엄",
    dailyRoi: "일일 ROI",
    cycle: "사이클",
    totalRoi: "총 ROI",
    investmentRange: "투자 범위",
    getStarted: "시작하기",
    sprintFeatures: ["24/7 자동화 차익거래", "50% XUSD 매일 자동 지급", "50% USDT 본인 계정 지갑 자동 입금", "낮은 진입 장벽 $100"],
    velocityFeatures: ["고급 AI 트레이딩 알고리즘", "50% XUSD 매일 자동 지급", "50% USDT 본인 계정 지갑 자동 입금", "우선 실행 및 전담 지원"],
  },
  features: {
    title: "왜 ",
    titleHighlight: "XPlay",
    subtitle: "AI 봇, 플랫폼 스테이블코인 XUSD, XP 토큰 채굴을 결합한 투명한 이중 수익 생태계.",
    items: [
      { title: "50% XUSD 자동 지급", description: "매일 봇 수익의 절반이 XUSD(플랫폼 스테이블코인)로 자동 지급됩니다. 별도 신청 없이 매일 지갑에 자동 입금." },
      { title: "50% USDT 본인 계정 지갑 자동 입금", description: "나머지 절반은 USDT로 본인 계정 지갑에 자동 입금됩니다." },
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
      { q: "XPlay란 무엇인가요?", a: "XPlay는 AI 트레이딩 봇이 매일 수익을 창출하는 플랫폼입니다. 수익의 50%는 XUSD(플랫폼 스테이블코인)로 자동 지급되고, 나머지 50%는 USDT로 본인 계정 지갑에 자동 입금됩니다." },
      { q: "XUSD란 무엇인가요?", a: "XUSD는 XPlay 플랫폼 스테이블코인입니다. 봇 수익의 50%가 매일 자동으로 XUSD로 지급됩니다. XUSD를 스테이킹하면 XP 토큰을 추가로 채굴할 수 있습니다." },
      { q: "XP 토큰이란 무엇인가요?", a: "XP는 총 발행량 2100만 개의 XPlay 플랫폼 코인으로, 전량 사용자 스테이킹을 통해 채굴됩니다. 상장가는 1 USDT이며, 내부 OTC 시장에서 거래됩니다." },
      { q: "수익은 어떻게 분배되나요?", a: "매일 봇 수익의 50%는 XUSD로 자동 지급됩니다. 나머지 50%는 USDT로 본인 계정 지갑에 자동 입금됩니다." },
      { q: "XP 채굴기는 어떻게 작동하나요?", a: "XUSD로 단독 채굴기를 구매하면 매일 0.5% XP를 채굴합니다. XUSD+USDT로 합성 채굴기를 구매하면 매일 1% XP를 채굴합니다. 채굴기 구매 후 원금 반환 의무가 없으며, XP 가격 상승 시 복리 효과로 수익이 극대화됩니다." },
      { q: "OTC 거래 수수료는 얼마인가요?", a: "내부 OTC에서 XP 매수 시 수수료 1.5%, 매도 시 수수료 30%가 부과됩니다. 매도 수수료가 높아 장기 보유(HODL)를 유도하여 XP 가격 상승을 지원합니다." },
      { q: "최소 투자금은 얼마인가요?", a: "스프린트 봇 최소 $100 USDT, 벨로시티 봇 최소 $1,000 USDT, 터보 봇 최소 $5,000 USDT입니다." },
      { q: "지갑은 어떻게 연결하나요?", a: "네비게이션 바의 '지갑 연결' 버튼을 클릭하세요. MetaMask, TokenPocket, WalletConnect 등 Web3 지갑을 지원합니다." },
      { q: "USDT 자동 입금 주소는 어떻게 설정되나요?", a: "별도 설정이 필요 없습니다. 로그인한 계정의 투자 지갑 주소가 USDT 자동 입금 주소로 자동 등록됩니다. 매일 UTC 00:00에 본인 지갑으로 자동 입금됩니다." },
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
      { title: "매일 수익 수령", desc: "50%는 XUSD로 자동 지급, 50%는 USDT로 매일 UTC 00:00 본인 계정 지갑에 자동 입금. 입금 주소는 로그인한 계정의 투자 지갑 주소로 자동 등록됩니다." },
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
    desc: "每日收益的50%自动以XUSD（平台稳定币）到账，另外50%自动入账本人钱包为USDT。质押XUSD挖矿XP代币——总发行量2100万枚，全部挖矿产出。",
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
    subtitle: "选择符合您投资策略的机器人。每日收益50%自动以XUSD到账，50%以USDT自动入账本人钱包。",
    popular: "热门",
    premium: "高级",
    dailyRoi: "日收益率",
    cycle: "周期",
    totalRoi: "总收益率",
    investmentRange: "投资范围",
    getStarted: "立即开始",
    sprintFeatures: ["24/7自动套利", "50% XUSD每日自动到账", "50% USDT自动入账本人钱包", "低门槛入场$100"],
    velocityFeatures: ["高级AI交易算法", "50% XUSD每日自动到账", "50% USDT自动入账本人钱包", "优先执行与专属支持"],
  },
  features: {
    title: "为什么选择",
    titleHighlight: "XPlay",
    subtitle: "结合AI机器人、平台稳定币XUSD和XP代币挖矿的透明双重收益生态系统。",
    items: [
      { title: "50% XUSD自动到账", description: "每日机器人收益的一半自动以XUSD（平台稳定币）存入钱包，无需手动申领，每日自动发放。" },
      { title: "50% USDT自动入账本人钱包", description: "另一半以USDT形式自动入账至本人钱包。" },
      { title: "XP代币挖矿", description: "XP是总发行量2100万枚的平台币，全部通过挖矿产出。上线价格1U，走内盘OTC挂卖单。" },
      { title: "XUSD质押挖矿", description: "单独质押XUSD每日获得0.5%金本位XP代币。XUSD+USDT组合质押每日获得1%XP代币。" },
      { title: "OTC交易", description: "买入XP手续费1.5%，卖出XP手续费30%。所有交易在内盘OTC挂单撮合。" },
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
      { q: "什么是XPlay？", a: "XPlay是一个AI交易机器人平台，机器人每天产生收益。收益的50%自动以XUSD（平台稳定币）到账，另外50%自动入账本人钱包为USDT。" },
      { q: "什么是XUSD？", a: "XUSD是XPlay平台稳定币。每日机器人收益的50%自动以XUSD发放到您的钱包。您可以质押XUSD来挖矿额外的XP代币。" },
      { q: "什么是XP代币？", a: "XP是XPlay平台币，总发行量2100万枚，全部通过用户质押挖矿产出。上线价格1 USDT，在内盘OTC市场交易。" },
      { q: "收益如何分配？", a: "每天机器人收益的50%自动以XUSD到账。另外50%以USDT形式自动入账至本人钱包。" },
      { q: "XUSD质押如何运作？", a: "单独质押XUSD每日获得0.5%金本位XP代币。XUSD+USDT组合质押每日获得1%XP代币。" },
      { q: "OTC交易手续费是多少？", a: "在内盘OTC买入XP手续费1.5%，卖出XP手续费30%。所有交易在内盘OTC挂单撮合成交。" },
      { q: "最低投资金额是多少？", a: "Sprint Bot最低$100 USDT，Velocity Bot最低$1,000 USDT，Turbo Bot最低$5,000 USDT。" },
      { q: "如何连接钱包？", a: "点击导航栏中的'连接钱包'按钮。支持MetaMask、TokenPocket、WalletConnect等Web3钱包。" },
      { q: "USDT自动入账地址如何设置？", a: "无需手动设置。登录账户的投资钱包地址将自动注册为USDT自动入账地址。每日UTC 00:00自动入账至本人钱包。" },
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
      { title: "每日领取收益", desc: "50%自动以XUSD到账，50%以USDT每日UTC 00:00自动入账至本人钱包。入账地址自动注册为登录账户的投资钱包地址。" },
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
    desc: "毎日の収益の50%はXUSD（プラットフォームステーブルコイン）として自動入金。残り50%はUSDTとして本人ウォレットへ自動入金。XUSDをステーキングしてXPトークン（総発行量2100万枚、全量マイニング）を採掘。",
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
    subtitle: "投資戦略に合ったボットを選択。毎日の収益50%はXUSD自動入金、50%はUSDT本人ウォレット自動入金。",
    popular: "人気",
    premium: "プレミアム",
    dailyRoi: "日次ROI",
    cycle: "サイクル",
    totalRoi: "総ROI",
    investmentRange: "投資範囲",
    getStarted: "始める",
    sprintFeatures: ["24/7自動アービトラージ", "50% XUSD毎日自動入金", "50% USDT本人ウォレット自動入金", "低参入障壁$100"],
    velocityFeatures: ["高度なAI取引アルゴリズム", "50% XUSD毎日自動入金", "50% USDT本人ウォレット自動入金", "優先実行・専任サポート"],
  },
  features: {
    title: "なぜ",
    titleHighlight: "XPlay",
    subtitle: "AIボット、プラットフォームステーブルコインXUSD、XPトークンマイニングを組み合わせた透明な二重収益エコシステム。",
    items: [
      { title: "50% XUSD自動入金", description: "毎日のボット収益の半分がXUSD（プラットフォームステーブルコイン）として自動でウォレットに入金されます。手動申請不要。" },
      { title: "50% USDT本人ウォレット自動入金", description: "残り半分はUSDTとして本人ウォレットに自動入金されます。" },
      { title: "XPトークンマイニング", description: "XPは総発行量2100万枚のプラットフォームコインで、全量マイニングで産出。上場価格1U、内部OTCで取引。" },
      { title: "XUSDステーキング", description: "XUSD単独ステーキングで毎日0.5%のXPトークン（金本位）を採掘。XUSD+USDT組み合わせで毎日1%採掘。" },
      { title: "OTC取引", description: "XP購入手数料1.5%、XP売却手数料30%。すべての取引は内部OTC注文板で成立。" },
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
      { q: "XPlayとは何ですか？", a: "XPlayはAI取引ボットが毎日収益を生み出すプラットフォームです。収益の50%はXUSD（プラットフォームステーブルコイン）として自動入金され、残り50%はUSDTとして本人ウォレットへ自動入金されます。" },
      { q: "XUSDとは何ですか？", a: "XUSDはXPlayプラットフォームのステーブルコインです。ボット収益の50%が毎日自動でXUSDとして入金されます。XUSDをステーキングすると追加でXPトークンを採掘できます。" },
      { q: "XPトークンとは何ですか？", a: "XPは総発行量2100万枚のXPlayプラットフォームコインで、全量ユーザーのステーキングによるマイニングで産出されます。上場価格は1 USDT、内部OTC市場で取引されます。" },
      { q: "収益はどのように分配されますか？", a: "毎日ボット収益の50%がXUSDとして自動入金されます。残り50%はUSDTとして本人ウォレットへ自動入金されます。" },
      { q: "XUSDステーキングはどのように機能しますか？", a: "XUSD単独ステーキングで毎日0.5%の金本位XPトークンを採掘。XUSD+USDT組み合わせステーキングで毎日1%のXPトークンを採掘します。" },
      { q: "OTC取引手数料はいくらですか？", a: "内部OTCでXPを購入する場合は1.5%の手数料、売却する場合は30%の手数料がかかります。すべての取引は内部OTC注文板で成立します。" },
      { q: "最低投資額はいくらですか？", a: "Sprint Botは最低$100 USDT、Velocity Botは最低$1,000 USDT、Turbo Botは最低$5,000 USDTです。" },
      { q: "ウォレットはどのように接続しますか？", a: "ナビゲーションバーの「ウォレット接続」ボタンをクリックしてください。MetaMask、TokenPocket、WalletConnectなどのWeb3ウォレットをサポートしています。" },
      { q: "USDT自動入金アドレスはどのように設定されますか？", a: "設定は不要です。ログインアカウントの投資ウォレットアドレスがUSDT自動入金アドレスとして自動登録されます。毎日UTC 00:00に本人ウォレットへ自動入金されます。" },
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
      { title: "毎日収益受取", desc: "50%がXUSDとして自動入金、50%がUSDTとして毎日UTC 00:00に本人ウォレットへ自動入金。入金アドレスはログインアカウントの投資ウォレットアドレスが自動登録されます。" },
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

// Vietnamese
const vi: HomeTranslation = {
  nav: {
    products: "Sản phẩm",
    features: "Tính năng",
    faq: "Câu hỏi",
    guide: "Hướng dẫn",
    admin: "Quản trị",
    adminLogin: "Đăng nhập quản trị",
    connectWallet: "Kết nối ví",
  },
  hero: {
    badge: "🤖 Bot AI × Tối đa hóa lợi nhuận trò chơi",
    title1: "Bot AI kiếm tiền,",
    title2: "Trò chơi XPlay",
    title3: "Nhân đôi lợi nhuận",
    desc: "50% lợi nhuận hàng ngày tự động ghi có dưới dạng XUSD. 50% còn lại có thể rút dưới dạng USDT. Mua XP Miner bằng XUSD để khai thác token XP hàng ngày — đồng coin nền tảng với tổng cung 21 triệu.",
    startTrading: "Bắt đầu Bot AI",
    viewDocs: "Khám phá trò chơi",
    stats: {
      totalUsers: "Tổng người dùng",
      totalVolume: "Tổng khối lượng",
      dailyRoi: "ROI hàng ngày",
      countries: "Quốc gia",
    },
  },
  products: {
    badge: "Bot giao dịch AI",
    title: "Chọn ",
    titleHighlight: "Bot giao dịch",
    subtitle: "Chọn bot phù hợp với chiến lược đầu tư của bạn. 50% lợi nhuận hàng ngày tự động ghi có XUSD, 50% rút USDT.",
    popular: "Phổ biến",
    premium: "Cao cấp",
    dailyRoi: "ROI hàng ngày",
    cycle: "Chu kỳ",
    totalRoi: "Tổng ROI",
    investmentRange: "Phạm vi đầu tư",
    getStarted: "Bắt đầu",
    sprintFeatures: ["Kinh doanh chênh lệch tự động 24/7", "50% XUSD tự động hàng ngày", "50% USDT tự động vào ví cá nhân", "Rào cản thấp $100"],
    velocityFeatures: ["Thuật toán AI giao dịch nâng cao", "50% XUSD tự động hàng ngày", "50% USDT tự động vào ví cá nhân", "Ưu tiên thực thi & hỗ trợ"],
  },
  features: {
    title: "Tại sao chọn ",
    titleHighlight: "XPlay",
    subtitle: "Hệ sinh thái lợi nhuận kép minh bạch kết hợp bot AI, stablecoin nền tảng XUSD và khai thác token XP.",
    items: [
      { title: "50% XUSD tự động ghi có", description: "Một nửa lợi nhuận bot hàng ngày tự động ghi có dưới dạng XUSD — không cần yêu cầu thủ công." },
      { title: "50% rút USDT", description: "Một nửa còn lại tích lũy dưới dạng USDT và có thể rút bất kỳ lúc nào." },
      { title: "Khai thác token XP", description: "XP là đồng coin nền tảng với tổng cung 21 triệu — do người dùng khai thác hoàn toàn. Giá ra mắt: 1 USDT/XP." },
      { title: "Staking XUSD", description: "Mua Solo Miner bằng XUSD để kiếm 0.5%/ngày XP. Mua Combo Miner bằng XUSD+USDT để kiếm 1%/ngày." },
      { title: "Giao dịch OTC", description: "Mua XP: phí 1.5%. Bán XP: phí 30%. Phí bán cao khuyến khích nắm giữ dài hạn." },
      { title: "Phi tập trung", description: "Tài sản của bạn luôn ở trong ví. Nguyên tắc DeFi thực sự — chúng tôi không bao giờ giữ tài sản của bạn." },
    ],
  },
  live: {
    title: "Giao dịch ",
    titleHighlight: "trực tiếp",
    subtitle: "Hoạt động giao dịch toàn cầu theo thời gian thực",
    liveLabel: "TRỰC TIẾP",
    justNow: "vừa xong",
  },
  faq: {
    title: "Câu hỏi ",
    titleHighlight: "thường gặp",
    subtitle: "Mọi thứ bạn cần biết về XPlay.",
    items: [
      { q: "XPlay là gì?", a: "XPlay là nền tảng bot giao dịch AI tạo ra lợi nhuận hàng ngày. 50% lợi nhuận tự động ghi có XUSD, 50% còn lại tự động vào ví cá nhân dưới dạng USDT." },
      { q: "XUSD là gì?", a: "XUSD là stablecoin nền tảng XPlay. Tự động ghi có hàng ngày 50% lợi nhuận bot. Stake XUSD để khai thác thêm token XP." },
      { q: "Token XP là gì?", a: "XP là đồng coin nền tảng XPlay với tổng cung 21 triệu — do người dùng khai thác. Giá ra mắt 1 USDT, giao dịch trên OTC nội bộ." },
      { q: "Lợi nhuận được phân phối như thế nào?", a: "Mỗi ngày 50% lợi nhuận bot tự động ghi có XUSD. 50% còn lại tự động vào ví cá nhân dưới dạng USDT." },
      { q: "Staking XUSD hoạt động như thế nào?", a: "Mua Solo Miner (chỉ XUSD) để khai thác 0.5%/ngày XP. Mua Combo Miner (XUSD+USDT) để khai thác 1%/ngày XP." },
      { q: "Phí giao dịch OTC là bao nhiêu?", a: "Mua XP phí 1.5%, bán XP phí 30%. Phí bán cao ngăn chặn bán tháo và hỗ trợ ổn định giá XP." },
      { q: "Đầu tư tối thiểu là bao nhiêu?", a: "Sprint Bot tối thiểu $100 USDT. Velocity Bot tối thiểu $1,000 USDT. Turbo Bot tối thiểu $5,000 USDT." },
      { q: "Làm thế nào để kết nối ví?", a: "Nhấp vào nút 'Kết nối ví' trên thanh điều hướng. Hỗ trợ MetaMask, TokenPocket, WalletConnect và các ví Web3 khác." },
      { q: "Địa chỉ nhận USDT tự động được thiết lập như thế nào?", a: "Không cần thiết lập thủ công. Địa chỉ ví đầu tư của tài khoản đăng nhập sẽ tự động đăng ký làm địa chỉ nhận USDT. Tiền được chuyển tự động mỗi ngày lúc UTC 00:00." },
      { q: "Làm thế nào để mua XP trên OTC?", a: "Vào tab OTC, đặt lệnh mua ở giá mong muốn. Phí giao dịch 1.5%. XP niêm yết ở giá ra mắt 1 USDT." },
      { q: "Làm thế nào để liên hệ hỗ trợ?", a: "Bạn có thể liên hệ nhóm hỗ trợ qua kênh Telegram chính thức hoặc cổng dịch vụ khách hàng trên nền tảng." },
    ],
  },
  guide: {
    title: "Cách ",
    titleHighlight: "bắt đầu",
    subtitle: "Bắt đầu kiếm tiền trong 4 bước đơn giản. Không cần kiến thức kỹ thuật.",
    steps: [
      { title: "Kết nối ví", desc: "Kết nối ví Web3 (MetaMask hoặc WalletConnect) để bắt đầu." },
      { title: "Chọn Bot & Nạp tiền", desc: "Chọn Sprint, Velocity hoặc Turbo Bot theo số tiền đầu tư. Tối thiểu $100 USDT." },
      { title: "Nhận lợi nhuận hàng ngày", desc: "50% tự động ghi có XUSD. 50% USDT tự động vào ví cá nhân mỗi ngày lúc UTC 00:00. Địa chỉ nhận tiền tự động đăng ký theo địa chỉ ví đầu tư của tài khoản đăng nhập." },
      { title: "Mua XP Miner → Khai thác hàng ngày", desc: "Mua Solo Miner (0.5%/ngày) hoặc Combo Miner (1%/ngày) bằng XUSD. Giá XP tăng tạo lợi nhuận kép." },
    ],
  },
  footer: {
    desc: "Nền tảng bot giao dịch AI với cấu trúc lợi nhuận kép minh bạch. 50% XUSD tự động + 50% rút USDT. Token XP: cung 21 triệu, khai thác hoàn toàn.",
    platform: "Nền tảng",
    community: "Cộng đồng",
    copyright: "© 2026 XPlay. Bảo lưu mọi quyền.",
    disclaimer: "Giao dịch có rủi ro. Hiệu suất quá khứ không đảm bảo kết quả tương lai.",
  },
};

// Thai
const th: HomeTranslation = {
  nav: {
    products: "ผลิตภัณฑ์",
    features: "คุณสมบัติ",
    faq: "คำถาม",
    guide: "คู่มือ",
    admin: "ผู้ดูแล",
    adminLogin: "เข้าสู่ระบบผู้ดูแล",
    connectWallet: "เชื่อมต่อกระเป๋า",
  },
  hero: {
    badge: "🤖 บอท AI × เพิ่มผลกำไรสูงสุด",
    title1: "บอท AI สร้างรายได้,",
    title2: "เกม XPlay",
    title3: "ทวีคูณผลกำไร",
    desc: "50% ของกำไรรายวันเครดิตอัตโนมัติเป็น XUSD อีก 50% ถอนได้เป็น USDT ซื้อ XP Miner ด้วย XUSD เพื่อขุด XP token ทุกวัน — เหรียญแพลตฟอร์มที่มีอุปทานรวม 21 ล้าน",
    startTrading: "เริ่มบอท AI",
    viewDocs: "สำรวจเกม",
    stats: {
      totalUsers: "ผู้ใช้ทั้งหมด",
      totalVolume: "ปริมาณรวม",
      dailyRoi: "ROI รายวัน",
      countries: "ประเทศ",
    },
  },
  products: {
    badge: "บอทซื้อขาย AI",
    title: "เลือก ",
    titleHighlight: "บอทซื้อขาย",
    subtitle: "เลือกบอทที่เหมาะกับกลยุทธ์การลงทุน 50% กำไรรายวันเครดิต XUSD อัตโนมัติ 50% ถอน USDT",
    popular: "ยอดนิยม",
    premium: "พรีเมียม",
    dailyRoi: "ROI รายวัน",
    cycle: "รอบ",
    totalRoi: "ROI รวม",
    investmentRange: "ช่วงการลงทุน",
    getStarted: "เริ่มต้น",
    sprintFeatures: ["อาร์บิทราจอัตโนมัติ 24/7", "50% XUSD เครดิตอัตโนมัติรายวัน", "50% USDT เข้าวอลเล็ตอัตโนมัติ", "เกณฑ์ต่ำ $100"],
    velocityFeatures: ["อัลกอริทึม AI ขั้นสูง", "50% XUSD เครดิตอัตโนมัติรายวัน", "50% USDT เข้าวอลเล็ตอัตโนมัติ", "การดำเนินการลำดับความสำคัญ"],
  },
  features: {
    title: "ทำไมต้องเลือก ",
    titleHighlight: "XPlay",
    subtitle: "ระบบนิเวศกำไรคู่โปร่งใสที่รวมบอท AI, stablecoin XUSD และการขุด XP token",
    items: [
      { title: "50% XUSD เครดิตอัตโนมัติ", description: "ครึ่งหนึ่งของกำไรบอทรายวันเครดิตอัตโนมัติเป็น XUSD ไม่ต้องร้องขอด้วยตนเอง" },
      { title: "50% ถอน USDT", description: "อีกครึ่งสะสมเป็น USDT และถอนได้ทุกเมื่อ" },
      { title: "การขุด XP Token", description: "XP คือเหรียญแพลตฟอร์มที่มีอุปทานรวม 21 ล้าน ขุดโดยผู้ใช้ทั้งหมด ราคาเปิดตัว 1 USDT" },
      { title: "การ Stake XUSD", description: "ซื้อ Solo Miner ด้วย XUSD เพื่อรับ 0.5%/วัน ซื้อ Combo Miner ด้วย XUSD+USDT เพื่อรับ 1%/วัน" },
      { title: "การซื้อขาย OTC", description: "ซื้อ XP ค่าธรรมเนียม 1.5% ขาย XP ค่าธรรมเนียม 30% สนับสนุนการถือระยะยาว" },
      { title: "ไม่มีผู้ดูแล", description: "เงินของคุณอยู่ในกระเป๋าตลอดเวลา หลักการ DeFi แท้จริง" },
    ],
  },
  live: {
    title: "ธุรกรรม",
    titleHighlight: "สด",
    subtitle: "กิจกรรมการซื้อขายทั่วโลกแบบเรียลไทม์",
    liveLabel: "สด",
    justNow: "เมื่อกี้",
  },
  faq: {
    title: "คำถาม",
    titleHighlight: "ที่พบบ่อย",
    subtitle: "ทุกสิ่งที่คุณต้องรู้เกี่ยวกับ XPlay",
    items: [
      { q: "XPlay คืออะไร?", a: "XPlay คือแพลตฟอร์มบอทซื้อขาย AI ที่สร้างกำไรรายวัน 50% เครดิต XUSD อัตโนมัติ 50% ถอน USDT ด้วยตนเอง" },
      { q: "XUSD คืออะไร?", a: "XUSD คือ stablecoin แพลตฟอร์ม XPlay เครดิตอัตโนมัติ 50% ของกำไรบอทรายวัน Stake XUSD เพื่อขุด XP token เพิ่มเติม" },
      { q: "XP token คืออะไร?", a: "XP คือเหรียญแพลตฟอร์ม XPlay อุปทานรวม 21 ล้าน ขุดโดยผู้ใช้ทั้งหมด ราคาเปิดตัว 1 USDT ซื้อขายใน OTC ภายใน" },
      { q: "กำไรแจกจ่ายอย่างไร?", a: "ทุกวัน 50% ของกำไรบอทเครดิต XUSD อัตโนมัติ อีก 50% USDT เข้าวอลเล็ตอัตโนมัติ" },
      { q: "การ Stake XUSD ทำงานอย่างไร?", a: "ซื้อ Solo Miner (XUSD เท่านั้น) เพื่อขุด 0.5%/วัน ซื้อ Combo Miner (XUSD+USDT) เพื่อขุด 1%/วัน" },
      { q: "ค่าธรรมเนียม OTC เท่าไร?", a: "ซื้อ XP 1.5% ขาย XP 30% ค่าธรรมเนียมขายสูงป้องกันการเทขายและรักษาเสถียรภาพราคา" },
      { q: "การลงทุนขั้นต่ำเท่าไร?", a: "Sprint Bot ขั้นต่ำ $100 USDT Velocity Bot ขั้นต่ำ $1,000 USDT Turbo Bot ขั้นต่ำ $5,000 USDT" },
      { q: "เชื่อมต่อกระเป๋าอย่างไร?", a: "คลิกปุ่ม 'เชื่อมต่อกระเป๋า' ในแถบนำทาง รองรับ MetaMask, TokenPocket, WalletConnect และกระเป๋า Web3 อื่นๆ" },
      { q: "ที่อยู่รับ USDT อัตโนมัติตั้งค่าอย่างไร?", a: "ไม่ต้องตั้งค่าเอง ที่อยู่วอลเล็ตลงทุนของบัญชีที่เข้าสู่ระบบจะลงทะเบียนเป็นที่อยู่รับ USDT อัตโนมัติ โอนเงินทุกวัน UTC 00:00" },
      { q: "ซื้อ XP ใน OTC อย่างไร?", a: "ไปที่แท็บ OTC วางคำสั่งซื้อในราคาที่ต้องการ ค่าธรรมเนียม 1.5% XP ราคาเปิดตัว 1 USDT" },
      { q: "ติดต่อฝ่ายสนับสนุนอย่างไร?", a: "ติดต่อทีมสนับสนุนผ่านช่อง Telegram ทางการหรือพอร์ทัลบริการลูกค้าบนแพลตฟอร์ม" },
    ],
  },
  guide: {
    title: "วิธี",
    titleHighlight: "เริ่มต้น",
    subtitle: "เริ่มหารายได้ใน 4 ขั้นตอนง่ายๆ ไม่ต้องมีความรู้ทางเทคนิค",
    steps: [
      { title: "เชื่อมต่อกระเป๋า", desc: "เชื่อมต่อกระเป๋า Web3 (MetaMask หรือ WalletConnect) เพื่อเริ่มต้น" },
      { title: "เลือกบอท & ฝากเงิน", desc: "เลือก Sprint, Velocity หรือ Turbo Bot ตามจำนวนเงินลงทุน ขั้นต่ำ $100 USDT" },
      { title: "รับกำไรรายวัน", desc: "50% เครดิต XUSD อัตโนมัติ 50% USDT เข้าวอลเล็ตอัตโนมัติทุกวัน UTC 00:00 ที่อยู่รับเงินลงทะเบียนอัตโนมัติตามที่อยู่วอลเล็ตลงทุนของบัญชีที่เข้าสู่ระบบ" },
      { title: "ซื้อ XP Miner → ขุดรายวัน", desc: "ซื้อ Solo Miner (0.5%/วัน) หรือ Combo Miner (1%/วัน) ด้วย XUSD ราคา XP ที่เพิ่มขึ้นสร้างผลตอบแทนทบต้น" },
    ],
  },
  footer: {
    desc: "แพลตฟอร์มบอทซื้อขาย AI โครงสร้างกำไรคู่โปร่งใส 50% XUSD อัตโนมัติ + 50% ถอน USDT XP token: อุปทาน 21 ล้าน ขุดทั้งหมด",
    platform: "แพลตฟอร์ม",
    community: "ชุมชน",
    copyright: "© 2026 XPlay. สงวนลิขสิทธิ์ทั้งหมด",
    disclaimer: "การซื้อขายมีความเสี่ยง ผลการดำเนินงานในอดีตไม่รับประกันผลลัพธ์ในอนาคต",
  },
};

// Indonesian
const id: HomeTranslation = {
  nav: {
    products: "Produk",
    features: "Fitur",
    faq: "FAQ",
    guide: "Panduan",
    admin: "Admin",
    adminLogin: "Login Admin",
    connectWallet: "Hubungkan Dompet",
  },
  hero: {
    badge: "🤖 Bot AI × Maksimalkan Keuntungan Game",
    title1: "Bot AI Menghasilkan,",
    title2: "Game XPlay",
    title3: "Melipatgandakannya",
    desc: "50% keuntungan harian dikreditkan otomatis sebagai XUSD. 50% sisanya dapat ditarik sebagai USDT. Beli XP Miner dengan XUSD untuk menambang token XP setiap hari — koin platform dengan total suplai 21 juta.",
    startTrading: "Mulai Bot AI",
    viewDocs: "Jelajahi Game",
    stats: {
      totalUsers: "Total Pengguna",
      totalVolume: "Total Volume",
      dailyRoi: "ROI Harian",
      countries: "Negara",
    },
  },
  products: {
    badge: "Bot Trading AI",
    title: "Pilih ",
    titleHighlight: "Bot Trading",
    subtitle: "Pilih bot yang sesuai strategi investasi Anda. 50% keuntungan harian dikreditkan XUSD otomatis, 50% ditarik USDT.",
    popular: "Populer",
    premium: "Premium",
    dailyRoi: "ROI Harian",
    cycle: "Siklus",
    totalRoi: "Total ROI",
    investmentRange: "Rentang Investasi",
    getStarted: "Mulai",
    sprintFeatures: ["Arbitrase otomatis 24/7", "50% XUSD dikreditkan otomatis harian", "50% USDT otomatis masuk ke dompet pribadi", "Hambatan masuk rendah $100"],
    velocityFeatures: ["Algoritma trading AI canggih", "50% XUSD dikreditkan otomatis harian", "50% USDT otomatis masuk ke dompet pribadi", "Eksekusi prioritas & dukungan"],
  },
  features: {
    title: "Mengapa Memilih ",
    titleHighlight: "XPlay",
    subtitle: "Ekosistem keuntungan ganda transparan yang menggabungkan bot AI, stablecoin XUSD, dan penambangan token XP.",
    items: [
      { title: "50% XUSD Dikreditkan Otomatis", description: "Setengah keuntungan bot harian dikreditkan otomatis sebagai XUSD — tidak perlu klaim manual." },
      { title: "50% Penarikan USDT", description: "Setengah sisanya terakumulasi sebagai USDT dan dapat ditarik kapan saja." },
      { title: "Penambangan Token XP", description: "XP adalah koin platform dengan total suplai 21 juta — sepenuhnya ditambang pengguna. Harga peluncuran: 1 USDT/XP." },
      { title: "Staking XUSD", description: "Beli Solo Miner dengan XUSD untuk mendapatkan 0.5%/hari XP. Beli Combo Miner dengan XUSD+USDT untuk 1%/hari." },
      { title: "Trading OTC", description: "Beli XP: biaya 1.5%. Jual XP: biaya 30%. Biaya jual tinggi mendorong kepemilikan jangka panjang." },
      { title: "Non-Kustodial", description: "Dana Anda selalu ada di dompet Anda. Prinsip DeFi sejati — kami tidak pernah menyimpan aset Anda." },
    ],
  },
  live: {
    title: "Transaksi ",
    titleHighlight: "Langsung",
    subtitle: "Aktivitas trading global secara real-time",
    liveLabel: "LANGSUNG",
    justNow: "baru saja",
  },
  faq: {
    title: "Pertanyaan ",
    titleHighlight: "Umum",
    subtitle: "Semua yang perlu Anda ketahui tentang XPlay.",
    items: [
      { q: "Apa itu XPlay?", a: "XPlay adalah platform bot trading AI yang menghasilkan keuntungan harian. 50% dikreditkan otomatis sebagai XUSD, 50% sisanya otomatis masuk ke dompet pribadi sebagai USDT." },
      { q: "Apa itu XUSD?", a: "XUSD adalah stablecoin platform XPlay. Dikreditkan otomatis harian sebagai 50% keuntungan bot. Stake XUSD untuk menambang token XP tambahan." },
      { q: "Apa itu token XP?", a: "XP adalah koin platform XPlay dengan total suplai 21 juta — sepenuhnya ditambang pengguna. Harga peluncuran 1 USDT, diperdagangkan di OTC internal." },
      { q: "Bagaimana keuntungan didistribusikan?", a: "Setiap hari 50% keuntungan bot dikreditkan otomatis sebagai XUSD. 50% lainnya terakumulasi sebagai USDT dan dapat ditarik kapan saja." },
      { q: "Bagaimana staking XUSD bekerja?", a: "Beli Solo Miner (XUSD saja) untuk menambang 0.5%/hari XP. Beli Combo Miner (XUSD+USDT) untuk 1%/hari XP." },
      { q: "Berapa biaya trading OTC?", a: "Beli XP biaya 1.5%, jual XP biaya 30%. Biaya jual tinggi mencegah dumping dan mendukung stabilitas harga XP." },
      { q: "Berapa investasi minimum?", a: "Sprint Bot minimum $100 USDT. Velocity Bot minimum $1,000 USDT. Turbo Bot minimum $5,000 USDT." },
      { q: "Bagaimana cara menghubungkan dompet?", a: "Klik tombol 'Hubungkan Dompet' di bilah navigasi. Mendukung MetaMask, TokenPocket, WalletConnect, dan dompet Web3 lainnya." },
      { q: "Bagaimana alamat deposit USDT otomatis diatur?", a: "Tidak perlu pengaturan manual. Alamat dompet investasi akun yang login otomatis terdaftar sebagai alamat deposit USDT. Deposit diproses setiap hari UTC 00:00." },
      { q: "Bagaimana cara membeli XP di OTC?", a: "Pergi ke tab OTC, pasang order beli di harga yang diinginkan. Biaya transaksi 1.5%. XP terdaftar di harga peluncuran 1 USDT." },
      { q: "Bagaimana cara menghubungi dukungan?", a: "Anda dapat menghubungi tim dukungan melalui saluran Telegram resmi atau portal layanan pelanggan di platform kami." },
    ],
  },
  guide: {
    title: "Cara ",
    titleHighlight: "Memulai",
    subtitle: "Mulai menghasilkan dalam 4 langkah sederhana. Tidak perlu pengetahuan teknis.",
    steps: [
      { title: "Hubungkan Dompet", desc: "Hubungkan dompet Web3 (MetaMask atau WalletConnect) untuk memulai." },
      { title: "Pilih Bot & Deposit", desc: "Pilih Sprint, Velocity, atau Turbo Bot sesuai jumlah investasi. Minimum $100 USDT." },
      { title: "Terima Keuntungan Harian", desc: "50% dikreditkan otomatis sebagai XUSD. 50% USDT otomatis masuk ke dompet pribadi setiap hari UTC 00:00. Alamat deposit otomatis terdaftar sebagai alamat dompet investasi akun yang login." },
      { title: "Beli XP Miner → Tambang Harian", desc: "Beli Solo Miner (0.5%/hari) atau Combo Miner (1%/hari) dengan XUSD. Kenaikan harga XP menciptakan imbal hasil majemuk." },
    ],
  },
  footer: {
    desc: "Platform bot trading AI dengan struktur keuntungan ganda transparan. 50% XUSD otomatis + 50% penarikan USDT. Token XP: suplai 21 juta, sepenuhnya ditambang.",
    platform: "Platform",
    community: "Komunitas",
    copyright: "© 2026 XPlay. Semua hak dilindungi.",
    disclaimer: "Trading mengandung risiko. Kinerja masa lalu tidak menjamin hasil masa depan.",
  },
};

// Russian
const ru: HomeTranslation = {
  nav: {
    products: "Продукты",
    features: "Функции",
    faq: "FAQ",
    guide: "Руководство",
    admin: "Админ",
    adminLogin: "Вход для админа",
    connectWallet: "Подключить кошелёк",
  },
  hero: {
    badge: "🤖 ИИ-бот × Максимизация прибыли",
    title1: "ИИ-бот зарабатывает,",
    title2: "Игры XPlay",
    title3: "Умножают прибыль",
    desc: "50% ежедневной прибыли автоматически зачисляется как XUSD. Оставшиеся 50% можно вывести как USDT. Покупайте XP Miner за XUSD для ежедневной добычи токенов XP — платформенная монета с общим предложением 21 млн.",
    startTrading: "Запустить ИИ-бот",
    viewDocs: "Исследовать игры",
    stats: {
      totalUsers: "Всего пользователей",
      totalVolume: "Общий объём",
      dailyRoi: "Дневной ROI",
      countries: "Страны",
    },
  },
  products: {
    badge: "ИИ торговый бот",
    title: "Выберите ",
    titleHighlight: "торговый бот",
    subtitle: "Выберите бот, соответствующий вашей инвестиционной стратегии. 50% ежедневной прибыли автоматически зачисляется как XUSD, 50% выводится как USDT.",
    popular: "Популярный",
    premium: "Премиум",
    dailyRoi: "Дневной ROI",
    cycle: "Цикл",
    totalRoi: "Общий ROI",
    investmentRange: "Диапазон инвестиций",
    getStarted: "Начать",
    sprintFeatures: ["Автоматический арбитраж 24/7", "50% XUSD автозачисление ежедневно", "50% USDT автоматически на личный кошелёк", "Низкий порог входа $100"],
    velocityFeatures: ["Продвинутый алгоритм ИИ", "50% XUSD автозачисление ежедневно", "50% USDT автоматически на личный кошелёк", "Приоритетное исполнение"],
  },
  features: {
    title: "Почему ",
    titleHighlight: "XPlay",
    subtitle: "Прозрачная экосистема двойной прибыли, объединяющая ИИ-боты, стейблкоин XUSD и майнинг токенов XP.",
    items: [
      { title: "50% XUSD автозачисление", description: "Половина ежедневной прибыли бота автоматически зачисляется как XUSD — без ручного запроса." },
      { title: "50% вывод USDT", description: "Оставшаяся половина накапливается как USDT и может быть выведена в любое время." },
      { title: "Майнинг токенов XP", description: "XP — платформенная монета с общим предложением 21 млн, полностью добываемая пользователями. Цена запуска: 1 USDT/XP." },
      { title: "Стейкинг XUSD", description: "Купите Solo Miner за XUSD для получения 0.5%/день XP. Купите Combo Miner за XUSD+USDT для 1%/день." },
      { title: "OTC торговля", description: "Покупка XP: комиссия 1.5%. Продажа XP: комиссия 30%. Высокая комиссия на продажу поощряет долгосрочное удержание." },
      { title: "Некастодиальный", description: "Ваши средства всегда в вашем кошельке. Истинные принципы DeFi — мы никогда не храним ваши активы." },
    ],
  },
  live: {
    title: "Живые ",
    titleHighlight: "транзакции",
    subtitle: "Глобальная торговая активность в реальном времени",
    liveLabel: "ПРЯМОЙ ЭФИР",
    justNow: "только что",
  },
  faq: {
    title: "Часто задаваемые ",
    titleHighlight: "вопросы",
    subtitle: "Всё, что нужно знать о XPlay.",
    items: [
      { q: "Что такое XPlay?", a: "XPlay — платформа ИИ торговых ботов, генерирующих ежедневную прибыль. 50% автоматически зачисляется как XUSD, оставшиеся 50% выводятся вручную как USDT." },
      { q: "Что такое XUSD?", a: "XUSD — стейблкоин платформы XPlay. Автоматически зачисляется ежедневно как 50% прибыли бота. Стейкайте XUSD для добычи дополнительных токенов XP." },
      { q: "Что такое токен XP?", a: "XP — платформенная монета XPlay с общим предложением 21 млн, полностью добываемая пользователями. Цена запуска 1 USDT, торгуется на внутреннем OTC." },
      { q: "Как распределяется прибыль?", a: "Каждый день 50% прибыли бота автоматически зачисляется как XUSD. Остальные 50% накапливаются как USDT и могут быть выведены в любое время." },
      { q: "Как работает стейкинг XUSD?", a: "Купите Solo Miner (только XUSD) для добычи 0.5%/день XP. Купите Combo Miner (XUSD+USDT) для 1%/день XP." },
      { q: "Каковы комиссии OTC?", a: "Покупка XP 1.5%, продажа XP 30%. Высокая комиссия на продажу препятствует дампингу и поддерживает стабильность цены XP." },
      { q: "Каков минимальный размер инвестиций?", a: "Sprint Bot минимум $100 USDT. Velocity Bot минимум $1,000 USDT. Turbo Bot минимум $5,000 USDT." },
      { q: "Как подключить кошелёк?", a: "Нажмите кнопку 'Подключить кошелёк' в навигационной панели. Поддерживаются MetaMask, TokenPocket, WalletConnect и другие Web3 кошельки." },
      { q: "Как устанавливается адрес автоматического получения USDT?", a: "Настройка не требуется. Адрес инвестиционного кошелька вашего аккаунта автоматически регистрируется как адрес получения USDT. Зачисление происходит ежедневно в UTC 00:00." },
      { q: "Как купить XP на OTC?", a: "Перейдите на вкладку OTC, разместите ордер на покупку по желаемой цене. Комиссия 1.5%. XP торгуется по цене запуска 1 USDT." },
      { q: "Как связаться с поддержкой?", a: "Вы можете связаться с командой поддержки через официальный канал Telegram или через портал обслуживания клиентов на нашей платформе." },
    ],
  },
  guide: {
    title: "Как ",
    titleHighlight: "начать",
    subtitle: "Начните зарабатывать за 4 простых шага. Технические знания не требуются.",
    steps: [
      { title: "Подключить кошелёк", desc: "Подключите Web3 кошелёк (MetaMask или WalletConnect) для начала." },
      { title: "Выбрать бот & внести депозит", desc: "Выберите Sprint, Velocity или Turbo Bot в зависимости от суммы инвестиций. Минимум $100 USDT." },
      { title: "Получать ежедневную прибыль", desc: "50% автоматически зачисляется как XUSD. 50% USDT автоматически поступает на личный кошелёк каждый день в UTC 00:00. Адрес кошелька инвестиционного аккаунта автоматически регистрируется как адрес получения USDT." },
      { title: "Купить XP Miner → Добывать ежедневно", desc: "Купите Solo Miner (0.5%/день) или Combo Miner (1%/день) за XUSD. Рост цены XP создаёт сложные проценты." },
    ],
  },
  footer: {
    desc: "Платформа ИИ торговых ботов с прозрачной структурой двойной прибыли. 50% XUSD автоматически + 50% вывод USDT. Токен XP: предложение 21 млн, полностью добывается.",
    platform: "Платформа",
    community: "Сообщество",
    copyright: "© 2026 XPlay. Все права защищены.",
    disclaimer: "Торговля сопряжена с рисками. Прошлые результаты не гарантируют будущих.",
  },
};

// Arabic
const ar: HomeTranslation = {
  nav: {
    products: "المنتجات",
    features: "المميزات",
    faq: "الأسئلة الشائعة",
    guide: "الدليل",
    admin: "المشرف",
    adminLogin: "تسجيل دخول المشرف",
    connectWallet: "ربط المحفظة",
  },
  hero: {
    badge: "🤖 بوت الذكاء الاصطناعي × تعظيم الأرباح",
    title1: "بوت الذكاء الاصطناعي يكسب,",
    title2: "ألعاب XPlay",
    title3: "تضاعف الأرباح",
    desc: "50% من الأرباح اليومية تُضاف تلقائياً كـ XUSD. الـ 50% المتبقية قابلة للسحب كـ USDT. اشترِ XP Miner بـ XUSD لتعدين رموز XP يومياً — عملة المنصة بإجمالي إمداد 21 مليون.",
    startTrading: "ابدأ بوت الذكاء الاصطناعي",
    viewDocs: "استكشف الألعاب",
    stats: {
      totalUsers: "إجمالي المستخدمين",
      totalVolume: "إجمالي الحجم",
      dailyRoi: "العائد اليومي",
      countries: "الدول",
    },
  },
  products: {
    badge: "بوت تداول الذكاء الاصطناعي",
    title: "اختر ",
    titleHighlight: "بوت التداول",
    subtitle: "اختر البوت المناسب لاستراتيجيتك الاستثمارية. 50% من الأرباح اليومية تُضاف تلقائياً كـ XUSD، 50% قابلة للسحب كـ USDT.",
    popular: "شائع",
    premium: "مميز",
    dailyRoi: "العائد اليومي",
    cycle: "الدورة",
    totalRoi: "إجمالي العائد",
    investmentRange: "نطاق الاستثمار",
    getStarted: "ابدأ الآن",
    sprintFeatures: ["مراجحة آلية 24/7", "50% XUSD إضافة يومية تلقائية", "50% USDT إيداع تلقائي في المحفظة الشخصية", "حاجز دخول منخفض $100"],
    velocityFeatures: ["خوارزمية ذكاء اصطناعي متقدمة", "50% XUSD إضافة يومية تلقائية", "50% USDT إيداع تلقائي في المحفظة الشخصية", "تنفيذ ذو أولوية ودعم"],
  },
  features: {
    title: "لماذا تختار ",
    titleHighlight: "XPlay",
    subtitle: "نظام بيئي شفاف للربح المزدوج يجمع بوتات الذكاء الاصطناعي وعملة XUSD المستقرة وتعدين رموز XP.",
    items: [
      { title: "50% XUSD إضافة تلقائية", description: "نصف أرباح البوت اليومية تُضاف تلقائياً كـ XUSD — لا حاجة لطلب يدوي." },
      { title: "50% سحب USDT", description: "النصف المتبقي يتراكم كـ USDT ويمكن سحبه في أي وقت." },
      { title: "تعدين رموز XP", description: "XP هي عملة المنصة بإجمالي إمداد 21 مليون — تُعدَّن بالكامل من قبل المستخدمين. سعر الإطلاق: 1 USDT/XP." },
      { title: "تخزين XUSD", description: "اشترِ Solo Miner بـ XUSD لكسب 0.5%/يوم من XP. اشترِ Combo Miner بـ XUSD+USDT لكسب 1%/يوم." },
      { title: "تداول OTC", description: "شراء XP: رسوم 1.5%. بيع XP: رسوم 30%. الرسوم المرتفعة للبيع تشجع على الاحتفاظ طويل الأمد." },
      { title: "غير احتجازي", description: "أموالك تبقى في محفظتك دائماً. مبادئ DeFi الحقيقية — لا نحتجز أصولك أبداً." },
    ],
  },
  live: {
    title: "المعاملات ",
    titleHighlight: "المباشرة",
    subtitle: "نشاط التداول العالمي في الوقت الفعلي",
    liveLabel: "مباشر",
    justNow: "الآن",
  },
  faq: {
    title: "الأسئلة ",
    titleHighlight: "الشائعة",
    subtitle: "كل ما تحتاج معرفته عن XPlay.",
    items: [
      { q: "ما هو XPlay؟", a: "XPlay منصة بوتات تداول بالذكاء الاصطناعي تولد أرباحاً يومية. 50% تُضاف تلقائياً كـ XUSD، والـ 50% المتبقية تُودَع تلقائياً في المحفظة الشخصية كـ USDT." },
      { q: "ما هو XUSD؟", a: "XUSD هي العملة المستقرة لمنصة XPlay. تُضاف تلقائياً يومياً كـ 50% من أرباح البوت. خزِّن XUSD لتعدين رموز XP إضافية." },
      { q: "ما هو رمز XP؟", a: "XP هي عملة منصة XPlay بإجمالي إمداد 21 مليون — تُعدَّن بالكامل من قبل المستخدمين. سعر الإطلاق 1 USDT، يُتداول في OTC الداخلي." },
      { q: "كيف توزَّع الأرباح؟", a: "كل يوم 50% من أرباح البوت تُضاف تلقائياً كـ XUSD. الـ 50% الأخرى تُودَع تلقائياً في المحفظة الشخصية كـ USDT." },
      { q: "كيف يعمل تخزين XUSD؟", a: "اشترِ Solo Miner (XUSD فقط) لتعدين 0.5%/يوم XP. اشترِ Combo Miner (XUSD+USDT) لتعدين 1%/يوم XP." },
      { q: "ما هي رسوم تداول OTC؟", a: "شراء XP 1.5%، بيع XP 30%. الرسوم المرتفعة للبيع تمنع الإغراق وتدعم استقرار سعر XP." },
      { q: "ما هو الحد الأدنى للاستثمار؟", a: "Sprint Bot الحد الأدنى $100 USDT. Velocity Bot الحد الأدنى $1,000 USDT. Turbo Bot الحد الأدنى $5,000 USDT." },
      { q: "كيف أربط محفظتي؟", a: "انقر على زر 'ربط المحفظة' في شريط التنقل. ندعم MetaMask وTokenPocket وWalletConnect ومحافظ Web3 الأخرى." },
      { q: "كيف يُحدَّد عنوان الإيداع التلقائي لـ USDT؟", a: "لا يلزم أي إعداد يدوي. عنوان محفظة الاستثمار للحساب المسجَّل الدخول يُسجَّل تلقائياً كعنوان إيداع USDT. يتم الإيداع يومياً في UTC 00:00." },
      { q: "كيف أشتري XP في OTC؟", a: "اذهب إلى تبويب OTC، ضع أمر شراء بالسعر المطلوب. رسوم معاملة 1.5%. XP مدرج بسعر إطلاق 1 USDT." },
      { q: "كيف أتواصل مع الدعم؟", a: "يمكنك التواصل مع فريق الدعم عبر قناة Telegram الرسمية أو بوابة خدمة العملاء على منصتنا." },
    ],
  },
  guide: {
    title: "كيف ",
    titleHighlight: "تبدأ",
    subtitle: "ابدأ الكسب في 4 خطوات بسيطة. لا تحتاج معرفة تقنية.",
    steps: [
      { title: "ربط المحفظة", desc: "اربط محفظة Web3 (MetaMask أو WalletConnect) للبدء." },
      { title: "اختر البوت وأودع", desc: "اختر Sprint أو Velocity أو Turbo Bot حسب مبلغ استثمارك. الحد الأدنى $100 USDT." },
      { title: "استلم الأرباح اليومية", desc: "50% تُضاف تلقائياً كـ XUSD. 50% USDT إيداع تلقائي في المحفظة الشخصية يومياً في UTC 00:00. عنوان الإيداع مسجَّل تلقائياً كعنوان محفظة الاستثمار للحساب المسجَّل الدخول." },
      { title: "اشترِ XP Miner → عدِّن يومياً", desc: "اشترِ Solo Miner (0.5%/يوم) أو Combo Miner (1%/يوم) بـ XUSD. ارتفاع سعر XP يخلق عوائد مركبة." },
    ],
  },
  footer: {
    desc: "منصة بوتات تداول بالذكاء الاصطناعي بهيكل ربح مزدوج شفاف. 50% XUSD تلقائي + 50% سحب USDT. رمز XP: إمداد 21 مليون، تُعدَّن بالكامل.",
    platform: "المنصة",
    community: "المجتمع",
    copyright: "© 2026 XPlay. جميع الحقوق محفوظة.",
    disclaimer: "التداول ينطوي على مخاطر. الأداء السابق لا يضمن النتائج المستقبلية.",
  },
};

// Spanish
const es: HomeTranslation = {
  nav: {
    products: "Productos",
    features: "Características",
    faq: "FAQ",
    guide: "Guía",
    admin: "Admin",
    adminLogin: "Inicio de sesión admin",
    connectWallet: "Conectar billetera",
  },
  hero: {
    badge: "🤖 Bot IA × Maximización de ganancias",
    title1: "El bot IA gana,",
    title2: "Los juegos XPlay",
    title3: "Lo multiplican",
    desc: "El 50% de las ganancias diarias se acredita automáticamente como XUSD. El 50% restante se puede retirar como USDT. Compra XP Miners con XUSD para minar tokens XP diariamente — moneda de plataforma con suministro total de 21M.",
    startTrading: "Iniciar bot IA",
    viewDocs: "Explorar juegos",
    stats: {
      totalUsers: "Total usuarios",
      totalVolume: "Volumen total",
      dailyRoi: "ROI diario",
      countries: "Países",
    },
  },
  products: {
    badge: "Bot de trading IA",
    title: "Elige tu ",
    titleHighlight: "bot de trading",
    subtitle: "Selecciona el bot que coincida con tu estrategia de inversión. 50% de ganancias diarias acreditadas como XUSD, 50% retirables como USDT.",
    popular: "Popular",
    premium: "Premium",
    dailyRoi: "ROI diario",
    cycle: "Ciclo",
    totalRoi: "ROI total",
    investmentRange: "Rango de inversión",
    getStarted: "Comenzar",
    sprintFeatures: ["Arbitraje automatizado 24/7", "50% XUSD crédito automático diario", "50% USDT depósito automático en billetera personal", "Barrera de entrada baja $100"],
    velocityFeatures: ["Algoritmo IA avanzado", "50% XUSD crédito automático diario", "50% USDT depósito automático en billetera personal", "Ejecución prioritaria y soporte"],
  },
  features: {
    title: "¿Por qué elegir ",
    titleHighlight: "XPlay",
    subtitle: "Un ecosistema de doble ganancia transparente que combina bots IA, stablecoin XUSD y minería de tokens XP.",
    items: [
      { title: "50% XUSD crédito automático", description: "La mitad de las ganancias diarias del bot se acredita automáticamente como XUSD — sin reclamación manual." },
      { title: "50% retiro USDT", description: "La otra mitad se acumula como USDT y puede retirarse en cualquier momento." },
      { title: "Minería de tokens XP", description: "XP es la moneda de plataforma con suministro total de 21 millones — minada completamente por usuarios. Precio de lanzamiento: 1 USDT/XP." },
      { title: "Staking XUSD", description: "Compra un Solo Miner con XUSD para ganar 0.5%/día en XP. Compra un Combo Miner con XUSD+USDT para 1%/día." },
      { title: "Trading OTC", description: "Comprar XP: comisión 1.5%. Vender XP: comisión 30%. La alta comisión de venta fomenta la tenencia a largo plazo." },
      { title: "No custodial", description: "Tus fondos permanecen en tu billetera en todo momento. Principios DeFi reales — nunca retenemos tus activos." },
    ],
  },
  live: {
    title: "Transacciones ",
    titleHighlight: "en vivo",
    subtitle: "Actividad de trading global en tiempo real",
    liveLabel: "EN VIVO",
    justNow: "ahora mismo",
  },
  faq: {
    title: "Preguntas ",
    titleHighlight: "frecuentes",
    subtitle: "Todo lo que necesitas saber sobre XPlay.",
    items: [
      { q: "¿Qué es XPlay?", a: "XPlay es una plataforma de bots de trading IA que genera ganancias diarias. El 50% se acredita automáticamente como XUSD, el 50% restante se deposita automáticamente en la billetera personal como USDT." },
      { q: "¿Qué es XUSD?", a: "XUSD es el stablecoin de la plataforma XPlay. Se acredita automáticamente como el 50% de las ganancias del bot. Haz staking de XUSD para minar tokens XP adicionales." },
      { q: "¿Qué es el token XP?", a: "XP es la moneda de plataforma XPlay con suministro total de 21 millones — minada completamente por usuarios. Precio de lanzamiento 1 USDT, negociada en OTC interno." },
      { q: "¿Cómo se distribuyen las ganancias?", a: "Cada día el 50% de las ganancias del bot se acredita automáticamente como XUSD. El otro 50% se deposita automáticamente en la billetera personal como USDT." },
      { q: "¿Cómo funciona el staking de XUSD?", a: "Compra un Solo Miner (solo XUSD) para minar 0.5%/día XP. Compra un Combo Miner (XUSD+USDT) para 1%/día XP." },
      { q: "¿Cuáles son las comisiones OTC?", a: "Comprar XP 1.5%, vender XP 30%. La alta comisión de venta desalienta el dumping y apoya la estabilidad del precio XP." },
      { q: "¿Cuál es la inversión mínima?", a: "Sprint Bot mínimo $100 USDT. Velocity Bot mínimo $1,000 USDT. Turbo Bot mínimo $5,000 USDT." },
      { q: "¿Cómo conecto mi billetera?", a: "Haz clic en el botón 'Conectar billetera' en la barra de navegación. Soportamos MetaMask, TokenPocket, WalletConnect y otras billeteras Web3." },
      { q: "¿Cómo se establece la dirección de depósito automático de USDT?", a: "No se requiere configuración manual. La dirección de la billetera de inversión de tu cuenta se registra automáticamente como dirección de depósito USDT. Los depósitos se procesan diariamente a UTC 00:00." },
      { q: "¿Cómo compro XP en OTC?", a: "Ve a la pestaña OTC, coloca una orden de compra al precio deseado. Se aplica una comisión del 1.5%. XP está listado a precio de lanzamiento de 1 USDT." },
      { q: "¿Cómo contacto al soporte?", a: "Puedes contactar a nuestro equipo de soporte a través del canal oficial de Telegram o el portal de servicio al cliente en nuestra plataforma." },
    ],
  },
  guide: {
    title: "Cómo ",
    titleHighlight: "empezar",
    subtitle: "Empieza a ganar en 4 pasos simples. No se requiere conocimiento técnico.",
    steps: [
      { title: "Conectar billetera", desc: "Conecta tu billetera Web3 (MetaMask o WalletConnect) para comenzar." },
      { title: "Elegir bot & depositar", desc: "Selecciona Sprint, Velocity o Turbo Bot según tu monto de inversión. Mínimo $100 USDT." },
      { title: "Recibir ganancias diarias", desc: "50% acreditado automáticamente como XUSD. 50% USDT depositado automáticamente en la billetera personal cada día a UTC 00:00. La dirección de depósito se registra automáticamente como la dirección de la billetera de inversión de la cuenta con sesión iniciada." },
      { title: "Comprar XP Miner → Minar diariamente", desc: "Compra Solo Miner (0.5%/día) o Combo Miner (1%/día) con XUSD. El aumento del precio XP crea rendimientos compuestos." },
    ],
  },
  footer: {
    desc: "Plataforma de bots de trading IA con estructura de doble ganancia transparente. 50% XUSD automático + 50% retiro USDT. Token XP: suministro 21M, completamente minado.",
    platform: "Plataforma",
    community: "Comunidad",
    copyright: "© 2026 XPlay. Todos los derechos reservados.",
    disclaimer: "El trading implica riesgos. El rendimiento pasado no garantiza resultados futuros.",
  },
};

// Portuguese
const pt: HomeTranslation = {
  nav: {
    products: "Produtos",
    features: "Recursos",
    faq: "FAQ",
    guide: "Guia",
    admin: "Admin",
    adminLogin: "Login do admin",
    connectWallet: "Conectar carteira",
  },
  hero: {
    badge: "🤖 Bot IA × Maximização de lucros",
    title1: "O bot IA ganha,",
    title2: "Os jogos XPlay",
    title3: "Multiplicam",
    desc: "50% dos lucros diários são creditados automaticamente como XUSD. Os 50% restantes podem ser sacados como USDT. Compre XP Miners com XUSD para minerar tokens XP diariamente — moeda da plataforma com fornecimento total de 21M.",
    startTrading: "Iniciar bot IA",
    viewDocs: "Explorar jogos",
    stats: {
      totalUsers: "Total de usuários",
      totalVolume: "Volume total",
      dailyRoi: "ROI diário",
      countries: "Países",
    },
  },
  products: {
    badge: "Bot de trading IA",
    title: "Escolha seu ",
    titleHighlight: "bot de trading",
    subtitle: "Selecione o bot que corresponde à sua estratégia de investimento. 50% dos lucros diários creditados como XUSD, 50% sacáveis como USDT.",
    popular: "Popular",
    premium: "Premium",
    dailyRoi: "ROI diário",
    cycle: "Ciclo",
    totalRoi: "ROI total",
    investmentRange: "Faixa de investimento",
    getStarted: "Começar",
    sprintFeatures: ["Arbitragem automatizada 24/7", "50% XUSD crédito automático diário", "50% USDT depósito automático na carteira pessoal", "Barreira de entrada baixa $100"],
    velocityFeatures: ["Algoritmo IA avançado", "50% XUSD crédito automático diário", "50% USDT depósito automático na carteira pessoal", "Execução prioritária e suporte"],
  },
  features: {
    title: "Por que escolher ",
    titleHighlight: "XPlay",
    subtitle: "Um ecossistema de lucro duplo transparente combinando bots IA, stablecoin XUSD e mineração de tokens XP.",
    items: [
      { title: "50% XUSD crédito automático", description: "Metade dos lucros diários do bot é creditada automaticamente como XUSD — sem necessidade de reivindicação manual." },
      { title: "50% saque USDT", description: "A outra metade acumula como USDT e pode ser sacada a qualquer momento." },
      { title: "Mineração de tokens XP", description: "XP é a moeda da plataforma com fornecimento total de 21 milhões — totalmente minerada por usuários. Preço de lançamento: 1 USDT/XP." },
      { title: "Staking XUSD", description: "Compre um Solo Miner com XUSD para ganhar 0.5%/dia em XP. Compre um Combo Miner com XUSD+USDT para 1%/dia." },
      { title: "Trading OTC", description: "Comprar XP: taxa 1.5%. Vender XP: taxa 30%. A alta taxa de venda incentiva a retenção de longo prazo." },
      { title: "Não custodial", description: "Seus fundos permanecem em sua carteira o tempo todo. Princípios DeFi reais — nunca retemos seus ativos." },
    ],
  },
  live: {
    title: "Transações ",
    titleHighlight: "ao vivo",
    subtitle: "Atividade de trading global em tempo real",
    liveLabel: "AO VIVO",
    justNow: "agora mesmo",
  },
  faq: {
    title: "Perguntas ",
    titleHighlight: "frequentes",
    subtitle: "Tudo o que você precisa saber sobre XPlay.",
    items: [
      { q: "O que é XPlay?", a: "XPlay é uma plataforma de bots de trading IA que gera lucros diários. 50% é creditado automaticamente como XUSD, os 50% restantes são depositados automaticamente na carteira pessoal como USDT." },
      { q: "O que é XUSD?", a: "XUSD é o stablecoin da plataforma XPlay. É creditado automaticamente como 50% dos lucros do bot. Faça staking de XUSD para minerar tokens XP adicionais." },
      { q: "O que é o token XP?", a: "XP é a moeda da plataforma XPlay com fornecimento total de 21 milhões — totalmente minerada por usuários. Preço de lançamento 1 USDT, negociada no OTC interno." },
      { q: "Como os lucros são distribuídos?", a: "Todos os dias 50% dos lucros do bot são creditados automaticamente como XUSD. Os outros 50% são depositados automaticamente na carteira pessoal como USDT." },
      { q: "Como funciona o staking de XUSD?", a: "Compre um Solo Miner (apenas XUSD) para minerar 0.5%/dia XP. Compre um Combo Miner (XUSD+USDT) para 1%/dia XP." },
      { q: "Quais são as taxas OTC?", a: "Comprar XP 1.5%, vender XP 30%. A alta taxa de venda desencoraja o dumping e apoia a estabilidade do preço XP." },
      { q: "Qual é o investimento mínimo?", a: "Sprint Bot mínimo $100 USDT. Velocity Bot mínimo $1,000 USDT. Turbo Bot mínimo $5,000 USDT." },
      { q: "Como conecto minha carteira?", a: "Clique no botão 'Conectar carteira' na barra de navegação. Suportamos MetaMask, TokenPocket, WalletConnect e outras carteiras Web3." },
      { q: "Como o endereço de depósito automático USDT é definido?", a: "Nenhuma configuração manual necessária. O endereço da carteira de investimento da sua conta é registrado automaticamente como endereço de depósito USDT. Os depósitos são processados diariamente às UTC 00:00." },
      { q: "Como compro XP no OTC?", a: "Vá para a aba OTC, coloque uma ordem de compra no preço desejado. Taxa de transação de 1.5%. XP está listado ao preço de lançamento de 1 USDT." },
      { q: "Como entro em contato com o suporte?", a: "Você pode entrar em contato com nossa equipe de suporte pelo canal oficial do Telegram ou pelo portal de atendimento ao cliente em nossa plataforma." },
    ],
  },
  guide: {
    title: "Como ",
    titleHighlight: "começar",
    subtitle: "Comece a ganhar em 4 passos simples. Nenhum conhecimento técnico necessário.",
    steps: [
      { title: "Conectar carteira", desc: "Conecte sua carteira Web3 (MetaMask ou WalletConnect) para começar." },
      { title: "Escolher bot & depositar", desc: "Selecione Sprint, Velocity ou Turbo Bot com base no valor do investimento. Mínimo $100 USDT." },
      { title: "Receber lucros diários", desc: "50% creditado automaticamente como XUSD. 50% USDT depositado automaticamente na carteira pessoal todos os dias às UTC 00:00. O endereço de depósito é registrado automaticamente como o endereço da carteira de investimento da conta logada." },
      { title: "Comprar XP Miner → Minerar diariamente", desc: "Compre Solo Miner (0.5%/dia) ou Combo Miner (1%/dia) com XUSD. A valorização do XP cria retornos compostos." },
    ],
  },
  footer: {
    desc: "Plataforma de bots de trading IA com estrutura de lucro duplo transparente. 50% XUSD automático + 50% saque USDT. Token XP: fornecimento 21M, totalmente minerado.",
    platform: "Plataforma",
    community: "Comunidade",
    copyright: "© 2026 XPlay. Todos os direitos reservados.",
    disclaimer: "O trading envolve riscos. O desempenho passado não garante resultados futuros.",
  },
};

// German
const de: HomeTranslation = {
  nav: {
    products: "Produkte",
    features: "Funktionen",
    faq: "FAQ",
    guide: "Anleitung",
    admin: "Admin",
    adminLogin: "Admin-Anmeldung",
    connectWallet: "Wallet verbinden",
  },
  hero: {
    badge: "🤖 KI-Bot × Gewinnmaximierung",
    title1: "KI-Bot verdient,",
    title2: "XPlay-Spiele",
    title3: "Multiplizieren es",
    desc: "50% der täglichen Gewinne werden automatisch als XUSD gutgeschrieben. Die restlichen 50% können als USDT abgehoben werden. Kaufe XP Miner mit XUSD, um täglich XP-Token zu minen — Plattformwährung mit 21M Gesamtangebot.",
    startTrading: "KI-Bot starten",
    viewDocs: "Spiele erkunden",
    stats: {
      totalUsers: "Gesamtnutzer",
      totalVolume: "Gesamtvolumen",
      dailyRoi: "Täglicher ROI",
      countries: "Länder",
    },
  },
  products: {
    badge: "KI-Trading-Bot",
    title: "Wähle deinen ",
    titleHighlight: "Trading-Bot",
    subtitle: "Wähle den Bot, der zu deiner Anlagestrategie passt. 50% der täglichen Gewinne automatisch als XUSD gutgeschrieben, 50% als USDT abhebbar.",
    popular: "Beliebt",
    premium: "Premium",
    dailyRoi: "Täglicher ROI",
    cycle: "Zyklus",
    totalRoi: "Gesamt-ROI",
    investmentRange: "Investitionsbereich",
    getStarted: "Loslegen",
    sprintFeatures: ["Automatisierte Arbitrage 24/7", "50% XUSD tägliche Auto-Gutschrift", "50% USDT automatische Einzahlung ins persönliche Wallet", "Niedrige Einstiegshürde $100"],
    velocityFeatures: ["Fortgeschrittener KI-Algorithmus", "50% XUSD tägliche Auto-Gutschrift", "50% USDT automatische Einzahlung ins persönliche Wallet", "Prioritätsausführung & Support"],
  },
  features: {
    title: "Warum ",
    titleHighlight: "XPlay",
    subtitle: "Ein transparentes Doppelgewinn-Ökosystem, das KI-Bots, Plattform-Stablecoin XUSD und XP-Token-Mining kombiniert.",
    items: [
      { title: "50% XUSD Auto-Gutschrift", description: "Die Hälfte der täglichen Bot-Gewinne wird automatisch als XUSD gutgeschrieben — kein manueller Anspruch erforderlich." },
      { title: "50% USDT-Abhebung", description: "Die andere Hälfte sammelt sich als USDT an und kann jederzeit abgehoben werden." },
      { title: "XP-Token-Mining", description: "XP ist die Plattformwährung mit 21 Millionen Gesamtangebot — vollständig von Nutzern gemint. Startpreis: 1 USDT/XP." },
      { title: "XUSD-Staking", description: "Kaufe einen Solo Miner mit XUSD für 0.5%/Tag XP. Kaufe einen Combo Miner mit XUSD+USDT für 1%/Tag." },
      { title: "OTC-Handel", description: "XP kaufen: 1.5% Gebühr. XP verkaufen: 30% Gebühr. Hohe Verkaufsgebühr fördert langfristiges Halten." },
      { title: "Nicht-Custodial", description: "Deine Gelder bleiben jederzeit in deiner Wallet. Echte DeFi-Prinzipien — wir halten niemals deine Vermögenswerte." },
    ],
  },
  live: {
    title: "Live-",
    titleHighlight: "Transaktionen",
    subtitle: "Globale Handelsaktivität in Echtzeit",
    liveLabel: "LIVE",
    justNow: "gerade eben",
  },
  faq: {
    title: "Häufig gestellte ",
    titleHighlight: "Fragen",
    subtitle: "Alles, was du über XPlay wissen musst.",
    items: [
      { q: "Was ist XPlay?", a: "XPlay ist eine KI-Trading-Bot-Plattform, die täglich Gewinne generiert. 50% werden automatisch als XUSD gutgeschrieben, die restlichen 50% werden automatisch als USDT ins persönliche Wallet eingezahlt." },
      { q: "Was ist XUSD?", a: "XUSD ist der Plattform-Stablecoin von XPlay. Er wird täglich automatisch als 50% der Bot-Gewinne gutgeschrieben. Stake XUSD, um zusätzliche XP-Token zu minen." },
      { q: "Was ist der XP-Token?", a: "XP ist die XPlay-Plattformwährung mit 21 Millionen Gesamtangebot — vollständig von Nutzern durch Staking gemint. Startpreis 1 USDT, gehandelt auf dem internen OTC-Markt." },
      { q: "Wie werden Gewinne verteilt?", a: "Jeden Tag werden 50% der Bot-Gewinne automatisch als XUSD gutgeschrieben. Die anderen 50% werden automatisch als USDT ins persönliche Wallet eingezahlt." },
      { q: "Wie funktioniert XUSD-Staking?", a: "Kaufe einen Solo Miner (nur XUSD), um 0.5%/Tag XP zu minen. Kaufe einen Combo Miner (XUSD+USDT) für 1%/Tag XP." },
      { q: "Wie hoch sind die OTC-Handelsgebühren?", a: "XP kaufen 1.5%, XP verkaufen 30%. Die hohe Verkaufsgebühr verhindert Dumping und unterstützt die Preisstabilität von XP." },
      { q: "Was ist die Mindestinvestition?", a: "Sprint Bot mindestens $100 USDT. Velocity Bot mindestens $1.000 USDT. Turbo Bot mindestens $5.000 USDT." },
      { q: "Wie verbinde ich meine Wallet?", a: "Klicke auf den Button 'Wallet verbinden' in der Navigationsleiste. Wir unterstützen MetaMask, TokenPocket, WalletConnect und andere Web3-Wallets." },
      { q: "Wie wird die USDT-Einzahlungsadresse festgelegt?", a: "Keine manuelle Einrichtung erforderlich. Die Wallet-Adresse deines Investitionskontos wird automatisch als USDT-Einzahlungsadresse registriert. Einzahlungen erfolgen täglich um UTC 00:00." },
      { q: "Wie kaufe ich XP auf OTC?", a: "Gehe zum OTC-Tab, platziere eine Kauforder zum gewünschten Preis. Es fällt eine Transaktionsgebühr von 1.5% an. XP ist zum Startpreis von 1 USDT gelistet." },
      { q: "Wie kontaktiere ich den Support?", a: "Du kannst unser Support-Team über den offiziellen Telegram-Kanal oder das Kundenservice-Portal auf unserer Plattform erreichen." },
    ],
  },
  guide: {
    title: "Wie man ",
    titleHighlight: "anfängt",
    subtitle: "Beginne in 4 einfachen Schritten zu verdienen. Kein technisches Wissen erforderlich.",
    steps: [
      { title: "Wallet verbinden", desc: "Verbinde deine Web3-Wallet (MetaMask oder WalletConnect) zum Starten." },
      { title: "Bot wählen & einzahlen", desc: "Wähle Sprint, Velocity oder Turbo Bot basierend auf deinem Investitionsbetrag. Mindestens $100 USDT." },
      { title: "Tägliche Gewinne erhalten", desc: "50% automatisch als XUSD gutgeschrieben. 50% USDT täglich um UTC 00:00 automatisch ins persönliche Wallet eingezahlt. Die Einzahlungsadresse wird automatisch als die Wallet-Adresse des angemeldeten Investitionskontos registriert." },
      { title: "XP Miner kaufen → Täglich minen", desc: "Kaufe Solo Miner (0.5%/Tag) oder Combo Miner (1%/Tag) mit XUSD. XP-Preissteigerung schafft Zinseszinsrenditen." },
    ],
  },
  footer: {
    desc: "KI-Trading-Bot-Plattform mit transparenter Doppelgewinn-Struktur. 50% XUSD automatisch + 50% USDT-Abhebung. XP-Token: 21M Angebot, vollständig gemint.",
    platform: "Plattform",
    community: "Community",
    copyright: "© 2026 XPlay. Alle Rechte vorbehalten.",
    disclaimer: "Handel birgt Risiken. Vergangene Leistungen garantieren keine zukünftigen Ergebnisse.",
  },
};

// French
const fr: HomeTranslation = {
  nav: { products: "Produits", features: "Fonctionnalités", faq: "FAQ", guide: "Guide", admin: "Admin", adminLogin: "Connexion admin", connectWallet: "Connecter le portefeuille" },
  hero: { badge: "🤖 Bot IA × Maximisation des profits", title1: "Le bot IA gagne,", title2: "Les jeux XPlay", title3: "Multiplient", desc: "50% des profits quotidiens crédités automatiquement en XUSD. Les 50% restants retirables en USDT. Achetez des XP Miners avec XUSD pour miner des tokens XP quotidiennement.", startTrading: "Démarrer le bot IA", viewDocs: "Explorer les jeux", stats: { totalUsers: "Total utilisateurs", totalVolume: "Volume total", dailyRoi: "ROI quotidien", countries: "Pays" } },
  products: { badge: "Bot de trading IA", title: "Choisissez votre ", titleHighlight: "bot de trading", subtitle: "Sélectionnez le bot correspondant à votre stratégie. 50% des profits crédités en XUSD, 50% retirables en USDT.", popular: "Populaire", premium: "Premium", dailyRoi: "ROI quotidien", cycle: "Cycle", totalRoi: "ROI total", investmentRange: "Plage d'investissement", getStarted: "Commencer", sprintFeatures: ["Arbitrage automatisé 24/7", "50% XUSD crédit automatique quotidien", "50% USDT dépôt automatique dans le portefeuille personnel", "Barrière d'entrée faible $100"], velocityFeatures: ["Algorithme IA avancé", "50% XUSD crédit automatique quotidien", "50% USDT dépôt automatique dans le portefeuille personnel", "Exécution prioritaire & support"] },
  features: { title: "Pourquoi choisir ", titleHighlight: "XPlay", subtitle: "Un écosystème de double profit transparent combinant des bots IA, le stablecoin XUSD et le minage de tokens XP.", items: [ { title: "50% XUSD crédit automatique", description: "La moitié des profits quotidiens du bot est automatiquement créditée en XUSD." }, { title: "50% retrait USDT", description: "L'autre moitié s'accumule en USDT et peut être retirée à tout moment." }, { title: "Minage de tokens XP", description: "XP est la monnaie de plateforme avec une offre totale de 21 millions. Prix de lancement : 1 USDT/XP." }, { title: "Staking XUSD", description: "Achetez un Solo Miner avec XUSD pour gagner 0.5%/jour en XP. Combo Miner pour 1%/jour." }, { title: "Trading OTC", description: "Acheter XP : frais 1.5%. Vendre XP : frais 30%." }, { title: "Non-custodial", description: "Vos fonds restent dans votre portefeuille. Vrais principes DeFi." } ] },
  live: { title: "Transactions ", titleHighlight: "en direct", subtitle: "Activité de trading mondiale en temps réel", liveLabel: "EN DIRECT", justNow: "à l'instant" },
  faq: { title: "Questions ", titleHighlight: "fréquentes", subtitle: "Tout ce que vous devez savoir sur XPlay.", items: [ { q: "Qu'est-ce que XPlay ?", a: "XPlay est une plateforme de bots de trading IA. 50% des profits sont crédités en XUSD, 50% USDT dépôt automatique dans le portefeuille personnel." }, { q: "Qu'est-ce que XUSD ?", a: "XUSD est le stablecoin de la plateforme XPlay, crédité automatiquement à 50% des profits du bot." }, { q: "Qu'est-ce que le token XP ?", a: "XP est la monnaie de plateforme avec 21 millions d'offre totale, entièrement minée par les utilisateurs." }, { q: "Comment les profits sont-ils distribués ?", a: "50% des profits sont crédités en XUSD automatiquement, 50% USDT dépôt automatique dans le portefeuille personnel." }, { q: "Comment fonctionne le staking XUSD ?", a: "Solo Miner (XUSD) : 0.5%/jour XP. Combo Miner (XUSD+USDT) : 1%/jour XP." }, { q: "Quels sont les frais OTC ?", a: "Acheter XP : 1.5%. Vendre XP : 30%." }, { q: "Quel est l'investissement minimum ?", a: "Sprint : 100 USDT. Velocity : 1 000 USDT. Turbo : 5 000 USDT." }, { q: "Comment connecter mon portefeuille ?", a: "Cliquez sur Connecter le portefeuille. MetaMask, TokenPocket, WalletConnect supportés." }, { q: "Comment acheter XP sur OTC ?", a: "Allez dans l'onglet OTC, placez un ordre d'achat. Frais 1.5%." }, { q: "Comment contacter le support ?", a: "Via le canal Telegram officiel ou le portail de service client." }, { q: "Comment l'adresse de dépôt automatique USDT est-elle définie ?", a: "Aucune configuration manuelle requise. L'adresse du portefeuille d'investissement de votre compte est automatiquement enregistrée comme adresse de dépôt USDT. Les dépôts sont traités quotidiennement à UTC 00:00." } ] },
  guide: { title: "Comment ", titleHighlight: "commencer", subtitle: "Commencez à gagner en 4 étapes simples.", steps: [ { title: "Connecter le portefeuille", desc: "Connectez votre portefeuille Web3 pour commencer." }, { title: "Choisir un bot et déposer", desc: "Sélectionnez Sprint, Velocity ou Turbo Bot. Minimum 100 USDT." }, { title: "Recevoir les profits quotidiens", desc: "50% XUSD automatique, 50% USDT dépôt automatique dans le portefeuille personnel chaque jour à UTC 00:00. L'adresse de dépôt est automatiquement enregistrée comme l'adresse du portefeuille d'investissement du compte connecté." }, { title: "Acheter XP Miner et miner", desc: "Solo Miner (0.5%/jour) ou Combo Miner (1%/jour) avec XUSD." } ] },
  footer: { desc: "Plateforme de bots de trading IA. 50% XUSD crédit automatique + 50% retrait USDT. Token XP : offre 21M.", platform: "Plateforme", community: "Communauté", copyright: "© 2026 XPlay. Tous droits réservés.", disclaimer: "Le trading comporte des risques. Les performances passées ne garantissent pas les résultats futurs." },
};

const tr: HomeTranslation = {
  nav: { products: "Ürünler", features: "Özellikler", faq: "SSS", guide: "Rehber", admin: "Yönetici", adminLogin: "Yönetici Girişi", connectWallet: "Cüzdan Bağla" },
  hero: { badge: "🤖 AI Bot × Oyun Kârı Maksimizasyonu", title1: "AI Bot Kazanır,", title2: "XPlay Oyunları", title3: "Çarpar", desc: "Günlük kârların %50'si otomatik olarak XUSD olarak yatırılır. Kalan %50 USDT olarak çekilebilir. XP Miner'ları XUSD ile satın alarak günlük XP token madenciliği yapın.", startTrading: "AI Bot'u Başlat", viewDocs: "Oyunları Keşfet", stats: { totalUsers: "Toplam Kullanıcı", totalVolume: "Toplam Hacim", dailyRoi: "Günlük ROI", countries: "Ülke" } },
  products: { badge: "AI Ticaret Botu", title: "Ticaret botunuzu ", titleHighlight: "seçin", subtitle: "Yatırım stratejinize uygun botu seçin. Günlük kârların %50'si XUSD, %50'si USDT.", popular: "Popüler", premium: "Premium", dailyRoi: "Günlük ROI", cycle: "Döngü", totalRoi: "Toplam ROI", investmentRange: "Yatırım Aralığı", getStarted: "Başla", sprintFeatures: ["7/24 otomatik arbitraj", "%50 XUSD günlük otomatik kredi", "%50 USDT kişisel cüzdana otomatik yatırım", "Düşük giriş engeli $100"], velocityFeatures: ["Gelişmiş AI ticaret algoritması", "%50 XUSD günlük otomatik kredi", "%50 USDT kişisel cüzdana otomatik yatırım", "Öncelikli yürütme ve destek"] },
  features: { title: "Neden ", titleHighlight: "XPlay", subtitle: "AI botları, XUSD ve XP token madenciliğini birleştiren şeffaf çift kâr ekosistemi.", items: [ { title: "%50 XUSD Otomatik Kredi", description: "Günlük bot kârlarınızın yarısı otomatik olarak XUSD olarak yatırılır." }, { title: "%50 USDT Çekimi", description: "Kalan yarı USDT olarak birikir ve istediğiniz zaman çekilebilir." }, { title: "XP Token Madenciliği", description: "XP, 21 milyon toplam arzlı platform para birimidir. Başlangıç fiyatı: 1 USDT/XP." }, { title: "XUSD Staking", description: "Solo Miner ile günde %0.5 XP. Combo Miner ile günde %1 XP kazanın." }, { title: "OTC Ticareti", description: "XP Satın Al: %1.5 ücret. XP Sat: %30 ücret." }, { title: "Emanetsiz", description: "Fonlarınız her zaman cüzdanınızda kalır. Gerçek DeFi ilkeleri." } ] },
  live: { title: "Canlı ", titleHighlight: "İşlemler", subtitle: "Gerçek zamanlı küresel ticaret aktivitesi", liveLabel: "CANLI", justNow: "az önce" },
  faq: { title: "Sıkça Sorulan ", titleHighlight: "Sorular", subtitle: "XPlay hakkında bilmeniz gereken her şey.", items: [ { q: "XPlay nedir?", a: "XPlay, AI destekli ticaret botu platformudur. Kârların %50'si XUSD, %50'si USDT olarak çekilebilir." }, { q: "XUSD nedir?", a: "XUSD, XPlay platform stabilcoinidir. Bot kârlarınızın %50'si günlük otomatik yatırılır." }, { q: "XP token nedir?", a: "XP, 21 milyon toplam arzlı platform para birimidir. Başlangıç fiyatı 1 USDT." }, { q: "Kârlar nasıl dağıtılır?", a: "Bot kârlarının %50'si XUSD olarak otomatik yatırılır, %50'si USDT olarak birikir." }, { q: "XUSD staking nasıl çalışır?", a: "Solo Miner: günde %0.5 XP. Combo Miner: günde %1 XP madenciliği." }, { q: "OTC ticaret ücretleri nelerdir?", a: "XP Satın Al: %1.5. XP Sat: %30." }, { q: "Minimum yatırım nedir?", a: "Sprint: 100 USDT. Velocity: 1.000 USDT. Turbo: 5.000 USDT." }, { q: "Cüzdanımı nasıl bağlarım?", a: "Cüzdan Bağla düğmesine tıklayın. MetaMask, TokenPocket, WalletConnect desteklenir." }, { q: "USDT otomatik yatırım adresi nasıl belirlenir?", a: "Manuel ayar gerekmez. Giriş yapılan hesabın yatırım cüzdanı adresi otomatik olarak USDT yatırım adresi olarak kaydedilir. Yatırımlar her gün UTC 00:00'da işlenir." }, { q: "OTC'de XP nasıl satın alırım?", a: "OTC sekmesinde alış emri verin. %1.5 işlem ücreti uygulanır." }, { q: "Destekle nasıl iletişime geçebilirim?", a: "Resmi Telegram kanalı veya müşteri hizmetleri portalı aracılığıyla." } ] },
  guide: { title: "Nasıl ", titleHighlight: "Başlanır", subtitle: "4 basit adımda kazanmaya başlayın.", steps: [ { title: "Cüzdan Bağla", desc: "Web3 cüzdanınızı bağlayın." }, { title: "Bot Seç ve Yatır", desc: "Sprint, Velocity veya Turbo Bot seçin. Minimum 100 USDT." }, { title: "Günlük Kâr Al", desc: "%50 XUSD otomatik, %50 USDT her gün UTC 00:00'da kişisel cüzdana otomatik yatırım. Yatırım adresi, giriş yapılan hesabın yatırım cüzdanı adresi olarak otomatik kaydedilir." }, { title: "XP Miner Satın Al ve Madencilik Yap", desc: "Solo Miner (günde %0.5) veya Combo Miner (günde %1) ile XUSD." } ] },
  footer: { desc: "AI destekli ticaret botu platformu. %50 XUSD otomatik + %50 USDT çekimi. XP token: 21M arz.", platform: "Platform", community: "Topluluk", copyright: "© 2026 XPlay. Tüm hakları saklıdır.", disclaimer: "Ticaret risk içerir. Geçmiş performans gelecekteki sonuçları garanti etmez." },
};

export const homeTranslations: Record<HomeLang, HomeTranslation> = { en, ko, zh, ja, vi, th, id, ru, ar, es, pt, de, fr, tr };

export const languageOptions: { value: HomeLang; label: string; flag: string }[] = [
  { value: "en", label: "English", flag: "🇺🇸" },
  { value: "ko", label: "한국어", flag: "🇰🇷" },
  { value: "zh", label: "中文", flag: "🇨🇳" },
  { value: "ja", label: "日本語", flag: "🇯🇵" },
  { value: "vi", label: "Tiếng Việt", flag: "🇻🇳" },
  { value: "th", label: "ภาษาไทย", flag: "🇹🇭" },
  { value: "id", label: "Bahasa Indonesia", flag: "🇮🇩" },
  { value: "ru", label: "Русский", flag: "🇷🇺" },
  { value: "ar", label: "العربية", flag: "🇸🇦" },
  { value: "es", label: "Español", flag: "🇪🇸" },
  { value: "pt", label: "Português", flag: "🇧🇷" },
  { value: "de", label: "Deutsch", flag: "🇩🇪" },
  { value: "fr", label: "Français", flag: "🇫🇷" },
  { value: "tr", label: "Türkçe", flag: "🇹🇷" },
];

// Alias for backward compatibility
export const homeLangOptions = languageOptions.map(o => ({ code: o.value, label: o.label, flag: o.flag }));
