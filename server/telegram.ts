/**
 * Telegram Bot Integration for XPlayBot Platform
 * Handles user notifications, trade confirmations, and admin alerts.
 */

const TELEGRAM_API_BASE = "https://api.telegram.org";

interface TelegramMessage {
  chatId: string;
  text: string;
  parseMode?: "HTML" | "Markdown" | "MarkdownV2";
  replyMarkup?: object;
}

interface TelegramBotConfig {
  token: string;
}

let botConfig: TelegramBotConfig | null = null;

export function initTelegramBot(token: string): void {
  botConfig = { token };
  console.log("[Telegram] Bot initialized");
}

export function isTelegramConfigured(): boolean {
  return botConfig !== null && !!botConfig.token;
}

async function callTelegramAPI(method: string, params: object): Promise<any> {
  if (!botConfig) {
    console.warn("[Telegram] Bot not configured, skipping API call");
    return null;
  }
  try {
    const res = await fetch(`${TELEGRAM_API_BASE}/bot${botConfig.token}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!data.ok) {
      console.error("[Telegram] API error:", data.description);
      return null;
    }
    return data.result;
  } catch (err) {
    console.error("[Telegram] Network error:", err);
    return null;
  }
}

// ─── Send Message ──────────────────────────────────────────────────────────────
export async function sendMessage(msg: TelegramMessage): Promise<boolean> {
  const result = await callTelegramAPI("sendMessage", {
    chat_id: msg.chatId,
    text: msg.text,
    parse_mode: msg.parseMode || "HTML",
    reply_markup: msg.replyMarkup,
  });
  return result !== null;
}

// ─── Notification Templates ────────────────────────────────────────────────────
export async function notifyNewOrder(chatId: string, data: {
  orderId: string;
  amount: string;
  currency: string;
  product: string;
}): Promise<void> {
  await sendMessage({
    chatId,
    text: `🚀 <b>New Order Created</b>\n\n` +
      `📋 Order: <code>${data.orderId}</code>\n` +
      `💰 Amount: <b>${data.amount} ${data.currency}</b>\n` +
      `🤖 Product: ${data.product}\n\n` +
      `Your bot is now running. Check your dashboard for real-time updates.`,
  });
}

export async function notifyRewardDistributed(chatId: string, data: {
  amount: string;
  currency: string;
  type: string;
}): Promise<void> {
  await sendMessage({
    chatId,
    text: `💎 <b>Reward Distributed!</b>\n\n` +
      `💵 Amount: <b>+${data.amount} ${data.currency}</b>\n` +
      `📊 Type: ${data.type}\n\n` +
      `Your earnings have been added to your balance.`,
  });
}

export async function notifyRedemptionStatus(chatId: string, data: {
  orderId: string;
  status: "approved" | "rejected";
  amount: string;
}): Promise<void> {
  const emoji = data.status === "approved" ? "✅" : "❌";
  const statusText = data.status === "approved" ? "Approved" : "Rejected";
  await sendMessage({
    chatId,
    text: `${emoji} <b>Redemption ${statusText}</b>\n\n` +
      `📋 Order: <code>${data.orderId}</code>\n` +
      `💰 Amount: ${data.amount} USDT\n\n` +
      `${data.status === "approved" ? "Your funds will be transferred shortly." : "Please contact support for more information."}`,
  });
}

// ─── Admin Notifications ───────────────────────────────────────────────────────
export async function notifyAdminNewUser(adminChatId: string, data: {
  uid: string;
  walletAddress: string;
  country?: string;
}): Promise<void> {
  await sendMessage({
    chatId: adminChatId,
    text: `👤 <b>New User Registered</b>\n\n` +
      `🆔 UID: <code>${data.uid}</code>\n` +
      `💳 Wallet: <code>${data.walletAddress.slice(0, 10)}...${data.walletAddress.slice(-6)}</code>\n` +
      `🌍 Country: ${data.country || "Unknown"}`,
  });
}

export async function notifyAdminRedemptionRequest(adminChatId: string, data: {
  id: number;
  userUid: string;
  amount: string;
}): Promise<void> {
  await sendMessage({
    chatId: adminChatId,
    text: `🔔 <b>New Redemption Request</b>\n\n` +
      `🆔 Request #${data.id}\n` +
      `👤 User: <code>${data.userUid}</code>\n` +
      `💰 Amount: <b>${data.amount} USDT</b>\n\n` +
      `⚡ Please review in the admin panel.`,
  });
}

export async function notifyAdminLargeOrder(adminChatId: string, data: {
  orderId: string;
  userUid: string;
  amount: string;
  product: string;
}): Promise<void> {
  await sendMessage({
    chatId: adminChatId,
    text: `🚨 <b>Large Order Alert</b>\n\n` +
      `📋 Order: <code>${data.orderId}</code>\n` +
      `👤 User: <code>${data.userUid}</code>\n` +
      `💰 Amount: <b>${data.amount} USDT</b>\n` +
      `🤖 Product: ${data.product}`,
  });
}

// ─── Bot Webhook Handler ───────────────────────────────────────────────────────
export function processBotUpdate(update: any): { chatId: string; text: string; command?: string } | null {
  const message = update?.message;
  if (!message) return null;
  const chatId = String(message.chat?.id);
  const text = message.text || "";
  const command = text.startsWith("/") ? text.split(" ")[0].split("@")[0] : undefined;
  return { chatId, text, command };
}

export async function handleBotCommand(chatId: string, command: string): Promise<void> {
  switch (command) {
    case "/start":
      await sendMessage({
        chatId,
        text: `⚡ <b>Welcome to XPlayBot!</b>\n\n` +
          `🤖 Your AI-powered Lightning Network trading bot.\n\n` +
          `<b>Available Commands:</b>\n` +
          `/status - Check your bot status\n` +
          `/balance - View your balance\n` +
          `/orders - Recent orders\n` +
          `/help - Show this message`,
      });
      break;
    case "/status":
      await sendMessage({
        chatId,
        text: `📊 <b>Bot Status</b>\n\n` +
          `✅ System: Online\n` +
          `⚡ Network: Lightning Network Active\n` +
          `🔄 Arbitrage: Running\n\n` +
          `Visit the dashboard for detailed analytics.`,
      });
      break;
    case "/balance":
      await sendMessage({
        chatId,
        text: `💰 <b>Balance Overview</b>\n\n` +
          `📊 To check your full balance and earnings:\n\n` +
          `1️⃣ Open the XPlayBot dashboard\n` +
          `2️⃣ Go to "My Earnings" section\n` +
          `3️⃣ View detailed breakdown by type\n\n` +
          `🔗 <a href="https://xplaybot-pxokmdsp.manus.space/#/dashboard">Open Dashboard</a>\n\n` +
          `💡 Tip: Set your receiving address in Wallet Settings to auto-receive daily profits.`,
      });
      break;
    case "/orders":
      await sendMessage({
        chatId,
        text: `📝 <b>My Orders</b>\n\n` +
          `📊 To view your complete order history:\n\n` +
          `1️⃣ Open the XPlayBot dashboard\n` +
          `2️⃣ Go to "Order History" section\n` +
          `3️⃣ Filter by status (Active/Pending/Completed)\n\n` +
          `🔗 <a href="https://xplaybot-pxokmdsp.manus.space/#/orders">View Orders</a>\n\n` +
          `💡 Tip: You can also check your Tx Hash on BSCScan for verification.`,
      });
      break;
    case "/help":
      await sendMessage({
        chatId,
        text: `🆘 <b>XPlayBot Help</b>\n\n` +
          `<b>Available Commands:</b>\n` +
          `/start - Welcome message\n` +
          `/status - Check bot status\n` +
          `/balance - View your balance\n` +
          `/orders - Recent orders\n` +
          `/help - Show this message\n\n` +
          `For support, please contact our team.\n` +
          `📧 Visit: app.xplaybot.com`,
      });
      break;
    default:
      await sendMessage({
        chatId,
        text: `❓ Unknown command. Use /help to see available commands.`,
      });
  }
}

// ─── Payment Notification Templates ───────────────────────────────────────────────────────────────────

export async function notifyPaymentApproved(chatId: string, data: {
  orderId: string;
  amount: string;
  product: string;
  cycleDays: number;
}): Promise<void> {
  await sendMessage({
    chatId,
    text: `✅ <b>결제 승인 완료!</b>\n\n` +
      `📋 주문: <code>${data.orderId}</code>\n` +
      `💰 금액: <b>${data.amount} USDT</b>\n` +
      `🤖 상품: ${data.product}\n` +
      `📅 사이클: ${data.cycleDays}일\n\n` +
      `🚀 봇이 활성화되었습니다! 대시보드에서 실시간 수익을 확인하세요.`,
  });
}

export async function notifyPaymentRejected(chatId: string, data: {
  orderId: string;
  amount: string;
  reason?: string;
}): Promise<void> {
  await sendMessage({
    chatId,
    text: `❌ <b>결제 거절</b>\n\n` +
      `📋 주문: <code>${data.orderId}</code>\n` +
      `💰 금액: ${data.amount} USDT\n` +
      `${data.reason ? `📝 사유: ${data.reason}\n` : ""}` +
      `\n문의사항은 고객센터로 연락해 주세요.`,
  });
}

export async function notifyAdminNewPayment(adminChatId: string, data: {
  orderId: string;
  userUid: string;
  amount: string;
  product: string;
  txHash?: string;
}): Promise<void> {
  await sendMessage({
    chatId: adminChatId,
    text: `💳 <b>새 결제 대기</b>\n\n` +
      `📋 주문: <code>${data.orderId}</code>\n` +
      `👤 사용자: <code>${data.userUid}</code>\n` +
      `💰 금액: <b>${data.amount} USDT</b>\n` +
      `🤖 상품: ${data.product}\n` +
      `${data.txHash ? `🔗 TX: <code>${data.txHash.slice(0, 12)}...${data.txHash.slice(-8)}</code>` : "⚠️ TX Hash 미제출"}\n\n` +
      `⚡ 관리자 패널에서 확인해 주세요.`,
  });
}

// ─── Payout Wallet Low Balance Alert ─────────────────────────────────────────
export async function notifyAdminLowPayoutBalance(adminChatId: string, data: {
  usdtBalance: string;
  bnbBalance: string;
  address: string;
  threshold: string;
  pendingCount?: number;
}): Promise<void> {
  await sendMessage({
    chatId: adminChatId,
    text: `🚨 <b>페이아웃 지갑 잔액 부족 경고</b>\n\n` +
      `💰 USDT 잔액: <b>${data.usdtBalance} USDT</b>\n` +
      `⛽ BNB 잔액: <b>${data.bnbBalance} BNB</b>\n` +
      `📍 주소: <code>${data.address.slice(0, 8)}...${data.address.slice(-6)}</code>\n` +
      `⚠️ 기준 임계값: ${data.threshold} USDT\n` +
      `${data.pendingCount !== undefined ? `📋 대기 중인 전송: <b>${data.pendingCount}건</b>\n` : ""}` +
      `\n⚡ 즉시 지갑에 USDT를 충전해 주세요!`,
  });
}

// ─── Subscription Expiry Notification ────────────────────────────────────────
export async function notifySubscriptionExpiring(chatId: string, data: {
  orderId: string;
  productName: string;
  daysLeft: number;
  expiresAt: string;
}): Promise<void> {
  const emoji = data.daysLeft <= 1 ? "🚨" : "⏰";
  await sendMessage({
    chatId,
    text: `${emoji} <b>구독 만료 알림</b>\n\n` +
      `📋 주문: <code>${data.orderId}</code>\n` +
      `🤖 상품: ${data.productName}\n` +
      `📅 만료일: ${data.expiresAt}\n` +
      `⏳ 남은 기간: <b>${data.daysLeft}일</b>\n\n` +
      `${data.daysLeft <= 1
        ? "⚠️ 내일 만료됩니다! 지금 재구독하여 수익을 계속 받으세요."
        : "💡 만료 전 재구독하면 수익이 중단 없이 계속됩니다."}`,
  });
}

// ─── Referral Friend Connected Notification ──────────────────────────────────
export async function notifyReferralFriendConnected(referrerChatId: string, data: {
  friendNickname?: string;
  friendWalletAddress: string;
  friendLevel: number;
  totalFriends: number;
}): Promise<void> {
  const displayName = data.friendNickname
    ? data.friendNickname
    : `${data.friendWalletAddress.slice(0, 6)}...${data.friendWalletAddress.slice(-4)}`;
  await sendMessage({
    chatId: referrerChatId,
    text: `🎉 <b>새 친구가 연결되었습니다!</b>\n\n` +
      `👤 친구: <b>${displayName}</b>\n` +
      `📊 레벨: Lv.${data.friendLevel}\n` +
      `👥 내 총 추천 친구: <b>${data.totalFriends}명</b>\n\n` +
      `💡 친구가 봇을 구독하면 추천 보너스를 받을 수 있습니다!`,
  });
}

// ─── Referral Friend Subscribed Notification ─────────────────────────────────
export async function notifyReferralFriendSubscribed(referrerChatId: string, data: {
  friendNickname?: string;
  friendWalletAddress: string;
  productName: string;
  amount: string;
  bonusRate: number;
  estimatedBonus: string;
}): Promise<void> {
  const displayName = data.friendNickname
    ? data.friendNickname
    : `${data.friendWalletAddress.slice(0, 6)}...${data.friendWalletAddress.slice(-4)}`;
  await sendMessage({
    chatId: referrerChatId,
    text: `💰 <b>추천 친구가 봇을 구독했습니다!</b>\n\n` +
      `👤 친구: <b>${displayName}</b>\n` +
      `🤖 상품: ${data.productName}\n` +
      `💵 구독 금액: <b>$${data.amount} USDT</b>\n` +
      `🎁 추천 보너스율: ${data.bonusRate}%\n` +
      `✨ 예상 일일 보너스: <b>~$${data.estimatedBonus} USDT</b>\n\n` +
      `🚀 더 많은 친구를 초대하여 보너스를 늘려보세요!`,
  });
}
