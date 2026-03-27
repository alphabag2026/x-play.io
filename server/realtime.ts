import { Server as SocketIOServer, Socket } from "socket.io";
import { Server as HTTPServer } from "http";
import { getDb } from "./db";
import { botUsers, exchangeOrders, arbitrageOrders, rewardDistributions } from "../drizzle/schema";
import { count, eq, sql } from "drizzle-orm";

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
}): void {
  if (!io) return;
  io.to("admin").emit("cronjob:complete", {
    ...result,
    timestamp: new Date(),
  });
}

function startStatsBroadcast(): void {
  setInterval(async () => {
    if (!io) return;
    const adminSockets = await io.in("admin").fetchSockets();
    if (adminSockets.length === 0) return; // No admins connected, skip

    const stats = await fetchLiveStats();
    if (stats) {
      io.to("admin").emit("stats:update", stats);
    }
  }, 5000); // Every 5 seconds
}
