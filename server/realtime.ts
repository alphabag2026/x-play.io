import { Server as SocketIOServer, Socket } from "socket.io";
import { Server as HTTPServer } from "http";
import { getDb } from "./db";
import { botUsers, exchangeOrders, arbitrageOrders, rewardDistributions, botProducts } from "../drizzle/schema";
import { count, eq, sql, gte } from "drizzle-orm";

let io: SocketIOServer | null = null;

export function initSocketIO(httpServer: HTTPServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
    path: "/api/socket.io",
  });

  io.on("connection", (socket: Socket) => {
    console.log(`[Socket.io] Client connected: ${socket.id}`);

    // Join admin room if authenticated
    socket.on("join:admin", () => {
      socket.join("admin");
      console.log(`[Socket.io] Admin joined: ${socket.id}`);
    });

    // Join user-specific room for personal notifications
    socket.on("join:user", (userUid: string) => {
      socket.join(`user:${userUid}`);
      console.log(`[Socket.io] User ${userUid} joined: ${socket.id}`);
    });

    socket.on("disconnect", () => {
      console.log(`[Socket.io] Client disconnected: ${socket.id}`);
    });
  });

  // Start broadcasting stats every 5 seconds
  startStatsBroadcast();

  console.log("[Socket.io] Server initialized");
  return io;
}

export function getSocketIO(): SocketIOServer | null {
  return io;
}

// ─── Broadcast Events ─────────────────────────────────────────────────────────
export function broadcastNewOrder(order: {
  orderId: string;
  userUid: string;
  amount: string;
  currency: string;
  status: string;
  createdAt: Date;
}): void {
  if (!io) return;
  io.to("admin").emit("order:new", order);
}

export function broadcastOrderUpdate(orderId: string, status: string): void {
  if (!io) return;
  io.to("admin").emit("order:update", { orderId, status, updatedAt: new Date() });
}

export function broadcastNewUser(user: {
  uid: string;
  walletAddress: string;
  country?: string;
  createdAt: Date;
}): void {
  if (!io) return;
  io.to("admin").emit("user:new", user);
}

export function broadcastRedemptionRequest(request: {
  id: number;
  userUid: string;
  amount: string;
}): void {
  if (!io) return;
  io.to("admin").emit("redemption:new", request);
}

// ─── Stats Broadcast ───────────────────────────────────────────────────────────
async function fetchLiveStats() {
  const db = await getDb();
  if (!db) return null;

  try {
    const [totalUsers] = await db.select({ count: count() }).from(botUsers);
    const [totalOrders] = await db.select({ count: count() }).from(exchangeOrders);
    const [activeOrders] = await db.select({ count: count() }).from(exchangeOrders)
      .where(eq(exchangeOrders.status, "active"));
    const [totalVolume] = await db.select({
      sum: sql<string>`COALESCE(SUM(amount), 0)`,
    }).from(exchangeOrders);
    const [pendingRedemptions] = await db.select({ count: count() }).from(
      // @ts-ignore
      (await import("../drizzle/schema")).redemptionReviews
    ).where(
      eq(
        (await import("../drizzle/schema")).redemptionReviews.status,
        "pending"
      )
    );

    return {
      totalUsers: totalUsers?.count ?? 0,
      totalOrders: totalOrders?.count ?? 0,
      activeOrders: activeOrders?.count ?? 0,
      totalVolume: totalVolume?.sum ?? "0",
      pendingRedemptions: pendingRedemptions?.count ?? 0,
      timestamp: new Date(),
    };
  } catch (err) {
    return null;
  }
}

// ─── User Reward Notification ────────────────────────────────────────────────
export function broadcastRewardDistributed(userUid: string, reward: {
  amount: string;
  type: string;
  orderId: string;
  currency?: string;
}): void {
  if (!io) return;
  io.to(`user:${userUid}`).emit("reward:distributed", {
    ...reward,
    userUid,
    timestamp: new Date(),
  });
}

export function broadcastSubscriptionExpiring(userUid: string, data: {
  orderId: string;
  productName: string;
  daysLeft: number;
  expiresAt: string;
}): void {
  if (!io) return;
  io.to(`user:${userUid}`).emit("subscription:expiring", {
    ...data,
    notifiedAt: new Date(),
  });
}

export function broadcastCronJobComplete(result: {
  processedOrders: number;
  totalDistributed: string;
  referralBonuses: number;
  usdtAutoSent?: number;
  xusdPointsAdded?: number;
}): void {
  if (!io) return;
  io.to("admin").emit("cronjob:complete", {
    ...result,
    timestamp: new Date(),
  });
}

async function fetchLiveEarnings() {
  const db = await getDb();
  if (!db) return null;

  try {
    // Get all active orders with their dailyRoi AND botProductId
    const activeOrdersData = await db.select({
      amount: exchangeOrders.amount,
      dailyRoi: exchangeOrders.dailyRoi,
      botProductId: exchangeOrders.botProductId,
    }).from(exchangeOrders)
      .where(eq(exchangeOrders.status, "active"));

    // Get all bot products for name mapping
    const allProducts = await db.select({
      id: botProducts.id,
      name: botProducts.name,
      nameEn: botProducts.nameEn,
      type: botProducts.type,
      dailyRoi: botProducts.dailyRoi,
    }).from(botProducts);

    const productMap = new Map(allProducts.map(p => [p.id, p]));

    // Calculate total + per-bot breakdown
    let totalDailyEarnings = 0;
    let totalActiveInvestment = 0;
    let activeOrderCount = 0;

    const botAccum: Record<number, {
      productId: number;
      productName: string;
      productType: string;
      orderCount: number;
      totalInvestment: number;
      dailyEarnings: number;
      avgRoi: number;
      roiSum: number;
    }> = {};

    for (const order of activeOrdersData) {
      const amount = parseFloat(order.amount || "0");
      const roi = parseFloat(order.dailyRoi || "0");
      const dailyEarning = amount * (roi / 100);
      totalDailyEarnings += dailyEarning;
      totalActiveInvestment += amount;
      activeOrderCount++;

      const pid = order.botProductId ?? 0;
      if (!botAccum[pid]) {
        const product = productMap.get(pid);
        botAccum[pid] = {
          productId: pid,
          productName: product?.nameEn || product?.name || (pid === 0 ? "Unknown" : `Bot #${pid}`),
          productType: product?.type || "custom",
          orderCount: 0,
          totalInvestment: 0,
          dailyEarnings: 0,
          avgRoi: 0,
          roiSum: 0,
        };
      }
      botAccum[pid].orderCount++;
      botAccum[pid].totalInvestment += amount;
      botAccum[pid].dailyEarnings += dailyEarning;
      botAccum[pid].roiSum += roi;
    }

    // Finalize bot breakdown
    const botBreakdown = Object.values(botAccum).map(b => ({
      productId: b.productId,
      productName: b.productName,
      productType: b.productType,
      orderCount: b.orderCount,
      totalInvestment: b.totalInvestment.toFixed(2),
      dailyEarnings: b.dailyEarnings.toFixed(4),
      perSecondRate: (b.dailyEarnings / 86400).toFixed(8),
      avgRoi: (b.roiSum / b.orderCount).toFixed(2),
      share: totalDailyEarnings > 0
        ? ((b.dailyEarnings / totalDailyEarnings) * 100).toFixed(1)
        : "0.0",
    })).sort((a, b) => parseFloat(b.dailyEarnings) - parseFloat(a.dailyEarnings));

    const perSecondRate = totalDailyEarnings / 86400;

    // Get today's total distributed rewards
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const [todayRewards] = await db.select({
      total: sql<string>`COALESCE(SUM(amount), 0)`,
      count: count(),
    }).from(rewardDistributions)
      .where(gte(rewardDistributions.createdAt, todayStart));

    return {
      activeOrderCount,
      totalActiveInvestment: totalActiveInvestment.toFixed(2),
      totalDailyEarnings: totalDailyEarnings.toFixed(4),
      perSecondRate: perSecondRate.toFixed(8),
      todayDistributed: todayRewards?.total ?? "0",
      todayDistributedCount: todayRewards?.count ?? 0,
      botBreakdown,
      timestamp: new Date(),
    };
  } catch (err) {
    return null;
  }
}

function startStatsBroadcast(): void {
  // Stats broadcast every 5 seconds
  setInterval(async () => {
    if (!io) return;
    const adminSockets = await io.in("admin").fetchSockets();
    if (adminSockets.length === 0) return;

    const stats = await fetchLiveStats();
    if (stats) {
      io.to("admin").emit("stats:update", stats);
    }
  }, 5000);

  // Live earnings broadcast every 3 seconds
  setInterval(async () => {
    if (!io) return;
    const adminSockets = await io.in("admin").fetchSockets();
    if (adminSockets.length === 0) return;

    const earnings = await fetchLiveEarnings();
    if (earnings) {
      io.to("admin").emit("earnings:live", earnings);
    }
  }, 3000);
}
