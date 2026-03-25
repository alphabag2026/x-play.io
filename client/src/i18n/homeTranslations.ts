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
    badge: "⚡ Lightning Network Powered",
    title1: "Lightning Network",
    title2: "Cryptocurrency",
    title3: "Exchange",
    desc: "Advanced AI-powered trading bots with automated arbitrage strategies. Maximize your crypto returns with our Matrix Contract Bot technology.",
    startTrading: "Start Trading Now",
    viewDocs: "View Documentation",
    stats: {
      totalUsers: "Total Users",
      totalVolume: "Total Volume",
      dailyRoi: "Daily ROI",
      countries: "Countries",
    },
  },
  products: {
    badge: "Matrix Contract Bot",
    title: "Choose Your ",
    titleHighlight: "Trading Bot",
    subtitle: "Select the bot that matches your investment strategy and start earning automated returns.",
    popular: "Popular",
    premium: "Premium",
    dailyRoi: "Daily ROI",
    cycle: "Cycle",
    totalRoi: "Total ROI",
    investmentRange: "Investment Range",
    getStarted: "Get Started",
    sprintFeatures: ["Automated arbitrage", "Daily distributions", "Low entry barrier", "24/7 operation"],
    velocityFeatures: ["Advanced AI trading", "Priority execution", "Higher ROI", "Dedicated support"],
  },
  features: {
    title: "Why Choose ",
    titleHighlight: "XPlayBot",
    subtitle: "Built on cutting-edge blockchain technology with enterprise-grade security.",
    items: [
      { title: "Zero-Knowledge Proof", description: "Advanced ZKP technology ensures complete privacy and security for all transactions on the Lightning Network." },
      { title: "Lightning Fast", description: "Transactions complete in milliseconds using the Lightning Network protocol for instant settlements." },
      { title: "Automated Arbitrage", description: "AI-powered bots continuously scan markets for arbitrage opportunities to maximize your returns." },
      { title: "Referral System", description: "Earn additional rewards by referring new users to the platform with our multi-level referral program." },
      { title: "Global Access", description: "Available in 12+ countries with support for multiple cryptocurrencies and fiat currencies." },
      { title: "Non-Custodial", description: "Your funds remain in your wallet at all times. We never hold your assets — true DeFi principles." },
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
    subtitle: "Everything you need to know about XPlayBot.",
    items: [
      { q: "What is XPlayBot?", a: "XPlayBot is a Lightning Network-based cryptocurrency exchange platform that uses AI-powered trading bots (Matrix Contract Bot) to automate arbitrage strategies and generate consistent returns for users." },
      { q: "How does the Matrix Contract Bot work?", a: "The Matrix Contract Bot uses advanced algorithms to scan multiple exchanges simultaneously, identifying price discrepancies and executing arbitrage trades automatically. All transactions are secured using Zero-Knowledge Proof (ZKP) technology." },
      { q: "What is the minimum investment?", a: "The Sprint Bot requires a minimum investment of $100 USDT, while the Velocity Bot requires a minimum of $10,000 USDT. Both bots offer daily ROI distributions." },
      { q: "How are profits distributed?", a: "Profits are distributed daily to your registered receiving address. The distribution threshold is set at 5 USDT by default, and you can customize this in your account settings." },
      { q: "Is my investment safe?", a: "XPlayBot operates on a non-custodial basis — your funds remain in your wallet at all times. We use smart contracts on the Polygon network with multi-signature security for all operations." },
      { q: "How does the referral system work?", a: "You can earn additional rewards by referring new users to XPlayBot. Our multi-level referral program rewards you based on the trading volume of users you've referred, with different reward rates for each level." },
      { q: "What cryptocurrencies are supported?", a: "XPlayBot currently supports USDT (Polygon), with plans to add support for USDC, ETH, and BNB in future updates." },
      { q: "How do I connect my wallet?", a: "Click the 'Connect Wallet' button in the navigation bar. We support MetaMask, WalletConnect, and other Web3 wallets. Make sure you're connected to the Polygon network." },
      { q: "What is Zero-Knowledge Proof (ZKP)?", a: "ZKP is a cryptographic method that allows one party to prove to another that a statement is true without revealing any additional information. XPlayBot uses ZKP to ensure complete transaction privacy while maintaining verifiability." },
      { q: "How can I contact support?", a: "You can reach our support team through the official Telegram channel @xplaybot_official or through the customer service portal on our platform." },
    ],
  },
  guide: {
    title: "How to ",
    titleHighlight: "Get Started",
    subtitle: "Start earning in 4 simple steps. No technical knowledge required.",
    steps: [
      { title: "Connect Wallet", desc: "Connect your Web3 wallet (MetaMask or WalletConnect) to the Polygon network." },
      { title: "Choose a Bot", desc: "Select Sprint Bot or Velocity Bot based on your investment amount and goals." },
      { title: "Deposit USDT", desc: "Send USDT to the contract address provided. Minimum $100 for Sprint Bot." },
      { title: "Earn Daily", desc: "Your bot starts trading automatically. Profits are distributed daily to your wallet." },
    ],
  },
  footer: {
    desc: "Lightning Network-based cryptocurrency exchange platform with AI-powered automated trading bots.",
    platform: "Platform",
    community: "Community",
    copyright: "© 2026 XPlayBot. All rights reserved.",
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
    badge: "⚡ 라이트닝 네트워크 기반",
    title1: "라이트닝 네트워크",
    title2: "암호화폐",
    title3: "거래소",
    desc: "자동화된 차익거래 전략을 갖춘 AI 기반 트레이딩 봇. 매트릭스 컨트랙트 봇 기술로 암호화폐 수익을 극대화하세요.",
    startTrading: "지금 거래 시작",
    viewDocs: "문서 보기",
    stats: {
      totalUsers: "총 사용자",
      totalVolume: "총 거래량",
      dailyRoi: "일일 ROI",
      countries: "서비스 국가",
    },
  },
  products: {
    badge: "매트릭스 컨트랙트 봇",
    title: "트레이딩 봇 ",
    titleHighlight: "선택하기",
    subtitle: "투자 전략에 맞는 봇을 선택하고 자동화된 수익을 시작하세요.",
    popular: "인기",
    premium: "프리미엄",
    dailyRoi: "일일 ROI",
    cycle: "사이클",
    totalRoi: "총 ROI",
    investmentRange: "투자 범위",
    getStarted: "시작하기",
    sprintFeatures: ["자동화 차익거래", "일일 수익 분배", "낮은 진입 장벽", "24/7 운영"],
    velocityFeatures: ["고급 AI 트레이딩", "우선 실행", "높은 ROI", "전담 지원"],
  },
  features: {
    title: "왜 ",
    titleHighlight: "XPlayBot",
    subtitle: "최첨단 블록체인 기술과 엔터프라이즈급 보안으로 구축되었습니다.",
    items: [
      { title: "영지식 증명", description: "고급 ZKP 기술로 라이트닝 네트워크의 모든 거래에 완전한 프라이버시와 보안을 보장합니다." },
      { title: "초고속 처리", description: "라이트닝 네트워크 프로토콜을 사용하여 밀리초 단위로 거래가 완료됩니다." },
      { title: "자동화 차익거래", description: "AI 봇이 지속적으로 시장을 스캔하여 차익거래 기회를 찾아 수익을 극대화합니다." },
      { title: "추천 시스템", description: "다단계 추천 프로그램으로 새 사용자를 추천하여 추가 보상을 받으세요." },
      { title: "글로벌 접근", description: "12개 이상의 국가에서 다양한 암호화폐와 법정화폐를 지원합니다." },
      { title: "비수탁형", description: "자산은 항상 내 지갑에 있습니다. 진정한 DeFi 원칙을 따릅니다." },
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
    subtitle: "XPlayBot에 대해 알아야 할 모든 것.",
    items: [
      { q: "XPlayBot이란 무엇인가요?", a: "XPlayBot은 AI 기반 트레이딩 봇(매트릭스 컨트랙트 봇)을 사용하여 차익거래 전략을 자동화하고 사용자에게 일관된 수익을 제공하는 라이트닝 네트워크 기반 암호화폐 거래 플랫폼입니다." },
      { q: "매트릭스 컨트랙트 봇은 어떻게 작동하나요?", a: "매트릭스 컨트랙트 봇은 고급 알고리즘을 사용하여 여러 거래소를 동시에 스캔하고 가격 차이를 식별하여 차익거래를 자동으로 실행합니다. 모든 거래는 ZKP 기술로 보호됩니다." },
      { q: "최소 투자금은 얼마인가요?", a: "스프린트 봇은 최소 $100 USDT, 벨로시티 봇은 최소 $10,000 USDT가 필요합니다. 두 봇 모두 일일 ROI 분배를 제공합니다." },
      { q: "수익은 어떻게 분배되나요?", a: "수익은 매일 등록된 수신 주소로 분배됩니다. 기본 분배 임계값은 5 USDT이며 계정 설정에서 변경할 수 있습니다." },
      { q: "투자금은 안전한가요?", a: "XPlayBot은 비수탁형으로 운영됩니다. 자산은 항상 내 지갑에 있으며, 폴리곤 네트워크의 스마트 컨트랙트와 다중 서명 보안을 사용합니다." },
      { q: "추천 시스템은 어떻게 작동하나요?", a: "XPlayBot에 새 사용자를 추천하여 추가 보상을 받을 수 있습니다. 다단계 추천 프로그램은 추천한 사용자의 거래량에 따라 보상을 제공합니다." },
      { q: "어떤 암호화폐를 지원하나요?", a: "현재 USDT(폴리곤)를 지원하며, 향후 USDC, ETH, BNB 지원을 추가할 예정입니다." },
      { q: "지갑은 어떻게 연결하나요?", a: "네비게이션 바의 '지갑 연결' 버튼을 클릭하세요. MetaMask, WalletConnect 등 Web3 지갑을 지원합니다. 폴리곤 네트워크에 연결되어 있는지 확인하세요." },
      { q: "영지식 증명(ZKP)이란 무엇인가요?", a: "ZKP는 추가 정보를 공개하지 않고도 진술이 사실임을 증명할 수 있는 암호화 방법입니다. XPlayBot은 ZKP를 사용하여 완전한 거래 프라이버시를 보장합니다." },
      { q: "고객 지원은 어떻게 받나요?", a: "공식 텔레그램 채널 @xplaybot_official 또는 플랫폼의 고객 서비스 포털을 통해 지원팀에 연락할 수 있습니다." },
    ],
  },
  guide: {
    title: "시작하는 ",
    titleHighlight: "방법",
    subtitle: "4단계로 수익을 시작하세요. 기술 지식이 필요 없습니다.",
    steps: [
      { title: "지갑 연결", desc: "MetaMask 또는 WalletConnect를 폴리곤 네트워크에 연결하세요." },
      { title: "봇 선택", desc: "투자 금액과 목표에 맞게 스프린트 봇 또는 벨로시티 봇을 선택하세요." },
      { title: "USDT 입금", desc: "제공된 컨트랙트 주소로 USDT를 전송하세요. 스프린트 봇 최소 $100." },
      { title: "일일 수익", desc: "봇이 자동으로 거래를 시작합니다. 수익은 매일 지갑으로 분배됩니다." },
    ],
  },
  footer: {
    desc: "AI 기반 자동화 트레이딩 봇을 갖춘 라이트닝 네트워크 기반 암호화폐 거래 플랫폼.",
    platform: "플랫폼",
    community: "커뮤니티",
    copyright: "© 2026 XPlayBot. 모든 권리 보유.",
    disclaimer: "거래에는 위험이 따릅니다. 과거 실적이 미래 결과를 보장하지 않습니다.",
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
    badge: "⚡ 闪电网络驱动",
    title1: "闪电网络",
    title2: "加密货币",
    title3: "交易所",
    desc: "具有自动套利策略的AI驱动交易机器人。利用我们的矩阵合约机器人技术最大化您的加密货币收益。",
    startTrading: "立即开始交易",
    viewDocs: "查看文档",
    stats: {
      totalUsers: "总用户数",
      totalVolume: "总交易量",
      dailyRoi: "日收益率",
      countries: "服务国家",
    },
  },
  products: {
    badge: "矩阵合约机器人",
    title: "选择您的",
    titleHighlight: "交易机器人",
    subtitle: "选择符合您投资策略的机器人，开始获得自动化收益。",
    popular: "热门",
    premium: "高级",
    dailyRoi: "日收益率",
    cycle: "周期",
    totalRoi: "总收益率",
    investmentRange: "投资范围",
    getStarted: "立即开始",
    sprintFeatures: ["自动套利", "每日分配", "低门槛入场", "全天候运营"],
    velocityFeatures: ["高级AI交易", "优先执行", "更高收益", "专属支持"],
  },
  features: {
    title: "为什么选择",
    titleHighlight: "XPlayBot",
    subtitle: "基于尖端区块链技术，具备企业级安全保障。",
    items: [
      { title: "零知识证明", description: "先进的ZKP技术确保闪电网络上所有交易的完整隐私和安全。" },
      { title: "闪电速度", description: "使用闪电网络协议，交易在毫秒内完成，实现即时结算。" },
      { title: "自动套利", description: "AI机器人持续扫描市场，寻找套利机会，最大化您的收益。" },
      { title: "推荐系统", description: "通过我们的多级推荐计划推荐新用户，赚取额外奖励。" },
      { title: "全球访问", description: "在12个以上国家可用，支持多种加密货币和法定货币。" },
      { title: "非托管", description: "您的资金始终在您的钱包中。我们从不持有您的资产——真正的DeFi原则。" },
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
    subtitle: "您需要了解的关于XPlayBot的一切。",
    items: [
      { q: "什么是XPlayBot？", a: "XPlayBot是一个基于闪电网络的加密货币交易平台，使用AI驱动的交易机器人（矩阵合约机器人）自动化套利策略，为用户产生稳定收益。" },
      { q: "矩阵合约机器人如何工作？", a: "矩阵合约机器人使用先进算法同时扫描多个交易所，识别价格差异并自动执行套利交易。所有交易均使用零知识证明（ZKP）技术保护。" },
      { q: "最低投资金额是多少？", a: "Sprint Bot最低投资$100 USDT，Velocity Bot最低投资$10,000 USDT。两种机器人均提供每日ROI分配。" },
      { q: "利润如何分配？", a: "利润每天分配到您注册的接收地址。默认分配阈值为5 USDT，您可以在账户设置中自定义。" },
      { q: "我的投资安全吗？", a: "XPlayBot以非托管方式运营——您的资金始终在您的钱包中。我们在Polygon网络上使用智能合约和多重签名安全。" },
      { q: "推荐系统如何工作？", a: "您可以通过推荐新用户到XPlayBot赚取额外奖励。我们的多级推荐计划根据您推荐的用户的交易量给予奖励。" },
      { q: "支持哪些加密货币？", a: "XPlayBot目前支持USDT（Polygon），计划在未来更新中添加USDC、ETH和BNB支持。" },
      { q: "如何连接我的钱包？", a: "点击导航栏中的'连接钱包'按钮。我们支持MetaMask、WalletConnect和其他Web3钱包。确保您已连接到Polygon网络。" },
      { q: "什么是零知识证明（ZKP）？", a: "ZKP是一种密码学方法，允许一方向另一方证明陈述为真，而不透露任何额外信息。XPlayBot使用ZKP确保完整的交易隐私。" },
      { q: "如何联系支持？", a: "您可以通过官方Telegram频道@xplaybot_official或平台上的客户服务门户联系我们的支持团队。" },
    ],
  },
  guide: {
    title: "如何",
    titleHighlight: "开始",
    subtitle: "4个简单步骤开始赚取收益。无需技术知识。",
    steps: [
      { title: "连接钱包", desc: "将您的Web3钱包（MetaMask或WalletConnect）连接到Polygon网络。" },
      { title: "选择机器人", desc: "根据您的投资金额和目标选择Sprint Bot或Velocity Bot。" },
      { title: "存入USDT", desc: "将USDT发送到提供的合约地址。Sprint Bot最低$100。" },
      { title: "每日赚取", desc: "您的机器人自动开始交易。利润每天分配到您的钱包。" },
    ],
  },
  footer: {
    desc: "基于闪电网络的加密货币交易平台，配备AI驱动的自动化交易机器人。",
    platform: "平台",
    community: "社区",
    copyright: "© 2026 XPlayBot. 版权所有。",
    disclaimer: "交易存在风险。过去的表现不保证未来的结果。",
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
    badge: "⚡ ライトニングネットワーク搭載",
    title1: "ライトニングネットワーク",
    title2: "暗号通貨",
    title3: "取引所",
    desc: "自動アービトラージ戦略を備えたAI駆動のトレーディングボット。マトリックスコントラクトボット技術で暗号通貨の収益を最大化。",
    startTrading: "今すぐ取引開始",
    viewDocs: "ドキュメントを見る",
    stats: {
      totalUsers: "総ユーザー数",
      totalVolume: "総取引量",
      dailyRoi: "日次ROI",
      countries: "対応国数",
    },
  },
  products: {
    badge: "マトリックスコントラクトボット",
    title: "トレーディングボットを",
    titleHighlight: "選択する",
    subtitle: "投資戦略に合ったボットを選択し、自動化された収益を開始しましょう。",
    popular: "人気",
    premium: "プレミアム",
    dailyRoi: "日次ROI",
    cycle: "サイクル",
    totalRoi: "総ROI",
    investmentRange: "投資範囲",
    getStarted: "始める",
    sprintFeatures: ["自動アービトラージ", "日次分配", "低参入障壁", "24時間365日稼働"],
    velocityFeatures: ["高度なAI取引", "優先実行", "高いROI", "専任サポート"],
  },
  features: {
    title: "なぜ",
    titleHighlight: "XPlayBot",
    subtitle: "最先端のブロックチェーン技術とエンタープライズグレードのセキュリティで構築。",
    items: [
      { title: "ゼロ知識証明", description: "高度なZKP技術により、ライトニングネットワーク上のすべての取引で完全なプライバシーとセキュリティを確保。" },
      { title: "超高速処理", description: "ライトニングネットワークプロトコルを使用し、ミリ秒単位で取引が完了します。" },
      { title: "自動アービトラージ", description: "AIボットが継続的に市場をスキャンし、アービトラージの機会を見つけて収益を最大化。" },
      { title: "紹介システム", description: "マルチレベル紹介プログラムで新規ユーザーを紹介し、追加報酬を獲得。" },
      { title: "グローバルアクセス", description: "12カ国以上で利用可能。複数の暗号通貨と法定通貨をサポート。" },
      { title: "非カストディアル", description: "資産は常にあなたのウォレットにあります。真のDeFi原則に従います。" },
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
    subtitle: "XPlayBotについて知っておくべきすべてのこと。",
    items: [
      { q: "XPlayBotとは何ですか？", a: "XPlayBotは、AI駆動のトレーディングボット（マトリックスコントラクトボット）を使用してアービトラージ戦略を自動化し、ユーザーに安定した収益を提供するライトニングネットワークベースの暗号通貨取引プラットフォームです。" },
      { q: "マトリックスコントラクトボットはどのように機能しますか？", a: "マトリックスコントラクトボットは高度なアルゴリズムを使用して複数の取引所を同時にスキャンし、価格差を特定してアービトラージ取引を自動実行します。すべての取引はZKP技術で保護されています。" },
      { q: "最低投資額はいくらですか？", a: "Sprint Botは最低$100 USDT、Velocity Botは最低$10,000 USDTが必要です。両ボットとも日次ROI分配を提供します。" },
      { q: "利益はどのように分配されますか？", a: "利益は毎日登録された受取アドレスに分配されます。デフォルトの分配閾値は5 USDTで、アカウント設定でカスタマイズできます。" },
      { q: "投資は安全ですか？", a: "XPlayBotは非カストディアル方式で運営されています。資産は常にあなたのウォレットにあり、Polygonネットワーク上のスマートコントラクトとマルチシグセキュリティを使用しています。" },
      { q: "紹介システムはどのように機能しますか？", a: "XPlayBotに新規ユーザーを紹介することで追加報酬を獲得できます。マルチレベル紹介プログラムは紹介したユーザーの取引量に基づいて報酬を提供します。" },
      { q: "どの暗号通貨がサポートされていますか？", a: "現在USDT（Polygon）をサポートしており、将来のアップデートでUSDAC、ETH、BNBのサポートを追加予定です。" },
      { q: "ウォレットはどのように接続しますか？", a: "ナビゲーションバーの「ウォレット接続」ボタンをクリックしてください。MetaMask、WalletConnect、その他のWeb3ウォレットをサポートしています。Polygonネットワークに接続されていることを確認してください。" },
      { q: "ゼロ知識証明（ZKP）とは何ですか？", a: "ZKPは、追加情報を明かさずに声明が真実であることを証明できる暗号化方法です。XPlayBotはZKPを使用して完全な取引プライバシーを確保します。" },
      { q: "サポートに連絡するにはどうすればよいですか？", a: "公式Telegramチャンネル@xplaybot_officialまたはプラットフォームのカスタマーサービスポータルからサポートチームに連絡できます。" },
    ],
  },
  guide: {
    title: "始め方",
    titleHighlight: "",
    subtitle: "4つの簡単なステップで収益を開始。技術的な知識は不要です。",
    steps: [
      { title: "ウォレット接続", desc: "Web3ウォレット（MetaMaskまたはWalletConnect）をPolygonネットワークに接続。" },
      { title: "ボットを選択", desc: "投資金額と目標に基づいてSprint BotまたはVelocity Botを選択。" },
      { title: "USDTを入金", desc: "提供されたコントラクトアドレスにUSDTを送信。Sprint Botは最低$100。" },
      { title: "毎日稼ぐ", desc: "ボットが自動的に取引を開始。利益は毎日あなたのウォレットに分配されます。" },
    ],
  },
  footer: {
    desc: "AI駆動の自動化トレーディングボットを備えたライトニングネットワークベースの暗号通貨取引プラットフォーム。",
    platform: "プラットフォーム",
    community: "コミュニティ",
    copyright: "© 2026 XPlayBot. 全著作権所有。",
    disclaimer: "取引にはリスクが伴います。過去の実績は将来の結果を保証しません。",
  },
};

export const homeTranslations: Record<HomeLang, HomeTranslation> = { en, ko, zh, ja };

export const homeLangOptions: { code: HomeLang; flag: string; label: string }[] = [
  { code: "en", flag: "🇺🇸", label: "English" },
  { code: "ko", flag: "🇰🇷", label: "한국어" },
  { code: "zh", flag: "🇨🇳", label: "中文" },
  { code: "ja", flag: "🇯🇵", label: "日本語" },
];
