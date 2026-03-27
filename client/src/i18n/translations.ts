export type Language = "en" | "ko" | "zh" | "ja";

export interface Translations {
  // Common
  common: {
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    add: string;
    search: string;
    filter: string;
    export: string;
    refresh: string;
    confirm: string;
    close: string;
    loading: string;
    noData: string;
    actions: string;
    status: string;
    createdAt: string;
    updatedAt: string;
    total: string;
    page: string;
    of: string;
    rows: string;
    yes: string;
    no: string;
    success: string;
    error: string;
    warning: string;
    info: string;
    submit: string;
    reset: string;
    back: string;
    next: string;
    previous: string;
    all: string;
    active: string;
    inactive: string;
    enabled: string;
    disabled: string;
    pending: string;
    approved: string;
    rejected: string;
    completed: string;
    failed: string;
    username: string;
    password: string;
    email: string;
    role: string;
    amount: string;
    type: string;
    description: string;
    address: string;
    network: string;
    txHash: string;
    balance: string;
    profit: string;
    fee: string;
    rate: string;
    date: string;
    time: string;
    name: string;
    price: string;
    level: string;
    note: string;
  };

  // Navigation
  nav: {
    overview: string;
    dashboard: string;
    userManagement: string;
    userList: string;
    userTree: string;
    financial: string;
    exchangeOrders: string;
    arbitrageOrders: string;
    redemptionReview: string;
    paymentApproval: string;
    products: string;
    botProducts: string;
    reports: string;
    dailyReports: string;
    auditLogs: string;
    system: string;
    contractAddresses: string;
    arbitrageAddresses: string;
    exchangeConfig: string;
    settings: string;
    security: string;
    logout: string;
  };

  // Login
  login: {
    title: string;
    subtitle: string;
    username: string;
    password: string;
    totpCode: string;
    totpPlaceholder: string;
    loginButton: string;
    loggingIn: string;
    footer: string;
  };

  // Dashboard
  dashboard: {
    title: string;
    subtitle: string;
    totalUsers: string;
    totalOrders: string;
    activeOrders: string;
    totalVolume: string;
    distributed: string;
    pendingRedemptions: string;
    userGrowth: string;
    last7days: string;
    tradingVolume: string;
    last7daysUSDT: string;
    liveActivity: string;
    realtimeEvents: string;
    waitingForEvents: string;
    quickActions: string;
    pauseAllRewards: string;
    reviewRedemptions: string;
    addContract: string;
    systemSettings: string;
    systemOnline: string;
  };

  // Users
  users: {
    title: string;
    subtitle: string;
    totalUsers: string;
    searchPlaceholder: string;
    userId: string;
    inviteCode: string;
    referrer: string;
    walletAddress: string;
    totalInvited: string;
    registeredAt: string;
    viewDetails: string;
    viewTree: string;
    noUsers: string;
  };

  // Orders
  orders: {
    exchangeTitle: string;
    arbitrageTitle: string;
    orderId: string;
    userId: string;
    fromAmount: string;
    toAmount: string;
    fromCurrency: string;
    toCurrency: string;
    exchangeRate: string;
    orderStatus: string;
    searchPlaceholder: string;
    noOrders: string;
    profit: string;
    duration: string;
    startedAt: string;
    completedAt: string;
  };

  // Redemption
  redemption: {
    title: string;
    subtitle: string;
    reviewId: string;
    requestedAmount: string;
    approvedAmount: string;
    reviewStatus: string;
    reviewNote: string;
    reviewedAt: string;
    approve: string;
    reject: string;
    approveConfirm: string;
    rejectConfirm: string;
    noRedemptions: string;
    searchPlaceholder: string;
  };

  // Bot Products
  botProducts: {
    title: string;
    subtitle: string;
    addProduct: string;
    createProduct: string;
    editProduct: string;
    productName: string;
    koreanName: string;
    productType: string;
    dailyRoi: string;
    minAmount: string;
    maxAmount: string;
    minInvestment: string;
    maxInvestment: string;
    cycleDays: string;
    totalRoi: string;
    duration: string;
    description: string;
    isActive: string;
    noProducts: string;
    sprintBot: string;
    velocityBot: string;
    days: string;
    daily: string;
    cycle: string;
    total: string;
    activate: string;
    deactivate: string;
    deleteConfirm: string;
  };

  // Contract Addresses
  contracts: {
    title: string;
    subtitle: string;
    addContract: string;
    editContract: string;
    contractAddress: string;
    networkType: string;
    label: string;
    isActive: string;
    noContracts: string;
    deleteConfirm: string;
  };

  // Arbitrage Addresses
  arbitrage: {
    title: string;
    subtitle: string;
    addAddress: string;
    editAddress: string;
    walletAddress: string;
    networkType: string;
    label: string;
    isActive: string;
    noAddresses: string;
    deleteConfirm: string;
  };

  // Daily Reports
  reports: {
    title: string;
    subtitle: string;
    selectDate: string;
    newUsers: string;
    totalOrders: string;
    totalVolume: string;
    totalProfit: string;
    totalDistributed: string;
    noReports: string;
  };

  // Audit Logs
  auditLogs: {
    title: string;
    subtitle: string;
    adminUser: string;
    action: string;
    targetType: string;
    targetId: string;
    ipAddress: string;
    details: string;
    noLogs: string;
    searchPlaceholder: string;
  };

  // Exchange Config
  exchangeConfig: {
    title: string;
    subtitle: string;
    addConfig: string;
    editConfig: string;
    fromCurrency: string;
    toCurrency: string;
    exchangeRate: string;
    minAmount: string;
    maxAmount: string;
    feeRate: string;
    isActive: string;
    noConfigs: string;
    deleteConfirm: string;
  };

  // Settings
  settings: {
    title: string;
    subtitle: string;
    key: string;
    value: string;
    description: string;
    noSettings: string;
    saveSuccess: string;
  };

  // Security
  security: {
    title: string;
    subtitle: string;
    setupAdmin: string;
    newUsername: string;
    newPassword: string;
    confirmPassword: string;
    enable2FA: string;
    disable2FA: string;
    scanQR: string;
    enterCode: string;
    verify: string;
    twoFAEnabled: string;
    twoFADisabled: string;
    passwordMismatch: string;
    setupSuccess: string;
  };

  // User Tree
  userTree: {
    title: string;
    subtitle: string;
    searchUser: string;
    noTree: string;
    level: string;
    children: string;
    expand: string;
    collapse: string;
  };
}

const en: Translations = {
  common: {
    save: "Save", cancel: "Cancel", delete: "Delete", edit: "Edit", add: "Add",
    search: "Search", filter: "Filter", export: "Export", refresh: "Refresh",
    confirm: "Confirm", close: "Close", loading: "Loading...", noData: "No data",
    actions: "Actions", status: "Status", createdAt: "Created At", updatedAt: "Updated At",
    total: "Total", page: "Page", of: "of", rows: "rows", yes: "Yes", no: "No",
    success: "Success", error: "Error", warning: "Warning", info: "Info",
    submit: "Submit", reset: "Reset", back: "Back", next: "Next", previous: "Previous",
    all: "All", active: "Active", inactive: "Inactive", enabled: "Enabled", disabled: "Disabled",
    pending: "Pending", approved: "Approved", rejected: "Rejected", completed: "Completed", failed: "Failed",
    username: "Username", password: "Password", email: "Email", role: "Role",
    amount: "Amount", type: "Type", description: "Description", address: "Address",
    network: "Network", txHash: "TX Hash", balance: "Balance", profit: "Profit",
    fee: "Fee", rate: "Rate", date: "Date", time: "Time", name: "Name",
    price: "Price", level: "Level", note: "Note",
  },
  nav: {
    overview: "Overview", dashboard: "Dashboard", userManagement: "User Management",
    userList: "User List", userTree: "User Tree", financial: "Financial",
    exchangeOrders: "Exchange Orders", arbitrageOrders: "Arbitrage Orders",
    redemptionReview: "Redemption Review", paymentApproval: "Payment Approval", products: "Products", botProducts: "Bot Products",
    reports: "Reports", dailyReports: "Daily Reports", auditLogs: "Audit Logs",
    system: "System", contractAddresses: "Contract Addresses", arbitrageAddresses: "Arbitrage Addresses",
    exchangeConfig: "Exchange Config", settings: "Settings", security: "Security & 2FA", logout: "Logout",
  },
  login: {
    title: "XPlayBot", subtitle: "Management System", username: "Username", password: "Password",
    totpCode: "Google Authenticator Code", totpPlaceholder: "6-digit code",
    loginButton: "Login to Dashboard", loggingIn: "Verifying...",
    footer: "XPlayBot Management System v2.0 — Authorized Access Only",
  },
  dashboard: {
    title: "Dashboard", subtitle: "Platform overview and real-time statistics",
    totalUsers: "Total Users", totalOrders: "Total Orders", activeOrders: "Active Orders",
    totalVolume: "Total Volume", distributed: "Distributed", pendingRedemptions: "Pending Redemptions",
    userGrowth: "User Growth", last7days: "Last 7 days", tradingVolume: "Trading Volume",
    last7daysUSDT: "Last 7 days (USDT)", liveActivity: "Live Activity", realtimeEvents: "Real-time events",
    waitingForEvents: "Waiting for events...", quickActions: "Quick Actions",
    pauseAllRewards: "Pause All Rewards", reviewRedemptions: "Review Redemptions",
    addContract: "Add Contract", systemSettings: "System Settings", systemOnline: "System Online",
  },
  users: {
    title: "User List", subtitle: "Manage all registered users",
    totalUsers: "Total Users", searchPlaceholder: "Search by username or wallet...",
    userId: "User ID", inviteCode: "Invite Code", referrer: "Referrer",
    walletAddress: "Wallet Address", totalInvited: "Total Invited",
    registeredAt: "Registered At", viewDetails: "View Details", viewTree: "View Tree",
    noUsers: "No users found",
  },
  orders: {
    exchangeTitle: "Exchange Orders", arbitrageTitle: "Arbitrage Orders",
    orderId: "Order ID", userId: "User ID", fromAmount: "From Amount", toAmount: "To Amount",
    fromCurrency: "From", toCurrency: "To", exchangeRate: "Rate", orderStatus: "Status",
    searchPlaceholder: "Search orders...", noOrders: "No orders found",
    profit: "Profit", duration: "Duration", startedAt: "Started At", completedAt: "Completed At",
  },
  redemption: {
    title: "Redemption Review", subtitle: "Review and process redemption requests",
    reviewId: "Review ID", requestedAmount: "Requested Amount", approvedAmount: "Approved Amount",
    reviewStatus: "Status", reviewNote: "Note", reviewedAt: "Reviewed At",
    approve: "Approve", reject: "Reject",
    approveConfirm: "Are you sure you want to approve this redemption?",
    rejectConfirm: "Are you sure you want to reject this redemption?",
    noRedemptions: "No redemption requests", searchPlaceholder: "Search redemptions...",
  },
  botProducts: {
    title: "Bot Products", subtitle: "Manage trading bot products",
    addProduct: "Add Product", createProduct: "Create Product", editProduct: "Edit Product",
    productName: "Product Name", koreanName: "Korean Name", productType: "Type",
    dailyRoi: "Daily ROI (%)", minAmount: "Min Amount", maxAmount: "Max Amount",
    minInvestment: "Min Investment", maxInvestment: "Max Investment",
    cycleDays: "Cycle Days", totalRoi: "Total ROI (%)",
    duration: "Duration (days)", description: "Description",
    isActive: "Active", noProducts: "No products found", sprintBot: "Sprint Bot",
    velocityBot: "Velocity Bot", days: "days",
    daily: "Daily", cycle: "Cycle", total: "Total",
    activate: "Activate", deactivate: "Deactivate",
    deleteConfirm: "Are you sure you want to delete this product?",
  },
  contracts: {
    title: "Contract Addresses", subtitle: "Manage blockchain contract addresses",
    addContract: "Add Contract", editContract: "Edit Contract", contractAddress: "Contract Address",
    networkType: "Network", label: "Label", isActive: "Active",
    noContracts: "No contracts found", deleteConfirm: "Are you sure you want to delete this contract?",
  },
  arbitrage: {
    title: "Arbitrage Addresses", subtitle: "Manage arbitrage wallet addresses",
    addAddress: "Add Address", editAddress: "Edit Address", walletAddress: "Wallet Address",
    networkType: "Network", label: "Label", isActive: "Active",
    noAddresses: "No addresses found", deleteConfirm: "Are you sure you want to delete this address?",
  },
  reports: {
    title: "Daily Reports", subtitle: "View daily platform statistics",
    selectDate: "Select Date", newUsers: "New Users", totalOrders: "Total Orders",
    totalVolume: "Total Volume", totalProfit: "Total Profit",
    totalDistributed: "Total Distributed", noReports: "No reports for selected date",
  },
  auditLogs: {
    title: "Audit Logs", subtitle: "Track all admin actions",
    adminUser: "Admin", action: "Action", targetType: "Target Type",
    targetId: "Target ID", ipAddress: "IP Address", details: "Details",
    noLogs: "No audit logs found", searchPlaceholder: "Search logs...",
  },
  exchangeConfig: {
    title: "Exchange Config", subtitle: "Configure exchange rates and limits",
    addConfig: "Add Config", editConfig: "Edit Config", fromCurrency: "From Currency",
    toCurrency: "To Currency", exchangeRate: "Exchange Rate", minAmount: "Min Amount",
    maxAmount: "Max Amount", feeRate: "Fee Rate (%)", isActive: "Active",
    noConfigs: "No configs found", deleteConfirm: "Are you sure you want to delete this config?",
  },
  settings: {
    title: "System Settings", subtitle: "Configure platform parameters",
    key: "Key", value: "Value", description: "Description",
    noSettings: "No settings found", saveSuccess: "Settings saved successfully",
  },
  security: {
    title: "Security & 2FA", subtitle: "Manage admin account security",
    setupAdmin: "Setup Admin Account", newUsername: "New Username", newPassword: "New Password",
    confirmPassword: "Confirm Password", enable2FA: "Enable 2FA", disable2FA: "Disable 2FA",
    scanQR: "Scan QR Code with Google Authenticator", enterCode: "Enter 6-digit code to verify",
    verify: "Verify & Enable", twoFAEnabled: "2FA is enabled", twoFADisabled: "2FA is disabled",
    passwordMismatch: "Passwords do not match", setupSuccess: "Admin account setup successfully",
  },
  userTree: {
    title: "User Tree", subtitle: "View referral hierarchy",
    searchUser: "Search user...", noTree: "No tree data available",
    level: "Level", children: "Children", expand: "Expand", collapse: "Collapse",
  },
};

const ko: Translations = {
  common: {
    save: "저장", cancel: "취소", delete: "삭제", edit: "수정", add: "추가",
    search: "검색", filter: "필터", export: "내보내기", refresh: "새로고침",
    confirm: "확인", close: "닫기", loading: "로딩 중...", noData: "데이터 없음",
    actions: "작업", status: "상태", createdAt: "생성일", updatedAt: "수정일",
    total: "합계", page: "페이지", of: "/", rows: "행", yes: "예", no: "아니오",
    success: "성공", error: "오류", warning: "경고", info: "정보",
    submit: "제출", reset: "초기화", back: "뒤로", next: "다음", previous: "이전",
    all: "전체", active: "활성", inactive: "비활성", enabled: "활성화", disabled: "비활성화",
    pending: "대기", approved: "승인", rejected: "거부", completed: "완료", failed: "실패",
    username: "사용자명", password: "비밀번호", email: "이메일", role: "권한",
    amount: "금액", type: "유형", description: "설명", address: "주소",
    network: "네트워크", txHash: "트랜잭션 해시", balance: "잔액", profit: "수익",
    fee: "수수료", rate: "비율", date: "날짜", time: "시간", name: "이름",
    price: "가격", level: "레벨", note: "메모",
  },
  nav: {
    overview: "개요", dashboard: "대시보드", userManagement: "사용자 관리",
    userList: "사용자 목록", userTree: "사용자 트리", financial: "재무",
    exchangeOrders: "환전 주문", arbitrageOrders: "차익거래 주문",
    redemptionReview: "환매 심사", paymentApproval: "결제 승인", products: "제품", botProducts: "봇 제품",
    reports: "보고서", dailyReports: "일일 보고서", auditLogs: "감사 로그",
    system: "시스템", contractAddresses: "계약 주소", arbitrageAddresses: "차익거래 주소",
    exchangeConfig: "환전 설정", settings: "시스템 설정", security: "보안 & 2FA", logout: "로그아웃",
  },
  login: {
    title: "엑스플레이봇", subtitle: "관리 시스템", username: "사용자 이름", password: "비밀번호",
    totpCode: "구글 인증 코드", totpPlaceholder: "6자리 코드",
    loginButton: "대시보드에 로그인", loggingIn: "인증 중...",
    footer: "XPlayBot 관리 시스템 v2.0 — 승인된 사용자만 접근 가능",
  },
  dashboard: {
    title: "대시보드", subtitle: "플랫폼 개요 및 실시간 통계",
    totalUsers: "총 사용자", totalOrders: "총 주문", activeOrders: "활성 주문",
    totalVolume: "총 거래량", distributed: "배분 완료", pendingRedemptions: "대기 중인 환매",
    userGrowth: "사용자 증가", last7days: "최근 7일", tradingVolume: "거래량",
    last7daysUSDT: "최근 7일 (USDT)", liveActivity: "실시간 활동", realtimeEvents: "실시간 이벤트",
    waitingForEvents: "이벤트 대기 중...", quickActions: "빠른 작업",
    pauseAllRewards: "모든 보상 일시정지", reviewRedemptions: "환매 심사",
    addContract: "계약 추가", systemSettings: "시스템 설정", systemOnline: "시스템 온라인",
  },
  users: {
    title: "사용자 목록", subtitle: "등록된 모든 사용자 관리",
    totalUsers: "총 사용자", searchPlaceholder: "사용자명 또는 지갑 주소 검색...",
    userId: "사용자 ID", inviteCode: "초대 코드", referrer: "추천인",
    walletAddress: "지갑 주소", totalInvited: "총 초대 수",
    registeredAt: "가입일", viewDetails: "상세 보기", viewTree: "트리 보기",
    noUsers: "사용자가 없습니다",
  },
  orders: {
    exchangeTitle: "환전 주문", arbitrageTitle: "차익거래 주문",
    orderId: "주문 ID", userId: "사용자 ID", fromAmount: "출금 금액", toAmount: "입금 금액",
    fromCurrency: "출금 통화", toCurrency: "입금 통화", exchangeRate: "환율", orderStatus: "상태",
    searchPlaceholder: "주문 검색...", noOrders: "주문이 없습니다",
    profit: "수익", duration: "기간", startedAt: "시작일", completedAt: "완료일",
  },
  redemption: {
    title: "환매 심사", subtitle: "환매 요청 검토 및 처리",
    reviewId: "심사 ID", requestedAmount: "요청 금액", approvedAmount: "승인 금액",
    reviewStatus: "상태", reviewNote: "메모", reviewedAt: "심사일",
    approve: "승인", reject: "거부",
    approveConfirm: "이 환매 요청을 승인하시겠습니까?",
    rejectConfirm: "이 환매 요청을 거부하시겠습니까?",
    noRedemptions: "환매 요청이 없습니다", searchPlaceholder: "환매 검색...",
  },
  botProducts: {
    title: "봇 제품", subtitle: "트레이딩 봇 제품 관리",
    addProduct: "제품 추가", createProduct: "제품 생성", editProduct: "제품 수정",
    productName: "제품명", koreanName: "한국어 이름", productType: "유형",
    dailyRoi: "일일 ROI (%)", minAmount: "최소 금액", maxAmount: "최대 금액",
    minInvestment: "최소 투자금", maxInvestment: "최대 투자금",
    cycleDays: "사이클 일수", totalRoi: "총 ROI (%)",
    duration: "기간 (일)", description: "설명",
    isActive: "활성화", noProducts: "제품이 없습니다", sprintBot: "스프린트 봇",
    velocityBot: "벨로시티 봇", days: "일",
    daily: "일일", cycle: "사이클", total: "총계",
    activate: "활성화", deactivate: "비활성화",
    deleteConfirm: "이 제품을 삭제하시겠습니까?",
  },
  contracts: {
    title: "계약 주소", subtitle: "블록체인 계약 주소 관리",
    addContract: "계약 추가", editContract: "계약 수정", contractAddress: "계약 주소",
    networkType: "네트워크", label: "라벨", isActive: "활성화",
    noContracts: "계약이 없습니다", deleteConfirm: "이 계약을 삭제하시겠습니까?",
  },
  arbitrage: {
    title: "차익거래 주소", subtitle: "차익거래 지갑 주소 관리",
    addAddress: "주소 추가", editAddress: "주소 수정", walletAddress: "지갑 주소",
    networkType: "네트워크", label: "라벨", isActive: "활성화",
    noAddresses: "주소가 없습니다", deleteConfirm: "이 주소를 삭제하시겠습니까?",
  },
  reports: {
    title: "일일 보고서", subtitle: "일일 플랫폼 통계 조회",
    selectDate: "날짜 선택", newUsers: "신규 사용자", totalOrders: "총 주문",
    totalVolume: "총 거래량", totalProfit: "총 수익",
    totalDistributed: "총 배분", noReports: "선택한 날짜의 보고서가 없습니다",
  },
  auditLogs: {
    title: "감사 로그", subtitle: "모든 관리자 작업 추적",
    adminUser: "관리자", action: "작업", targetType: "대상 유형",
    targetId: "대상 ID", ipAddress: "IP 주소", details: "상세",
    noLogs: "감사 로그가 없습니다", searchPlaceholder: "로그 검색...",
  },
  exchangeConfig: {
    title: "환전 설정", subtitle: "환율 및 한도 설정",
    addConfig: "설정 추가", editConfig: "설정 수정", fromCurrency: "출금 통화",
    toCurrency: "입금 통화", exchangeRate: "환율", minAmount: "최소 금액",
    maxAmount: "최대 금액", feeRate: "수수료율 (%)", isActive: "활성화",
    noConfigs: "설정이 없습니다", deleteConfirm: "이 설정을 삭제하시겠습니까?",
  },
  settings: {
    title: "시스템 설정", subtitle: "플랫폼 파라미터 설정",
    key: "키", value: "값", description: "설명",
    noSettings: "설정이 없습니다", saveSuccess: "설정이 저장되었습니다",
  },
  security: {
    title: "보안 & 2FA", subtitle: "관리자 계정 보안 관리",
    setupAdmin: "관리자 계정 설정", newUsername: "새 사용자명", newPassword: "새 비밀번호",
    confirmPassword: "비밀번호 확인", enable2FA: "2FA 활성화", disable2FA: "2FA 비활성화",
    scanQR: "Google Authenticator로 QR 코드 스캔", enterCode: "6자리 코드를 입력하여 인증",
    verify: "인증 & 활성화", twoFAEnabled: "2FA가 활성화되어 있습니다", twoFADisabled: "2FA가 비활성화되어 있습니다",
    passwordMismatch: "비밀번호가 일치하지 않습니다", setupSuccess: "관리자 계정이 설정되었습니다",
  },
  userTree: {
    title: "사용자 트리", subtitle: "추천 계층 구조 보기",
    searchUser: "사용자 검색...", noTree: "트리 데이터가 없습니다",
    level: "레벨", children: "하위 사용자", expand: "펼치기", collapse: "접기",
  },
};

const zh: Translations = {
  common: {
    save: "保存", cancel: "取消", delete: "删除", edit: "编辑", add: "添加",
    search: "搜索", filter: "筛选", export: "导出", refresh: "刷新",
    confirm: "确认", close: "关闭", loading: "加载中...", noData: "暂无数据",
    actions: "操作", status: "状态", createdAt: "创建时间", updatedAt: "更新时间",
    total: "合计", page: "页", of: "/", rows: "行", yes: "是", no: "否",
    success: "成功", error: "错误", warning: "警告", info: "信息",
    submit: "提交", reset: "重置", back: "返回", next: "下一步", previous: "上一步",
    all: "全部", active: "活跃", inactive: "不活跃", enabled: "已启用", disabled: "已禁用",
    pending: "待处理", approved: "已批准", rejected: "已拒绝", completed: "已完成", failed: "失败",
    username: "用户名", password: "密码", email: "邮箱", role: "角色",
    amount: "金额", type: "类型", description: "描述", address: "地址",
    network: "网络", txHash: "交易哈希", balance: "余额", profit: "利润",
    fee: "手续费", rate: "汇率", date: "日期", time: "时间", name: "名称",
    price: "价格", level: "等级", note: "备注",
  },
  nav: {
    overview: "概览", dashboard: "仪表盘", userManagement: "用户管理",
    userList: "用户列表", userTree: "用户树", financial: "财务",
    exchangeOrders: "兑换订单", arbitrageOrders: "套利订单",
    redemptionReview: "赎回审核", paymentApproval: "支付审批", products: "产品", botProducts: "机器人产品",
    reports: "报告", dailyReports: "每日报告", auditLogs: "审计日志",
    system: "系统", contractAddresses: "合约地址", arbitrageAddresses: "套利地址",
    exchangeConfig: "兑换配置", settings: "系统设置", security: "安全 & 2FA", logout: "退出登录",
  },
  login: {
    title: "XPlayBot", subtitle: "管理系统", username: "用户名", password: "密码",
    totpCode: "谷歌验证码", totpPlaceholder: "6位验证码",
    loginButton: "登录仪表盘", loggingIn: "验证中...",
    footer: "XPlayBot 管理系统 v2.0 — 仅限授权用户访问",
  },
  dashboard: {
    title: "仪表盘", subtitle: "平台概览与实时统计",
    totalUsers: "总用户数", totalOrders: "总订单数", activeOrders: "活跃订单",
    totalVolume: "总交易量", distributed: "已分配", pendingRedemptions: "待处理赎回",
    userGrowth: "用户增长", last7days: "最近7天", tradingVolume: "交易量",
    last7daysUSDT: "最近7天 (USDT)", liveActivity: "实时活动", realtimeEvents: "实时事件",
    waitingForEvents: "等待事件...", quickActions: "快速操作",
    pauseAllRewards: "暂停所有奖励", reviewRedemptions: "审核赎回",
    addContract: "添加合约", systemSettings: "系统设置", systemOnline: "系统在线",
  },
  users: {
    title: "用户列表", subtitle: "管理所有注册用户",
    totalUsers: "总用户数", searchPlaceholder: "按用户名或钱包地址搜索...",
    userId: "用户ID", inviteCode: "邀请码", referrer: "推荐人",
    walletAddress: "钱包地址", totalInvited: "总邀请数",
    registeredAt: "注册时间", viewDetails: "查看详情", viewTree: "查看树",
    noUsers: "暂无用户",
  },
  orders: {
    exchangeTitle: "兑换订单", arbitrageTitle: "套利订单",
    orderId: "订单ID", userId: "用户ID", fromAmount: "转出金额", toAmount: "转入金额",
    fromCurrency: "转出货币", toCurrency: "转入货币", exchangeRate: "汇率", orderStatus: "状态",
    searchPlaceholder: "搜索订单...", noOrders: "暂无订单",
    profit: "利润", duration: "时长", startedAt: "开始时间", completedAt: "完成时间",
  },
  redemption: {
    title: "赎回审核", subtitle: "审核并处理赎回请求",
    reviewId: "审核ID", requestedAmount: "申请金额", approvedAmount: "批准金额",
    reviewStatus: "状态", reviewNote: "备注", reviewedAt: "审核时间",
    approve: "批准", reject: "拒绝",
    approveConfirm: "确定要批准此赎回申请吗？",
    rejectConfirm: "确定要拒绝此赎回申请吗？",
    noRedemptions: "暂无赎回申请", searchPlaceholder: "搜索赎回...",
  },
  botProducts: {
    title: "机器人产品", subtitle: "管理交易机器人产品",
    addProduct: "添加产品", createProduct: "创建产品", editProduct: "编辑产品",
    productName: "产品名称", koreanName: "韩文名称", productType: "类型",
    dailyRoi: "日收益率 (%)", minAmount: "最低金额", maxAmount: "最高金额",
    minInvestment: "最低投资", maxInvestment: "最高投资",
    cycleDays: "周期天数", totalRoi: "总收益率 (%)",
    duration: "期限 (天)", description: "描述",
    isActive: "启用", noProducts: "暂无产品", sprintBot: "冲刺机器人",
    velocityBot: "速度机器人", days: "天",
    daily: "日收益", cycle: "周期", total: "总计",
    activate: "启用", deactivate: "禁用",
    deleteConfirm: "确定要删除此产品吗？",
  },
  contracts: {
    title: "合约地址", subtitle: "管理区块链合约地址",
    addContract: "添加合约", editContract: "编辑合约", contractAddress: "合约地址",
    networkType: "网络", label: "标签", isActive: "启用",
    noContracts: "暂无合约", deleteConfirm: "确定要删除此合约吗？",
  },
  arbitrage: {
    title: "套利地址", subtitle: "管理套利钱包地址",
    addAddress: "添加地址", editAddress: "编辑地址", walletAddress: "钱包地址",
    networkType: "网络", label: "标签", isActive: "启用",
    noAddresses: "暂无地址", deleteConfirm: "确定要删除此地址吗？",
  },
  reports: {
    title: "每日报告", subtitle: "查看每日平台统计",
    selectDate: "选择日期", newUsers: "新增用户", totalOrders: "总订单数",
    totalVolume: "总交易量", totalProfit: "总利润",
    totalDistributed: "总分配", noReports: "所选日期无报告",
  },
  auditLogs: {
    title: "审计日志", subtitle: "追踪所有管理员操作",
    adminUser: "管理员", action: "操作", targetType: "目标类型",
    targetId: "目标ID", ipAddress: "IP地址", details: "详情",
    noLogs: "暂无审计日志", searchPlaceholder: "搜索日志...",
  },
  exchangeConfig: {
    title: "兑换配置", subtitle: "配置汇率和限额",
    addConfig: "添加配置", editConfig: "编辑配置", fromCurrency: "转出货币",
    toCurrency: "转入货币", exchangeRate: "汇率", minAmount: "最低金额",
    maxAmount: "最高金额", feeRate: "手续费率 (%)", isActive: "启用",
    noConfigs: "暂无配置", deleteConfirm: "确定要删除此配置吗？",
  },
  settings: {
    title: "系统设置", subtitle: "配置平台参数",
    key: "键", value: "值", description: "描述",
    noSettings: "暂无设置", saveSuccess: "设置保存成功",
  },
  security: {
    title: "安全 & 2FA", subtitle: "管理管理员账户安全",
    setupAdmin: "设置管理员账户", newUsername: "新用户名", newPassword: "新密码",
    confirmPassword: "确认密码", enable2FA: "启用2FA", disable2FA: "禁用2FA",
    scanQR: "使用谷歌验证器扫描二维码", enterCode: "输入6位验证码进行验证",
    verify: "验证并启用", twoFAEnabled: "2FA已启用", twoFADisabled: "2FA已禁用",
    passwordMismatch: "密码不匹配", setupSuccess: "管理员账户设置成功",
  },
  userTree: {
    title: "用户树", subtitle: "查看推荐层级结构",
    searchUser: "搜索用户...", noTree: "暂无树形数据",
    level: "等级", children: "下级用户", expand: "展开", collapse: "收起",
  },
};

const ja: Translations = {
  common: {
    save: "保存", cancel: "キャンセル", delete: "削除", edit: "編集", add: "追加",
    search: "検索", filter: "フィルター", export: "エクスポート", refresh: "更新",
    confirm: "確認", close: "閉じる", loading: "読み込み中...", noData: "データなし",
    actions: "操作", status: "ステータス", createdAt: "作成日時", updatedAt: "更新日時",
    total: "合計", page: "ページ", of: "/", rows: "行", yes: "はい", no: "いいえ",
    success: "成功", error: "エラー", warning: "警告", info: "情報",
    submit: "送信", reset: "リセット", back: "戻る", next: "次へ", previous: "前へ",
    all: "すべて", active: "アクティブ", inactive: "非アクティブ", enabled: "有効", disabled: "無効",
    pending: "保留中", approved: "承認済み", rejected: "拒否済み", completed: "完了", failed: "失敗",
    username: "ユーザー名", password: "パスワード", email: "メール", role: "役割",
    amount: "金額", type: "タイプ", description: "説明", address: "アドレス",
    network: "ネットワーク", txHash: "TXハッシュ", balance: "残高", profit: "利益",
    fee: "手数料", rate: "レート", date: "日付", time: "時間", name: "名前",
    price: "価格", level: "レベル", note: "メモ",
  },
  nav: {
    overview: "概要", dashboard: "ダッシュボード", userManagement: "ユーザー管理",
    userList: "ユーザー一覧", userTree: "ユーザーツリー", financial: "財務",
    exchangeOrders: "両替注文", arbitrageOrders: "アービトラージ注文",
    redemptionReview: "償還審査", paymentApproval: "決済承認", products: "製品", botProducts: "ボット製品",
    reports: "レポート", dailyReports: "日次レポート", auditLogs: "監査ログ",
    system: "システム", contractAddresses: "コントラクトアドレス", arbitrageAddresses: "アービトラージアドレス",
    exchangeConfig: "両替設定", settings: "システム設定", security: "セキュリティ & 2FA", logout: "ログアウト",
  },
  login: {
    title: "XPlayBot", subtitle: "管理システム", username: "ユーザー名", password: "パスワード",
    totpCode: "Google認証コード", totpPlaceholder: "6桁のコード",
    loginButton: "ダッシュボードにログイン", loggingIn: "認証中...",
    footer: "XPlayBot 管理システム v2.0 — 認証済みユーザーのみアクセス可能",
  },
  dashboard: {
    title: "ダッシュボード", subtitle: "プラットフォーム概要とリアルタイム統計",
    totalUsers: "総ユーザー数", totalOrders: "総注文数", activeOrders: "アクティブ注文",
    totalVolume: "総取引量", distributed: "配布済み", pendingRedemptions: "保留中の償還",
    userGrowth: "ユーザー増加", last7days: "過去7日間", tradingVolume: "取引量",
    last7daysUSDT: "過去7日間 (USDT)", liveActivity: "ライブアクティビティ", realtimeEvents: "リアルタイムイベント",
    waitingForEvents: "イベント待機中...", quickActions: "クイックアクション",
    pauseAllRewards: "全報酬を一時停止", reviewRedemptions: "償還を審査",
    addContract: "コントラクト追加", systemSettings: "システム設定", systemOnline: "システムオンライン",
  },
  users: {
    title: "ユーザー一覧", subtitle: "登録済みユーザーの管理",
    totalUsers: "総ユーザー数", searchPlaceholder: "ユーザー名またはウォレットアドレスで検索...",
    userId: "ユーザーID", inviteCode: "招待コード", referrer: "紹介者",
    walletAddress: "ウォレットアドレス", totalInvited: "総招待数",
    registeredAt: "登録日時", viewDetails: "詳細を見る", viewTree: "ツリーを見る",
    noUsers: "ユーザーが見つかりません",
  },
  orders: {
    exchangeTitle: "両替注文", arbitrageTitle: "アービトラージ注文",
    orderId: "注文ID", userId: "ユーザーID", fromAmount: "送金額", toAmount: "受取額",
    fromCurrency: "送金通貨", toCurrency: "受取通貨", exchangeRate: "為替レート", orderStatus: "ステータス",
    searchPlaceholder: "注文を検索...", noOrders: "注文が見つかりません",
    profit: "利益", duration: "期間", startedAt: "開始日時", completedAt: "完了日時",
  },
  redemption: {
    title: "償還審査", subtitle: "償還リクエストの審査と処理",
    reviewId: "審査ID", requestedAmount: "申請金額", approvedAmount: "承認金額",
    reviewStatus: "ステータス", reviewNote: "メモ", reviewedAt: "審査日時",
    approve: "承認", reject: "拒否",
    approveConfirm: "この償還リクエストを承認しますか？",
    rejectConfirm: "この償還リクエストを拒否しますか？",
    noRedemptions: "償還リクエストがありません", searchPlaceholder: "償還を検索...",
  },
  botProducts: {
    title: "ボット製品", subtitle: "トレーディングボット製品の管理",
    addProduct: "製品追加", createProduct: "製品作成", editProduct: "製品編集",
    productName: "製品名", koreanName: "韓国語名", productType: "タイプ",
    dailyRoi: "日次ROI (%)", minAmount: "最低金額", maxAmount: "最高金額",
    minInvestment: "最低投資額", maxInvestment: "最高投資額",
    cycleDays: "サイクル日数", totalRoi: "総ROI (%)",
    duration: "期間 (日)", description: "説明",
    isActive: "有効", noProducts: "製品が見つかりません", sprintBot: "スプリントボット",
    velocityBot: "ベロシティボット", days: "日",
    daily: "日次", cycle: "サイクル", total: "合計",
    activate: "有効化", deactivate: "無効化",
    deleteConfirm: "この製品を削除しますか？",
  },
  contracts: {
    title: "コントラクトアドレス", subtitle: "ブロックチェーンコントラクトアドレスの管理",
    addContract: "コントラクト追加", editContract: "コントラクト編集", contractAddress: "コントラクトアドレス",
    networkType: "ネットワーク", label: "ラベル", isActive: "有効",
    noContracts: "コントラクトが見つかりません", deleteConfirm: "このコントラクトを削除しますか？",
  },
  arbitrage: {
    title: "アービトラージアドレス", subtitle: "アービトラージウォレットアドレスの管理",
    addAddress: "アドレス追加", editAddress: "アドレス編集", walletAddress: "ウォレットアドレス",
    networkType: "ネットワーク", label: "ラベル", isActive: "有効",
    noAddresses: "アドレスが見つかりません", deleteConfirm: "このアドレスを削除しますか？",
  },
  reports: {
    title: "日次レポート", subtitle: "日次プラットフォーム統計の表示",
    selectDate: "日付を選択", newUsers: "新規ユーザー", totalOrders: "総注文数",
    totalVolume: "総取引量", totalProfit: "総利益",
    totalDistributed: "総配布額", noReports: "選択した日付のレポートがありません",
  },
  auditLogs: {
    title: "監査ログ", subtitle: "すべての管理者操作を追跡",
    adminUser: "管理者", action: "操作", targetType: "対象タイプ",
    targetId: "対象ID", ipAddress: "IPアドレス", details: "詳細",
    noLogs: "監査ログが見つかりません", searchPlaceholder: "ログを検索...",
  },
  exchangeConfig: {
    title: "両替設定", subtitle: "為替レートと制限の設定",
    addConfig: "設定追加", editConfig: "設定編集", fromCurrency: "送金通貨",
    toCurrency: "受取通貨", exchangeRate: "為替レート", minAmount: "最低金額",
    maxAmount: "最高金額", feeRate: "手数料率 (%)", isActive: "有効",
    noConfigs: "設定が見つかりません", deleteConfirm: "この設定を削除しますか？",
  },
  settings: {
    title: "システム設定", subtitle: "プラットフォームパラメータの設定",
    key: "キー", value: "値", description: "説明",
    noSettings: "設定が見つかりません", saveSuccess: "設定が保存されました",
  },
  security: {
    title: "セキュリティ & 2FA", subtitle: "管理者アカウントのセキュリティ管理",
    setupAdmin: "管理者アカウント設定", newUsername: "新しいユーザー名", newPassword: "新しいパスワード",
    confirmPassword: "パスワードの確認", enable2FA: "2FAを有効化", disable2FA: "2FAを無効化",
    scanQR: "Google AuthenticatorでQRコードをスキャン", enterCode: "6桁のコードを入力して確認",
    verify: "確認して有効化", twoFAEnabled: "2FAが有効です", twoFADisabled: "2FAが無効です",
    passwordMismatch: "パスワードが一致しません", setupSuccess: "管理者アカウントが設定されました",
  },
  userTree: {
    title: "ユーザーツリー", subtitle: "紹介階層構造を表示",
    searchUser: "ユーザーを検索...", noTree: "ツリーデータがありません",
    level: "レベル", children: "下位ユーザー", expand: "展開", collapse: "折りたたむ",
  },
};

export const translations: Record<Language, Translations> = { en, ko, zh, ja };

export const languageNames: Record<Language, string> = {
  en: "English",
  ko: "한국어",
  zh: "中文",
  ja: "日本語",
};

export const languageFlags: Record<Language, string> = {
  en: "🇺🇸",
  ko: "🇰🇷",
  zh: "🇨🇳",
  ja: "🇯🇵",
};
