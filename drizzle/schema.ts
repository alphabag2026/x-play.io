import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  boolean,
  json,
  bigint,
} from "drizzle-orm/mysql-core";

// ─── Core Users ────────────────────────────────────────────────────────────────
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin", "sub_admin"]).default("user").notNull(),
  passwordHash: varchar("passwordHash", { length: 256 }),
  totpSecret: varchar("totpSecret", { length: 64 }),
  totpEnabled: boolean("totpEnabled").default(false).notNull(),
  backupCodes: json("backupCodes").$type<string[]>(),
  telegramChatId: varchar("telegramChatId", { length: 50 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Bot Users (Platform Members) ─────────────────────────────────────────────
export const botUsers = mysqlTable("bot_users", {
  id: int("id").autoincrement().primaryKey(),
  uid: varchar("uid", { length: 20 }).notNull().unique(),
  walletAddress: varchar("walletAddress", { length: 100 }).notNull().unique(),
  referrerUid: varchar("referrerUid", { length: 20 }),
  inviteCode: varchar("inviteCode", { length: 20 }).notNull().unique(),
  level: int("level").default(0).notNull(),
  tag: varchar("tag", { length: 50 }),
  isReturned: boolean("isReturned").default(false).notNull(),
  pendingAmount: decimal("pendingAmount", { precision: 18, scale: 8 }).default("0").notNull(),
  threshold: decimal("threshold", { precision: 18, scale: 8 }).default("5").notNull(),
  receiveAddress: varchar("receiveAddress", { length: 100 }),
  country: varchar("country", { length: 100 }),
  region: varchar("region", { length: 100 }),
  city: varchar("city", { length: 100 }),
  isPausedReward: boolean("isPausedReward").default(false).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  isOnlyUp: boolean("isOnlyUp").default(false).notNull(),
  canViewTeam: boolean("canViewTeam").default(false).notNull(),
  autoRenew: boolean("autoRenew").default(false).notNull(),
  xusdPoints: decimal("xusdPoints", { precision: 18, scale: 8 }).default("0").notNull(),
  userType: mysqlEnum("userType", ["normal", "internal"]).default("normal").notNull(),
  walletNonce: varchar("walletNonce", { length: 100 }),
  nickname: varchar("nickname", { length: 100 }),
  telegramChatId: varchar("telegramChatId", { length: 50 }),
  lastLoginAt: timestamp("lastLoginAt"),
  inviteLinkClicks: int("inviteLinkClicks").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BotUser = typeof botUsers.$inferSelect;
export type InsertBotUser = typeof botUsers.$inferInsert;

// ─── Bot Products (Robot Products) ────────────────────────────────────────────
export const botProducts = mysqlTable("bot_products", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  nameKo: varchar("nameKo", { length: 100 }),
  nameEn: varchar("nameEn", { length: 100 }),
  nameZh: varchar("nameZh", { length: 100 }),
  type: mysqlEnum("type", ["sprint", "velocity", "custom"]).default("sprint").notNull(),
  minAmount: decimal("minAmount", { precision: 18, scale: 8 }).notNull(),
  maxAmount: decimal("maxAmount", { precision: 18, scale: 8 }).notNull(),
  dailyRoi: decimal("dailyRoi", { precision: 8, scale: 4 }).notNull(),
  cycleDays: int("cycleDays").notNull(),
  totalRoi: decimal("totalRoi", { precision: 8, scale: 4 }).notNull(),
  description: text("description"),
  isActive: boolean("isActive").default(true).notNull(),
  sortOrder: int("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BotProduct = typeof botProducts.$inferSelect;
export type InsertBotProduct = typeof botProducts.$inferInsert;

// ─── Exchange Orders (兑换订单) ────────────────────────────────────────────────
export const exchangeOrders = mysqlTable("exchange_orders", {
  id: int("id").autoincrement().primaryKey(),
  orderId: varchar("orderId", { length: 50 }).notNull().unique(),
  userUid: varchar("userUid", { length: 20 }).notNull(),
  botProductId: int("botProductId"),
  amount: decimal("amount", { precision: 18, scale: 8 }).notNull(),
  currency: varchar("currency", { length: 20 }).default("USDT").notNull(),
  status: mysqlEnum("status", ["pending", "active", "completed", "cancelled", "redeemed"]).default("pending").notNull(),
  dailyRoi: decimal("dailyRoi", { precision: 8, scale: 4 }),
  totalEarned: decimal("totalEarned", { precision: 18, scale: 8 }).default("0"),
  contractAddress: varchar("contractAddress", { length: 100 }),
  txHash: varchar("txHash", { length: 100 }),
  startedAt: timestamp("startedAt"),
  expiresAt: timestamp("expiresAt"),
  redeemedAt: timestamp("redeemedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ExchangeOrder = typeof exchangeOrders.$inferSelect;
export type InsertExchangeOrder = typeof exchangeOrders.$inferInsert;

// ─── Arbitrage Orders (套利订单) ──────────────────────────────────────────────
export const arbitrageOrders = mysqlTable("arbitrage_orders", {
  id: int("id").autoincrement().primaryKey(),
  orderId: varchar("orderId", { length: 50 }).notNull().unique(),
  userUid: varchar("userUid", { length: 20 }).notNull(),
  amount: decimal("amount", { precision: 18, scale: 8 }).notNull(),
  profit: decimal("profit", { precision: 18, scale: 8 }).default("0"),
  status: mysqlEnum("status", ["pending", "running", "completed", "failed"]).default("pending").notNull(),
  arbitrageAddress: varchar("arbitrageAddress", { length: 100 }),
  txHash: varchar("txHash", { length: 100 }),
  completedAt: timestamp("completedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ArbitrageOrder = typeof arbitrageOrders.$inferSelect;
export type InsertArbitrageOrder = typeof arbitrageOrders.$inferInsert;

// ─── Reward Distributions (수익 발급) ─────────────────────────────────────────
export const rewardDistributions = mysqlTable("reward_distributions", {
  id: int("id").autoincrement().primaryKey(),
  userUid: varchar("userUid", { length: 20 }).notNull(),
  orderId: varchar("orderId", { length: 50 }),
  amount: decimal("amount", { precision: 18, scale: 8 }).notNull(),
  type: mysqlEnum("type", ["daily", "referral", "bonus", "manual"]).default("daily").notNull(),
  rewardCurrency: varchar("rewardCurrency", { length: 20 }).default("USDT").notNull(),
  status: mysqlEnum("status", ["pending", "distributed", "paused"]).default("pending").notNull(),
  autoTransferStatus: mysqlEnum("autoTransferStatus", ["none", "sent", "failed", "points_added"]).default("none").notNull(),
  autoTxHash: varchar("autoTxHash", { length: 100 }),
  transferError: text("transferError"),
  distributedAt: timestamp("distributedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RewardDistribution = typeof rewardDistributions.$inferSelect;
export type InsertRewardDistribution = typeof rewardDistributions.$inferInsert;

// ─── Contract Addresses (合约地址) ────────────────────────────────────────────
export const contractAddresses = mysqlTable("contract_addresses", {
  id: int("id").autoincrement().primaryKey(),
  address: varchar("address", { length: 100 }).notNull().unique(),
  label: varchar("label", { length: 100 }),
  type: mysqlEnum("type", ["exchange", "arbitrage", "reward", "other"]).default("exchange").notNull(),
  network: varchar("network", { length: 50 }).default("polygon").notNull(),
  balance: decimal("balance", { precision: 18, scale: 8 }).default("0"),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ContractAddress = typeof contractAddresses.$inferSelect;
export type InsertContractAddress = typeof contractAddresses.$inferInsert;

// ─── Daily Reports (每日报表) ──────────────────────────────────────────────────
export const dailyReports = mysqlTable("daily_reports", {
  id: int("id").autoincrement().primaryKey(),
  reportDate: varchar("reportDate", { length: 10 }).notNull().unique(),
  totalUsers: int("totalUsers").default(0),
  newUsers: int("newUsers").default(0),
  activeUsers: int("activeUsers").default(0),
  totalOrders: int("totalOrders").default(0),
  newOrders: int("newOrders").default(0),
  totalAmount: decimal("totalAmount", { precision: 18, scale: 8 }).default("0"),
  totalRewards: decimal("totalRewards", { precision: 18, scale: 8 }).default("0"),
  platformOrders: int("platformOrders").default(0),
  platformAmount: decimal("platformAmount", { precision: 18, scale: 8 }).default("0"),
  extraData: json("extraData"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type DailyReport = typeof dailyReports.$inferSelect;
export type InsertDailyReport = typeof dailyReports.$inferInsert;

// ─── Audit Logs (操作日志) ─────────────────────────────────────────────────────
export const auditLogs = mysqlTable("audit_logs", {
  id: int("id").autoincrement().primaryKey(),
  adminId: int("adminId"),
  adminName: varchar("adminName", { length: 100 }),
  action: varchar("action", { length: 100 }).notNull(),
  targetType: varchar("targetType", { length: 50 }),
  targetId: varchar("targetId", { length: 50 }),
  description: text("description"),
  ipAddress: varchar("ipAddress", { length: 50 }),
  userAgent: text("userAgent"),
  oldValue: json("oldValue"),
  newValue: json("newValue"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = typeof auditLogs.$inferInsert;

// ─── System Settings (参数配置) ────────────────────────────────────────────────
export const systemSettings = mysqlTable("system_settings", {
  id: int("id").autoincrement().primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value"),
  description: text("description"),
  category: varchar("category", { length: 50 }).default("general").notNull(),
  updatedBy: int("updatedBy"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SystemSetting = typeof systemSettings.$inferSelect;
export type InsertSystemSetting = typeof systemSettings.$inferInsert;

// ─── Exchange Config (ff兑换配置) ──────────────────────────────────────────────
export const exchangeConfigs = mysqlTable("exchange_configs", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  fromCurrency: varchar("fromCurrency", { length: 20 }).notNull(),
  toCurrency: varchar("toCurrency", { length: 20 }).notNull(),
  rate: decimal("rate", { precision: 18, scale: 8 }).notNull(),
  minAmount: decimal("minAmount", { precision: 18, scale: 8 }).default("0"),
  maxAmount: decimal("maxAmount", { precision: 18, scale: 8 }),
  fee: decimal("fee", { precision: 8, scale: 4 }).default("0"),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ExchangeConfig = typeof exchangeConfigs.$inferSelect;
export type InsertExchangeConfig = typeof exchangeConfigs.$inferInsert;

// ─── Redemption Reviews (订单赎回审核) ────────────────────────────────────────
export const redemptionReviews = mysqlTable("redemption_reviews", {
  id: int("id").autoincrement().primaryKey(),
  orderId: varchar("orderId", { length: 50 }).notNull(),
  userUid: varchar("userUid", { length: 20 }).notNull(),
  requestAmount: decimal("requestAmount", { precision: 18, scale: 8 }).notNull(),
  status: mysqlEnum("status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  reviewedBy: int("reviewedBy"),
  reviewNote: text("reviewNote"),
  requestedAt: timestamp("requestedAt").defaultNow().notNull(),
  reviewedAt: timestamp("reviewedAt"),
});

export type RedemptionReview = typeof redemptionReviews.$inferSelect;
export type InsertRedemptionReview = typeof redemptionReviews.$inferInsert;

// ─── Admin Sessions (관리자 세션 + 2FA) ───────────────────────────────────────
export const adminSessions = mysqlTable("admin_sessions", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  sessionToken: varchar("sessionToken", { length: 256 }).notNull().unique(),
  ipAddress: varchar("ipAddress", { length: 50 }),
  userAgent: text("userAgent"),
  expiresAt: timestamp("expiresAt").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AdminSession = typeof adminSessions.$inferSelect;
export type InsertAdminSession = typeof adminSessions.$inferInsert;

// ─── Notifications (알림) ───────────────────────────────────────────────────────
export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  userUid: varchar("userUid", { length: 20 }).notNull(),
  type: mysqlEnum("type", ["expiry_warning", "reward", "system", "payment"]).default("system").notNull(),
  title: varchar("title", { length: 200 }).notNull(),
  message: text("message").notNull(),
  isRead: boolean("isRead").default(false).notNull(),
  metadata: json("metadata").$type<Record<string, any>>(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

// ─── Level Limits (레벨별 구독 한도) ─────────────────────────────────────────
export const levelLimits = mysqlTable("level_limits", {
  id: int("id").autoincrement().primaryKey(),
  level: int("level").notNull().unique(),
  maxInvestment: decimal("maxInvestment", { precision: 18, scale: 8 }).notNull(),
  maxSubscriptions: int("maxSubscriptions").notNull(),
  referralBonusRate: decimal("referralBonusRate", { precision: 5, scale: 2 }).notNull().default("0"),
  description: varchar("description", { length: 200 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type LevelLimit = typeof levelLimits.$inferSelect;
export type InsertLevelLimit = typeof levelLimits.$inferInsert;

// ─── Refund Requests (환급 신청) ──────────────────────────────────────────────
export const refundRequests = mysqlTable("refund_requests", {
  id: int("id").autoincrement().primaryKey(),
  userUid: varchar("userUid", { length: 20 }).notNull(),
  orderId: varchar("orderId", { length: 50 }).notNull(),
  amount: decimal("amount", { precision: 18, scale: 8 }).notNull(),
  walletAddress: varchar("walletAddress", { length: 100 }).notNull(),
  reason: text("reason"),
  status: mysqlEnum("status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  reviewedBy: int("reviewedBy"),
  reviewNote: text("reviewNote"),
  txHash: varchar("txHash", { length: 100 }),
  requestedAt: timestamp("requestedAt").defaultNow().notNull(),
  reviewedAt: timestamp("reviewedAt"),
});

export type RefundRequest = typeof refundRequests.$inferSelect;
export type InsertRefundRequest = typeof refundRequests.$inferInsert;

// ─── Notification Preferences (알림 설정) ────────────────────────────────────
export const notificationPreferences = mysqlTable("notification_preferences", {
  id: int("id").autoincrement().primaryKey(),
  userUid: varchar("userUid", { length: 20 }).notNull().unique(),
  telegramEnabled: boolean("telegramEnabled").default(true).notNull(),
  inAppEnabled: boolean("inAppEnabled").default(true).notNull(),
  emailEnabled: boolean("emailEnabled").default(false).notNull(),
  // 알림 유형별 세부 설정
  notifyEarnings: boolean("notifyEarnings").default(true).notNull(),
  notifyExpiry: boolean("notifyExpiry").default(true).notNull(),
  notifyPayment: boolean("notifyPayment").default(true).notNull(),
  notifyLevelUp: boolean("notifyLevelUp").default(true).notNull(),
  notifySystem: boolean("notifySystem").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type NotificationPreference = typeof notificationPreferences.$inferSelect;
export type InsertNotificationPreference = typeof notificationPreferences.$inferInsert;

// ─── Mining Machines (채굴기 구매) ────────────────────────────────────────────
export const miningMachines = mysqlTable("mining_machines", {
  id: int("id").autoincrement().primaryKey(),
  userWallet: varchar("userWallet", { length: 100 }).notNull(),
  machineType: mysqlEnum("machineType", ["solo", "combo"]).notNull(),
  xusdAmount: decimal("xusdAmount", { precision: 18, scale: 8 }).notNull(),
  usdtAmount: decimal("usdtAmount", { precision: 18, scale: 8 }).default("0").notNull(),
  dailyRate: decimal("dailyRate", { precision: 5, scale: 4 }).notNull(),
  totalXpMined: decimal("totalXpMined", { precision: 18, scale: 8 }).default("0").notNull(),
  status: mysqlEnum("status", ["active", "inactive"]).default("active").notNull(),
  purchasedAt: timestamp("purchasedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type MiningMachine = typeof miningMachines.$inferSelect;
export type InsertMiningMachine = typeof miningMachines.$inferInsert;

// ─── OTC Orders (OTC 주문) ────────────────────────────────────────────────────
export const otcOrders = mysqlTable("otc_orders", {
  id: int("id").autoincrement().primaryKey(),
  orderId: varchar("orderId", { length: 50 }).notNull().unique(),
  userWallet: varchar("userWallet", { length: 100 }).notNull(),
  side: mysqlEnum("side", ["buy", "sell"]).notNull(),
  xpAmount: decimal("xpAmount", { precision: 18, scale: 8 }).notNull(),
  pricePerXp: decimal("pricePerXp", { precision: 18, scale: 8 }).notNull(),
  totalUsdt: decimal("totalUsdt", { precision: 18, scale: 8 }).notNull(),
  feeRate: decimal("feeRate", { precision: 5, scale: 4 }).notNull(),
  feeAmount: decimal("feeAmount", { precision: 18, scale: 8 }).notNull(),
  filledAmount: decimal("filledAmount", { precision: 18, scale: 8 }).default("0").notNull(),
  remainingAmount: decimal("remainingAmount", { precision: 18, scale: 8 }),
  status: mysqlEnum("status", ["pending", "partial", "filled", "cancelled"]).default("pending").notNull(),
  filledAt: timestamp("filledAt"),
  cancelledAt: timestamp("cancelledAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type OtcOrder = typeof otcOrders.$inferSelect;
export type InsertOtcOrder = typeof otcOrders.$inferInsert;

// ─── XP Mining Rewards (XP 채굴 수익) ─────────────────────────────────────────
export const xpMiningRewards = mysqlTable("xp_mining_rewards", {
  id: int("id").autoincrement().primaryKey(),
  userWallet: varchar("userWallet", { length: 100 }).notNull(),
  machineId: int("machineId").notNull(),
  xpAmount: decimal("xpAmount", { precision: 18, scale: 8 }).notNull(),
  xpPriceAtTime: decimal("xpPriceAtTime", { precision: 18, scale: 8 }).default("1"),
  rewardDate: varchar("rewardDate", { length: 10 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type XpMiningReward = typeof xpMiningRewards.$inferSelect;
export type InsertXpMiningReward = typeof xpMiningRewards.$inferInsert;

// ─── Admin Rewards (관리자 수익 직접 입력) ─────────────────────────────────────
export const adminRewards = mysqlTable("admin_rewards", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  rewardType: mysqlEnum("rewardType", ["xusd", "usdt", "xp_mining"]).notNull(),
  amount: decimal("amount", { precision: 18, scale: 8 }).notNull(),
    status: mysqlEnum("status", ["pending", "paid"]).default("pending").notNull(),
  note: varchar("note", { length: 500 }),
  paidAt: timestamp("paidAt"),
  autoTransferStatus: mysqlEnum("autoTransferStatus", ["none", "sent", "failed", "points_added"]).default("none").notNull(),
  autoTxHash: varchar("autoTxHash", { length: 100 }),
  transferError: text("transferError"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type AdminReward = typeof adminRewards.$inferSelect;
export type InsertAdminReward = typeof adminRewards.$inferInsert;

// ─── Signal Favorites (신호 즐겨찾기) ───────────────────────────────────────────────────────
export const signalFavorites = mysqlTable("signal_favorites", {
  id: int("id").autoincrement().primaryKey(),
  walletAddress: varchar("walletAddress", { length: 100 }).notNull(),
  pair: varchar("pair", { length: 30 }).notNull(),
  type: mysqlEnum("type", ["BUY", "SELL"]).notNull(),
  price: varchar("price", { length: 50 }).notNull(),
  confidence: int("confidence").notNull(),
  note: varchar("note", { length: 300 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});
export type SignalFavorite = typeof signalFavorites.$inferSelect;
export type InsertSignalFavorite = typeof signalFavorites.$inferInsert;

// ─── Referral Change Requests (추천인 변경 요청) ──────────────────────────────
export const referralChangeRequests = mysqlTable("referral_change_requests", {
  id: int("id").autoincrement().primaryKey(),
  requesterUid: varchar("requesterUid", { length: 20 }).notNull(),
  currentReferrerUid: varchar("currentReferrerUid", { length: 20 }),
  newInviteCode: varchar("newInviteCode", { length: 20 }).notNull(),
  newReferrerUid: varchar("newReferrerUid", { length: 20 }),
  reason: varchar("reason", { length: 500 }),
  status: mysqlEnum("status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  adminNote: varchar("adminNote", { length: 500 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
export type ReferralChangeRequest = typeof referralChangeRequests.$inferSelect;
export type InsertReferralChangeRequest = typeof referralChangeRequests.$inferInsert;

// ─── KYC Profiles (KYC 인증 정보) ─────────────────────────────────────────────
export const kycProfiles = mysqlTable("kyc_profiles", {
  id: int("id").autoincrement().primaryKey(),
  walletAddress: varchar("walletAddress", { length: 100 }).notNull().unique(),
  fullName: varchar("fullName", { length: 100 }).notNull(),
  phoneNumber: varchar("phoneNumber", { length: 30 }).notNull(),
  kakaoId: varchar("kakaoId", { length: 100 }),
  telegramId: varchar("telegramId", { length: 100 }),
  passportUrl: text("passportUrl"),           // S3 URL (선택)
  passportBonusGranted: boolean("passportBonusGranted").default(false).notNull(),
  status: mysqlEnum("status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  reviewedBy: int("reviewedBy"),
  reviewNote: text("reviewNote"),
  submittedAt: timestamp("submittedAt").defaultNow().notNull(),
  reviewedAt: timestamp("reviewedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type KycProfile = typeof kycProfiles.$inferSelect;
export type InsertKycProfile = typeof kycProfiles.$inferInsert;

// ─── Spin Tickets (돌림판 티켓) ────────────────────────────────────────────────
export const spinTickets = mysqlTable("spin_tickets", {
  id: int("id").autoincrement().primaryKey(),
  walletAddress: varchar("walletAddress", { length: 100 }).notNull(),
  source: mysqlEnum("source", ["referral_join", "kyc_complete", "kyc_passport", "admin_grant", "spin_bonus"]).notNull(),
  sourceRef: varchar("sourceRef", { length: 100 }),   // 관련 지갑주소 or 이벤트 ID
  isUsed: boolean("isUsed").default(false).notNull(),
  reward: varchar("reward", { length: 100 }),          // 보상 이름 (예: "XUSD 50")
  rewardType: mysqlEnum("rewardType", ["xusd", "usdt", "mining_machine", "spin_bonus", "none"]),
  rewardAmount: decimal("rewardAmount", { precision: 18, scale: 8 }),
  usedAt: timestamp("usedAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type SpinTicket = typeof spinTickets.$inferSelect;
export type InsertSpinTicket = typeof spinTickets.$inferInsert;
